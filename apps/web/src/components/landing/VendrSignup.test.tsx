import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, type InsiderSignupResponse } from "@/lib/api";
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

function mockSignupResponse(
  overrides: Partial<InsiderSignupResponse> = {},
): InsiderSignupResponse {
  return {
    id: "insider-1",
    firstName: "Jo",
    lastName: "Doe",
    email: "jo@example.com",
    phoneNumber: "+27820000000",
    userType: "CLIENT",
    referralCode: "JODOE01",
    inviteLink: "https://vendr.studio/join?ref=JODOE01",
    referredBy: null,
    insiderStatus: "PENDING",
    instagramFollowed: false,
    tiktokFollowed: false,
    referralCount: 0,
    foundingPosition: 47,
    createdAt: "2026-07-14T12:00:00.000Z",
    verifiedAt: null,
    duplicate: false,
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

  it("submits the trimmed, normalized payload and redirects to /confirmed on success", async () => {
    const user = userEvent.setup();
    createInsiderSignupMock.mockResolvedValue(mockSignupResponse());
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
    });

    await waitFor(() =>
      expect(pushMock).toHaveBeenCalledWith(
        expect.stringMatching(/^\/confirmed\?/),
      ),
    );
    const redirectUrl = pushMock.mock.calls[0][0] as string;
    const params = new URLSearchParams(redirectUrl.split("?")[1]);
    expect(params.get("code")).toBe("JODOE01");
    expect(params.get("num")).toBe("47");
    expect(params.get("role")).toBe("CLIENT");
  });

  it("shows the API error via role=alert and re-enables the button on failure", async () => {
    const user = userEvent.setup();
    createInsiderSignupMock.mockRejectedValue(
      new ApiError(409, "This email is already on the insider list"),
    );
    render(<VendrSignup />);

    await fillValidForm(user);
    const button = screen.getByRole("button", { name: /join early access/i });
    await user.click(button);

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        /already on the insider list/i,
      ),
    );
    expect(button).toBeEnabled();
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("shows a submitting state while the request is in flight", async () => {
    const user = userEvent.setup();
    let resolveSignup!: (value: InsiderSignupResponse) => void;
    createInsiderSignupMock.mockReturnValue(
      new Promise<InsiderSignupResponse>((resolve) => {
        resolveSignup = resolve;
      }),
    );
    render(<VendrSignup />);

    await fillValidForm(user);
    await user.click(screen.getByRole("button", { name: /join early access/i }));

    expect(
      await screen.findByRole("button", { name: /submitting/i }),
    ).toBeDisabled();

    resolveSignup(mockSignupResponse());
    await waitFor(() => expect(pushMock).toHaveBeenCalled());
  });

  it("announces the submitting status for assistive tech via aria-live", async () => {
    const user = userEvent.setup();
    let resolveSignup!: (value: InsiderSignupResponse) => void;
    createInsiderSignupMock.mockReturnValue(
      new Promise<InsiderSignupResponse>((resolve) => {
        resolveSignup = resolve;
      }),
    );
    const { container } = render(<VendrSignup />);
    const liveRegion = container.querySelector(".v-sr-only[aria-live]");
    expect(liveRegion).toHaveTextContent("");

    await fillValidForm(user);
    await user.click(screen.getByRole("button", { name: /join early access/i }));

    expect(await screen.findByText(/submitting your details/i)).toBe(liveRegion);

    resolveSignup(mockSignupResponse());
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
});
