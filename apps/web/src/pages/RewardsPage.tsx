import { useEffect, useState } from "react";

type Reward = {
  id: string;
  title: string;
  costPoints: number;
  active: boolean;
};
export default function RewardsPage() {
  const [rewards, setRewards] = useState<Reward[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadRewards() {
      setLoading(true);
      setError("");
      setRewards(null);

      try {
        const response = await fetch("http://localhost:8787/rewards");

        if (!response.ok) {
          const body: unknown = await response.json().catch(() => null);
          let message = "Rewards request failed";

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

        const data = (await response.json()) as Reward[];

        if (!cancelled) {
          setRewards(data);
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

    loadRewards();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const [title, setTitle] = useState("");
  const [costPoints, setCostPoints] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  function startEditing(reward: Reward) {
    setEditingId(reward.id);
    setTitle(reward.title);
    setCostPoints(String(reward.costPoints));
    setSaveError("");
    setSaveMessage("");
  }

  function cancelEditing() {
    setEditingId(null);
    setTitle("");
    setCostPoints("");
    setSaveError("");
    setSaveMessage("");
  }

  async function saveReward() {
    if (saving || loading || rewards === null) {
      return;
    }

    setSaving(true);
    setSaveError("");
    setSaveMessage("");

    try {
      const url =
        editingId === null
          ? "http://localhost:8787/rewards"
          : `http://localhost:8787/rewards/${encodeURIComponent(editingId)}`;

      const response = await fetch(url, {
        method: editingId === null ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          costPoints: Number(costPoints),
        }),
      });

      if (!response.ok) {
        const body: unknown = await response.json().catch(() => null);
        let message = "Could not save reward";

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

      setTitle("");
      setCostPoints("");
      setSaveMessage(
        editingId === null ? "Reward created." : "Reward updated.",
      );
      setEditingId(null);
      setReloadKey((previous) => previous + 1);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Could not save reward",
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleReward(reward: Reward) {
    if (saving || loading || rewards === null) {
      return;
    }

    setSaving(true);
    setSaveError("");
    setSaveMessage("");

    try {
      const response = await fetch(
        `http://localhost:8787/rewards/${encodeURIComponent(reward.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            active: !reward.active,
          }),
        },
      );

      if (!response.ok) {
        const body: unknown = await response.json().catch(() => null);
        let message = "Could not update reward";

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

      setSaveMessage(
        reward.active ? "Reward deactivated." : "Reward activated.",
      );
      setReloadKey((previous) => previous + 1);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Could not update reward",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <h1>Rewards</h1>
      <p>Create and manage household rewards.</p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void saveReward();
        }}
        style={{ marginBottom: 16 }}
      >
        <h2>{editingId === null ? "Add reward" : "Edit reward"}</h2>

        <label>
          Title{" "}
          <input
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
            disabled={saving}
          />
        </label>

        <label>
          Cost in points{" "}
          <input
            type="number"
            min="1"
            max="2147483647"
            step="1"
            value={costPoints}
            onChange={(event) => setCostPoints(event.target.value)}
            required
            disabled={saving}
          />
        </label>

        <button type="submit" disabled={saving || loading || rewards === null}>
          {saving
            ? "Saving..."
            : editingId === null
              ? "Create reward"
              : "Save changes"}
        </button>

        {editingId !== null && (
          <button type="button" disabled={saving} onClick={cancelEditing}>
            Cancel
          </button>
        )}
      </form>

      {saveError && <p role="alert">{saveError}</p>}
      {saveMessage && <p role="status">{saveMessage}</p>}

      {loading && <p>Loading rewards...</p>}
      {error && <p role="alert">{error}</p>}
      {rewards !== null &&
        (rewards.length === 0 ? (
          <p>No rewards have been created yet.</p>
        ) : (
          <table style={{ marginTop: 16 }}>
            <thead>
              <tr>
                <th scope="col">Reward</th>
                <th scope="col">Cost</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rewards.map((reward) => (
                <tr key={reward.id}>
                  <td>{reward.title}</td>
                  <td>{reward.costPoints} points</td>
                  <td>{reward.active ? "Active" : "Inactive"}</td>
                  <td>
                    <button
                      type="button"
                      disabled={saving || loading}
                      onClick={() => startEditing(reward)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      disabled={saving || loading}
                      onClick={() => {
                        void toggleReward(reward);
                      }}
                    >
                      {reward.active ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ))}
    </div>
  );
}
