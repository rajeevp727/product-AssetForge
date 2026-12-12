import { Routes, Route } from "react-router-dom";
import Dashboard from "./Pages/Dashboard/Dashboard";
import Auth from "./Pages/Auth/Auth";
import { ThemeToggle } from "./ThemeContext";
import PrivateRoute from "./Pages/Auth/PrivateRoute";

export default function App() {
  return (
    <>
      <div className="theme-toolbar"><ThemeToggle /></div>
      <Routes>
        <Route path="/login" element={<Auth />} />
        <Route path="/auth" element={<Auth />} />

        <Route
          path="/"
          element={
            <PrivateRoute>
              <Dashboard />
            </PrivateRoute>
          }
        />
      </Routes>
    </>
  );
}
