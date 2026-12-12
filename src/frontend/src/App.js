import { Routes, Route } from "react-router-dom";
import Dashboard from "./Pages/Dashboard/Dashboard";
import Auth from "./Pages/Auth/Auth";
import { ThemeToggle } from "./ThemeContext";
import PrivateRoute from "./Pages/Auth/PrivateRoute";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Auth />} />
      <Route path="/auth" element={<Auth />} />

      <Route
        path="/"
        element={
          <PrivateRoute>
            <div className="theme-toolbar"><ThemeToggle /></div>
            <Dashboard />
          </PrivateRoute>
        }
      />
    </Routes>
  );
}
