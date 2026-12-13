/**
 * Figures, code and identifiers for the research writeup, transcribed from the owner's README.
 * The chart, the tables and the derived sentences in the article all read from this one object.
 * It is separate from the 168-episode demo data in src/data: ModelZoo here is the same 168
 * episodes, and Overall (354) already includes them, so the two are never added together.
 */

export const STAGES = ["original", "sft", "grpo"] as const;
export type Stage = (typeof STAGES)[number];

export const STAGE_LABEL: Record<Stage, string> = {
  original: "Original",
  sft: "SFT epoch 2",
  grpo: "GRPO step 64",
};

export const SUITES = ["hard", "transfer", "modelzoo"] as const;
export type Suite = (typeof SUITES)[number];
export type View = "overall" | Suite;
export const VIEWS: readonly View[] = ["overall", "hard", "transfer", "modelzoo"];
export type Metric = "solve" | "reward";

/** Pinned public release of the WSP-Python dataset. */
export const DATASET_REVISION = "6ea581e8cce36710f7c8b7f5604cfb3efbbdae7e";

/** Published artifacts supplied by the owner; separate from archived training diagram IDs. */
export const ARTIFACTS = [
  {
    label: "SFT v3 epoch 2 adapter",
    repo: "Son-Of-Zeus/Nemotron-8B-WSP-SFT",
    href: "https://huggingface.co/Son-Of-Zeus/Nemotron-8B-WSP-SFT",
    revision: "c2764b0b695848f386425680debca271c732c2ee",
  },
  {
    label: "Merged SFT v3 epoch 2",
    repo: "Son-Of-Zeus/Nemotron-8B-WSP-SFT-Merged",
    href: "https://huggingface.co/Son-Of-Zeus/Nemotron-8B-WSP-SFT-Merged",
    revision: "30afe7ab71d4f46d08a5b443c4c682915b83cd6a",
  },
  {
    label: "GRPO v4 checkpoint 64",
    repo: "Son-Of-Zeus/Nemotron-8B-Weight-Space-Programming",
    href: "https://huggingface.co/Son-Of-Zeus/Nemotron-8B-Weight-Space-Programming",
    revision: "f3bd0b8c3819508cca05ff33c1647861c96ebec9",
  },
  {
    label: "WSP-Python data",
    repo: "Son-Of-Zeus/halo-wsp-py-v4",
    href: `https://huggingface.co/datasets/Son-Of-Zeus/halo-wsp-py-v4/tree/${DATASET_REVISION}`,
    revision: DATASET_REVISION,
  },
] as const;

/** Frozen starting weights for the published tasks, pinned to the dataset revision. */
export const FROZEN_WEIGHTS_URL = `https://huggingface.co/datasets/Son-Of-Zeus/halo-wsp-py-v4/blob/${DATASET_REVISION}/assets/eval_weights.zip`;

type PerStage = Record<Stage, number>;

interface SuiteResult {
  /** Row label in the tables. */
  label: string;
  /** Short label on the chart tabs. */
  tab: string;
  tasks: number;
  episodes: number;
  solved: PerStage;
  meanReward: PerStage;
}

export const RESEARCH = {
  solvedThreshold: 0.95,
  suites: {
    hard: {
      label: "Hard",
      tab: "Hard",
      tasks: 34,
      episodes: 102,
      solved: { original: 34, sft: 91, grpo: 91 },
      meanReward: { original: 0.5106, sft: 0.9368, grpo: 0.9278 },
    },
    transfer: {
      label: "Transfer",
      tab: "Transfer",
      tasks: 28,
      episodes: 84,
      solved: { original: 24, sft: 64, grpo: 69 },
      meanReward: { original: 0.4763, sft: 0.8608, grpo: 0.9242 },
    },
    modelzoo: {
      label: "ModelZoo MNIST",
      tab: "ModelZoo",
      tasks: 56,
      episodes: 168,
      solved: { original: 50, sft: 96, grpo: 100 },
      meanReward: { original: 0.3795, sft: 0.7003, grpo: 0.7023 },
    },
  } satisfies Record<Suite, SuiteResult>,
  /** Overall mean reward as reported; solve counts for Overall are summed from the suites. */
  overallMeanReward: { original: 0.4403, sft: 0.8066, grpo: 0.82 } satisfies PerStage,
  seeds: [
    { seed: 0, tasks: 118, solved: { original: 36, sft: 83, grpo: 90 } },
    { seed: 1, tasks: 118, solved: { original: 36, sft: 84, grpo: 85 } },
    { seed: 2, tasks: 118, solved: { original: 36, sft: 84, grpo: 85 } },
  ],
  example: {
    taskId: "wsp-repair_unit-modelzoo-50000",
    seed: 0,
    turns: { original: 11, sft: 14, grpo: 3 } satisfies PerStage,
    reward: { original: 0, sft: 0.1234, grpo: 1 } satisfies PerStage,
  },
  settings: [
    { name: "Source examples or prompts", sft: "885", grpo: "512" },
    { name: "Rollouts per prompt", sft: "Scripted", grpo: "8" },
    { name: "LoRA rank / alpha", sft: "64 / 128", grpo: "64 / 128" },
    { name: "Learning rate", sft: "0.0001", grpo: "0.00001" },
    { name: "KL coefficient", sft: "—", grpo: "0.005" },
    { name: "Training seed", sft: "42", grpo: "42" },
    { name: "Selected weights", sft: "Epoch 2", grpo: "Step 64" },
  ],
  ids: {
    originalRevision: "26df4b9aad5abdc5b7871ee4c71063ce888feb26",
    mergedRepo: "Son-Of-Zeus/nemotron-orchestrator-8b-wsp-py-sft-v3-merged",
    mergedRevision: "a8348f9fbf48eb495d6cfff97002fd45f89c979f",
    grpoRepo: "Son-Of-Zeus/nemotron-orchestrator-8b-wsp-py-grpo-v4",
    grpoRevision: "23ec261302ed83ff2cfb3e6043b5cb85038784b0",
    dataRelease: "Son-Of-Zeus/halo-wsp-py-v4",
    hashHard: "420177f4be32614c",
    hashTransfer: "452cf5fe2c0a58b4",
    hashModelzoo: "abf599f68fd5ed7b",
  },
} as const;

