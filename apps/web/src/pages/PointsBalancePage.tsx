import { useEffect, useState } from "react";

type UserBalance = {
  userId: string;
  name: string;
  availablePoints: number;
};

export default function PointsBalancePage() {
  const [balances, setBalances] = useState<UserBalance[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadBalances() {
      setLoading(true);
      setError("");
      setBalances(null);

      try {
        const response = await fetch("http://localhost:8787/reports/balance");

        if (!response.ok) {
          const body: unknown = await response.json().catch(() => null);
          let message = "Balance request failed";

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

        const data = (await response.json()) as UserBalance[];

        if (!cancelled) {
          setBalances(data);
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

    loadBalances();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div>
      <h1>Points Balance</h1>
      <p>Available points for each household member.</p>
      {loading && <p>Loading balances...</p>}
      {error && <p role="alert">{error}</p>}
      {balances !== null && <p>{balances.length} users loaded</p>}
      {balances !== null &&
        (balances.length === 0 ? (
          <p>No users found.</p>
        ) : (
          <table style={{ marginTop: 16 }}>
            <thead>
              <tr>
                <th scope="col">User</th>
                <th scope="col">Points available</th>
              </tr>
            </thead>
            <tbody>
              {balances.map((balance) => (
                <tr key={balance.userId}>
                  <td>{balance.name}</td>
                  <td>{balance.availablePoints}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ))}
    </div>
  );
}
