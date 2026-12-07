import { useState, useEffect } from "react";
import { createTheme, ThemeProvider } from "@mui/material";
import { BrowserRouter as Router, Route, Routes, Navigate } from "react-router-dom"; // Navigate, useLocation
import { SnackbarProvider } from 'notistack';
import Navigations from "./components/Navigations";
import LoginPage from "./pages/login";
import Dashboard from "./pages/dashboard";
import UserManagement from "./pages/userManagement";
import LocationManagement from "./pages/locationManagement";
import AddTeam from "./pages/teams";
// import AddTeam from "./pages/teams_sky";
import CounterPage from "./pages/counter";
import AssignedPage from "./pages/submitController";
import AssignedChecker from "./pages/assigned-checkers";
import CounterHome from "./pages/counterHome";
import CheckerHome from "./pages/checkerHome";
import ItemsPage from "./pages/items";
import { AuthProvider } from './context/AuthContext';
// import CountReviewPage from "./pages/counterReviewPage_SKY";
import CountReviewPage from "./pages/counterReviewPage";
import CheckReviewPage from "./pages/checkerReviewPage_improved";
import Checker from './pages/checker';
import CheckerLogs from './pages/checkerLogs';
import ReconciliationRecords from './pages/reconciliationRecords';
import ReconciliationPage from './pages/reconciliation';
import ReconciliationCounterPage from './pages/reconciliation_counter';
import ReconciliationCheckerPage from './pages/reconciliation_checker';
import AdjustmentPage from './pages/adjustment';
import AdjustmentMarkedItemsPage from './pages/adjustmentMarkedItems';
import AdjustmentRecordsPage from './pages/adjustmentRecords';
import AdjustmentRecordDetailPage from './pages/adjustmentRecordDetail';
import NewAdjustmentRecordsPage from './pages/newAdjustmentRecords';
import NewAdjustmentRecordDetailPage from './pages/newAdjustmentRecordDetail';
import StockAvailable from './pages/stockAvailable';
// import Checker from './pages/checker_sku';
// import CheckerHomeSky from "./pages/checkerHome_sky";
import ReconciliationReport from "./pages/reconciliationReport";
import ReconciliationReportView from "./pages/reconciliationReportView";
// import ReconciliationReportByAllView from "./pages/reconciliationReportByAllView";
import ReservationReportView from "./pages/reservationReportView";
import ReservationReport from "./pages/reservationReport";
import AdjustmentReport from "./pages/adjustmentReport";
import AdjustmentReportView from "./pages/adjustmentReportView";
import ProfilePage from "./pages/profile";
import RoleGuard from "./components/RoleGuard";
import { getAppBasePath } from "./config/appPath";
import { getDefaultRouteForRole } from "./config/roleUtils";

