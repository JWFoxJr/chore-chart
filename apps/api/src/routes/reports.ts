import { Router } from "express";
import { prisma } from "../db/prisma.js";

export const reportsRouter = Router();

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) == value
  );
}

function startOfDay(value: Date) {
  const start = new Date(value);
  start.setHours(0, 0, 0, 0);
  return start;
}

function startOfWeek(value: Date) {
  const start = new Date(value);

  start.setHours(0, 0, 0, 0);

  const daysSinceSunday = start.getDay();

  start.setDate(start.getDate() - daysSinceSunday);

  return start;
}

function subtractMonths(value: Date, months: number) {
  const result = new Date(value);
  const originalDay = result.getDate();

  result.setDate(1);
  result.setMonth(result.getMonth() - months);

  const lastDay = new Date(
    result.getFullYear(),
    result.getMonth() + 1,
    0,
  ).getDate();

  result.setDate(Math.min(originalDay, lastDay));

  return result;
}

reportsRouter.get("/reports/points", async (req, res, next) => {
  try {
    const from = req.query.from;
    const to = req.query.to;

    if (
      typeof from != "string" ||
      typeof to != "string" ||
      from == "" ||
      to == ""
    ) {
      return res.status(400).json({
        error: "from and to dates are required",
      });
    }

    if (!isValidDate(from) || !isValidDate(to)) {
      return res.status(400).json({
        error: "from and to must be valid dates in YYYY-MM-DD format",
      });
    }

    if (from > to) {
      return res.status(400).json({
        error: "from must be on or before to",
      });
    }

    const rangeStart = new Date(from + "T00:00:00");
    const rangeEndExclusive = new Date(to + "T00:00:00");

    rangeEndExclusive.setDate(rangeEndExclusive.getDate() + 1);

    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        completions: {
          select: {
            pointsAwarded: true,
            completedAt: true,
          },
        },
      },
    });

    const report = [];

    for (const user of users) {
      let lifetimePoints = 0;
      let rangePoints = 0;

      for (const completion of user.completions) {
        lifetimePoints = lifetimePoints + completion.pointsAwarded;

        if (
          completion.completedAt >= rangeStart &&
          completion.completedAt < rangeEndExclusive
        ) {
          rangePoints = rangePoints + completion.pointsAwarded;
        }
      }

      report.push({
        userId: user.id,
        name: user.name,
        lifetimePoints: lifetimePoints,
        rangePoints: rangePoints,
      });
    }

    res.json(report);
  } catch (err) {
    next(err);
  }
});

reportsRouter.get("/reports/trends", async (req, res, next) => {
  const interval = req.query.interval;
  const metric = req.query.metric;
  const range = req.query.range ?? "3M";

  if (interval !== "week") {
    return res.status(400).json({
      error: "interval must be week",
    });
  }

  if (metric !== "points" && metric !== "count") {
    return res.status(400).json({
      error: "metric must be points or count",
    });
  }

  const allowedRanges = ["1W", "1M", "3M", "6M", "12M", "ALL"];

  if (typeof range !== "string" || !allowedRanges.includes(range)) {
    return res.status(400).json({
      error: "range must be 1W, 1M, 3M, 6M, 12M, or ALL",
    });
  }

  try {
    const now = new Date();
    const weekStart = startOfWeek(now);

    let rangeStart: Date | null = null;

    if (range === "1W") {
      rangeStart = weekStart;
    } else if (range === "1M") {
      rangeStart = subtractMonths(now, 1);
    } else if (range === "3M") {
      rangeStart = subtractMonths(now, 3);
    } else if (range === "6M") {
      rangeStart = subtractMonths(now, 6);
    } else if (range === "12M") {
      rangeStart = subtractMonths(now, 12);
    } else if (range === "ALL") {
      const earliest = await prisma.choreCompletion.findFirst({
        where: {
          completedAt: { lte: now },
        },
        orderBy: {
          completedAt: "asc",
        },
        select: {
          completedAt: true,
        },
      });

      if (earliest !== null) {
        rangeStart = startOfWeek(earliest.completedAt);
      } else {
        rangeStart = weekStart;
      }
    }

    if (rangeStart === null) {
      throw new Error("Unable to determine the range start.");
    }

    rangeStart.setHours(0, 0, 0, 0);

    const weeks: { weekStart: Date; value: number }[] = [];

    const cursor = startOfWeek(rangeStart);

    while (cursor <= weekStart) {
      weeks.push({
        weekStart: new Date(cursor),
        value: 0,
      });

      cursor.setDate(cursor.getDate() + 7);
    }

    const completions = await prisma.choreCompletion.findMany({
      where: {
        completedAt: {
          gte: rangeStart,
          lte: now,
        },
      },
      select: {
        completedAt: true,
        pointsAwarded: true,
      },
    });

    for (const completion of completions) {
      const completionWeek = startOfWeek(completion.completedAt);

      const bucket = weeks.find(
        (week) => week.weekStart.getTime() === completionWeek.getTime(),
      );

      if (bucket === undefined) {
        throw new Error("Completion falls outside the weekly buckets.");
      }

      if (metric === "points") {
        bucket.value = bucket.value + completion.pointsAwarded;
      } else {
        bucket.value = bucket.value + 1;
      }
    }

    res.json({
      interval,
      metric,
      range,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      weekStart,
      rangeStart,
      weeks,
    });
  } catch (err) {
    next(err);
  }
});

