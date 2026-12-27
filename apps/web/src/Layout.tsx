import { NavLink, Outlet } from "react-router-dom";

const linkStyle = ({ isActive }: { isActive: boolean }) => ({
  display: "block",
  padding: "10px 12px",
  borderRadius: 10,
  textDecoration: "none",
  color: "inherit",
  background: isActive ? "rgba(255,255,255,0.10)" : "transparent",
});

export default function Layout() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        gridTemplateRows: "56px 1fr",
      }}
    >
      {/* Header */}
      <header
        style={{
          display: "flex",
          alignItems: "center",
          padding: "0 16px",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        <div style={{ fontWeight: 800, letterSpacing: 0.3 }}>Chores Chart</div>
        <div style={{ marginLeft: "auto", opacity: 0.75, fontSize: 13 }}>
          Calendar & Visibility
        </div>
      </header>

      {/* Body */}
      <div style={{ display: "grid", gridTemplateColumns: "220px 1fr" }}>
        <aside
          style={{
            borderRight: "1px solid rgba(255,255,255,0.08)",
            padding: 12,
          }}
        >
          <nav style={{ display: "grid", gap: 8 }}>
            <NavLink to="/" style={linkStyle} end>
              Home
            </NavLink>
            <NavLink to="/calendar" style={linkStyle}>
              Calendar
            </NavLink>
            <NavLink to="/reports/points" style={linkStyle}>
              Points Report
            </NavLink>
            <NavLink to="/reports/trends" style={linkStyle}>
              Weekly Trends
            </NavLink>
            <NavLink to="/reports/missing-chores" style={linkStyle}>
              Missing Chores
            </NavLink>
            <NavLink to="/reports/streaks" style={linkStyle}>
              Streaks
            </NavLink>
            <NavLink to="/rewards" style={linkStyle}>
              Rewards
            </NavLink>
            <NavLink to="/reports/balance" style={linkStyle}>
              Points balance
            </NavLink>
            <NavLink to="/redeem" style={linkStyle}>
              Redeem Rewards
            </NavLink>
            <NavLink to="/redemptions" style={linkStyle}>
              Redemption History
            </NavLink>
            <NavLink to="/schedules" style={linkStyle}>
              Chore Schedules
            </NavLink>
            <NavLink to="/reports/overdue" style={linkStyle}>
              Overdue Chores
            </NavLink>
          </nav>
        </aside>

        <main style={{ padding: 16 }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
