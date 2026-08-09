import "@testing-library/jest-dom/vitest";

// jsdom has no IntersectionObserver implementation; several landing
// components (useScrollReveal) construct one on mount.
class MockIntersectionObserver implements IntersectionObserver {
  readonly root: Element | Document | null = null;
  readonly rootMargin: string = "";
  readonly thresholds: ReadonlyArray<number> = [];
  constructor(
    _callback: IntersectionObserverCallback,
    _options?: IntersectionObserverInit,
  ) {}
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

window.IntersectionObserver = MockIntersectionObserver;
global.IntersectionObserver = MockIntersectionObserver;

// jsdom has no matchMedia implementation either. Several landing components
// gate pointer/motion-driven effects (hero spotlight, magnetic buttons, the
// founding grid's proximity glow, the WebGL light field) behind
// `window.matchMedia(...).matches` checks, so any test that renders them
// needs this to exist. Defaults every query to `matches: false` — the safe
// "assume touch, assume reduced motion isn't explicitly requested" baseline;
// individual tests can override `window.matchMedia` locally when a specific
// query result matters to what's being tested.
class MockMediaQueryList implements MediaQueryList {
  matches = false;
  media = "";
  onchange = null;
  addListener(): void {}
  removeListener(): void {}
  addEventListener(): void {}
  removeEventListener(): void {}
  dispatchEvent(): boolean {
    return false;
  }
}

window.matchMedia =
  window.matchMedia ??
  ((query: string) => {
    const mql = new MockMediaQueryList();
    mql.media = query;
    return mql;
  });
