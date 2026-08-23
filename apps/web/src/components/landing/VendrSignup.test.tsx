import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, type InsiderSignupResult } from "@/lib/api";
import { VendrSignup } from "./VendrSignup";

const pushMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

const createInsiderSignupMock = vi.fn();
vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api");
  return {
    ...actual,
    createInsiderSignup: (...args: unknown[]) => createInsiderSignupMock(...args),
  };
});

let signupEnabled = true;
vi.mock("@/lib/feature-flags", () => ({
  isSignupEnabled: () => signupEnabled,
}));

function mockSignupResult(overrides: Partial<InsiderSignupResult> = {}): InsiderSignupResult {
  return {
    success: true,
    message: "Check your email for your Insider details.",
    ...overrides,
  };
}

async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/first name/i), "Jo");
  await user.type(screen.getByLabelText(/last name/i), "Doe");
  await user.type(screen.getByLabelText(/email address/i), "jo@example.com");
  await user.type(screen.getByLabelText(/phone/i), "+27820000000");
  await user.click(screen.getByRole("button", { name: /i am joining as/i }));
  await user.click(screen.getByRole("option", { name: /client/i }));
}

describe("VendrSignup", () => {
  beforeEach(() => {
    pushMock.mockClear();
    createInsiderSignupMock.mockReset();
    signupEnabled = true;
    window.localStorage.clear();
  });

  it("keeps the submit button disabled until every required field is valid", async () => {
    const user = userEvent.setup();
    render(<VendrSignup />);
    const button = screen.getByRole("button", { name: /join early access/i });
    expect(button).toBeDisabled();

    await user.type(screen.getByLabelText(/first name/i), "Jo");
    await user.type(screen.getByLabelText(/last name/i), "Doe");
    await user.type(screen.getByLabelText(/email address/i), "jo@example.com");
    await user.type(screen.getByLabelText(/phone/i), "+27820000000");
    // Role not chosen yet.
    expect(button).toBeDisabled();

    await user.click(screen.getByRole("button", { name: /i am joining as/i }));
    await user.click(screen.getByRole("option", { name: /client/i }));

    expect(button).toBeEnabled();
  });

  it("rejects a one-character first name", async () => {
    const user = userEvent.setup();
    render(<VendrSignup />);

    await fillValidForm(user);
    await user.clear(screen.getByLabelText(/first name/i));
    await user.type(screen.getByLabelText(/first name/i), "J");

    expect(screen.getByRole("button", { name: /join early access/i })).toBeDisabled();
  });

  it("rejects a malformed email address", async () => {
    const user = userEvent.setup();
    render(<VendrSignup />);

    await fillValidForm(user);
    await user.clear(screen.getByLabelText(/email address/i));
    await user.type(screen.getByLabelText(/email address/i), "not-an-email");

    expect(screen.getByRole("button", { name: /join early access/i })).toBeDisabled();
  });

  it("shows a validation error via role=alert when the phone number is malformed on blur", async () => {
    const user = userEvent.setup();
    render(<VendrSignup />);

    await user.type(screen.getByLabelText(/phone/i), "abc");
    await user.tab();

    expect(screen.getByRole("alert")).toHaveTextContent(
      /enter a valid number with country code/i,
    );
  });

  it("clears the phone error once a valid number is entered and re-blurred", async () => {
    const user = userEvent.setup();
    render(<VendrSignup />);

    const phoneInput = screen.getByLabelText(/phone/i);
    await user.type(phoneInput, "abc");
    await user.tab();
    expect(screen.getByRole("alert")).toBeInTheDocument();

    await user.click(phoneInput);
    await user.clear(phoneInput);
    await user.type(phoneInput, "+27820000000");
    await user.tab();

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("opens and closes the role listbox with the keyboard", async () => {
    const user = userEvent.setup();
    render(<VendrSignup />);

    const trigger = screen.getByRole("button", { name: /i am joining as/i });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    trigger.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("listbox")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("selects a role option via the keyboard (Space)", async () => {
    const user = userEvent.setup();
    render(<VendrSignup />);

    const trigger = screen.getByRole("button", { name: /i am joining as/i });
    trigger.focus();
    await user.keyboard(" ");
    expect(screen.getByRole("listbox")).toBeInTheDocument();

    screen.getByRole("option", { name: /^Creative/ }).focus();
    await user.keyboard(" ");

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /i am joining as/i }),
    ).toHaveTextContent(/^Creative/);
  });

  it("moves focus between options with the arrow keys and wraps at the ends", async () => {
    const user = userEvent.setup();
    render(<VendrSignup />);

    const trigger = screen.getByRole("button", { name: /i am joining as/i });
    trigger.focus();
    await user.keyboard("{Enter}");

    await waitFor(() => expect(screen.getByRole("option", { name: /^Client/ })).toHaveFocus());
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("option", { name: /^Creative/ })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("option", { name: /^Client/ })).toHaveFocus();
  });

  it("returns focus to the trigger when the listbox is dismissed with Escape", async () => {
    const user = userEvent.setup();
    render(<VendrSignup />);

    const trigger = screen.getByRole("button", { name: /i am joining as/i });
    trigger.focus();
    await user.keyboard("{Enter}");
    await waitFor(() => expect(screen.getByRole("option", { name: /^Client/ })).toHaveFocus());

    await user.keyboard("{Escape}");
    expect(trigger).toHaveFocus();
  });

  it("submits the trimmed, normalized payload — with no duplicate/PII fields — and redirects to a bare /confirmed", async () => {
    const user = userEvent.setup();
    createInsiderSignupMock.mockResolvedValue(mockSignupResult());
    render(<VendrSignup />);

    await user.type(screen.getByLabelText(/first name/i), "  Jo  ");
    await user.type(screen.getByLabelText(/last name/i), "  Doe  ");
    await user.type(screen.getByLabelText(/email address/i), "  Jo@Example.com  ");
    await user.type(screen.getByLabelText(/phone/i), "+27820000000");
    await user.click(screen.getByRole("button", { name: /i am joining as/i }));
    await user.click(screen.getByRole("option", { name: /client/i }));

    await user.click(screen.getByRole("button", { name: /join early access/i }));

    await waitFor(() => expect(createInsiderSignupMock).toHaveBeenCalledTimes(1));
    expect(createInsiderSignupMock).toHaveBeenCalledWith({
      firstName: "Jo",
      lastName: "Doe",
      email: "jo@example.com",
      phoneNumber: "+27820000000",
      userType: "CLIENT",
      marketingConsent: false,
    });

    // No PII or programme state in the URL — the confirmed page is static.
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/confirmed"));
  });

  it("never reveals duplicate/existing-member status — the success path is identical either way", async () => {
    const user = userEvent.setup();
    createInsiderSignupMock.mockResolvedValue(mockSignupResult());
    render(<VendrSignup />);

    await fillValidForm(user);
    await user.click(screen.getByRole("button", { name: /join early access/i }));

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/confirmed"));
    expect(screen.queryByText(/already/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/duplicate/i)).not.toBeInTheDocument();
  });

  it("shows a friendly, actionable message and re-enables the button on a rate-limit failure", async () => {
    const user = userEvent.setup();
    createInsiderSignupMock.mockRejectedValue(new ApiError(429, "Too many requests"));
    render(<VendrSignup />);

    await fillValidForm(user);
    const button = screen.getByRole("button", { name: /join early access/i });
    await user.click(button);

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(/too fast/i),
    );
    expect(button).toBeEnabled();
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("shows a friendly, non-leaky message when the API is unreachable", async () => {
    const user = userEvent.setup();
    createInsiderSignupMock.mockRejectedValue(new ApiError(0, "network down"));
    render(<VendrSignup />);

    await fillValidForm(user);
    await user.click(screen.getByRole("button", { name: /join early access/i }));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(/couldn't reach vendr/i),
    );
  });

  it("shows a friendly session-expired message on a CSRF failure, without leaking internals", async () => {
    const user = userEvent.setup();
    createInsiderSignupMock.mockRejectedValue(new ApiError(403, "Forbidden"));
    render(<VendrSignup />);

    await fillValidForm(user);
    await user.click(screen.getByRole("button", { name: /join early access/i }));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(/session timed out/i),
    );
    expect(screen.queryByText(/forbidden/i)).not.toBeInTheDocument();
  });

  it("shows a submitting state while the request is in flight", async () => {
    const user = userEvent.setup();
    let resolveSignup!: (value: InsiderSignupResult) => void;
    createInsiderSignupMock.mockReturnValue(
      new Promise<InsiderSignupResult>((resolve) => {
        resolveSignup = resolve;
      }),
    );
    render(<VendrSignup />);

    await fillValidForm(user);
    await user.click(screen.getByRole("button", { name: /join early access/i }));

    expect(
      await screen.findByRole("button", { name: /submitting/i }),
    ).toBeDisabled();

    resolveSignup(mockSignupResult());
    await waitFor(() => expect(pushMock).toHaveBeenCalled());
  });

  it("announces the submitting status for assistive tech via aria-live", async () => {
    const user = userEvent.setup();
    let resolveSignup!: (value: InsiderSignupResult) => void;
    createInsiderSignupMock.mockReturnValue(
      new Promise<InsiderSignupResult>((resolve) => {
        resolveSignup = resolve;
      }),
    );
    const { container } = render(<VendrSignup />);
    const liveRegion = container.querySelector(".v-sr-only[aria-live]");
    expect(liveRegion).toHaveTextContent("");

    await fillValidForm(user);
    await user.click(screen.getByRole("button", { name: /join early access/i }));

    expect(await screen.findByText(/submitting your details/i)).toBe(liveRegion);

    resolveSignup(mockSignupResult());
    await waitFor(() => expect(pushMock).toHaveBeenCalled());
  });

  it("shows an illuminated marker next to a field once it holds a valid value, not before", async () => {
    const user = userEvent.setup();
    render(<VendrSignup />);

    const firstNameLabel = screen.getByText("First name", { exact: false }).closest("label");
    expect(firstNameLabel?.querySelector(".v-field-check")).not.toBeInTheDocument();

    await user.type(screen.getByLabelText(/first name/i), "Jo");

    expect(firstNameLabel?.querySelector(".v-field-check")).toBeInTheDocument();
  });

  it("renders the marketing-consent checkbox unchecked by default, genuinely optional", async () => {
    render(<VendrSignup />);

    const checkbox = screen.getByLabelText(/send me occasional vendr updates/i);
    expect(checkbox).not.toBeChecked();
  });

  it("sends marketingConsent=true only when the checkbox is explicitly checked", async () => {
    const user = userEvent.setup();
    createInsiderSignupMock.mockResolvedValue(mockSignupResult());
    render(<VendrSignup />);

    await fillValidForm(user);
    await user.click(screen.getByLabelText(/send me occasional vendr updates/i));
    await user.click(screen.getByRole("button", { name: /join early access/i }));

    await waitFor(() => expect(createInsiderSignupMock).toHaveBeenCalledTimes(1));
    expect(createInsiderSignupMock).toHaveBeenCalledWith(
      expect.objectContaining({ marketingConsent: true }),
    );
  });

  it("shows operational-contact-only purpose text near the phone field, not a marketing claim", () => {
    render(<VendrSignup />);

    expect(
      screen.getByText(/used for booking and verification contact only/i),
    ).toBeInTheDocument();
  });

  it("replaces the form with a paused notice when the signup launch gate is disabled — no fields, no fake success", () => {
    signupEnabled = false;
    render(<VendrSignup />);

    expect(screen.queryByLabelText(/first name/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /join early access/i })).not.toBeInTheDocument();
    expect(screen.getByText(/reopening shortly/i)).toBeInTheDocument();
  });
});
