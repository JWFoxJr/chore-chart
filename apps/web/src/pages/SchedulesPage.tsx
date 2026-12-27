import { useEffect, useState } from "react";

type ChoreOption = {
  id: string;
  title: string;
};

type UserOption = {
  id: string;
  name: string;
  active: boolean;
};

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

const weekdays = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

type Weekday = (typeof weekdays)[number];

function formatDays(schedule: ChoreSchedule) {
  return weekdays
    .filter((day) => schedule[day])
    .map((day) => day.charAt(0).toUpperCase() + day.slice(1, 3))
    .join(", ");
}

export default function SchedulesPage() {
  const [schedules, setSchedules] = useState<ChoreSchedule[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedDays, setSelectedDays] = useState<Weekday[]>([]);
  const [chores, setChores] = useState<ChoreOption[] | null>(null);
  const [choreId, setChoreId] = useState("");
  const [choresError, setChoresError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [users, setUsers] = useState<UserOption[] | null>(null);
  const [userId, setUserId] = useState("");
  const [usersError, setUsersError] = useState("");

  const originalUserId =
    schedules?.find((s) => s.id === editingId)?.userId ?? "";

  useEffect(() => {
    let cancelled = false;

    async function loadUsers() {
      try {
        const response = await fetch("http://localhost:8787/users");

        if (!response.ok) {
          throw new Error("Could not load users");
        }

        const data = (await response.json()) as UserOption[];

        if (!cancelled) {
          setUsers(data);
        }
      } catch {
        if (!cancelled) {
          setUsersError("Could not load users");
        }
      }
    }

    void loadUsers();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadChores() {
      try {
        const response = await fetch(
          "http://localhost:8787/chores?active=true",
        );

        if (!response.ok) {
          throw new Error("Could not load active chores");
        }

        const data = (await response.json()) as ChoreOption[];

        if (!cancelled) {
          setChores(data);
        }
      } catch (err) {
        if (!cancelled) {
          setChoresError(
            err instanceof Error ? err.message : "Could not load active chores",
          );
        }
      }
    }

    loadChores();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadSchedules() {
      setLoading(true);
      setError("");
      setSchedules(null);

      try {
        const response = await fetch("http://localhost:8787/schedules");

        if (!response.ok) {
          const body: unknown = await response.json().catch(() => null);
          let message = "Schedules request failed";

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

        const data = (await response.json()) as ChoreSchedule[];

        if (!cancelled) {
          setSchedules(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Request failed");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadSchedules();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function startEditing(schedule: ChoreSchedule) {
    setEditingId(schedule.id);
    setChoreId(schedule.choreId);
    setUserId(schedule.userId ?? "");
    setSelectedDays(weekdays.filter((day) => schedule[day]));
    setSaveError("");
    setSaveMessage("");
  }

  function cancelEditing() {
    setEditingId(null);
    setChoreId("");
    setUserId("");
    setSelectedDays([]);
    setSaveError("");
    setSaveMessage("");
  }

  async function saveSchedule() {
    if (saving || !choreId || selectedDays.length === 0) {
      return;
    }

    setSaving(true);
    setSaveError("");
    setSaveMessage("");

    try {
      const days = Object.fromEntries(
        weekdays.map((day) => [day, selectedDays.includes(day)]),
      );

      const creating = editingId === null;

      const url = creating
        ? "http://localhost:8787/schedules"
        : `http://localhost:8787/schedules/${encodeURIComponent(editingId)}`;

      const response = await fetch(url, {
        method: creating ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(creating ? { choreId } : {}),
          ...days,
          userId: userId === originalUserId ? undefined : userId || null,
        }),
      });

      if (!response.ok) {
        const body: unknown = await response.json().catch(() => null);
        let message = "Could not save schedule";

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

      setChoreId("");
      setUserId("");
      setSelectedDays([]);
      setEditingId(null);
      setSaveMessage(creating ? "Schedule created." : "Schedule updated.");
      setReloadKey((previous) => previous + 1);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Could not save schedule",
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleSchedule(schedule: ChoreSchedule) {
    if (saving || loading || schedules === null) {
      return;
    }

    setSaving(true);
    setSaveError("");
    setSaveMessage("");

    try {
      const response = await fetch(
        `http://localhost:8787/schedules/${encodeURIComponent(schedule.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            active: !schedule.active,
          }),
        },
      );

      if (!response.ok) {
        const body: unknown = await response.json().catch(() => null);
        let message = "Could not update schedule";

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
        schedule.active ? "Schedule deactivated." : "Schedule activated.",
      );
      setReloadKey((previous) => previous + 1);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Could not update schedule",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <h1>Chore Schedules</h1>
      <p>Manage which days chores are expected to be completed.</p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void saveSchedule();
        }}
      >
        {choresError ? (
          <p role="alert">{choresError}</p>
        ) : chores === null ? (
          <p>Loading chores...</p>
        ) : chores.length === 0 ? (
          <p>No active chores available.</p>
        ) : (
          <label>
            Chore:{" "}
            <select
              disabled={saving || editingId !== null}
              value={choreId}
              onChange={(event) => setChoreId(event.target.value)}
            >
              <option value="">Select a chore</option>
              {chores.map((chore) => (
                <option key={chore.id} value={chore.id}>
                  {chore.title}
                </option>
              ))}
            </select>
          </label>
        )}
        {usersError ? (
          <p role="alert">{usersError}</p>
        ) : users === null ? (
          <p>Loading users...</p>
        ) : (
          <label>
            Assigned to:{" "}
            <select
              value={userId}
              disabled={saving}
              onChange={(event) => setUserId(event.target.value)}
            >
              <option value="">Unassigned</option>
              {users
                .filter((user) => user.active || user.id === userId)
                .map((user) => (
                  <option key={user.id} value={user.id} disabled={!user.active}>
                    {user.name}
                    {!user.active && " (inactive)"}
                  </option>
                ))}
            </select>
          </label>
        )}
        <fieldset disabled={saving}>
          <legend>Days of the week</legend>
          {weekdays.map((day) => (
            <label key={day}>
              <input
                type="checkbox"
                checked={selectedDays.includes(day)}
                onChange={(event) => {
                  const checked = event.target.checked;

                  setSelectedDays((previous) =>
                    checked
                      ? [...previous, day]
                      : previous.filter((item) => item !== day),
                  );
                }}
              />
              {day.charAt(0).toUpperCase() + day.slice(1)}
            </label>
          ))}
        </fieldset>
        <button
          type="submit"
          disabled={saving || !choreId || selectedDays.length === 0}
        >
          {saving
            ? "Saving..."
            : editingId === null
              ? "Create schedule"
              : "Save changes"}
        </button>

        {editingId !== null && (
          <button type="button" disabled={saving} onClick={cancelEditing}>
            Cancel
          </button>
        )}
        {saveError && <p role="alert">{saveError}</p>}
        {saveMessage && <p role="status">{saveMessage}</p>}
      </form>
      {loading && <p>Loading schedules...</p>}
      {error && <p role="alert">{error}</p>}
      {schedules !== null && <p>{schedules.length} schedules loaded</p>}
      {schedules !== null &&
        (schedules.length === 0 ? (
          <p>No schedules found.</p>
        ) : (
          <table style={{ marginTop: 16 }}>
            <thead>
              <tr>
                <th scope="col">Chore</th>
                <th scope="col">Assigned to</th>
                <th scope="col">Days</th>
                <th scope="col">Schedule status</th>
                <th scope="col">Chore status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {schedules.map((schedule) => (
                <tr key={schedule.id}>
                  <td>{schedule.chore.title}</td>
                  <td>{schedule.user?.name ?? "Unassigned"}</td>
                  <td>{formatDays(schedule)}</td>
                  <td>{schedule.active ? "Active" : "Inactive"}</td>
                  <td>{schedule.chore.active ? "Active" : "Inactive"}</td>
                  <td>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => startEditing(schedule)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void toggleSchedule(schedule)}
                    >
                      {schedule.active ? "Deactivate" : "Activate"}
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
