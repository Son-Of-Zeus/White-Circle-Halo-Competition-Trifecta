import { useMemo } from "react";

import { TimelinePair } from "@/components/replay/Timeline";
import {
  DATA_FILENAME,
  DATA_URL,
  SIDE_LABEL,
  familyStats,
  percent,
  type Episode,
  type Summary,
} from "@/lib/modelzoo";

const selectClass =
  "h-10 rounded-full border border-input bg-background px-4 text-sm outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

export function DownloadLink({ className }: { className?: string }) {
  return (
    <a
      href={DATA_URL}
      download={DATA_FILENAME}
      className={`inline-flex h-11 items-center rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/85 ${className ?? ""}`}
    >
      Download full v2 results (JSON)
    </a>
  );
}

export function BenchmarkResults({
  episodes,
  summary,
  family,
  seed,
  onFamily,
  onSeed,
}: {
  episodes: Episode[];
  summary: Summary;
  family: string | undefined;
  seed: number | undefined;
  onFamily: (family: string | undefined) => void;
  onSeed: (seed: number | undefined) => void;
}) {
  // The table and the headline always use every episode; the selectors only narrow the list below.
  const rows = useMemo(() => familyStats(episodes), [episodes]);
  const seeds = useMemo(
    () => [...new Set(episodes.map((e) => e.seed))].sort((a, b) => a - b),
    [episodes],
  );
  const activeFamily = rows.some((r) => r.family === family) ? family : undefined;
  const activeSeed = seed !== undefined && seeds.includes(seed) ? seed : undefined;
  const shown = episodes.filter(
    (e) =>
      (activeFamily === undefined || e.family === activeFamily) &&
      (activeSeed === undefined || e.seed === activeSeed),
  );

  return (
    <div className="space-y-6">
      <details className="overflow-hidden rounded-3xl border border-border bg-card">
        <summary className="cursor-pointer p-6 text-lg font-semibold tracking-tight sm:px-8">
          All benchmark results
        </summary>
        <div className="overflow-x-auto border-t border-border">
          <table className="w-full min-w-[640px] text-sm">
            <caption className="px-6 py-5 text-left sm:px-8 text-sm text-muted-foreground">
              Every task family, in alphabetical order. Each has {rows[0]?.episodes ?? 0} paired
              episodes. An episode counts as solved when its reward reaches the threshold.
            </caption>
            <thead>
              <tr className="border-y border-border text-left text-xs text-muted-foreground">
                <th scope="col" className="px-6 py-3 sm:px-8 font-medium">
                  Family
                </th>
                <th scope="col" className="px-6 py-3 sm:px-8 text-right font-medium">
                  {SIDE_LABEL.base} solved
                </th>
                <th scope="col" className="px-6 py-3 sm:px-8 text-right font-medium">
                  {SIDE_LABEL.trained} solved
                </th>
                <th scope="col" className="px-6 py-3 sm:px-8 text-right font-medium">
                  {SIDE_LABEL.base} mean reward
                </th>
                <th scope="col" className="px-6 py-3 sm:px-8 text-right font-medium">
                  {SIDE_LABEL.trained} mean reward
                </th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {rows.map((r) => (
                <tr key={r.family} className="border-b border-border">
                  <th scope="row" className="px-6 py-3 sm:px-8 text-left font-normal">
                    {r.family}
                  </th>
                  <td className="px-6 py-3 sm:px-8 text-right">
                    {r.baseSolved}/{r.episodes}
                  </td>
                  <td className="px-6 py-3 sm:px-8 text-right">
                    {r.trainedSolved}/{r.episodes}
                  </td>
                  <td className="px-6 py-3 sm:px-8 text-right">{r.baseMeanReward.toFixed(3)}</td>
                  <td className="px-6 py-3 sm:px-8 text-right">{r.trainedMeanReward.toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="tabular-nums">
              <tr>
                <th scope="row" className="px-6 py-3 sm:px-8 text-left font-normal">
                  All families
                </th>
                <td className="px-6 py-3 sm:px-8 text-right">
                  {summary.baseSolved}/{summary.episodes}
                </td>
                <td className="px-6 py-3 sm:px-8 text-right">
                  {summary.trainedSolved}/{summary.episodes}
                </td>
                <td className="px-6 py-3 sm:px-8 text-right">
                  {percent(summary.baseSolved, summary.episodes)}
                </td>
                <td className="px-6 py-3 sm:px-8 text-right">
                  {percent(summary.trainedSolved, summary.episodes)}
                </td>
              </tr>
            </tfoot>
          </table>
          <p className="px-6 py-5 text-sm text-muted-foreground sm:px-8">
            The last row shows solve rates rather than mean rewards. Results differ by family and
            by task; the trained agent did not do better on every one.
          </p>
        </div>
      </details>

      <div className="overflow-hidden rounded-3xl border border-border bg-card">
        <div className="flex flex-wrap items-end gap-4 p-6 sm:px-8">
          <div>
            <h3 className="text-lg font-semibold tracking-tight">Paired episodes</h3>
            <p className="text-sm text-muted-foreground">
              Showing {shown.length} of {episodes.length}. Open one to see its recorded turns.
            </p>
          </div>
          <label className="ml-auto flex flex-col gap-1 text-xs text-muted-foreground">
            Family
            <select
              className={selectClass}
              value={activeFamily ?? ""}
              onChange={(e) => onFamily(e.target.value || undefined)}
            >
              <option value="">All families</option>
              {rows.map((r) => (
                <option key={r.family} value={r.family}>
                  {r.family}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Seed
            <select
              className={selectClass}
              value={activeSeed ?? ""}
              onChange={(e) => onSeed(e.target.value === "" ? undefined : Number(e.target.value))}
            >
              <option value="">All seeds</option>
              {seeds.map((s) => (
                <option key={s} value={s}>
                  Seed {s}
                </option>
              ))}
            </select>
          </label>
        </div>
        <ul className="max-h-[28rem] overflow-y-auto border-t border-border">
          {shown.map((e) => (
            <li key={`${e.task_id}|${e.seed}`} className="border-b border-border last:border-b-0">
              <details>
                <summary className="grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-1 px-6 py-3.5 text-sm sm:px-8 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
                  <span className="min-w-0 truncate tabular-nums">{e.task_id}</span>
                  <span className="tabular-nums text-xs text-muted-foreground">seed {e.seed}</span>
                  <span className="tabular-nums text-xs">
                    <span className="text-agent-base">Original {e.base.reward.toFixed(2)}</span>
                    <span className="text-muted-foreground">
                      {" "}
                      {e.base.solved ? "solved" : "not solved"}
                    </span>
                  </span>
                  <span className="tabular-nums text-xs">
                    <span className="text-agent-trained">After {e.trained.reward.toFixed(2)}</span>
                    <span className="text-muted-foreground">
                      {" "}
                      {e.trained.solved ? "solved" : "not solved"}
                    </span>
                  </span>
                </summary>
                <div className="bg-muted/50 px-6 py-6 sm:px-8">
                  <TimelinePair episode={e} />
                </div>
              </details>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
