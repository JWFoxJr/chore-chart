import { Router } from "express";
import { prisma } from "../db/prisma.js";

export const schedulesRouter = Router();

const weekdays = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

schedulesRouter.get("/schedules", async (_req, res, next) => {
  try {
    const schedules = await prisma.choreSchedule.findMany({
      orderBy: [{ chore: { title: "asc" } }, { id: "asc" }],
      select: {
        id: true,
        choreId: true,
        userId: true,
        sunday: true,
        monday: true,
        tuesday: true,
        wednesday: true,
        thursday: true,
        friday: true,
        saturday: true,
        active: true,
        user: {
          select: {
            name: true,
            active: true,
          },
        },
        chore: {
          select: {
            title: true,
            active: true,
          },
        },
      },
    });

    res.json(schedules);
  } catch (err) {
    next(err);
  }
});

schedulesRouter.post("/schedules", async (req, res, next) => {
  const body: unknown = req.body;

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return res.status(400).json({
      error: "body must be a JSON object",
    });
  }

  const data = body as Record<string, unknown>;

  const choreId = data.choreId;

  if (typeof choreId !== "string" || choreId.trim().length === 0) {
    return res.status(400).json({
      error: "choreId is required",
    });
  }

  const userId = data.userId ?? null;

  if (
    userId !== null &&
    (typeof userId !== "string" || userId.trim().length === 0)
  ) {
    return res.status(400).json({
      error: "userId must be a non-empty string or null",
    });
  }

  for (const day of weekdays) {
    if (data[day] !== undefined && typeof data[day] !== "boolean") {
      return res.status(400).json({
        error: `${day} must be a boolean`,
      });
    }
  }

  if (!weekdays.some((day) => data[day] === true)) {
    return res.status(400).json({
      error: "at least one weekday must be selected",
    });
  }

  try {
    const chore = await prisma.chore.findUnique({
      where: { id: choreId },
      select: {
        id: true,
        active: true,
      },
    });

    if (chore === null) {
      return res.status(404).json({
        error: "chore not found",
      });
    }

    if (!chore.active) {
      return res.status(400).json({
        error: "chore is inactive",
      });
    }

    if (userId !== null) {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { active: true },
      });

      if (user === null) {
        return res.status(404).json({ error: "user not found" });
      }

      if (!user.active) {
        return res.status(400).json({ error: "user is inactive" });
      }
    }

    const schedule = await prisma.choreSchedule.create({
      data: {
        choreId: chore.id,
        userId,
        sunday: data.sunday === true,
        monday: data.monday === true,
        tuesday: data.tuesday === true,
        wednesday: data.wednesday === true,
        thursday: data.thursday === true,
        friday: data.friday === true,
        saturday: data.saturday === true,
      },
      select: {
        id: true,
        choreId: true,
        userId: true,
        sunday: true,
        monday: true,
        tuesday: true,
        wednesday: true,
        thursday: true,
        friday: true,
        saturday: true,
        active: true,
        user: {
          select: {
            name: true,
            active: true,
          },
        },
        chore: {
          select: {
            title: true,
            active: true,
          },
        },
      },
    });

    res.status(201).json(schedule);
  } catch (err) {
    next(err);
  }
});

schedulesRouter.patch("/schedules/:id", async (req, res, next) => {
  const { id } = req.params;
  const body: unknown = req.body;

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return res.status(400).json({
      error: "body must be a JSON object",
    });
  }

  const data = body as Record<string, unknown>;

  const changes: Partial<Record<(typeof weekdays)[number], boolean>> & {
    active?: boolean;
    userId?: string | null;
  } = {};

  for (const day of weekdays) {
    const value = data[day];

    if (value !== undefined) {
      if (typeof value !== "boolean") {
        return res.status(400).json({
          error: `${day} must be a boolean`,
        });
      }

      changes[day] = value;
    }
  }

  if (data.active !== undefined) {
    if (typeof data.active !== "boolean") {
      return res.status(400).json({
        error: "active must be a boolean",
      });
    }

    changes.active = data.active;
  }

  if (data.userId !== undefined) {
    const userId = data.userId;

    if (
      userId !== null &&
      (typeof userId !== "string" || userId.trim().length === 0)
    ) {
      return res.status(400).json({
        error: "userId must be a non-empty string or null",
      });
    }

    changes.userId = userId;
  }

  if (Object.keys(changes).length === 0) {
    return res.status(400).json({
      error: "at least one field must be provided",
    });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const schedule = await tx.choreSchedule.findUnique({
        where: { id },
      });

      if (schedule === null) {
        return {
          status: 404,
          data: { error: "schedule not found" },
        };
      }

      const proposed = { ...schedule, ...changes };

      if (!weekdays.some((day) => proposed[day])) {
        return {
          status: 400,
          data: { error: "at least one weekday must be selected" },
        };
      }

      if (typeof changes.userId === "string") {
        const user = await tx.user.findUnique({
          where: { id: changes.userId },
          select: { active: true },
        });

        if (user === null) {
          return {
            status: 404,
            data: { error: "user not found" },
          };
        }

        if (!user.active) {
          return {
            status: 400,
            data: { error: "user is inactive" },
          };
        }
      }

      const updated = await tx.choreSchedule.update({
        where: { id },
        data: changes,
        include: {
          user: {
            select: {
              name: true,
              active: true,
            },
          },
          chore: {
            select: {
              title: true,
              active: true,
            },
          },
        },
      });

      return { status: 200, data: updated };
    });

    res.status(result.status).json(result.data);
  } catch (err) {
    next(err);
  }
});
