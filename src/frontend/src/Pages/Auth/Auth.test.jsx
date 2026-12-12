import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Auth from "./Auth";
import { AuthProvider, useAuth } from "./AuthContext";
import api from "../../api/axios";


jest.mock("../../api/axios", () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), defaults: { headers: { common: {} } } },
}));

function LogoutHarness() {
  const { logout } = useAuth();
  return <button onClick={() => logout(false)}>Log out</button>;
}

function renderAuth() {
  return render(<MemoryRouter><AuthProvider><Auth /></AuthProvider></MemoryRouter>);
}

function typeCredentials() {
  fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "user@example.com" } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: "test-value" } });
}

beforeEach(() => {
  window.localStorage.clear();
  api.get.mockReset().mockResolvedValue({ data: [] });
  api.post.mockReset();
});

test("opens a labelled sign-in form without demo credentials or fake provider links", async () => {
  renderAuth();
  expect(screen.getByLabelText("Email address")).toHaveValue("");
  expect(screen.getByLabelText("Password")).toHaveValue("");
  expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
  for (const name of ["Google", "GitHub", "Microsoft"]) {
    expect(screen.getByRole("button", { name })).toBeDisabled();
  }
  await waitFor(() => expect(api.get).toHaveBeenCalledTimes(1));
});

test("allows password visibility and handles a rejected sign-in without creating a session", async () => {
  api.post.mockRejectedValue({ response: { status: 401, data: "Invalid credentials." } });
  renderAuth();
  typeCredentials();
  fireEvent.click(screen.getByRole("button", { name: "Show password" }));
  expect(screen.getByLabelText("Password")).toHaveAttribute("type", "text");
  fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
  expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  expect(await screen.findByRole("alert")).toBeInTheDocument();
  expect(window.localStorage.getItem("token")).toBeNull();
});

test("switches to registration, then returns to sign-in after success", async () => {
  api.post.mockResolvedValue({ data: "User registered successfully." });
  renderAuth();
  fireEvent.click(screen.getByRole("button", { name: "Sign up" }));
  expect(screen.getByLabelText("Requested role")).toBeInTheDocument();
  expect(screen.getByLabelText("Password")).toHaveAttribute("autocomplete", "new-password");
  typeCredentials();
  fireEvent.click(screen.getByRole("button", { name: "Create account" }));
  expect(await screen.findByRole("status")).toHaveTextContent("Account created");
  expect(screen.getByRole("heading", { name: /Welcome back/ })).toBeInTheDocument();
  expect(screen.getByLabelText("Password")).toHaveValue("");
});

test("logout removes session tokens without clearing the theme preference", () => {
  window.localStorage.setItem("token", "stub-token");
  window.localStorage.setItem("refreshToken", "stub-refresh");
  window.localStorage.setItem("theme", "dark");
  render(<MemoryRouter><AuthProvider><LogoutHarness /></AuthProvider></MemoryRouter>);
  fireEvent.click(screen.getByRole("button", { name: "Log out" }));
  expect(window.localStorage.getItem("token")).toBeNull();
  expect(window.localStorage.getItem("refreshToken")).toBeNull();
  expect(window.localStorage.getItem("theme")).toBe("dark");
});