reportsRouter.get("/reports/missing-chores", async (req, res, next) => {
  const rawDays = req.query.days;

  if (
    typeof rawDays !== "string" ||
    !/^[1-9]\d*$/.test(rawDays) ||
    !Number.isSafeInteger(Number(rawDays))
  ) {
    return res.status(400).json({
      error: "days must be a positive whole number",
    });
  }

  const days = Number(rawDays);

  const now = new Date();
  const rangeStart = new Date(now);

  rangeStart.setHours(0, 0, 0, 0);
  rangeStart.setDate(rangeStart.getDate() - (days - 1));

  if (Number.isNaN(rangeStart.getTime())) {
    return res.status(400).json({
      error: "days is too large to form a valid date range",
    });
  }

  try {
    const chores = await prisma.chore.findMany({
      where: {
        active: true,
        completions: {
          none: {
            completedAt: {
              gte: rangeStart,
              lte: now,
            },
          },
        },
      },
      orderBy: {
        title: "asc",
      },
      select: {
        id: true,
        title: true,
        completions: {
          where: {
            completedAt: {
              lte: now,
            },
          },
          orderBy: {
            completedAt: "desc",
          },
          take: 1,
          select: {
            completedAt: true,
          },
        },
      },
    });

    const report = [];

    for (const chore of chores) {
      report.push({
        id: chore.id,
        title: chore.title,
        lastCompletedAt: chore.completions[0]?.completedAt ?? null,
      });
    }

    res.json({
      days,
      rangeStart,
      rangeEnd: now,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      chores: report,
    });
  } catch (err) {
    next(err);
  }
});

