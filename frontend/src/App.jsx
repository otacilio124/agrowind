import { Navigate, Route, Routes } from "react-router-dom";

import Layout from "./components/Layout";
import PrivateRoute from "./components/PrivateRoute";
import AlertsPage from "./pages/Alerts";
import LoginPage from "./pages/Login";
import OperationsPage from "./pages/Operations";
import PlotDashboardPage from "./pages/PlotDashboard";
import PropertiesPage from "./pages/Properties";
import PropertyDetailPage from "./pages/PropertyDetail";
import RegisterPage from "./pages/Register";
import ReportsPage from "./pages/Reports";
import SettingsPage from "./pages/Settings";
import WeatherMapPage from "./pages/WeatherMap";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/registro" element={<RegisterPage />} />

      <Route element={<PrivateRoute />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Navigate to="/propriedades" replace />} />
          <Route path="/propriedades" element={<PropertiesPage />} />
          <Route path="/propriedades/:propertyId" element={<PropertyDetailPage />} />
          <Route path="/talhoes/:plotId" element={<PlotDashboardPage />} />
          <Route path="/mapa-clima" element={<WeatherMapPage />} />
          <Route path="/alertas" element={<AlertsPage />} />
          <Route path="/operacoes" element={<OperationsPage />} />
          <Route path="/relatorios" element={<ReportsPage />} />
          <Route path="/configuracoes" element={<SettingsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
