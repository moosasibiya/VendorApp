import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ConfirmedPage from "./page";

// The confirmed page is a static, parameter-free acknowledgement — no
// router/searchParams mocking needed at all (that's the point: the old
// contract required a `?code=` query string to render anything and
// redirected home without it; the new one needs nothing and is safe for
// anyone to land on directly).
describe("ConfirmedPage", () => {
  it("renders a generic confirmation with no query parameters and no redirect", () => {
    render(<ConfirmedPage />);

    expect(screen.getByText(/on the list/i)).toBeInTheDocument();
    expect(
      screen.getByText(/check your email/i),
    ).toBeInTheDocument();
  });

  it("never renders a fabricated position, referral code, or invite link", () => {
    const { container } = render(<ConfirmedPage />);

    // The old contract showed "#042 of 100 founding seats" and a referral
    // code/invite-link card sourced entirely from the URL query string.
    // None of that data exists in the new generic API response, so none of
    // it should appear here.
    expect(container.textContent).not.toMatch(/#\d{3}/);
    expect(screen.queryByText(/your founding position/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/your referral details/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/your code/i)).not.toBeInTheDocument();
    // No copy affordance for a code/link — because there's no code/link data
    // on this page to copy (it arrives by email, not in the URL).
    expect(screen.queryByRole("button", { name: /copy/i })).not.toBeInTheDocument();
  });

  it("never reveals duplicate or existing-member status", () => {
    render(<ConfirmedPage />);

    expect(screen.queryByText(/already/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/duplicate/i)).not.toBeInTheDocument();
  });

  it("links back home and to the signup section", () => {
    render(<ConfirmedPage />);

    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: /sign up/i })).toHaveAttribute("href", "/#join");
  });
});
