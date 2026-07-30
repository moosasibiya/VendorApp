import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ConfirmedPage from "./page";

const replaceMock = vi.fn();
let searchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, push: vi.fn() }),
  useSearchParams: () => searchParams,
}));

beforeEach(() => {
  replaceMock.mockClear();
  searchParams = new URLSearchParams();
});

describe("ConfirmedPage", () => {
  it("redirects home and renders nothing when there is no verified signup data", () => {
    const { container } = render(<ConfirmedPage />);

    expect(replaceMock).toHaveBeenCalledWith("/");
    expect(container.textContent).toBe("");
  });

  it("shows the real 100-seat founding total, never a fabricated number", () => {
    searchParams = new URLSearchParams({
      code: "JODOE01",
      link: "https://vendr.studio/insider/JODOE01",
      name: "Jo",
      num: "5",
    });

    const { container } = render(<ConfirmedPage />);

    expect(replaceMock).not.toHaveBeenCalled();
    // Real founding position from the signup response, not the old "47" placeholder.
    expect(container.textContent).toContain("005");
    // Real founding-programme size (matches PrelaunchService.getStats()), not
    // the old hardcoded "500".
    expect(container.textContent).toContain("100");
    expect(container.textContent).not.toContain("500");
  });

  it("falls back to position 1 rather than a fake default when num is missing", () => {
    searchParams = new URLSearchParams({
      code: "JODOE01",
      link: "https://vendr.studio/insider/JODOE01",
      name: "Jo",
    });

    const { container } = render(<ConfirmedPage />);

    expect(replaceMock).not.toHaveBeenCalled();
    expect(container.textContent).toContain("001");
    expect(container.textContent).not.toContain("047");
  });
});
