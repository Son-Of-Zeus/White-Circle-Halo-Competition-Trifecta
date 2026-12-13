// Single source of truth for everything the page shows: the v2 results file.
// Every number on the page is computed here from that file; nothing is hardcoded.
import raw from "@/data/lovable-modelzoo-v2.json?raw";
import dataUrl from "@/data/lovable-modelzoo-v2.json?url";

export type Side = "base" | "trained";

export interface Turn {
  tools: string[];
  tokens: number;
  truncated: boolean;
}
export interface Attempt {
  reward: number;
  solved: boolean;
  n_turns: number;
  timeline: Turn[];
  completion_tokens_total: number;
}
export interface Episode {
  task_id: string;
  seed: number;
  family: string;
  base: Attempt;
  trained: Attempt;
}
export interface SampleOutcome {
  prediction: number;
  logits: number[];
}
export interface Sample {
  index: number;
  label: number;
  pixels: number[];
  /** Three stages, each channel x height x width. */
  maps: number[][][][];
  features: number[];
  base: SampleOutcome;
  trained: SampleOutcome;
}
export interface Replay {
  task_id: string;
  seed: number;
  credit: string;
  dataset: string;
  source: string;
  probeSize: number;
  baseCorrect: number;
  trainedCorrect: number;
  baseWeight: number[][];
  trainedWeight: number[][];
  baseBias: number[];
  trainedBias: number[];
  samples: Sample[];
}
export interface ModelZooData {
  suite: string;
  base_model: string;
  trained_model: string;
  solved_threshold: number;
  settings: Record<string, unknown>;
  episodes: Episode[];
  replay: Replay;
}

let cached: ModelZooData | undefined;
export function getData(): ModelZooData {
  cached ??= JSON.parse(raw) as ModelZooData;
  return cached;
}

export const DATA_URL = dataUrl;
export const DATA_FILENAME = "lovable-modelzoo-v2.json";
export const SIDES: readonly Side[] = ["base", "trained"];
export const SIDE_LABEL: Record<Side, string> = {
  base: "Original Nemotron",
  trained: "After SFT + GRPO",
};
export const VALIDATION_TOLERANCE = 0.0001;

export function percent(part: number, whole: number): string {
  return whole === 0 ? "0.00%" : `${((part / whole) * 100).toFixed(2)}%`;
}

export interface Summary {
  episodes: number;
  tasks: number;
  seeds: number;
  baseSolved: number;
  trainedSolved: number;
}
export function summarize(episodes: Episode[]): Summary {
  return {
    episodes: episodes.length,
    tasks: new Set(episodes.map((e) => e.task_id)).size,
    seeds: new Set(episodes.map((e) => e.seed)).size,
    baseSolved: episodes.filter((e) => e.base.solved).length,
    trainedSolved: episodes.filter((e) => e.trained.solved).length,
  };
}

/** Arithmetic mean of one agent's recorded rewards over the given episodes. */
export function meanReward(episodes: Episode[], side: Side): number {
  if (episodes.length === 0) return 0;
  return episodes.reduce((sum, e) => sum + e[side].reward, 0) / episodes.length;
}

export interface FamilyStats {
  family: string;
  episodes: number;
  baseSolved: number;
  trainedSolved: number;
  baseMeanReward: number;
  trainedMeanReward: number;
}
/** One row per family, in alphabetical order. */
export function familyStats(episodes: Episode[]): FamilyStats[] {
  const groups = new Map<string, Episode[]>();
  for (const e of episodes) {
    const list = groups.get(e.family) ?? [];
    list.push(e);
    groups.set(e.family, list);
  }
  const mean = (values: number[]) =>
    values.length === 0 ? 0 : values.reduce((a, b) => a + b, 0) / values.length;
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([family, list]) => ({
      family,
      episodes: list.length,
      baseSolved: list.filter((e) => e.base.solved).length,
      trainedSolved: list.filter((e) => e.trained.solved).length,
      baseMeanReward: mean(list.map((e) => e.base.reward)),
      trainedMeanReward: mean(list.map((e) => e.trained.reward)),
    }));
}

export function findEpisode(
  episodes: Episode[],
  taskId: string,
  seed: number,
): Episode | undefined {
  return episodes.find((e) => e.task_id === taskId && e.seed === seed);
}

/** Final layer: one score per class = bias + weights . features. */
export function computeScores(replay: Replay, side: Side, sample: Sample): number[] {
  const weights = replay[`${side}Weight`];
  const bias = replay[`${side}Bias`];
  return weights.map(
    (row, c) => (bias[c] ?? 0) + row.reduce((sum, w, j) => sum + w * (sample.features[j] ?? 0), 0),
  );
}

/**
 * First replay sample the original agent's network misreads and the trained agent's reads
 * correctly, taken from the recomputed class scores. Falls back to the first sample.
 */
export function findContrastSample(replay: Replay): number {
  const found = replay.samples.findIndex(
    (s) =>
      argmax(computeScores(replay, "base", s)) !== s.label &&
      argmax(computeScores(replay, "trained", s)) === s.label,
  );
  return found === -1 ? 0 : found;
}

export function argmax(values: number[]): number {
  let best = 0;
  let bestValue = -Infinity;
  values.forEach((v, i) => {
    if (v > bestValue) {
      bestValue = v;
      best = i;
    }
  });
  return best;
}

export interface ReplayMismatch {
  sample: number;
  side: Side;
  detail: string;
}
/** Recomputes every sample on both sides and compares with what the file recorded. */
export function validateReplay(replay: Replay): ReplayMismatch[] {
  const mismatches: ReplayMismatch[] = [];
  replay.samples.forEach((sample, i) => {
    for (const side of SIDES) {
      const scores = computeScores(replay, side, sample);
      const recorded = sample[side];
      const predicted = argmax(scores);
      if (predicted !== recorded.prediction) {
        mismatches.push({
          sample: i,
          side,
          detail: `computed digit ${predicted}, recorded ${recorded.prediction}`,
        });
      }
      const worst = scores.reduce(
        (m, s, c) => Math.max(m, Math.abs(s - (recorded.logits[c] ?? NaN))),
        scores.length === recorded.logits.length ? 0 : NaN,
      );
      if (!(worst <= VALIDATION_TOLERANCE)) {
        mismatches.push({ sample: i, side, detail: `score differs by ${worst}` });
      }
    }
  });
  return mismatches;
}

// Diverging scale, mirrors --div-neg / --div-zero / --div-pos in src/styles.css.
const NEG = [0, 113, 227] as const;
const ZERO = [238, 238, 242] as const;
const POS = [240, 120, 30] as const;
/** Colour for a signed value; `scale` is the value drawn at full strength. */
export function divergingRgb(value: number, scale = 1): [number, number, number] {
  const t = scale === 0 ? 0 : Math.max(-1, Math.min(1, value / scale));
  const end = t < 0 ? NEG : POS;
  const a = Math.abs(t);
  return [
    Math.round(ZERO[0] + (end[0] - ZERO[0]) * a),
    Math.round(ZERO[1] + (end[1] - ZERO[1]) * a),
    Math.round(ZERO[2] + (end[2] - ZERO[2]) * a),
  ];
}

export function maxAbs(values: number[]): number {
  return values.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
}
