import { createFileRoute } from "@tanstack/react-router";

import { BenchmarkResults, DownloadLink } from "@/components/BenchmarkResults";
import { HeroFigure } from "@/components/HeroFigure";
import { ReplayStage } from "@/components/replay/ReplayStage";
import { ResearchWriteup } from "@/components/research/ResearchWriteup";
import { Reveal } from "@/components/Reveal";
import { TimelinePair } from "@/components/replay/Timeline";
import { SIDE_LABEL, findEpisode, getData, percent, summarize } from "@/lib/modelzoo";

const TITLE = "Gradient Free Weight Space Programming with Nemotron-Orchestrator-8B";
const DESCRIPTION =
  "Can Nemotron repair a damaged digit classifier by editing its weights directly, without gradient descent? Watch the original and post-trained agents tackle the same network.";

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

function Index() {
  const data = getData();
  const { replay } = data;
  const summary = summarize(data.episodes);
  // Shown only when the trained count is a whole multiple of the original count.
  const solvedRatio =
    summary.baseSolved > 0 && summary.trainedSolved % summary.baseSolved === 0
      ? summary.trainedSolved / summary.baseSolved
      : null;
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

  const sectionTitle = "text-4xl font-semibold tracking-tight text-balance sm:text-5xl";
  const navLink = "text-muted-foreground transition-colors hover:text-foreground";

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-12 max-w-[1240px] items-center justify-between gap-6 px-5 sm:px-8">
          <p className="truncate text-sm font-semibold tracking-tight">Team Trifecta</p>
          <nav aria-label="Sections" className="flex shrink-0 gap-3 text-xs sm:gap-8">
            <a href="#replay" className={navLink}>
              Replay
            </a>
            <a href="#task" className={navLink}>
              This task
            </a>
            <a href="#results" className={navLink}>
              Results
            </a>
            <a href="#details" className={navLink}>
              Details
            </a>
            <a href="#research-writeup" className={navLink}>
              Writeup
            </a>
          </nav>
        </div>
        <div aria-hidden className="scroll-progress absolute inset-x-0 -bottom-px h-px bg-foreground" />
      </header>

      <main>
        <section className="border-b border-paper-ink/10 bg-paper text-paper-ink">
          <div className="mx-auto max-w-[1240px] px-5 pt-12 pb-10 sm:px-8 sm:pt-16 sm:pb-12">
            <p className="font-mono text-xs tracking-[0.14em] text-paper-ink/60 uppercase">
              Team Trifecta <span aria-hidden className="mx-1.5">/</span> White Circle Halo
            </p>
            <h1 className="mt-6 text-[clamp(2.5rem,6.4vw,5rem)] leading-[1.02] font-semibold tracking-[-0.035em]">
              <span className="block">Gradient Free</span>{" "}
              <span className="block sm:whitespace-nowrap">
                <span className="whitespace-nowrap">Weight Space</span> Programming
              </span>
            </h1>

            <div className="mt-8 grid gap-x-14 gap-y-12 lg:grid-cols-[38fr_62fr]">
              <div>
                <p className="max-w-md text-lg leading-[1.65] text-pretty text-paper-ink/75">
                  We trained Nemotron-Orchestrator-8B to edit another network’s weights directly. In
                  this example, the trained agent repairs a digit classifier without gradient
                  descent.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
                  <a
                    href="#replay"
                    className="inline-flex h-11 items-center rounded-full bg-paper-ink px-6 text-base font-medium text-paper outline-hidden transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:ring-paper-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
                  >
                    Watch the repair <span aria-hidden className="ml-2">↓</span>
                  </a>
                  <a
                    href="#results"
                    className="rounded-sm text-base text-paper-ink/75 underline decoration-paper-ink/30 underline-offset-4 outline-hidden transition-colors hover:text-paper-ink hover:decoration-paper-ink focus-visible:ring-2 focus-visible:ring-paper-ink focus-visible:ring-offset-4 focus-visible:ring-offset-paper"
                  >
                    See results <span aria-hidden>↗</span>
                  </a>
                </div>
              </div>
              <HeroFigure replay={replay} />
            </div>

            <p className="mt-12 flex flex-wrap items-baseline gap-x-8 gap-y-2 border-t border-paper-ink/20 pt-4 text-sm text-paper-ink/65 tabular-nums">
              <span className="font-medium text-paper-ink">{data.suite}</span>
              <span className="flex flex-wrap items-baseline gap-x-3">
                <span>
                  Original {summary.baseSolved}/{summary.episodes} (
                  {percent(summary.baseSolved, summary.episodes)})
                </span>
                <span aria-hidden>→</span>
                <span className="sr-only">to</span>
                <span className="font-semibold text-agent-trained">
                  {SIDE_LABEL.trained} {summary.trainedSolved}/{summary.episodes} (
                  {percent(summary.trainedSolved, summary.episodes)})
                </span>
              </span>
              {solvedRatio !== null && (
                <span className="lg:ml-auto">{solvedRatio}× as many episodes solved</span>
              )}
            </p>
          </div>
        </section>
        <div aria-hidden className="h-10 sm:h-14" />

        <section
          id="replay"
          aria-label="Digit replay"
          className="mx-auto max-w-[1240px] scroll-mt-16 px-3 sm:px-8"
        >
          <ReplayStage replay={replay} />
          <p className="mx-auto mt-8 max-w-2xl text-center text-base text-pretty text-muted-foreground">
            The small CNN reads digits. The agents edit its weights. The trained agent used Halo
            SFT followed by GRPO v4, checkpoint 64.
          </p>
        </section>

        <section id="task" className="mx-auto max-w-5xl scroll-mt-16 px-5 py-24 sm:px-8 sm:py-32">
          <Reveal>
            <h2 className={sectionTitle}>On this repair task</h2>
            <p className="mt-4 max-w-2xl text-lg text-pretty text-muted-foreground">
              How many of the {replay.probeSize} probe digits the network read correctly after
              each agent’s repair attempt.
            </p>
          </Reveal>

          <dl className="mt-12 grid gap-5 sm:grid-cols-2">
            <Reveal>
              <div className="h-full rounded-3xl bg-muted p-8 sm:p-10">
                <dt className="text-base font-semibold text-agent-base">{SIDE_LABEL.base}</dt>
                <dd className="mt-6 text-6xl font-semibold tracking-tighter tabular-nums sm:text-7xl">
                  {replay.baseCorrect}/{replay.probeSize}
                </dd>
                <dd className="mt-3 text-base text-muted-foreground tabular-nums">
                  {percent(replay.baseCorrect, replay.probeSize)} of probe digits read correctly
                </dd>
              </div>
            </Reveal>
            <Reveal delay={120}>
              <div className="h-full rounded-3xl bg-muted p-8 sm:p-10">
                <dt className="text-base font-semibold text-agent-trained">{SIDE_LABEL.trained}</dt>
                <dd className="mt-6 text-6xl font-semibold tracking-tighter tabular-nums sm:text-7xl">
                  {replay.trainedCorrect}/{replay.probeSize}
                </dd>
                <dd className="mt-3 text-base text-muted-foreground tabular-nums">
                  {percent(replay.trainedCorrect, replay.probeSize)} of probe digits read correctly
                </dd>
              </div>
            </Reveal>
          </dl>

          <div className="mt-16 grid gap-10 md:grid-cols-3">
            <Reveal>
              <h3 className="text-lg font-semibold tracking-tight">One task, not the benchmark</h3>
              <p className="mt-3 text-base text-pretty text-muted-foreground">
                This is digit accuracy on a single task. The headline is a different measure: how
                many of the {summary.episodes} benchmark episodes each agent solved.
              </p>
            </Reveal>
            <Reveal delay={100}>
              <h3 className="text-lg font-semibold tracking-tight">Twenty examples</h3>
              <p className="mt-3 text-base text-pretty text-muted-foreground">
                The {replay.samples.length} digits in the replay are the first two probe images of
                each digit, in probe order. The headline is not calculated from them.
              </p>
            </Reveal>
            <Reveal delay={200}>
              <h3 className="text-lg font-semibold tracking-tight">How the replay is made</h3>
              <p className="mt-3 text-base text-pretty text-muted-foreground">
                It reconstructs the two network outcomes from the original network and the
                recorded edits. The original agent left the damaged layer unchanged. The trained
                agent corrected the sign and refit the output layer using ridge regression. No
                live language model runs here.
              </p>
            </Reveal>
          </div>

          {featured && (
            <Reveal className="mt-16">
              <details className="overflow-hidden rounded-3xl border border-border bg-card">
                <summary className="cursor-pointer p-6 text-lg font-semibold tracking-tight sm:px-8">
                  Agent actions
                  <span className="ml-3 text-sm font-normal text-muted-foreground">
                    {featured.base.timeline.length} versus {featured.trained.timeline.length} turns
                  </span>
                </summary>
                <div className="border-t border-border p-6 sm:p-8">
                  <TimelinePair episode={featured} />
                  <p className="mt-8 text-sm text-muted-foreground">
                    Tool names and final rewards as recorded for this episode ({replay.task_id},
                    seed {replay.seed}). No scores were recorded between turns.
                  </p>
                </div>
              </details>
            </Reveal>
          )}
        </section>

        <section id="results" className="scroll-mt-16 bg-muted/60">
          <div className="mx-auto max-w-5xl px-5 py-24 sm:px-8 sm:py-32">
            <Reveal className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <h2 className={sectionTitle}>Benchmark results</h2>
                <p className="mt-4 max-w-2xl text-lg text-pretty text-muted-foreground">
                  {summary.baseSolved} and {summary.trainedSolved} solves out of {summary.episodes}{" "}
                  paired episodes. An episode counts as solved when its reward reaches{" "}
                  {data.solved_threshold}. These totals always use every episode, whatever is
                  selected below.
                </p>
              </div>
              <DownloadLink />
            </Reveal>
            <Reveal className="mt-12">
              <BenchmarkResults
                episodes={data.episodes}
                summary={summary}
                family={search.family}
                seed={search.seed}
                onFamily={setFamily}
                onSeed={setSeed}
              />
            </Reveal>
          </div>
        </section>

        <section id="details" className="mx-auto max-w-5xl scroll-mt-16 px-5 py-24 sm:px-8 sm:py-32">
          <Reveal>
            <h2 className={sectionTitle}>Research details</h2>
          </Reveal>
          <div className="mt-12 grid gap-10 md:grid-cols-3">
            <Reveal>
              <h3 className="text-lg font-semibold tracking-tight">Replay source</h3>
              <p className="mt-3 text-base text-pretty text-muted-foreground">{replay.source}</p>
            </Reveal>
            <Reveal delay={100}>
              <h3 className="text-lg font-semibold tracking-tight">Digits</h3>
              <p className="mt-3 text-base text-pretty text-muted-foreground">{replay.dataset}</p>
            </Reveal>
            <Reveal delay={200}>
              <h3 className="text-lg font-semibold tracking-tight">Credit</h3>
              <p className="mt-3 text-base text-pretty break-words text-muted-foreground">
                {replay.credit}
              </p>
              <p className="mt-3 text-base text-pretty text-muted-foreground">
                Both agents started with the same damaged classifier. The original agent left its
                final layer unchanged. The trained agent repaired the layer. The replay
                reconstructs both outcomes.
              </p>
            </Reveal>
          </div>
          <Reveal className="mt-14 flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-border pt-8 text-sm">
            <a
              className="underline underline-offset-4"
              href="https://doi.org/10.5281/zenodo.6632086"
              target="_blank"
              rel="noreferrer"
            >
              ModelZoo dataset (doi.org/10.5281/zenodo.6632086)
            </a>
            <a
              className="underline underline-offset-4"
              href="https://creativecommons.org/licenses/by/4.0/"
              target="_blank"
              rel="noreferrer"
            >
              Licence: CC BY 4.0
            </a>
            <DownloadLink className="sm:ml-auto" />
          </Reveal>
        </section>

        <ResearchWriteup />
      </main>
    </div>
  );
}
