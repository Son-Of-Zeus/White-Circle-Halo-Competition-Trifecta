import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ComparisonChart } from "@/components/research/ComparisonChart";
import { getData, summarize } from "@/lib/modelzoo";
import {
  EFFICIENCY,
  FINAL,
  FINAL_SIDES,
  REPAIR_CODE,
  REPAIR_STEPS,
  RESEARCH,
  STAGES,
  SUITES,
  finalResult,
  formatEfficiency,
  formatPercent,
  pointDifference,
  reductionPercent,
  solveRatio,
  toolCallsSaved,
  viewResult,
} from "@/lib/research";

describe("research writeup data", () => {
  const overall = viewResult("overall");

  it("solves 108, 251 and 260 of 354 episodes overall", () => {
    expect(overall.episodes).toBe(354);
    expect(STAGES.map((s) => overall.solved[s])).toEqual([108, 251, 260]);
    expect(STAGES.map((s) => formatPercent(overall.solved[s], overall.episodes))).toEqual([
      "30.51%",
      "70.90%",
      "73.45%",
    ]);
  });

  it("solves 50, 96 and 100 of 168 episodes on ModelZoo", () => {
    const zoo = viewResult("modelzoo");
    expect(zoo.episodes).toBe(168);
    expect(STAGES.map((s) => zoo.solved[s])).toEqual([50, 96, 100]);
  });

  it("gains 42.94 points overall and 2.54 after SFT, from counts before rounding", () => {
    expect(pointDifference(overall.solved.original, overall.solved.grpo, overall.episodes)).toBe("42.94");
    expect(pointDifference(overall.solved.sft, overall.solved.grpo, overall.episodes)).toBe("2.54");
  });

  it("matches the gains stated in the text: 143 from SFT, then five on Transfer and four on ModelZoo", () => {
    const { hard, transfer, modelzoo } = RESEARCH.suites;
    expect(overall.solved.sft - overall.solved.original).toBe(143);
    expect(overall.solved.grpo - overall.solved.sft).toBe(9);
    expect(transfer.solved.grpo - transfer.solved.sft).toBe(5);
    expect(modelzoo.solved.grpo - modelzoo.solved.sft).toBe(4);
    expect(hard.solved.grpo).toBe(91);
    expect(hard.solved.sft).toBe(91);
  });

  it("has 118 tasks, three episodes each, and per-seed counts that add up to the totals", () => {
    expect(SUITES.reduce((n, s) => n + RESEARCH.suites[s].tasks, 0)).toBe(118);
    for (const s of SUITES) expect(RESEARCH.suites[s].episodes).toBe(RESEARCH.suites[s].tasks * 3);
    for (const stage of STAGES) {
      expect(RESEARCH.seeds.reduce((n, row) => n + row.solved[stage], 0)).toBe(overall.solved[stage]);
    }
  });

  it("reports an overall mean reward equal to the episode-weighted suite rewards", () => {
    for (const stage of STAGES) {
      const weighted =
        SUITES.reduce((n, s) => n + RESEARCH.suites[s].meanReward[stage] * RESEARCH.suites[s].episodes, 0) /
        overall.episodes;
      expect(Math.abs(weighted - overall.meanReward[stage])).toBeLessThan(0.0002);
    }
  });

  it("agrees with the demo's 168 episodes on the stages they share, without adding them in", () => {
    const demo = summarize(getData().episodes);
    const zoo = viewResult("modelzoo");
    expect(demo.episodes).toBe(zoo.episodes);
    expect(demo.baseSolved).toBe(zoo.solved.original);
    expect(demo.trainedSolved).toBe(zoo.solved.grpo);
    expect(overall.episodes).toBe(354);
  });

  it("points each walkthrough step at the lines it describes", () => {
    const lines = REPAIR_CODE.split("\n");
    expect(lines).toHaveLength(17);
    const text = (i: number) => REPAIR_STEPS[i]!.lines.map((n) => lines[n - 1]).join("\n");
    expect(text(0)).toContain("base = (model(px).argmax(1) == py)");
    expect(text(1)).toContain("for f in (-1.0, 0.2):");
    expect(text(1)).toContain("w.mul_(f)");
    expect(text(2).trim()).toBe("w.mul_(1.0 / f)");
    expect(text(3)).toContain("best = (a, i, f)");
    expect(text(3)).toContain("seq[best[1]].weight.mul_(best[2]); base = best[0]");
  });
});

