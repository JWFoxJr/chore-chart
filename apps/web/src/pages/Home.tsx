import { useEffect, useState } from "react";

type ChoreSchedule = {
  id: string;
  choreId: string;
  userId: string | null;
  user: {
    name: string;
    active: boolean;
  } | null;
  sunday: boolean;
  monday: boolean;
  tuesday: boolean;
  wednesday: boolean;
  thursday: boolean;
  friday: boolean;
  saturday: boolean;
  active: boolean;
  chore: {
    title: string;
    active: boolean;
  };
};

type Completion = {
  userId: string;
  choreId: string;
  completedAt: string;
};

type OverdueItem = {
  userId: string;
  choreId: string;
  user: {
    name: string;
  };
  chore: {
    title: string;
  };
};

type OverdueReport = {
  date: string;
  timeZone: string;
  dayHasEnded: boolean;
  weekday: string;
  overdue: OverdueItem[];
};

const weekdays = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

function pad2(n: number) {
  return n < 10 ? `0${n}` : `${n}`;
}
function toYMD(d: Date) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function addDays(d: Date, days: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + days);
  return x;
}

export default function Home() {
  const [today, setToday] = useState(() => new Date());
  const [schedules, setSchedules] = useState<ChoreSchedule[] | null>(null);
  const [completions, setCompletions] = useState<Completion[] | null>(null);
  const [overdueReport, setOverdueReport] = useState<OverdueReport | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const todayKey = toYMD(today);
  const yesterdayKey = toYMD(addDays(today, -1));

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;

    async function loadReminders() {
      const now = new Date();
      const todayKey = toYMD(now);
      const yesterdayKey = toYMD(addDays(now, -1));

      setToday(now);

      try {
        const [scheduleRes, completionRes, overdueRes] = await Promise.all([
          fetch("http://localhost:8787/schedules"),
          fetch(`http://localhost:8787/completions?date=${todayKey}`),
          fetch(`http://localhost:8787/reports/overdue?date=${yesterdayKey}`),
        ]);

        if (!scheduleRes.ok || !completionRes.ok || !overdueRes.ok) {
          throw new Error("Could not load reminders");
        }

        const [scheduleData, completionData, overdueData] = (await Promise.all([
          scheduleRes.json(),
          completionRes.json(),
          overdueRes.json(),
        ])) as [ChoreSchedule[], Completion[], OverdueReport];

        if (cancelled) return;

        setError("");
        setSchedules(scheduleData);
        setCompletions(completionData);
        setOverdueReport(overdueData);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load reminders",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          timer = window.setTimeout(loadReminders, 15_000);
        }
      }
    }
    void loadReminders();

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  const weekday = weekdays[today.getDay()];
  const dueToday = new Map<string, ChoreSchedule>();

  if (weekday !== undefined && schedules && completions) {
    for (const schedule of schedules) {
      if (!schedule.active || !schedule.chore.active || !schedule[weekday]) {
        continue;
      }

      if (schedule.userId !== null && !schedule.user?.active) {
        continue;
      }

      const done = completions.some(
        (completion) =>
          completion.choreId === schedule.choreId &&
          (schedule.userId === null || completion.userId === schedule.userId) &&
          new Date(completion.completedAt) <= today,
      );

      if (done) continue;

      const key = JSON.stringify([schedule.choreId, schedule.userId]);

      dueToday.set(key, schedule);
    }
  }

  return (
    <div style={{ maxWidth: 900 }}>
      <h2 style={{ marginTop: 0 }}>Today's chores</h2>
      <p>{todayKey}</p>

      {loading && <p>Loading reminders...</p>}
      {error && <p role="alert">{error}</p>}

      {schedules && completions && overdueReport?.date === yesterdayKey && (
        <>
          {dueToday.size === 0 ? (
            <p>No chores left for today.</p>
          ) : (
            <ul>
              {Array.from(dueToday.entries()).map(([key, schedule]) => (
                <li key={key}>
                  <strong>{schedule.user?.name ?? "Unassigned"}</strong>
                  {": "}
                  {schedule.chore.title}
                </li>
              ))}
            </ul>
          )}

          {overdueReport.overdue.length > 0 && (
            <section
              style={{
                marginTop: 24,
                paddingLeft: 16,
                borderLeft: "4px solid #d97706",
              }}
            >
              <h2>Overdue from yesterday ({overdueReport.date})</h2>

              <ul>
                {overdueReport.overdue.map((item) => (
                  <li key={`${item.userId}:${item.choreId}`}>
                    <strong>{item.user.name}</strong>
                    {": "}
                    {item.chore.title}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
