import { useEffect, useState } from "react";

type RedemptionHistoryItem = {
  id: string;
  userId: string;
  userName: string;
  rewardId: string;
  rewardTitle: string;
  pointsSpent: number;
  redeemedAt: string;
};

export default function RedemptionHistoryPage() {
  const [history, setHistory] = useState<RedemptionHistoryItem[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadHistory() {
      setLoading(true);
      setError("");
      setHistory(null);

      try {
        const response = await fetch("http://localhost:8787/redemptions");

        if (!response.ok) {
          const body: unknown = await response.json().catch(() => null);
          let message = "Redemption history request failed";

          if (
            typeof body === "object" &&
            body !== null &&
            "error" in body &&
            typeof body.error === "string"
          ) {
            message = body.error;
          }

          throw new Error(message);
        }

        const data = (await response.json()) as RedemptionHistoryItem[];

        if (!cancelled) {
          setHistory(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Request Failed");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadHistory();

    return () => {
      cancelled = true;
    };
  }, []);

  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const dateFormatter = new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
    hourCycle: "h23",
    timeZone,
  });

  return (
    <div>
      <h1>Redemption History</h1>
      <p>Past reward redemptions and the points spent.</p>
      {loading && <p>Loading redemption history...</p>}
      {error && <p role="alert">{error}</p>}
      {history !== null && <p>{history.length} redemptions loaded</p>}
      {history !== null &&
        (history.length === 0 ? (
          <p>No redemptions recorded yet.</p>
        ) : (
          <table style={{ marginTop: 16 }}>
            <caption>Times shown in {timeZone}</caption>
            <thead>
              <tr>
                <th scope="col">User</th>
                <th scope="col">Reward</th>
                <th scope="col">Cost</th>
                <th scope="col">Date</th>
              </tr>
            </thead>
            <tbody>
              {history.map((redemption) => (
                <tr key={redemption.id}>
                  <td>{redemption.userName}</td>
                  <td>{redemption.rewardTitle}</td>
                  <td>{redemption.pointsSpent}</td>
                  <td>
                    {dateFormatter.format(new Date(redemption.redeemedAt))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ))}
    </div>
  );
}