/**
 * Final paired benchmark: original model versus GRPO v4 checkpoint 64, run together.
 * A separate experiment from the three-stage comparison above; the two are never mixed.
 */
export const FINAL_SIDES = ["original", "checkpoint"] as const;
export type FinalSide = (typeof FINAL_SIDES)[number];
export const FINAL_LABEL: Record<FinalSide, string> = {
  original: "Original",
  checkpoint: "Checkpoint 64",
};
type PerSide = Record<FinalSide, number>;

export const FINAL = {
  suites: {
    hard: {
      label: "Hard",
      episodes: 102,
      solved: { original: 30, checkpoint: 92 },
      meanReward: { original: 0.4743, checkpoint: 0.9514 },
    },
    transfer: {
      label: "Transfer",
      episodes: 84,
      solved: { original: 21, checkpoint: 70 },
      meanReward: { original: 0.434, checkpoint: 0.8928 },
    },
    modelzoo: {
      label: "ModelZoo MNIST",
      episodes: 168,
      solved: { original: 50, checkpoint: 100 },
      meanReward: { original: 0.3644, checkpoint: 0.7391 },
    },
  } satisfies Record<Suite, { label: string; episodes: number; solved: PerSide; meanReward: PerSide }>,
  /** Overall mean reward as reported; solve counts for Overall are summed from the suites. */
  overallMeanReward: { original: 0.4126, checkpoint: 0.8368 } satisfies PerSide,
  seeds: [
    { seed: 0, tasks: 118, solved: { original: 35, checkpoint: 89 } },
    { seed: 1, tasks: 118, solved: { original: 32, checkpoint: 86 } },
    { seed: 2, tasks: 118, solved: { original: 34, checkpoint: 87 } },
  ],
} as const;

/**
 * Agent efficiency in the final paired benchmark, from the two evaluation summaries.
 * Reductions are derived from these values, never typed in.
 */
export const EFFICIENCY_SOURCES = [
  {
    label: "Original evaluation summary",
    href: "https://github.com/Son-Of-Zeus/halo/blob/pranav/competition/artifacts/paired-h200/base-summary.json",
  },
  {
    label: "Trained evaluation summary",
    href: "https://github.com/Son-Of-Zeus/halo/blob/pranav/competition/artifacts/paired-h200/trained-summary.json",
  },
] as const;

export const EFFICIENCY = [
  { key: "turns", label: "Mean agent turns per episode", original: 6.59, checkpoint: 3.836, digits: 3, unit: "" },
  { key: "toolCalls", label: "Total tool calls", original: 2308, checkpoint: 1346, digits: 0, unit: "" },
  { key: "pythonCalls", label: "Python calls", original: 1963, checkpoint: 1019, digits: 0, unit: "" },
  { key: "wallTime", label: "Total evaluation wall time", original: 1090.7, checkpoint: 783.9, digits: 1, unit: " s" },
] as const;
export type EfficiencyRow = (typeof EFFICIENCY)[number];

export function formatEfficiency(row: EfficiencyRow, side: FinalSide): string {
  const value = row[side].toLocaleString("en-US", {
    minimumFractionDigits: row.digits,
    maximumFractionDigits: row.digits,
  });
  return `${value}${row.unit}`;
}

/** Percentage by which the trained agent's figure is lower, to one decimal. */
export function reductionPercent(row: EfficiencyRow): string {
  return `${(((row.original - row.checkpoint) / row.original) * 100).toFixed(1)}%`;
}