reportsRouter.get("/reports/streaks", async (req, res, next) => {
  const interval = req.query.interval ?? "day";

  if (interval !== "day" && interval !== "week") {
    return res.status(400).json({
      error: "interval must be day or week",
    });
  }

  try {
    const now = new Date();

    const users = await prisma.user.findMany({
      orderBy: {
        name: "asc",
      },
      select: {
        id: true,
        name: true,
        completions: {
          where: {
            completedAt: {
              lte: now,
            },
          },
          orderBy: {
            completedAt: "asc",
          },
          select: {
            completedAt: true,
          },
        },
      },
    });

    const report = [];

    let daysPerPeriod = 1;
    let currentPeriodStart = startOfDay(now);

    if (interval === "week") {
      daysPerPeriod = 7;
      currentPeriodStart = startOfWeek(now);
    }

    const previousPeriodStart = new Date(currentPeriodStart);

    previousPeriodStart.setDate(previousPeriodStart.getDate() - daysPerPeriod);

    for (const user of users) {
      const periodStarts: Date[] = [];
      const seenPeriods = new Set<number>();

      for (const completion of user.completions) {
        let periodStart = startOfDay(completion.completedAt);

        if (interval === "week") {
          periodStart = startOfWeek(completion.completedAt);
        }

        const timestamp = periodStart.getTime();

        if (!seenPeriods.has(timestamp)) {
          seenPeriods.add(timestamp);
          periodStarts.push(periodStart);
        }
      }

      let longestStreak = 0;
      let runLength = 0;
      let previousPeriod: Date | null = null;

      for (const periodStart of periodStarts) {
        if (previousPeriod === null) {
          runLength = 1;
        } else {
          const expectedNext = new Date(previousPeriod);

          expectedNext.setDate(expectedNext.getDate() + daysPerPeriod);

          if (periodStart.getTime() === expectedNext.getTime()) {
            runLength = runLength + 1;
          } else {
            runLength = 1;
          }
        }

        longestStreak = Math.max(longestStreak, runLength);
        previousPeriod = periodStart;
      }

      let currentStreak = 0;

      if (previousPeriod !== null) {
        const latestTimestamp = previousPeriod.getTime();

        if (
          latestTimestamp === currentPeriodStart.getTime() ||
          latestTimestamp === previousPeriodStart.getTime()
        ) {
          currentStreak = runLength;
        }
      }

      report.push({
        userId: user.id,
        name: user.name,
        currentStreak,
        longestStreak,
      });
    }

    res.json({
      interval,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      users: report,
    });
  } catch (err) {
    next(err);
  }
});

reportsRouter.get("/reports/balance", async (_req, res, next) => {
  try {
    const now = new Date();

    const users = await prisma.user.findMany({
      orderBy: {
        name: "asc",
      },
      select: {
        id: true,
        name: true,
        completions: {
          where: {
            completedAt: {
              lte: now,
            },
          },
          select: {
            pointsAwarded: true,
          },
        },
        redemptions: {
          select: {
            pointsSpent: true,
          },
        },
      },
    });

    const report = [];

    for (const user of users) {
      let availablePoints = 0;

      for (const completion of user.completions) {
        availablePoints = availablePoints + completion.pointsAwarded;
      }

      for (const redemption of user.redemptions) {
        availablePoints = availablePoints - redemption.pointsSpent;
      }

      report.push({
        userId: user.id,
        name: user.name,
        availablePoints,
      });
    }

    res.json(report);
  } catch (err) {
    next(err);
  }
});

const weekdays = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

reportsRouter.get("/reports/overdue", async (req, res, next) => {
  const date = req.query.date;

  if (typeof date !== "string" || !isValidDate(date)) {
    return res.status(400).json({
      error: "date must be a valid YYYY-MM-DD date",
    });
  }

  const start = new Date(`${date}T00:00:00`);
  const end = new Date(start);

  end.setHours(24, 0, 0, 0);

  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const dayHasEnded = end <= new Date();

  const weekday = weekdays[start.getDay()];

  if (weekday === undefined) {
    return res.status(400).json({ error: "Invalid weekday" });
  }

  if (!dayHasEnded) {
    return res.json({
      date,
      timeZone,
      dayHasEnded,
      weekday,
      overdue: [],
    });
  }

  try {
    const expected = await prisma.choreSchedule.findMany({
      where: {
        active: true,
        [weekday]: true,
        createdAt: { lt: end },
        user: {
          is: { active: true },
        },
        chore: {
          is: { active: true },
        },
      },
      distinct: ["userId", "choreId"],
      select: {
        userId: true,
        choreId: true,
        user: {
          select: { name: true },
        },
        chore: {
          select: { title: true },
        },
      },
    });

    const completions = await prisma.choreCompletion.findMany({
      where: {
        completedAt: {
          gte: start,
          lt: end,
        },
      },
      select: {
        userId: true,
        choreId: true,
      },
    });

    const outstanding = expected.filter(
      (assignment) =>
        !completions.some(
          (completion) =>
            completion.userId === assignment.userId &&
            completion.choreId === assignment.choreId,
        ),
    );

    res.json({
      date,
      timeZone,
      dayHasEnded,
      weekday,
      overdue: outstanding,
    });
  } catch (err) {
    next(err);
  }
});
