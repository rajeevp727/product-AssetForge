import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ThemeProvider } from "../ThemeContext";
import DemoApp from "./DemoApp";
import { isDemoPreview } from "./demoMode";
import { DB_KEY, SESSION_KEY, normalizeBrand, readBrands } from "./demoStore";

const mount = (path = "/") => render(<MemoryRouter initialEntries={[path]}><ThemeProvider><DemoApp /></ThemeProvider></MemoryRouter>);
const enter = async (role = "seller") => {
  fireEvent.change(await screen.findByLabelText("Demo role"), { target: { value: role } });
  fireEvent.click(screen.getByRole("button", { name: "Enter demo" }));
  return screen.findByRole("heading", { name: "Brand workspace" });
};

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.matchMedia = jest.fn().mockReturnValue({ matches: false });
});

test("requires explicit build opt-in and a project-specific Vercel hostname", () => {
  expect(isDemoPreview("true", "product-asset-forge-a12abc-rajeevs-pvt-ltds-projects.vercel.app")).toBe(true);
  expect(isDemoPreview("true", "product-asset-forge-git-recovery-123-rajeevs-pvt-ltds-projects.vercel.app")).toBe(true);
  for (const host of ["assetforge.in", "www.assetforge.in", "product-asset-forge.vercel.app", "localhost", "product-asset-forge-test-rajeevs-pvt-ltds-projects.vercel.app.evil.test"]) {
    expect(isDemoPreview("true", host)).toBe(false);
  }
  expect(isDemoPreview("false", "product-asset-forge-a12abc-rajeevs-pvt-ltds-projects.vercel.app")).toBe(false);
});

test("rejects invalid brand data and falls back from damaged storage", () => {
  localStorage.setItem(DB_KEY, '{"bad":1}');
  expect(readBrands(localStorage)).toHaveLength(3);
  const fields = { name: "Sample", category: "Design", description: "Sample", users: "-3", revenue: "500" };
  expect(() => normalizeBrand(fields, [], "sample")).toThrow(/non-negative/);
  expect(() => normalizeBrand({ ...fields, name: " " }, [], "sample")).toThrow(/Enter a name/);
});

test("demo sign-in and theme persistence never read or overwrite the real token", async () => {
  localStorage.setItem("token", "unrelated-test-credential");
  const view = mount();
  expect(await screen.findByRole("heading", { name: "Welcome to AssetForge" })).toBeInTheDocument();
  expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();
  for (const name of ["Google", "GitHub", "Microsoft"]) expect(screen.getByRole("button", { name })).toBeDisabled();
  const entry = within(screen.getByRole("region", { name: "Welcome to AssetForge" }));
  const toggle = entry.getByRole("button", { name: "Switch to dark theme" });
  expect(toggle.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  expect(entry.getByText("AssetForge", { exact: true }).previousElementSibling).toHaveAttribute("src", expect.stringMatching(/assetforge-icon[.]svg$/));
  expect(screen.getAllByRole("button", { name: /Switch to (light|dark) theme/ })).toHaveLength(1);
  fireEvent.click(toggle);
  await enter();
  view.unmount();
  mount();
  expect(await screen.findByRole("heading", { name: "Brand workspace" })).toBeInTheDocument();
  expect(within(screen.getByRole("main")).getByText("AssetForge", { exact: true })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Switch to light theme" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Sign out of demo" }));
  expect(await screen.findByRole("heading", { name: "Welcome to AssetForge" })).toBeInTheDocument();
  expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  expect(localStorage.getItem("token")).toBe("unrelated-test-credential");
});

test("seller can create, edit, search, delete, and reset sample data", async () => {
  mount();
  await enter();
  fireEvent.change(screen.getByLabelText("Sort by"), { target: { value: "revenue" } });
  expect(within(screen.getAllByRole("row")[1]).getByRole("button", { name: "Orbit Notes" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Add brand", exact: true }));
  for (const [label, value] of Object.entries({
    "Brand name": "Sample Workshop", Category: "Design", Description: "Fictional samples", Users: "18", "Annual revenue (₹)": "250"
  })) fireEvent.change(screen.getByLabelText(label, { exact: true }), { target: { value } });
  fireEvent.click(screen.getByRole("button", { name: "Save brand" }));
  expect(screen.getByRole("status")).toHaveTextContent("Sample brand added");
  expect(readBrands(localStorage)).toHaveLength(4);
  fireEvent.click(screen.getByRole("button", { name: "Edit Sample Workshop" }));
  fireEvent.change(screen.getByLabelText("Brand name"), { target: { value: "Orbit Notes" } });
  fireEvent.click(screen.getByRole("button", { name: "Save brand" }));
  expect(screen.getByRole("alert")).toHaveTextContent("already exists");
  fireEvent.change(screen.getByLabelText("Brand name"), { target: { value: "Edited Workshop" } });
  fireEvent.click(screen.getByRole("button", { name: "Save brand" }));
  fireEvent.change(screen.getByLabelText("Search brands"), { target: { value: "edited" } });
  expect(screen.getByRole("button", { name: "Edited Workshop", exact: true })).toBeVisible();
  expect(screen.queryByRole("button", { name: "Orbit Notes", exact: true })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Delete Edited Workshop" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));
  expect(screen.getByText("No brands match your search.")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Reset sample data" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirm reset" }));
  expect(readBrands(localStorage)).toHaveLength(3);
});

test("buyer demo registration can browse but cannot write; inquiry is explicitly simulated", async () => {
  mount("/register");
  fireEvent.change(screen.getByLabelText("Demo role"), { target: { value: "buyer" } });
  fireEvent.click(screen.getByRole("button", { name: "Create demo workspace" }));
  expect(await screen.findByRole("heading", { name: "Brand workspace" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Add brand" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Delete Sparrow Studio" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Sparrow Studio" }));
  fireEvent.click(screen.getByRole("button", { name: "Simulate inquiry" }));
  expect(screen.getByRole("status")).toHaveTextContent("Nothing was sent.");
  expect(localStorage.getItem(DB_KEY)).toBeNull();
});


test("keeps the icon inside the demo registration card", () => {
  mount("/register");
  const card = within(screen.getByRole("region", { name: "Create a demo workspace" }));
  expect(card.getByRole("button", { name: "Switch to dark theme" }).querySelector("svg")).toBeInTheDocument();
  expect(screen.getAllByRole("button", { name: /Switch to (light|dark) theme/ })).toHaveLength(1);
});
