import { createFileRoute } from "@tanstack/react-router";

import { BenchmarkResults, DownloadLink } from "@/components/BenchmarkResults";
import { ReplayStage } from "@/components/replay/ReplayStage";
import { TimelinePair } from "@/components/replay/Timeline";
import { SIDE_LABEL, findEpisode, getData, percent, summarize } from "@/lib/modelzoo";

const TITLE = "Can an 8B model repair a neural network?";
const DESCRIPTION =
  "Original and post-trained Nemotron each tried to repair the same damaged digit classifier. Watch one handwritten digit travel through the repaired networks.";

interface ResultsSearch {
  family?: string;
  seed?: number;
}

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): ResultsSearch => {
    const out: ResultsSearch = {};
    const family = search["family"];
    if (typeof family === "string" && family !== "") out.family = family;
    const seed = search["seed"];
    if (seed !== undefined && seed !== "" && Number.isInteger(Number(seed))) out.seed = Number(seed);
    return out;
  },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function formatSetting(value: unknown): string {
  if (value === null || value === undefined) return "not set";
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "object") {
    return Object.entries(value)
      .map(([k, v]) => `${k}: ${String(v)}`)
      .join(", ");
  }
  return String(value);
}

function Index() {
  const data = getData();
  const { replay } = data;
  const summary = summarize(data.episodes);
  const featured = findEpisode(data.episodes, replay.task_id, replay.seed);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  const setFamily = (family: string | undefined) =>
    navigate({
      to: ".",
      search: (prev) => {
        const { family: _old, ...rest } = prev;
        return family === undefined ? rest : { ...rest, family };
      },
      replace: true,
      resetScroll: false,
    });
  const setSeed = (seed: number | undefined) =>
    navigate({
      to: ".",
      search: (prev) => {
        const { seed: _old, ...rest } = prev;
        return seed === undefined ? rest : { ...rest, seed };
      },
      replace: true,
      resetScroll: false,
    });

  return (
    <div className="min-h-screen">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-3 sm:px-6">
          <p className="font-mono text-xs text-muted-foreground">
            {data.suite} · agent repair study
          </p>
          <nav aria-label="Sections" className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <a href="#replay" className="hover:underline">
              Replay
            </a>
            <a href="#task" className="hover:underline">
              This task
            </a>
            <a href="#results" className="hover:underline">
              Results
            </a>
            <a href="#details" className="hover:underline">
              Details
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[1240px] px-4 sm:px-6">
        <section className="grid gap-x-12 gap-y-6 py-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div className="min-w-0">
            <h1 className="font-display text-4xl leading-[1.05] sm:text-5xl">{TITLE}</h1>
            <p className="mt-3 max-w-2xl text-base text-muted-foreground">
              Original Nemotron and post-trained Nemotron were each given the same damaged digit
              classifier and tried to repair it.
            </p>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              The small CNN reads digits. The agents edit its weights. The trained agent used Halo
              SFT followed by GRPO v4, checkpoint 64.
            </p>
          </div>
          <div>
            <p className="font-display text-6xl leading-none sm:text-7xl">
              <span className="text-agent-base">{summary.baseSolved}</span>
              <span aria-hidden className="text-muted-foreground">
                {" "}
                →{" "}
              </span>
              <span className="sr-only"> to </span>
              <span className="text-agent-trained">{summary.trainedSolved}</span>
              <span className="ml-3 font-sans text-xl font-medium tracking-tight">
                tasks solved
              </span>
            </p>
            <p className="mt-2 font-mono text-sm">
              {summary.episodes} paired {data.suite} episodes · {summary.tasks} tasks ×{" "}
              {summary.seeds} seeds
            </p>
            <p className="mt-1 font-mono text-xs text-muted-foreground">
              Solve rate: {SIDE_LABEL.base} {percent(summary.baseSolved, summary.episodes)} ·{" "}
              {SIDE_LABEL.trained} {percent(summary.trainedSolved, summary.episodes)}
            </p>
          </div>
        </section>

        <section id="replay" aria-label="Digit replay" className="scroll-mt-4">
          <ReplayStage replay={replay} />
        </section>

        <section id="task" className="scroll-mt-4 py-12">
          <h2 className="font-display text-3xl">On this repair task</h2>
          <p className="mt-1 font-mono text-xs text-muted-foreground">
            {replay.task_id} · seed {replay.seed}
          </p>
          <div className="mt-6 grid gap-8 lg:grid-cols-[auto_minmax(0,1fr)]">
            <dl className="grid grid-cols-2 gap-6 self-start">
              <div className="border-l-2 border-agent-base pl-4">
                <dt className="text-sm font-semibold text-agent-base">{SIDE_LABEL.base}</dt>
                <dd className="mt-1 font-mono text-3xl font-medium">
                  {replay.baseCorrect}/{replay.probeSize}
                </dd>
                <dd className="font-mono text-sm text-muted-foreground">
                  {percent(replay.baseCorrect, replay.probeSize)} of probe digits read correctly
                </dd>
              </div>
              <div className="border-l-2 border-agent-trained pl-4">
                <dt className="text-sm font-semibold text-agent-trained">{SIDE_LABEL.trained}</dt>
                <dd className="mt-1 font-mono text-3xl font-medium">
                  {replay.trainedCorrect}/{replay.probeSize}
                </dd>
                <dd className="font-mono text-sm text-muted-foreground">
                  {percent(replay.trainedCorrect, replay.probeSize)} of probe digits read correctly
                </dd>
              </div>
            </dl>
            <div className="max-w-2xl space-y-3 text-sm text-muted-foreground">
              <p>
                This is digit accuracy on one task: how many of the {replay.probeSize} probe images
                the network read correctly after each agent’s repair attempt. It is a different
                measure from the headline, which counts how many of the {summary.episodes} benchmark
                episodes each agent solved.
              </p>
              <p>
                The {replay.samples.length} examples in the replay are the first two probe images
                of each digit, in probe order. The headline is not calculated from them.
              </p>
              <p>
                The replay reconstructs the two network outcomes from the original network and the
                recorded edits. The original agent left the damaged layer unchanged. The trained
                agent corrected the sign and refit the output layer using ridge regression. No live
                language model runs here.
              </p>
            </div>
          </div>

          {featured && (
            <details className="mt-8 rounded-lg border border-border bg-card">
              <summary className="cursor-pointer p-4 text-base font-semibold">
                Agent actions
                <span className="ml-2 font-mono text-xs font-normal text-muted-foreground">
                  {featured.base.timeline.length} versus {featured.trained.timeline.length} turns
                </span>
              </summary>
              <div className="border-t border-border p-4">
                <TimelinePair episode={featured} />
                <p className="mt-4 text-xs text-muted-foreground">
                  Tool names and final rewards as recorded for this episode. No scores were
                  recorded between turns.
                </p>
              </div>
            </details>
          )}
        </section>

        <section id="results" className="scroll-mt-4 border-t border-border py-12">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl">Benchmark results</h2>
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                {summary.baseSolved} and {summary.trainedSolved} solves out of {summary.episodes}{" "}
                paired episodes. These totals always use every episode, whatever is selected below.
              </p>
            </div>
            <DownloadLink />
          </div>
          <BenchmarkResults
            episodes={data.episodes}
            summary={summary}
            family={search.family}
            seed={search.seed}
            onFamily={setFamily}
            onSeed={setSeed}
          />
        </section>

        <section id="details" className="scroll-mt-4 border-t border-border py-12">
          <h2 className="font-display text-3xl">Research details</h2>
          <div className="mt-6 grid gap-10 lg:grid-cols-2">
            <div>
              <h3 className="text-base font-semibold">Evaluation settings</h3>
              <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-1.5 text-sm">
                <dt className="text-muted-foreground">Original agent</dt>
                <dd className="font-mono break-words">{data.base_model}</dd>
                <dt className="text-muted-foreground">Trained agent</dt>
                <dd className="font-mono break-words">{data.trained_model}</dd>
                <dt className="text-muted-foreground">Solved when reward ≥</dt>
                <dd className="font-mono">{data.solved_threshold}</dd>
                {Object.entries(data.settings).map(([key, value]) => (
                  <div key={key} className="contents">
                    <dt className="font-mono text-muted-foreground">{key}</dt>
                    <dd className="font-mono break-words">{formatSetting(value)}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="space-y-6 text-sm">
              <div>
                <h3 className="text-base font-semibold">Replay source</h3>
                <p className="mt-2 text-muted-foreground">{replay.source}</p>
              </div>
              <div>
                <h3 className="text-base font-semibold">Digits</h3>
                <p className="mt-2 text-muted-foreground">{replay.dataset}</p>
              </div>
              <div>
                <h3 className="text-base font-semibold">Credit</h3>
                <p className="mt-2 text-muted-foreground">{replay.credit}</p>
                <p className="mt-2 text-muted-foreground">
                  The final layer shown in the replay was modified from the ModelZoo network by
                  each agent’s repair attempt, and the activations are reconstructed from that
                  network for these probe digits.
                </p>
                <ul className="mt-3 space-y-1">
                  <li>
                    <a
                      className="underline underline-offset-4"
                      href="https://doi.org/10.5281/zenodo.6632086"
                      target="_blank"
                      rel="noreferrer"
                    >
                      ModelZoo dataset: doi.org/10.5281/zenodo.6632086
                    </a>
                  </li>
                  <li>
                    <a
                      className="underline underline-offset-4"
                      href="https://creativecommons.org/licenses/by/4.0/"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Licence: CC BY 4.0
                    </a>
                  </li>
                </ul>
              </div>
              <DownloadLink />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