/** Tool calls the trained agent did not make, from the two totals. */
export function toolCallsSaved(): number {
  const row = EFFICIENCY.find((r) => r.key === "toolCalls")!;
  return row.original - row.checkpoint;
}

export interface FinalResult {
  label: string;
  episodes: number;
  solved: PerSide;
  meanReward: PerSide;
}

export function finalResult(view: View): FinalResult {
  if (view !== "overall") return FINAL.suites[view];
  const sum = (pick: (s: FinalResult) => number) =>
    SUITES.reduce((n, key) => n + pick(FINAL.suites[key]), 0);
  return {
    label: "Overall",
    episodes: sum((s) => s.episodes),
    solved: { original: sum((s) => s.solved.original), checkpoint: sum((s) => s.solved.checkpoint) },
    meanReward: FINAL.overallMeanReward,
  };
}

/** How many times the first solve count the second is, from the counts. */
export function solveRatio(from: number, to: number): string {
  return (to / from).toFixed(2);
}

export interface ViewResult {
  label: string;
  tab: string;
  episodes: number;
  solved: PerStage;
  meanReward: PerStage;
}

const sumStage = (pick: (s: SuiteResult) => number) =>
  SUITES.reduce((n, key) => n + pick(RESEARCH.suites[key]), 0);

export function viewResult(view: View): ViewResult {
  if (view !== "overall") return RESEARCH.suites[view];
  return {
    label: "Overall",
    tab: "Overall",
    episodes: sumStage((s) => s.episodes),
    solved: {
      original: sumStage((s) => s.solved.original),
      sft: sumStage((s) => s.solved.sft),
      grpo: sumStage((s) => s.solved.grpo),
    },
    meanReward: RESEARCH.overallMeanReward,
  };
}

export function formatPercent(count: number, total: number): string {
  return `${((count / total) * 100).toFixed(2)}%`;
}

/** Percentage-point difference, taken from the counts before any rounding. */
export function pointDifference(from: number, to: number, total: number): string {
  return (((to - from) / total) * 100).toFixed(2);
}

export function formatReward(value: number): string {
  return value.toFixed(4);
}

/** The function the agent ran, verbatim. Whitespace matters: this is what Copy puts on the clipboard. */
export const REPAIR_CODE = `def _try_sign_scale(model, px, py, rounds=3):
    sn, seq = _seq_of(model)
    base = (model(px).argmax(1) == py).float().mean().item()
    for _ in range(rounds):
        best = (base, None, None)
        for i, mod in _weight_mods(seq):
            w = mod.weight
            for f in (-1.0, 0.2):
                w.mul_(f)
                a = (model(px).argmax(1) == py).float().mean().item()
                w.mul_(1.0 / f)
                if a > best[0] + 0.005:
                    best = (a, i, f)
        if best[1] is None:
            break
        seq[best[1]].weight.mul_(best[2]); base = best[0]
    return base`;

/** Walkthrough of the recorded algorithm. Lines are 1-based within REPAIR_CODE. */
export const REPAIR_STEPS = [
  {
    title: "Measure the baseline",
    lines: [3],
    text: "Checkpoint 64 first measured accuracy and inspected the layers.",
  },
  {
    title: "Try factors −1.0 and 0.2",
    lines: [6, 7, 8, 9, 10],
    text: "Then it tried two changes to each candidate weight tensor. Multiplying by −1 tested whether the signs were wrong. Multiplying by 0.2 tested whether reducing the magnitude helped.",
  },
  {
    title: "Undo each trial",
    lines: [11],
    text: "After measuring each candidate, it reversed the trial edit so that the next candidate started from the same state.",
  },
  {
    title: "Keep the best candidate",
    lines: [12, 13, 14, 15, 16],
    text: "The search kept the best candidate that cleared its improvement threshold, then repeated for up to three rounds.",
  },
] as const;

export const COMMANDS = {
  score: `python -m editor.wsp_py.score base --data-dir "$DATA"
python -m editor.wsp_py.score trained --data-dir "$DATA"`,
  evalRunner: `python -m editor.wsp_py.eval_runner \\
  --base-url http://127.0.0.1:8000/v1 --model ep2 \\
  --data-dir "$DATA" --output-dir "$OUT" \\
  --mode reason --splits hard,transfer,modelzoo --seeds 0,1,2 \\
  --temperature 0.6 --top-p 0.95 --max-turns 15 --concurrency 16`,
  sft: `bash editor/wsp_py/jobs/run_sft_v3.sh train
python scripts/after_training/merge_peft_adapters.py \\
  --adapter_dir "$EP2" --output_dir "$MERGED"`,
  grpo: `bash editor/wsp_py/jobs/hf_launch_grpo_v4.sh --full --dry-run`,
} as const;

export const LOOP_STEPS = [
  "Inspect",
  "Propose an edit",
  "Run it",
  "Measure the effect",
  "Keep or undo",
  "Submit",
] as const;