describe("final paired benchmark", () => {
  const final = finalResult("overall");

  it("solves 101 and 262 of 354 episodes, 28.53% and 74.01%", () => {
    expect(final.episodes).toBe(354);
    expect(final.solved.original).toBe(101);
    expect(final.solved.checkpoint).toBe(262);
    expect(formatPercent(final.solved.original, final.episodes)).toBe("28.53%");
    expect(formatPercent(final.solved.checkpoint, final.episodes)).toBe("74.01%");
    expect(final.solved.checkpoint - final.solved.original).toBe(161);
  });

  it("gains 45.48 points, 2.59 times the original solve rate", () => {
    expect(pointDifference(final.solved.original, final.solved.checkpoint, final.episodes)).toBe("45.48");
    expect(solveRatio(final.solved.original, final.solved.checkpoint)).toBe("2.59");
  });

  it("solves 71 then 170 of 252 episodes across Transfer and ModelZoo", () => {
    const { transfer, modelzoo } = FINAL.suites;
    expect(transfer.episodes + modelzoo.episodes).toBe(252);
    expect(transfer.solved.original + modelzoo.solved.original).toBe(71);
    expect(transfer.solved.checkpoint + modelzoo.solved.checkpoint).toBe(170);
  });

  it("has per-seed counts and suite rewards consistent with its totals", () => {
    for (const side of FINAL_SIDES) {
      expect(FINAL.seeds.reduce((n, row) => n + row.solved[side], 0)).toBe(final.solved[side]);
      const weighted =
        SUITES.reduce((n, s) => n + FINAL.suites[s].meanReward[side] * FINAL.suites[s].episodes, 0) /
        final.episodes;
      expect(Math.abs(weighted - final.meanReward[side])).toBeLessThan(0.0002);
    }
  });

  it("keeps the same ModelZoo totals as the demo, 50 and 100 of 168, and stays apart from the earlier run", () => {
    const demo = summarize(getData().episodes);
    expect(FINAL.suites.modelzoo.episodes).toBe(demo.episodes);
    expect(FINAL.suites.modelzoo.solved.original).toBe(demo.baseSolved);
    expect(FINAL.suites.modelzoo.solved.checkpoint).toBe(demo.trainedSolved);
    const earlier = viewResult("overall");
    expect([earlier.solved.original, earlier.solved.sft, earlier.solved.grpo]).toEqual([108, 251, 260]);
  });
});

describe("agent efficiency", () => {
  it("cuts turns, tool calls, Python calls and wall time by 41.8%, 41.7%, 48.1% and 28.1%", () => {
    expect(EFFICIENCY.map(reductionPercent)).toEqual(["41.8%", "41.7%", "48.1%", "28.1%"]);
  });

  it("makes 962 fewer tool calls", () => {
    expect(toolCallsSaved()).toBe(962);
  });

  it("shows the figures as reported", () => {
    expect(EFFICIENCY.map((r) => formatEfficiency(r, "original"))).toEqual(["6.590", "2,308", "1,963", "1,090.7 s"]);
    expect(EFFICIENCY.map((r) => formatEfficiency(r, "checkpoint"))).toEqual(["3.836", "1,346", "1,019", "783.9 s"]);
  });
});

describe("comparison chart controls", () => {
  const bar = (stage: string) => within(screen.getByTestId(`research-bar-${stage}`));

  it("opens on Overall and Solve rate with exact counts and percentages", () => {
    render(<ComparisonChart />);
    expect(screen.getByRole("tab", { name: "Overall" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("button", { name: "Solve rate" })).toHaveAttribute("aria-pressed", "true");
    expect(bar("original").getByText("108/354 · 30.51%")).toBeInTheDocument();
    expect(bar("sft").getByText("251/354 · 70.90%")).toBeInTheDocument();
    expect(bar("grpo").getByText("260/354 · 73.45%")).toBeInTheDocument();
  });

  it("switches suite with the tabs", () => {
    render(<ComparisonChart />);
    fireEvent.click(screen.getByRole("tab", { name: "ModelZoo" }));
    expect(screen.getByRole("tab", { name: "ModelZoo" })).toHaveAttribute("aria-selected", "true");
    expect(bar("original").getByText("50/168 · 29.76%")).toBeInTheDocument();
    expect(bar("sft").getByText("96/168 · 57.14%")).toBeInTheDocument();
    expect(bar("grpo").getByText("100/168 · 59.52%")).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("tab", { name: "ModelZoo" }), { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "Overall" })).toHaveAttribute("aria-selected", "true");
  });

  it("shows mean reward to four decimals when toggled", () => {
    render(<ComparisonChart />);
    fireEvent.click(screen.getByRole("button", { name: "Mean reward" }));
    expect(bar("original").getByText("0.4403")).toBeInTheDocument();
    expect(bar("sft").getByText("0.8066")).toBeInTheDocument();
    expect(bar("grpo").getByText("0.8200")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Transfer" }));
    expect(bar("grpo").getByText("0.9242")).toBeInTheDocument();
  });
});
