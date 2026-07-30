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
// grid's "has this scrolled into view" gate would never open and the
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

function claimedNodeCount(container: HTMLElement) {
  return container.querySelectorAll(".v-fnode.claimed").length;
}

describe("VendrFounding", () => {
  it("shows a non-zero, honest loading state before the stats request resolves", () => {
    fetchInsiderStatsMock.mockReturnValue(new Promise(() => {})); // never resolves
    render(<VendrFounding />);

    // Must never show a fake count while loading.
    expect(screen.getByText("—")).toBeInTheDocument();
    expect(screen.queryByText(/live count unavailable/i)).not.toBeInTheDocument();
  });

  it("shows a restrained unavailable message on failure, not a fake number", async () => {
    fetchInsiderStatsMock.mockRejectedValue(new Error("network down"));
    render(<VendrFounding />);

    expect(await screen.findByRole("status")).toHaveTextContent(/live count unavailable/i);
    expect(screen.queryByText("37")).not.toBeInTheDocument();
  });

  it("renders 0 claimed positions honestly", async () => {
    fetchInsiderStatsMock.mockResolvedValue({ insiderCount: 0, total: 100 });
    const { container } = render(<VendrFounding />);

    await waitFor(() => expect(screen.getByText("0")).toBeInTheDocument());
    expect(claimedNodeCount(container)).toBe(0);
    expect(container.querySelectorAll(".v-fnode")).toHaveLength(100);
  });

  it("renders a partial claimed count", async () => {
    fetchInsiderStatsMock.mockResolvedValue({ insiderCount: 42, total: 100 });
    const { container } = render(<VendrFounding />);

    await waitFor(() => expect(screen.getByText("42")).toBeInTheDocument());
    expect(claimedNodeCount(container)).toBe(42);
  });

  it("renders exactly 100 claimed positions at the cap", async () => {
    fetchInsiderStatsMock.mockResolvedValue({ insiderCount: 100, total: 100 });
    const { container } = render(<VendrFounding />);

    await waitFor(() => expect(screen.getByText("100")).toBeInTheDocument());
    expect(claimedNodeCount(container)).toBe(100);
    expect(container.querySelectorAll(".v-fnode")).toHaveLength(100);
  });

  it("clamps a real count above 100 to all 100 positions claimed, and never shows a number bigger than the visual", async () => {
    fetchInsiderStatsMock.mockResolvedValue({ insiderCount: 137, total: 100 });
    const { container } = render(<VendrFounding />);

    await waitFor(() => expect(screen.getByText("100")).toBeInTheDocument());
    expect(screen.queryByText("137")).not.toBeInTheDocument();
    expect(claimedNodeCount(container)).toBe(100);
    expect(container.querySelectorAll(".v-fnode")).toHaveLength(100);
  });

  it("re-fetches and updates the count when a signup succeeds elsewhere on the page", async () => {
    fetchInsiderStatsMock.mockResolvedValueOnce({ insiderCount: 10, total: 100 });
    const { container } = render(<VendrFounding />);
    await waitFor(() => expect(screen.getByText("10")).toBeInTheDocument());

    fetchInsiderStatsMock.mockResolvedValueOnce({ insiderCount: 11, total: 100 });
    window.dispatchEvent(new CustomEvent("vendr:insider-signup"));

    await waitFor(() => expect(screen.getByText("11")).toBeInTheDocument());
    expect(claimedNodeCount(container)).toBe(11);
  });
});
