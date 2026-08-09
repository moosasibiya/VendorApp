import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { VendrSectionIndicator } from "./VendrSectionIndicator";
import { setRunwaySnapshot } from "./runwayStore";

describe("VendrSectionIndicator", () => {
  it("renders one link per section with semantic anchors", () => {
    render(<VendrSectionIndicator />);
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(4);
    expect(links.map((l) => l.getAttribute("href"))).toEqual([
      "#top",
      "#promise",
      "#founding",
      "#join",
    ]);
  });

  it("marks only the active section with aria-current, and updates when the shared store changes", () => {
    act(() => setRunwaySnapshot({ activeIndex: 0, scrolled: false }));
    render(<VendrSectionIndicator />);

    const links = screen.getAllByRole("link");
    expect(links[0]).toHaveAttribute("aria-current", "true");
    expect(links[1]).not.toHaveAttribute("aria-current");

    act(() => setRunwaySnapshot({ activeIndex: 2, scrolled: true }));

    expect(links[0]).not.toHaveAttribute("aria-current");
    expect(links[2]).toHaveAttribute("aria-current", "true");
  });
});
