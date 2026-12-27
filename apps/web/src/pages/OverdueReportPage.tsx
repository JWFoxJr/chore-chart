import { useState } from "react";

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

export default function OverdueReportPage() {
  const [date, setDate] = useState("");
  const [report, setReport] = useState<OverdueReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadReport() {
    if (!date || loading) return;

    setLoading(true);
    setReport(null);
    setError("");

    try {
      const params = new URLSearchParams({ date });

      const response = await fetch(
        "http://localhost:8787/reports/overdue?" + params.toString(),
      );

      if (!response.ok) {
        throw new Error("Could not load overdue report");
      }

      const data = (await response.json()) as OverdueReport;
      setReport(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load overdue report",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ marginTop: 16 }}>
      <h1>Overdue Chores</h1>
      <p>List of overdue chores</p>
      <label style={{ display: "grid", gap: 4 }}>
        Report date.
        <input
          type="date"
          name="date"
          value={date}
          disabled={loading}
          onChange={(event) => {
            setDate(event.currentTarget.value);
            setReport(null);
            setError("");
          }}
        />
      </label>
      <button type="button" disabled={!date || loading} onClick={loadReport}>
        {loading ? "Loading..." : "Load report"}
      </button>

      {error && <p role="alert">{error}</p>}

      {report && (
        <section>
          <h2>
            {report.date} ({report.timeZone})
          </h2>

          {!report.dayHasEnded ? (
            <p>This day has not ended yet.</p>
          ) : report.overdue.length === 0 ? (
            <p>No overdue chores for this date.</p>
          ) : (
            <table>
              <caption>Overdue chores: {report.overdue.length}</caption>
              <thead>
                <tr>
                  <th scope="col">Assigned to</th>
                  <th scope="col">Chore</th>
                </tr>
              </thead>
              <tbody>
                {report.overdue.map((item) => (
                  <tr key={`${item.userId}:${item.choreId}`}>
                    <td>{item.user.name}</td>
                    <td>{item.chore.title}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
    </div>
  );
}