// Define Theme
const theme = createTheme({
  palette: {
    primary: { main: "#0C2C48" },
    secondary: { main: "#fff" },
    text: {
      primary: "rgba(60, 72, 88, 1)",
      secondary: "rgba(132, 146, 166, 1)",
      disabled: "rgba(60, 72, 88, 0.38)",
    },
  },
});

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(!!localStorage.getItem("token"));

  const baseURL = getAppBasePath();

  // Handle Login Success
  useEffect(() => {
    const token = localStorage.getItem("token");
    setIsAuthenticated(!!token);
  }, []);

  const handleLogin = () => {
    setIsAuthenticated(true);
  };

  // Get user role for role-based routing
  const getUserRole = () => {
    return localStorage.getItem('Selected Role') || '';
  };

  // Get default route based on user role
  const getDefaultRoute = () => {
    return getDefaultRouteForRole(getUserRole());
  };

  return (
    <SnackbarProvider 
      maxSnack={3} 
      anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      autoHideDuration={3000}
    >
      <AuthProvider>
        <ThemeProvider theme={theme}>
          <Router basename={baseURL}>
            {isAuthenticated ? (
              // If authenticated, show the navigation
              <Navigations>
                <Routes>
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/users" element={<UserManagement />} />
                  <Route path="/locations" element={<LocationManagement />} />
                  <Route path="/items" element={<ItemsPage />} />
                  <Route path="/counter" element={<CounterHome />} />
                  <Route path="/checker" element={<CheckerHome />} />
                  <Route path="/counter-count/:location_id/:section_id/:team_id/:user_id" element={<CounterPage />} />
                  <Route path="/checker-count/:location_id/:section_id/:team_id/:user_id" element={<Checker />} />
                  <Route path="/checker-logs" element={<CheckerLogs />} />
                  <Route path="/count-review/:location_id" element={<CountReviewPage />} />
                  <Route path="/check-review/:location_id" element={<CheckReviewPage />} />
                  <Route path="/reconciliation/counter/:location_id" element={<ReconciliationCounterPage />} />
                  <Route path="/reconciliation/checker/:location_id" element={<ReconciliationCheckerPage />} />
                  <Route path="/reconciliation/:location_id" element={<ReconciliationPage />} />
                  <Route path="/reconciliation-records/:locationId" element={<ReconciliationRecords />} />
                  <Route path="/adjustment" element={<AdjustmentPage />} />
                  <Route path="/adjustment/marked/:location_id" element={<AdjustmentMarkedItemsPage />} />
                  <Route
                    path="/adjustment-records"
                    element={
                      <RoleGuard allowedRoles={['Gatekeeper']}>
                        <AdjustmentRecordsPage />
                      </RoleGuard>
                    }
                  />
                  <Route
                    path="/adjustment-records/:aprvl_id"
                    element={
                      <RoleGuard allowedRoles={['Gatekeeper']}>
                        <AdjustmentRecordDetailPage />
                      </RoleGuard>
                    }
                  />
                  <Route
                    path="/new-adjustment-records"
                    element={
                      <RoleGuard allowedRoles={['Gatekeeper']}>
                        <NewAdjustmentRecordsPage />
                      </RoleGuard>
                    }
                  />
                  <Route
                    path="/new-adjustment-records/:aprvl_id"
                    element={
                      <RoleGuard allowedRoles={['Gatekeeper']}>
                        <NewAdjustmentRecordDetailPage />
                      </RoleGuard>
                    }
                  />
                  <Route path="/stock-available" element={<StockAvailable />} />
                  {/* <Route path="/checker/12" element={<CheckerPage />} /> */}
                  <Route path="/assigned-counters" element={<AssignedPage />} />
                  <Route path="/assigned-checkers" element={<AssignedChecker />} />
                  <Route path="/teams" element={<AddTeam />} />
                  {/* If user tries to access login while authenticated, redirect based on role */}
                  <Route path="/login" element={<Navigate to={getDefaultRoute()} />} />
                  {/* route for reconciliation report */}
                  <Route path="/reports/reconciliation" element={<ReconciliationReport />} />
                  {/* report page - Form & Size */}
                  <Route path="/reports/reconciliation/view" element={<ReconciliationReportView />} />
                  {/* report page - By All Fields (hidden) */}
                  {/* <Route path="/reports/reconciliation/viewbyall" element={<ReconciliationReportByAllView />} /> */}
                  {/* report page - Reservation Report (embedded inside reconciliation page) */}
                  <Route path="/reports/reconciliation/reservationview" element={<ReservationReportView />} />
                  {/* Standalone Reservation Report (accessible from sidebar submenu) */}
                  <Route path="/reports/reservation" element={<ReservationReport />} />
                  <Route path="/reports/reservation/view" element={<ReservationReportView />} />
                  {/* Standalone Adjustment Report (accessible from sidebar submenu) */}
                  <Route path="/reports/adjustment" element={<AdjustmentReport />} />
                  <Route path="/reports/adjustment/view" element={<AdjustmentReportView />} />
                  {/* Redirect to role-appropriate page for any other routes */}

                  <Route path="*" element={<Navigate to={getDefaultRoute()} />} />
                </Routes>
              </Navigations>
            ) : (
              // If not authenticated, show login page
              <Routes>
                <Route path="/login" element={<LoginPage onLogin={handleLogin} />} />
                {/* Redirect to login page if not authenticated */}
                <Route path="*" element={<Navigate to="/login" />} />
              </Routes>
            )}
          </Router>
        </ThemeProvider>
      </AuthProvider>
    </SnackbarProvider>
  );
}

export default App;
