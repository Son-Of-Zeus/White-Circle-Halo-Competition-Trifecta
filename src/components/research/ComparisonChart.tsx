import { useRef, useState, type KeyboardEvent } from "react";

import {
  STAGES,
  STAGE_LABEL,
  VIEWS,
  formatPercent,
  formatReward,
  viewResult,
  type Metric,
  type Stage,
  type View,
} from "@/lib/research";
import { cn } from "@/lib/utils";

const BAR_CLASS: Record<Stage, string> = {
  original: "bg-agent-base",
  sft: "bg-(--research-sft)",
  grpo: "bg-agent-trained",
};
const TEXT_CLASS: Record<Stage, string> = {
  original: "text-agent-base",
  sft: "text-(--research-sft)",
  grpo: "text-agent-trained",
};
const METRICS: { key: Metric; label: string }[] = [
  { key: "solve", label: "Solve rate" },
  { key: "reward", label: "Mean reward" },
];
const TICKS = [0, 0.25, 0.5, 0.75, 1];

/** Three bars per suite from the shared research data. Its controls are local to the article. */
export function ComparisonChart() {
  const [view, setView] = useState<View>("overall");
  const [metric, setMetric] = useState<Metric>("solve");
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const result = viewResult(view);

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = VIEWS.length - 1;
    const next =
      e.key === "ArrowRight" || e.key === "ArrowDown"
        ? (index + 1) % VIEWS.length
        : e.key === "ArrowLeft" || e.key === "ArrowUp"
          ? (index + last) % VIEWS.length
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? last
              : -1;
    const target = VIEWS[next];
    if (target === undefined) return;
    e.preventDefault();
    setView(target);
    tabs.current[next]?.focus();
  };

  const tick = (t: number) => (metric === "solve" ? `${t * 100}%` : String(t));

  return (
    <figure className="rounded-3xl bg-muted p-6 sm:p-10" data-testid="research-chart">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Benchmark suite, earlier training-stage comparison"
          className="flex flex-wrap gap-1 rounded-3xl bg-background p-1"
        >
          {VIEWS.map((v, i) => (
            <button
              key={v}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`research-chart-tab-${v}`}
              aria-selected={v === view}
              aria-controls="research-chart-panel"
              tabIndex={v === view ? 0 : -1}
              onClick={() => setView(v)}
              onKeyDown={(e) => onTabKey(e, i)}
              className={cn(
                "h-9 rounded-full px-3 text-sm transition-colors sm:px-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
                v === view
                  ? "bg-foreground font-medium text-background"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {viewResult(v).tab}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Measure" className="flex gap-1 rounded-full bg-background p-1">
          {METRICS.map((m) => (
            <button
              key={m.key}
              type="button"
              aria-pressed={m.key === metric}
              onClick={() => setMetric(m.key)}
              className={cn(
                "h-9 rounded-full px-3 text-sm transition-colors sm:px-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
                m.key === metric
                  ? "bg-foreground font-medium text-background"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div
        role="tabpanel"
        id="research-chart-panel"
        aria-labelledby={`research-chart-tab-${view}`}
        tabIndex={0}
        className="mt-8 rounded-2xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
      >
        <figcaption className="text-base font-semibold tracking-tight">
          <span className="mb-1 block text-sm font-normal text-muted-foreground">
            Earlier training-stage comparison
          </span>
          {result.label} · {metric === "solve" ? "episodes solved" : "mean reward"}
          <span className="ml-2 font-normal text-muted-foreground tabular-nums">
            {result.episodes} episodes
          </span>
        </figcaption>

        <ul className="mt-6 space-y-6">
          {STAGES.map((stage) => {
            const fraction =
              metric === "solve" ? result.solved[stage] / result.episodes : result.meanReward[stage];
            const value =
              metric === "solve"
                ? `${result.solved[stage]}/${result.episodes} · ${formatPercent(result.solved[stage], result.episodes)}`
                : formatReward(result.meanReward[stage]);
            return (
              <li key={stage} data-testid={`research-bar-${stage}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <span className={cn("text-sm font-semibold", TEXT_CLASS[stage])}>
                    {STAGE_LABEL[stage]}
                  </span>
                  <span className="text-lg font-semibold tracking-tight tabular-nums">{value}</span>
                </div>
                <div className="relative mt-2 h-4 overflow-hidden rounded-r-full bg-background">
                  <div
                    aria-hidden
                    className={cn(
                      "h-full rounded-r-full transition-[width] duration-500 ease-out motion-reduce:transition-none",
                      BAR_CLASS[stage],
                    )}
                    style={{ width: `${Math.max(0, Math.min(1, fraction)) * 100}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>

        <div aria-hidden className="relative mt-3 h-5 border-t border-border text-xs text-muted-foreground tabular-nums">
          {TICKS.map((t) => (
            <span
              key={t}
              className={cn(
                "absolute top-1.5",
                t === 0 ? "left-0" : t === 1 ? "right-0" : "-translate-x-1/2",
              )}
              style={t === 0 || t === 1 ? undefined : { left: `${t * 100}%` }}
            >
              {tick(t)}
            </span>
          ))}
        </div>
        <p className="sr-only">
          Axis from {tick(0)} to {tick(1)}.
        </p>
      </div>
    </figure>
  );
}
