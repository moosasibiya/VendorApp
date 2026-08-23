import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { VendrFounding } from "./VendrFounding";

const fetchInsiderStatsMock = vi.fn();
vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api");
  return {
    ...actual,
    fetchInsiderStats: (...args: unknown[]) => fetchInsiderStatsMock(...args),
  };
});

// The shared jsdom mock (vitest.setup.ts) never fires its callback, so the
// runway bar's "has this scrolled into view" gate would never open and the
// count-up effect would never run. Override it here to fire immediately —
// this file wants to assert on the settled DOM state, not viewport timing.
class ImmediateIntersectionObserver implements IntersectionObserver {
  readonly root: Element | Document | null = null;
  readonly rootMargin: string = "";
  readonly thresholds: ReadonlyArray<number> = [];
  constructor(private callback: IntersectionObserverCallback) {}
  observe(target: Element): void {
    this.callback(
      [
        {
          isIntersecting: true,
          intersectionRatio: 1,
          target,
          boundingClientRect: target.getBoundingClientRect(),
          intersectionRect: target.getBoundingClientRect(),
          rootBounds: null,
          time: 0,
        } as IntersectionObserverEntry,
      ],
      this,
    );
  }
  unobserve(): void {}
  disconnect(): void {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

beforeEach(() => {
  fetchInsiderStatsMock.mockReset();
  window.IntersectionObserver = ImmediateIntersectionObserver as unknown as typeof IntersectionObserver;
  // Reduced motion: the count-up takes the instant path (no rAF loop to
  // await in a test), and this doubles as the reduced-motion rendering
  // check — the real, final count must still appear immediately.
  window.matchMedia = ((query: string) => ({
    matches: query.includes("prefers-reduced-motion"),
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
});

function progressbar(container: HTMLElement) {
  return container.querySelector('[role="progressbar"]') as HTMLElement;
}

describe("VendrFounding", () => {
  it("shows a non-zero, honest loading state before the stats request resolves", () => {
    fetchInsiderStatsMock.mockReturnValue(new Promise(() => {})); // never resolves
    const { container } = render(<VendrFounding />);

    // Must never show a fake count while loading.
    expect(screen.getByText("—")).toBeInTheDocument();
    expect(screen.queryByText(/live count unavailable/i)).not.toBeInTheDocument();
    expect(screen.getByText(/checking live availability/i)).toBeInTheDocument();

    const bar = progressbar(container);
    expect(bar).toHaveClass("v-runway-loading");
    expect(bar).not.toHaveAttribute("aria-valuenow");
  });

  it("shows a restrained unavailable message on failure, not a fake number", async () => {
    fetchInsiderStatsMock.mockRejectedValue(new Error("network down"));
    const { container } = render(<VendrFounding />);

    expect(await screen.findByText(/live count unavailable/i)).toBeInTheDocument();
    expect(screen.queryByText("37")).not.toBeInTheDocument();

    const bar = progressbar(container);
    expect(bar).toHaveClass("v-runway-error");
    expect(bar).not.toHaveAttribute("aria-valuenow");
  });

  it("renders 0 claimed positions honestly", async () => {
    fetchInsiderStatsMock.mockResolvedValue({ insiderCount: 0, total: 100, foundingCount: 0 });
    const { container } = render(<VendrFounding />);

    await waitFor(() => expect(screen.getByText("0")).toBeInTheDocument());
    expect(screen.getByText(/0 of 100 founding positions claimed/i)).toBeInTheDocument();
    expect(screen.getByText(/100 positions remaining/i)).toBeInTheDocument();

    const bar = progressbar(container);
    expect(bar).toHaveAttribute("aria-valuenow", "0");
    expect(bar).toHaveAttribute("aria-valuemin", "0");
    expect(bar).toHaveAttribute("aria-valuemax", "100");
  });

  it("renders a partial claimed count", async () => {
    fetchInsiderStatsMock.mockResolvedValue({ insiderCount: 42, total: 100, foundingCount: 42 });
    const { container } = render(<VendrFounding />);

    await waitFor(() => expect(screen.getByText("42")).toBeInTheDocument());
    expect(screen.getByText(/42 of 100 founding positions claimed/i)).toBeInTheDocument();
    expect(screen.getByText(/58 positions remaining/i)).toBeInTheDocument();
    expect(progressbar(container)).toHaveAttribute("aria-valuenow", "42");
  });

  it("renders exactly 100 claimed positions at the cap", async () => {
    fetchInsiderStatsMock.mockResolvedValue({ insiderCount: 100, total: 100, foundingCount: 100 });
    const { container } = render(<VendrFounding />);

    await waitFor(() => expect(screen.getByText("100")).toBeInTheDocument());
    expect(screen.getByText(/0 positions remaining/i)).toBeInTheDocument();
    expect(progressbar(container)).toHaveAttribute("aria-valuenow", "100");
  });

  it("clamps a real count above 100 to all 100 positions claimed, and never shows a number bigger than the visual", async () => {
    fetchInsiderStatsMock.mockResolvedValue({ insiderCount: 200, total: 100, foundingCount: 137 });
    const { container } = render(<VendrFounding />);

    await waitFor(() => expect(screen.getByText("100")).toBeInTheDocument());
    expect(screen.queryByText("137")).not.toBeInTheDocument();
    expect(screen.getByText(/100 of 100 founding positions claimed/i)).toBeInTheDocument();
    expect(progressbar(container)).toHaveAttribute("aria-valuenow", "100");
  });

  it("re-fetches and updates the count when a signup succeeds elsewhere on the page", async () => {
    fetchInsiderStatsMock.mockResolvedValueOnce({ insiderCount: 10, total: 100, foundingCount: 10 });
    const { container } = render(<VendrFounding />);
    await waitFor(() => expect(screen.getByText("10")).toBeInTheDocument());

    fetchInsiderStatsMock.mockResolvedValueOnce({ insiderCount: 11, total: 100, foundingCount: 11 });
    window.dispatchEvent(new CustomEvent("vendr:insider-signup"));

    await waitFor(() => expect(screen.getByText("11")).toBeInTheDocument());
    expect(progressbar(container)).toHaveAttribute("aria-valuenow", "11");
  });

  it("uses foundingCount, not the total waitlist insiderCount, for the founding display", async () => {
    // A large client-heavy waitlist (insiderCount) must not inflate the
    // founding (creative-only) readout — they are independent numbers.
    fetchInsiderStatsMock.mockResolvedValue({ insiderCount: 999, total: 100, foundingCount: 5 });
    const { container } = render(<VendrFounding />);

    await waitFor(() => expect(screen.getByText("5")).toBeInTheDocument());
    expect(screen.queryByText("999")).not.toBeInTheDocument();
    expect(screen.getByText(/5 of 100 founding positions claimed/i)).toBeInTheDocument();
    expect(progressbar(container)).toHaveAttribute("aria-valuenow", "5");
  });
});
