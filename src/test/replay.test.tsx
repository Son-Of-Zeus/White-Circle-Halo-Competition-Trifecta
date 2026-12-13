import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ReplayStage } from "@/components/replay/ReplayStage";
import { argmax, computeScores, getData } from "@/lib/modelzoo";

vi.mock("@/components/replay/PixelCanvas", () => ({
  PixelCanvas: () => null,
  grayToRgb: () => [],
}));

beforeEach(() => {
  // jsdom has no scrolling; Play again brings the stages back into view.
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.stubGlobal("IntersectionObserver", class {
    observe() {}
    disconnect() {}
  });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const replay = getData().replay;
function expectImmediateResults(index: number) {
  const sample = replay.samples[index];
  if (!sample) throw new Error("Missing replay example");
  for (const side of ["base", "trained"] as const) {
    expect(screen.getByTestId(`prediction-${side}`).textContent).toBe(
      String(argmax(computeScores(replay, side, sample))),
    );
  }
  expect(screen.getByRole("img", { name: "Stage 1: 8 feature maps for this digit" })).toBeTruthy();
}

describe("immediate replay results", () => {
  it("shows the initial digit without waiting for playback", () => {
    render(<ReplayStage replay={replay} />);
    expectImmediateResults(1);
  });
  it("shows another digit without waiting for playback", () => {
    render(<ReplayStage replay={replay} />);
    fireEvent.click(screen.getByRole("button", { name: "Next digit" }));
    expectImmediateResults(2);
  });
  it("keeps results visible when Play again restarts", () => {
    render(<ReplayStage replay={replay} />);
    fireEvent.click(screen.getByRole("button", { name: "Play again" }));
    expectImmediateResults(1);
  });
});

describe("replay layout", () => {
  it("places the digit picker and Play again before the stages they restart", () => {
    render(<ReplayStage replay={replay} />);
    const before = (a: Element, b: Element) =>
      (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
    const stages = screen.getByRole("img", { name: "Stage 1: 8 feature maps for this digit" });
    expect(before(screen.getByRole("group", { name: "Example digits" }), stages)).toBe(true);
    expect(before(screen.getByRole("button", { name: "Play again" }), stages)).toBe(true);
    expect(before(stages, screen.getByTestId("head-base"))).toBe(true);
  });
});
