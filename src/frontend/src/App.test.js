import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "./App";
import { ThemeProvider } from "./ThemeContext";

jest.mock("./Pages/Auth/Auth", () => {
  const { ThemeToggle } = jest.requireActual("./ThemeContext");
  return {
    __esModule: true,
    default: () => <><h1>Sign in to AssetForge</h1><ThemeToggle iconOnly /></>,
  };
});
jest.mock("./Pages/Dashboard/Dashboard", () => ({
  __esModule: true,
  default: () => <h1>Brands dashboard</h1>,
}));
jest.mock("./Pages/Auth/PrivateRoute", () => ({
  __esModule: true,
  default: ({ children }) => children,
}));

function show(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ThemeProvider><App /></ThemeProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  window.localStorage.clear();
  window.matchMedia = jest.fn().mockReturnValue({ matches: false });
});

test("keeps both the live login route and legacy auth route available", () => {
  const view = show("/login");
  expect(screen.getByRole("heading", { name: "Sign in to AssetForge" })).toBeInTheDocument();
  view.unmount();
  show("/auth");
  expect(screen.getByRole("heading", { name: "Sign in to AssetForge" })).toBeInTheDocument();
});

test("uses system preference and persists an explicit selection across routes and reloads", () => {
  window.matchMedia.mockReturnValue({ matches: true });
  const view = show("/login");
  const root = document.documentElement;
  expect(root).toHaveClass("dark");
  expect(root).toHaveAttribute("data-theme", "dark");
  fireEvent.click(screen.getByRole("button", { name: "Switch to light theme" }));
  expect(root).toHaveClass("light");
  expect(root).not.toHaveClass("dark");
  expect(root).toHaveAttribute("data-theme", "light");
  expect(window.localStorage.getItem("theme")).toBe("light");
  view.unmount();
  show("/");
  expect(screen.getByRole("heading", { name: "Brands dashboard" })).toBeInTheDocument();
  expect(document.documentElement).toHaveAttribute("data-theme", "light");
  expect(screen.getByRole("button", { name: "Switch to dark theme" })).toBeInTheDocument();
});

test("ignores an invalid saved theme", () => {
  window.localStorage.setItem("theme", "unknown");
  show("/login");
  expect(document.documentElement).toHaveAttribute("data-theme", "light");
});
