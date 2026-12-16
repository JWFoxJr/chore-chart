import { useEffect, useState } from "react";

type RedemptionUser = {
  id: string;
  name: string;
  active: boolean;
};

type RedemptionReward = {
  id: string;
  title: string;
  costPoints: number;
  active: boolean;
};

export default function RedeemRewardsPage() {
  const [users, setUsers] = useState<RedemptionUser[] | null>(null);
  const [rewards, setRewards] = useState<RedemptionReward[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [userId, setUserId] = useState("");
  const [rewardId, setRewardId] = useState("");
  const [redeeming, setRedeeming] = useState(false);
  const [redeemError, setRedeemError] = useState("");
  const [redeemMessage, setRedeemMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadChoices() {
      setLoading(true);
      setError("");
      setUsers(null);
      setRewards(null);

      try {
        const [usersResponse, rewardsResponse] = await Promise.all([
          fetch("http://localhost:8787/users"),
          fetch("http://localhost:8787/rewards"),
        ]);

        for (const response of [usersResponse, rewardsResponse]) {
          if (!response.ok) {
            const body: unknown = await response.json().catch(() => null);
            let message = "Could not load redemption choices";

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
        }

        const usersData = (await usersResponse.json()) as RedemptionUser[];
        const rewardsData =
          (await rewardsResponse.json()) as RedemptionReward[];

        if (!cancelled) {
          setUsers(usersData.filter((user) => user.active));
          setRewards(rewardsData.filter((reward) => reward.active));
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load choices",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadChoices();

    return () => {
      cancelled = true;
    };
  }, []);

  const selectedUser = users?.find((user) => user.id === userId);
  const selectedReward = rewards?.find((reward) => reward.id === rewardId);

  async function redeemReward() {
    if (redeeming || loading || !selectedUser || !selectedReward) {
      return;
    }

    const confirmed = window.confirm(
      `Redeem "${selectedReward.title}" for ${selectedUser.name} at cost of ${selectedReward.costPoints} points?`,
    );

    if (!confirmed) {
      return;
    }

    setRedeeming(true);
    setRedeemError("");
    setRedeemMessage("");

    try {
      const response = await fetch("http://localhost:8787/redemptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: selectedUser.id,
          rewardId: selectedReward.id,
        }),
      });

      if (!response.ok) {
        const body: unknown = await response.json().catch(() => null);
        let message = "Could not redeem reward";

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

      const redemption = (await response.json()) as {
        id: string;
        pointsSpent: number;
      };

      setRedeemMessage(
        `${selectedUser.name} redeemed ${selectedReward.title} for ${redemption.pointsSpent} points. Redemption ID: ${redemption.id}.`,
      );
      setUserId("");
      setRewardId("");
    } catch (err) {
      setRedeemError(
        err instanceof Error ? err.message : "Could not redeem reward",
      );
    } finally {
      setRedeeming(false);
    }
  }

  return (
    <div>
      <h1>Redeem Rewards</h1>
      <p>Choose a household member and a reward to redeem.</p>
      {loading && <p>Loading choices...</p>}
      {error && <p role="alert">{error}</p>}
      {users !== null && rewards !== null && (
        <p>
          {users.length} active users and {rewards.length} active rewards loaded
        </p>
      )}
      {users !== null && rewards !== null && (
        <div>
          <label>
            Household member{" "}
            <select
              value={userId}
              onChange={(event) => setUserId(event.target.value)}
              disabled={redeeming || users.length === 0}
            >
              <option value="">Choose a member</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Reward{" "}
            <select
              value={rewardId}
              onChange={(event) => setRewardId(event.target.value)}
              disabled={redeeming || rewards.length === 0}
            >
              <option value="">Choose a reward</option>
              {rewards.map((reward) => (
                <option key={reward.id} value={reward.id}>
                  {reward.title} - {reward.costPoints} points
                </option>
              ))}
            </select>
          </label>

          {selectedUser && selectedReward && (
            <p>
              Redeem {selectedReward.title} for {selectedUser.name} at a cost of{" "}
              {selectedReward.costPoints} points.
            </p>
          )}

          <button
            type="button"
            disabled={redeeming || loading || !selectedUser || !selectedReward}
            onClick={() => {
              void redeemReward();
            }}
          >
            {redeeming ? "Redeeming..." : "Redeem reward"}
          </button>

          {redeemError && <p role="alert">{redeemError}</p>}
          {redeemMessage && <p role="status">{redeemMessage}</p>}

          {users.length === 0 && <p>No active household members available</p>}
          {rewards.length === 0 && <p>No active rewards available</p>}
        </div>
      )}
    </div>
  );
}
