import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./AuthContext";
import PrivateRoute from "./PrivateRoute";

jest.mock("../../api/axios", () => ({
  __esModule: true,
  default: { defaults: { headers: { common: {} } } },
}));

function Dashboard() {
  const { logout } = useAuth();
  return <button onClick={() => logout()}>Log out</button>;
}

function renderRoutes() {
  render(
    <MemoryRouter initialEntries={["/"]}>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
          <Route path="/login" element={<h1>Sign in</h1>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

beforeEach(() => window.localStorage.clear());

test("redirects an anonymous dashboard visitor to the canonical login route", async () => {
  renderRoutes();
  expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Log out" })).not.toBeInTheDocument();
});

test("logout returns to canonical login and clears the local session", async () => {
  window.localStorage.setItem("token", "test-access-token");
  window.localStorage.setItem("refreshToken", "test-refresh-token");
  renderRoutes();
  fireEvent.click(await screen.findByRole("button", { name: "Log out" }));
  expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
  expect(window.localStorage.getItem("token")).toBeNull();
  expect(window.localStorage.getItem("refreshToken")).toBeNull();
});
