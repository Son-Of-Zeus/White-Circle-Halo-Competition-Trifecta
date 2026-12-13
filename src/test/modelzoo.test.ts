import { describe, expect, it } from "vitest";

import {
  SIDES,
  argmax,
  computeScores,
  familyStats,
  findContrastSample,
  findEpisode,
  getData,
  meanReward,
  percent,
  summarize,
  validateReplay,
} from "@/lib/modelzoo";

const data = getData();

describe("benchmark totals", () => {
  it("has 168 unique task/seed pairs over 56 tasks and 3 seeds", () => {
    const s = summarize(data.episodes);
    expect(new Set(data.episodes.map((e) => `${e.task_id}|${e.seed}`)).size).toBe(168);
    expect(s.episodes).toBe(168);
    expect(s.tasks).toBe(56);
    expect(s.seeds).toBe(3);
  });

  it("counts 50 original and 100 trained solves, 29.76% and 59.52%", () => {
    const s = summarize(data.episodes);
    expect(s.baseSolved).toBe(50);
    expect(s.trainedSolved).toBe(100);
    expect(percent(s.baseSolved, s.episodes)).toBe("29.76%");
    expect(percent(s.trainedSolved, s.episodes)).toBe("59.52%");
  });

  it("has seven families of 24 episodes each, in alphabetical order", () => {
    const rows = familyStats(data.episodes);
    expect(rows).toHaveLength(7);
    expect(rows.every((r) => r.episodes === 24)).toBe(true);
    const names = rows.map((r) => r.family);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    expect(rows.reduce((n, r) => n + r.baseSolved, 0)).toBe(50);
    expect(rows.reduce((n, r) => n + r.trainedSolved, 0)).toBe(100);
  });
});

describe("digit replay", () => {
  const { replay } = data;

  it("recomputes all 40 predictions and scores within 0.0001", () => {
    expect(replay.samples).toHaveLength(20);
    expect(validateReplay(replay)).toEqual([]);
    let checked = 0;
    for (const sample of replay.samples) {
      for (const side of SIDES) {
        expect(argmax(computeScores(replay, side, sample))).toBe(sample[side].prediction);
        checked += 1;
      }
    }
    expect(checked).toBe(40);
  });

  it("reads the default handwritten 6 as 1 before and 6 after training", () => {
    const sample = replay.samples[1]!;
    expect(sample.label).toBe(6);
    expect(argmax(computeScores(replay, "base", sample))).toBe(1);
    expect(argmax(computeScores(replay, "trained", sample))).toBe(6);
  });

  it("scores 0/256 and 241/256 (94.14%) on the probe set", () => {
    expect(`${replay.baseCorrect}/${replay.probeSize}`).toBe("0/256");
    expect(`${replay.trainedCorrect}/${replay.probeSize}`).toBe("241/256");
    expect(percent(replay.trainedCorrect, replay.probeSize)).toBe("94.14%");
  });

  it("pairs with an episode of 11 versus 3 turns", () => {
    const ep = findEpisode(data.episodes, replay.task_id, replay.seed);
    expect(ep?.base.timeline).toHaveLength(11);
    expect(ep?.trained.timeline).toHaveLength(3);
  });
});

describe("opening figure", () => {
  it("starts on the true 6 the original network reads as 1 and the trained network as 6", () => {
    const sample = data.replay.samples[findContrastSample(data.replay)];
    expect(sample?.label).toBe(6);
    if (!sample) return;
    expect(argmax(computeScores(data.replay, "base", sample))).toBe(1);
    expect(argmax(computeScores(data.replay, "trained", sample))).toBe(6);
  });
});

describe("all-families mean reward", () => {
  it("averages each agent's reward over all 168 episodes: 0.380 and 0.702", () => {
    expect(data.episodes).toHaveLength(168);
    expect(meanReward(data.episodes, "base").toFixed(3)).toBe("0.380");
    expect(meanReward(data.episodes, "trained").toFixed(3)).toBe("0.702");
  });
});
