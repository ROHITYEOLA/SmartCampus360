
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./auth/AuthContext";
import MainLayout from "./layouts/MainLayout";

import Dashboard from "./pages/Dashboard";
import Classrooms from "./pages/Classroom";
import Library from "./pages/Library";
import Parking from "./pages/Parking";
import Canteen from "./pages/Canteen";
import Resources from "./pages/Resource";
import Analytics from "./pages/Analytics";
import Alerts from "./pages/Alerts";
import Login from "./pages/Login";

function RequireAuth({ children }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  return isAuthenticated ? children : <Navigate to="/login" replace state={{ from: location }} />;
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<RequireAuth><MainLayout /></RequireAuth>}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/classrooms" element={<Classrooms />} />
        <Route path="/library" element={<Library />} />
        <Route path="/parking" element={<Parking />} />
        <Route path="/canteen" element={<Canteen />} />
        <Route path="/resources" element={<Resources />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/alerts" element={<Alerts />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
