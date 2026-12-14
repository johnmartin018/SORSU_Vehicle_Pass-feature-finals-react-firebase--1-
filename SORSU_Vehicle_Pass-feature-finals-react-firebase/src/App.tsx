import { Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { LoginPage, RegisterPage } from "./pages/AuthPages";
import { DashboardPage } from "./pages/DashboardPage";
import { VehiclesPage } from "./pages/VehiclesPage";
import { ApplicationsPage } from "./pages/ApplicationsPage";
import { PermitsPage } from "./pages/PermitsPage";
import { ScannerPage } from "./pages/ScannerPage";
import { AccessLogsPage } from "./pages/AccessLogsPage";
import { UsersPage } from "./pages/UsersPage";
import { ReportsPage } from "./pages/ReportsPage";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<ProtectedRoute roles={["admin"]} />}><Route element={<Layout />}>
        <Route path="/admin/dashboard" element={<DashboardPage />} />
        <Route path="/admin/users" element={<UsersPage />} />
        <Route path="/admin/vehicles" element={<VehiclesPage />} />
        <Route path="/admin/applications" element={<ApplicationsPage />} />
        <Route path="/admin/permits" element={<PermitsPage />} />
        <Route path="/admin/access-logs" element={<AccessLogsPage />} />
        <Route path="/admin/reports" element={<ReportsPage />} />
      </Route></Route>
      <Route element={<ProtectedRoute roles={["applicant"]} />}><Route element={<Layout />}>
        <Route path="/applicant/dashboard" element={<DashboardPage />} />
        <Route path="/applicant/vehicles" element={<VehiclesPage />} />
        <Route path="/applicant/applications" element={<ApplicationsPage />} />
        <Route path="/applicant/permits" element={<PermitsPage />} />
        <Route path="/applicant/access-history" element={<AccessLogsPage />} />
      </Route></Route>
      <Route element={<ProtectedRoute roles={["security"]} />}><Route element={<Layout />}>
        <Route path="/security/dashboard" element={<DashboardPage />} />
        <Route path="/security/scanner" element={<ScannerPage />} />
        <Route path="/security/access-logs" element={<AccessLogsPage />} />
      </Route></Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
