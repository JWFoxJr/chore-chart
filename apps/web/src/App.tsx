import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "./Layout";
import Home from "./pages/Home";
import CalendarMonthView from "./pages/CalendarMonthView";
import PointsReportPage from "./pages/PointsReportPage";
import WeeklyTrendsPage from "./pages/WeeklyTrendsPage";
import MissingChoresPage from "./pages/MissingChoresPage";
import StreaksPage from "./pages/StreaksPage.tsx";
import RewardsPage from "./pages/RewardsPage.tsx";
import PointsBalancePage from "./pages/PointsBalancePage.tsx";
import RedeemRewardsPage from "./pages/RedeemRewardsPage.tsx";
import RedemptionHistoryPage from "./pages/RedemptionHistoryPage.tsx";
import SchedulesPage from "./pages/SchedulesPage.tsx";
import OverdueReportPage from "./pages/OverdueReportPage.tsx";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/calendar" element={<CalendarMonthView />} />
          <Route path="/reports/points" element={<PointsReportPage />} />
          <Route path="/reports/trends" element={<WeeklyTrendsPage />} />
          <Route
            path="/reports/missing-chores"
            element={<MissingChoresPage />}
          />
          <Route path="/reports/streaks" element={<StreaksPage />} />
          <Route path="/rewards" element={<RewardsPage />} />
          <Route path="/reports/balance" element={<PointsBalancePage />} />
          <Route path="/redeem" element={<RedeemRewardsPage />} />
          <Route path="/redemptions" element={<RedemptionHistoryPage />} />
          <Route path="/schedules" element={<SchedulesPage />} />
          <Route path="/reports/overdue" element={<OverdueReportPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
