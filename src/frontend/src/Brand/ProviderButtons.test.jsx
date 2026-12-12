import { render, screen } from "@testing-library/react";
import ProviderButtons from "./ProviderButtons";

test("every demo connector has a decorative provider mark and stays disabled", () => {
  render(<ProviderButtons />);
  for (const name of ["Google", "GitHub", "Microsoft"]) {
    const button = screen.getByRole("button", { name });
    expect(button).toBeDisabled();
    expect(button.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  }
});
test("only Google and Microsoft can start a TriSend sign-in when configured", () => {
  render(<ProviderButtons available />);
  expect(screen.getByRole("link", { name: "Google" })).toHaveAttribute("href", "/api/auth/start?provider=google");
  expect(screen.getByRole("link", { name: "Microsoft" })).toHaveAttribute("href", "/api/auth/start?provider=microsoft");
  expect(screen.getByRole("button", { name: "GitHub" })).toBeDisabled();
});
