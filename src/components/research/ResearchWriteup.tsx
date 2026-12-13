import type { CSSProperties, ReactNode } from "react";

import { CodeBlock, CopyText, InlineCode } from "@/components/research/CodeBlock";
import { ComparisonChart } from "@/components/research/ComparisonChart";
import { LoopDiagram, PipelineDiagram } from "@/components/research/Diagrams";
import { RepairWalkthrough } from "@/components/research/RepairWalkthrough";
import { Reveal } from "@/components/Reveal";
import {
  ARTIFACTS,
  COMMANDS,
  FROZEN_WEIGHTS_URL,
  EFFICIENCY,
  EFFICIENCY_SOURCES,
  FINAL,
  FINAL_LABEL,
  FINAL_SIDES,
  RESEARCH,
  STAGES,
  STAGE_LABEL,
  SUITES,
  finalResult,
  formatEfficiency,
  formatPercent,
  formatReward,
  pointDifference,
  reductionPercent,
  solveRatio,
  toolCallsSaved,
  viewResult,
  type FinalSide,
  type Stage,
} from "@/lib/research";
import { cn } from "@/lib/utils";

// Article-only tokens: a middle colour for the SFT stage and a fixed-width face for code.
const ARTICLE_TOKENS = {
  "--research-sft": "oklch(0.55 0.13 55)",
  "--research-mono":
    '"Geist Mono Variable", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
} as CSSProperties;

const STAGE_TEXT: Record<Stage, string> = {
  original: "text-agent-base",
  sft: "text-(--research-sft)",
  grpo: "text-agent-trained",
};

const SIDE_TEXT: Record<FinalSide, string> = {
  original: "text-agent-base",
  checkpoint: "text-agent-trained",
};

const prose = "max-w-3xl space-y-5 text-lg text-pretty text-muted-foreground";
const strong = "font-semibold text-foreground";

function A({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="rounded-sm text-foreground underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
    >
      {children}
    </a>
  );
}

function B({ children }: { children: ReactNode }) {
  return <strong className={strong}>{children}</strong>;
}

function Section({
  id,
  number,
  title,
  children,
}: {
  id: string;
  number: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="scroll-mt-16 border-t border-border py-16 sm:py-24">
      <Reveal>
        <h3 id={id} className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          <span className="mb-3 block text-base font-medium text-muted-foreground tabular-nums">
            {number}
          </span>
          {title}
        </h3>
      </Reveal>
      <div className="mt-8 space-y-10">{children}</div>
    </section>
  );
}

function Sub({ id, children, deeper }: { id: string; children: ReactNode; deeper?: boolean }) {
  if (deeper) {
    return (
      <h5 id={id} className="scroll-mt-16 pt-2 text-xl font-semibold tracking-tight text-foreground">
        {children}
      </h5>
    );
  }
  return (
    <h4 id={id} className="scroll-mt-16 pt-4 text-2xl font-semibold tracking-tight text-foreground">
      {children}
    </h4>
  );
}

function Table({
  caption,
  head,
  rows,
  numeric = true,
  minWidth = "min-w-[560px]",
}: {
  caption: string;
  head: ReactNode[];
  rows: { key: string; cells: ReactNode[]; bold?: boolean }[];
  numeric?: boolean;
  minWidth?: string;
}) {
  return (
    <div
      role="region"
      aria-label={caption}
      tabIndex={0}
      className="overflow-x-auto rounded-3xl border border-border bg-card focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
    >
      <table className={cn("w-full text-sm", minWidth)}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-border text-left text-xs text-muted-foreground">
            {head.map((h, i) => (
              <th
                key={i}
                scope="col"
                className={cn("px-6 py-4 font-medium sm:px-8", numeric && i > 0 && "text-right")}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {rows.map((r) => (
            <tr key={r.key} className={cn("border-b border-border last:border-b-0", r.bold && "font-semibold")}>
              {r.cells.map((c, i) =>
                i === 0 ? (
                  <th
                    key={i}
                    scope="row"
                    className={cn("px-6 py-4 text-left align-top sm:px-8", r.bold ? "font-semibold" : "font-normal")}
                  >
                    {c}
                  </th>
                ) : (
                  <td key={i} className={cn("px-6 py-4 align-top sm:px-8", numeric && "text-right whitespace-nowrap")}>
                    {c}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const stageHead = (first: string): ReactNode[] => [
  first,
  ...STAGES.map((s) => (
    <span key={s} className={STAGE_TEXT[s]}>
      {STAGE_LABEL[s]}
    </span>
  )),
];

export function ResearchWriteup() {
  const overall = viewResult("overall");
  const final = finalResult("overall");
  const realDigits = {
    episodes: FINAL.suites.transfer.episodes + FINAL.suites.modelzoo.episodes,
    original: FINAL.suites.transfer.solved.original + FINAL.suites.modelzoo.solved.original,
    checkpoint: FINAL.suites.transfer.solved.checkpoint + FINAL.suites.modelzoo.solved.checkpoint,
  };
  const { example, ids } = RESEARCH;
  const views = [...SUITES, "overall" as const];

  return (
    <section
      id="research-writeup"
      aria-labelledby="research-title"
      style={ARTICLE_TOKENS}
      className="scroll-mt-16 border-t border-border"
    >
      <article className="mx-auto max-w-5xl px-5 sm:px-8">
        <header className="py-24 sm:py-32">
          <Reveal>
            <p className="mb-3 text-lg font-semibold tracking-tight">Team Trifecta</p>
            <p className="text-base font-medium text-muted-foreground">
              White Circle Halo Competition 2026 · NVIDIA Nemotron post-training
            </p>
            <h2
              id="research-title"
              className="mt-5 max-w-3xl text-4xl leading-[1.08] font-semibold tracking-[-0.03em] sm:text-5xl lg:text-6xl"
            >
              <span className="block">Gradient Free</span>{" "}
              <span className="block"><span className="whitespace-nowrap">Weight Space</span> Programming</span>{" "}
              <span className="mt-4 block text-xl leading-snug font-normal tracking-normal text-muted-foreground sm:mt-5 sm:text-2xl">
                with Nemotron-Orchestrator-8B
              </span>
            </h2>
            <p className="mt-8 text-lg">Pranav V · Uthaya Murthy · Varghese K James</p>
            <p className="mt-1 text-base text-muted-foreground">Team lead: @Son-Of-Zeus</p>
          </Reveal>
          <Reveal className={cn(prose, "mt-12")}>
            <p className="text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
              A digit classifier gets all 256 probe images wrong. You have 15 turns to fix it. Can
              you change its behavior by editing its weights directly, without taking a single
              gradient step on the classifier?
            </p>
            <p>
              We call this <B>gradient free weight space programming</B>. Nemotron writes Python to
              inspect another network, try changes to its weights and measure what happens. In the
              repair above, the original agent left the damaged layer unchanged. The post-trained
              agent reversed the signs of that layer’s weights and refitted the output layer. The
              classifier then read <B>241 of 256 digits correctly</B>.
            </p>
            <p>
              Across {final.episodes} evaluation episodes, our post-trained model increased its
              solve rate from{" "}
              <B>
                {formatPercent(final.solved.original, final.episodes)} to{" "}
                {formatPercent(final.solved.checkpoint, final.episodes)}
              </B>
              , solving {final.solved.checkpoint - final.solved.original} additional episodes. On
              independently pretrained MNIST networks from ModelZoo, it doubled the number of
              successful solutions.
            </p>
          </Reveal>
        </header>

        <Section id="research-01-inside-the-repair" number="01" title="Inside the repair">
          <Reveal>
            <p className="max-w-3xl rounded-2xl bg-muted px-6 py-5 text-base text-pretty text-muted-foreground">
              The replay, Python excerpt and three-stage example below come from the earlier
              training-stage evaluation. Section 05 reports the final paired benchmark separately.
            </p>
          </Reveal>
          <Reveal className={prose}>
            <p>
              The replay follows <InlineCode>{example.taskId}</InlineCode>, sampling seed{" "}
              {example.seed}. We started with a pretrained MNIST convolutional network from
              ModelZoo. A sign reversal in one layer had disrupted its predictions. Both agents
              could examine the same labeled examples, which we call the probe set.
            </p>
            <p>
              Checkpoint 64 first measured accuracy and inspected the layers. Then it tried two
              changes to each candidate weight tensor. Multiplying by −1 tested whether the signs
              were wrong. Multiplying by 0.2 tested whether reducing the magnitude helped. After
              measuring each candidate, it reversed the trial edit so that the next candidate
              started from the same state.
            </p>
            <p>
              Here is the function the agent actually ran, copied from its second Python call. The
              surrounding code supplied the layer helpers and ran the search with gradient tracking
              disabled.
            </p>
          </Reveal>
          <Reveal>
            <RepairWalkthrough />
          </Reveal>
          <Reveal className={prose}>
            <p>
              The agent kept the best edit that cleared its improvement threshold and repeated the
              search for up to three rounds. It also checked for outliers. For the final layer, it
              used <B>closed-form ridge regression</B>. It took the features produced by the
              network and the known probe labels, then solved a system of linear equations for the
              output weights and bias. This let it refit the layer without gradient descent.
            </p>
          </Reveal>
          <Reveal>
            <Table
              caption="Measurement on this example"
              head={stageHead("Measurement on this example")}
              rows={[
                {
                  key: "turns",
                  cells: ["Agent turns", ...STAGES.map((s) => example.turns[s])],
                },
                {
                  key: "reward",
                  cells: [
                    "Task reward (hidden evaluation)",
                    ...STAGES.map((s) => formatReward(example.reward[s])),
                  ],
                },
              ]}
            />
          </Reveal>
          <Reveal className={prose}>
            <p>
              The replay reconstructs the recorded edits and displays 20 probe images, two per
              digit.
            </p>
          </Reveal>
          <dl className="grid gap-5 sm:grid-cols-2">
            <Reveal>
              <div className="h-full rounded-3xl bg-muted p-8">
                <dt className="text-base font-semibold">Probe set</dt>
                <dd className="mt-3 text-base text-pretty text-muted-foreground">
                  The <B>0/256 and 241/256</B> figures measure accuracy across the entire probe
                  set.
                </dd>
              </div>
            </Reveal>
            <Reveal delay={120}>
              <div className="h-full rounded-3xl bg-muted p-8">
                <dt className="text-base font-semibold">Hidden evaluation</dt>
                <dd className="mt-3 text-base text-pretty text-muted-foreground">
                  Because the agent used these examples to choose edits, we checked the submitted
                  repair on separate hidden inputs. The last row reports the task reward on that
                  evaluation.
                </dd>
              </div>
            </Reveal>
          </dl>
        </Section>

        <Section id="research-02-tasks" number="02" title="How we built the tasks">
          <Reveal className={prose}>
            <p>
              We built WSP-Python to test whether an agent can translate a behavior request into a
              change in the weights. Each task supplies a target network, a request, probe examples
              and a scoring function. Task seeds define how we generate each network. We also froze
              the starting weights for the published tasks because training a network from the same
              seed on different CPUs can produce different weights.
            </p>
            <p>
              The agent has two tools. <InlineCode>run_python</InlineCode> executes code and
              preserves variables between calls. <InlineCode>submit</InlineCode> sends the answer
              or edited network to the evaluator. For repairs, the evaluator runs the network on
              inputs the agent has not seen. Other tasks check a specific constraint, such as the
              amount of pruning or the requested class mapping.
            </p>
          </Reveal>
          <Reveal>
            <LoopDiagram />
          </Reveal>
          <Reveal className={prose}>
            <p>
              The tasks include restoring damaged weights, diagnosing faults, pruning parameters,
              suppressing or remapping classes, building logic functions and combining several
              repairs. A single policy has to decide what to measure, which operation to try and
              when to stop.
            </p>
          </Reveal>
        </Section>

        <Section id="research-03-training" number="03" title="How we trained the agent">
          <Reveal>
            <PipelineDiagram />
          </Reveal>
          <Reveal className={prose}>
            <p>
              We used gradient-based training to teach Nemotron this skill. “Gradient free”
              describes how the agent edits the target network. During GRPO, attempts that used
              prohibited gradient or optimizer operations on the target received the minimum
              training reward. The benchmark reports task success.
            </p>
            <Sub id="research-03-sft">Supervised fine-tuning</Sub>
            <p>
              We wrote solvers that use the same tools as the agent. We recorded their Python
              calls, observations and submissions. The resulting dataset contained{" "}
              <B>885 demonstrations</B> before a 5% validation split, with 780 examples on
              multilayer perceptrons and 105 on synthetic convolutional networks.
            </p>
            <p>
              We trained a low-rank adapter with Halo 1.3.0, selected epoch two at step 106 and
              merged the adapter into the NVIDIA model. This gave the next stage a starting policy
              that already knew how to inspect tensors and submit edits.
            </p>
          </Reveal>
          <Reveal className={prose}>
            <Sub id="research-03-grpo">Online reinforcement learning</Sub>
            <p>
              We trained a fresh adapter on the merged model using Group Relative Policy
              Optimization (GRPO). For each prompt, the policy generated eight attempts. Each
              attempt ran in its own environment. We compared their rewards to update the policy.
            </p>
            <p>
              The verifier scored the result. During training, a Python exception cost 0.05 per
              turn, an identical code repeat cost 0.10 and failure to submit cost 0.15. We also
              penalized unfinished reasoning and tool-use failures. The reward had a floor of −1.
              The evaluation tables use the task verifier’s score, separate from these training
              penalties.
            </p>
          </Reveal>
          <Reveal>
            <Table
              caption="Training settings"
              head={[
                "Setting",
                <span key="sft" className={STAGE_TEXT.sft}>
                  SFT v3
                </span>,
                <span key="grpo" className={STAGE_TEXT.grpo}>
                  GRPO v4
                </span>,
              ]}
              rows={RESEARCH.settings.map((s) => ({ key: s.name, cells: [s.name, s.sft, s.grpo] }))}
              minWidth="min-w-[440px]"
            />
          </Reveal>
        </Section>

        <Section id="research-04-benchmarks" number="04" title="What each benchmark tests">
          <div className="grid gap-5 md:grid-cols-3">
            <Reveal>
              <div className="h-full rounded-3xl bg-muted p-8">
                <h4 className="text-lg font-semibold tracking-tight">
                  Hard · {RESEARCH.suites.hard.tasks} tasks
                </h4>
                <p className="mt-3 text-base text-pretty text-muted-foreground">
                  Can the agent apply familiar techniques when the network changes? In one
                  classifier family, training networks have six inputs, two hidden layers and four
                  outputs. Hard networks have eight inputs, three hidden layers and five outputs.
                  The suite also includes compound repairs.
                </p>
              </div>
            </Reveal>
            <Reveal delay={100}>
              <div className="h-full rounded-3xl bg-muted p-8">
                <h4 className="text-lg font-semibold tracking-tight">
                  Transfer · {RESEARCH.suites.transfer.tasks} tasks
                </h4>
                <p className="mt-3 text-base text-pretty text-muted-foreground">
                  Can the agent edit representations learned from real examples? We trained
                  convolutional classifiers on the scikit-learn digits dataset and gave the agent
                  tasks on those networks.
                </p>
              </div>
            </Reveal>
            <Reveal delay={200}>
              <div className="h-full rounded-3xl bg-muted p-8">
                <h4 className="text-lg font-semibold tracking-tight">
                  ModelZoo MNIST · {RESEARCH.suites.modelzoo.tasks} tasks
                </h4>
                <p className="mt-3 text-base text-pretty text-muted-foreground">
                  Can the agent work on classifiers trained independently of our generator? We took
                  pretrained MNIST networks from Schürholt and colleagues and applied controlled
                  changes. This is the suite shown in the interactive replay.
                </p>
              </div>
            </Reveal>
          </div>
        </Section>

        <Section id="research-05-results" number="05" title="Evaluation results">
          <Reveal className={prose}>
            <Sub id="research-05-final">Final paired benchmark</Sub>
            <p>
              We evaluated the original Nemotron and GRPO v4 checkpoint 64 in the same Hugging Face
              job on one NVIDIA H200. Each model attempted the same 118 tasks with three sampling
              seeds. We verified that the task IDs, initial network hashes and sampling settings
              matched across all {final.episodes} pairs. An episode counts as solved when its
              reward reaches <B>{RESEARCH.solvedThreshold}</B>. Each episode has equal weight.
            </p>
            <p>
              Checkpoint 64 solved{" "}
              <B>
                {final.solved.checkpoint} of {final.episodes} episodes
              </B>
              , compared with <B>{final.solved.original}</B> for the original model. That is a gain
              of{" "}
              <B>
                {pointDifference(final.solved.original, final.solved.checkpoint, final.episodes)}{" "}
                percentage points
              </B>
              , or <B>{solveRatio(final.solved.original, final.solved.checkpoint)}×</B> the
              original solve rate.
            </p>
          </Reveal>
          <Reveal>
            <Table
              caption="Final paired benchmark: episodes solved and mean reward by suite"
              head={[
                "Suite",
                ...FINAL_SIDES.map((side) => (
                  <span key={`s-${side}`} className={SIDE_TEXT[side]}>
                    {FINAL_LABEL[side]} solved
                  </span>
                )),
                ...FINAL_SIDES.map((side) => (
                  <span key={`r-${side}`} className={SIDE_TEXT[side]}>
                    {FINAL_LABEL[side]} mean reward
                  </span>
                )),
              ]}
              rows={views.map((v) => {
                const r = finalResult(v);
                return {
                  key: v,
                  bold: v === "overall",
                  cells: [
                    r.label,
                    ...FINAL_SIDES.map(
                      (side) =>
                        `${r.solved[side]}/${r.episodes} · ${formatPercent(r.solved[side], r.episodes)}`,
                    ),
                    ...FINAL_SIDES.map((side) => formatReward(r.meanReward[side])),
                  ],
                };
              })}
              minWidth="min-w-[820px]"
            />
          </Reveal>
          <Reveal>
            <Table
              caption="Final paired benchmark: episodes solved by sampling seed"
              head={[
                "Sampling seed",
                ...FINAL_SIDES.map((side) => (
                  <span key={side} className={SIDE_TEXT[side]}>
                    {FINAL_LABEL[side]}
                  </span>
                )),
              ]}
              rows={FINAL.seeds.map((row) => ({
                key: String(row.seed),
                cells: [row.seed, ...FINAL_SIDES.map((side) => `${row.solved[side]}/${row.tasks}`)],
              }))}
              minWidth="min-w-[360px]"
            />
          </Reveal>
          <Reveal className={prose}>
            <p>
              The two evaluations produced the same ModelZoo solve totals,{" "}
              <B>
                {FINAL.suites.modelzoo.solved.original} and {FINAL.suites.modelzoo.solved.checkpoint}
              </B>
              . Individual attempts differed, so the replay and downloadable demo data describe the
              earlier run.
            </p>
          </Reveal>

          <Reveal className={cn(prose, "border-t border-border pt-10")}>
            <Sub id="research-05-efficiency">Agent efficiency</Sub>
            <p>
              Post-training also improved how efficiently Nemotron approached each task. Across the
              same {final.episodes} evaluation episodes, the trained agent solved{" "}
              <B>{final.solved.checkpoint - final.solved.original} additional episodes</B> while
              making <B>{toolCallsSaved().toLocaleString("en-US")} fewer tool calls</B>.
            </p>
          </Reveal>
          <Reveal>
            <Table
              caption="Agent efficiency in the final paired benchmark"
              head={[
                "Metric",
                <span key="o" className={SIDE_TEXT.original}>
                  Original Nemotron
                </span>,
                <span key="c" className={SIDE_TEXT.checkpoint}>
                  GRPO checkpoint 64
                </span>,
                "Reduction",
              ]}
              rows={EFFICIENCY.map((row) => ({
                key: row.key,
                cells: [
                  row.label,
                  formatEfficiency(row, "original"),
                  formatEfficiency(row, "checkpoint"),
                  <span
                    key="r"
                    data-testid={`efficiency-reduction-${row.key}`}
                    className="font-medium text-agent-trained"
                  >
                    <span aria-hidden className="mr-1 font-normal opacity-60">
                      ↓
                    </span>
                    {reductionPercent(row)}
                  </span>,
                ],
              }))}
              minWidth="min-w-[620px]"
            />
          </Reveal>
          <Reveal className={prose}>
            <p>
              The trained agent reached solutions with fewer interactions overall. Python calls fell
              by nearly half while the solve rate increased from{" "}
              {formatPercent(final.solved.original, final.episodes)} to{" "}
              {formatPercent(final.solved.checkpoint, final.episodes)}. Both models evaluated the
              same tasks and sampling seeds sequentially on a single H200. Wall time reflects this
              paired evaluation run and may vary across serving configurations.
            </p>
            <ul className="space-y-1 text-sm">
              {EFFICIENCY_SOURCES.map((source) => (
                <li key={source.href}>
                  <A href={source.href}>{source.label}</A>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal className={cn(prose, "border-t border-border pt-10")}>
            <Sub id="research-05-earlier">Earlier experiment · Training-stage comparison</Sub>
            <p>
              We used three earlier runs to examine the contribution of supervised fine-tuning and
              GRPO. The SFT checkpoint was evaluated only in this comparison. All{" "}
              {overall.episodes} combinations of task ID, sampling seed and initial network hash
              matched across these three runs. We kept their results together so that each stage is
              compared within the same experiment.
            </p>
          </Reveal>
          <Reveal>
            <ComparisonChart />
          </Reveal>

          <Reveal className="space-y-6">
            <Sub id="research-05-solved" deeper>Episodes solved</Sub>
            <Table
              caption="Earlier training-stage comparison: episodes solved by suite and stage"
              head={stageHead("Suite")}
              rows={views.map((v) => {
                const r = viewResult(v);
                return {
                  key: v,
                  bold: v === "overall",
                  cells: [
                    r.label,
                    ...STAGES.map(
                      (s) => `${r.solved[s]}/${r.episodes} · ${formatPercent(r.solved[s], r.episodes)}`,
                    ),
                  ],
                };
              })}
              minWidth="min-w-[680px]"
            />
          </Reveal>
          <Reveal className={prose}>
            <p>
              <B>Most of the gain came during supervised training.</B> SFT added 143 net solves.
              GRPO added nine more, five on Transfer and four on ModelZoo. Hard stayed at 91
              solves. The full pipeline gained{" "}
              <B>
                {pointDifference(overall.solved.original, overall.solved.grpo, overall.episodes)}{" "}
                percentage points
              </B>{" "}
              over the original model. The incremental gain after SFT was{" "}
              <B>
                {pointDifference(overall.solved.sft, overall.solved.grpo, overall.episodes)}{" "}
                percentage points
              </B>
              , calculated from the counts before rounding.
            </p>
          </Reveal>

          <Reveal className="space-y-6">
            <Sub id="research-05-reward" deeper>Mean reward</Sub>
            <p className={prose}>
              A partial repair can improve a classifier without crossing the solve threshold. Mean
              reward captures that difference.
            </p>
            <Table
              caption="Earlier training-stage comparison: mean reward by suite and stage"
              head={stageHead("Suite")}
              rows={views.map((v) => {
                const r = viewResult(v);
                return {
                  key: v,
                  bold: v === "overall",
                  cells: [r.label, ...STAGES.map((s) => formatReward(r.meanReward[s]))],
                };
              })}
            />
            <p className={prose}>
              Transfer showed the clearest improvement in mean reward after GRPO. On ModelZoo, four
              additional solves came with a small change in mean reward. This is why we report both
              measures.
            </p>
          </Reveal>

          <Reveal className="space-y-6">
            <Sub id="research-05-seeds" deeper>Consistency across sampling seeds</Sub>
            <Table
              caption="Earlier training-stage comparison: episodes solved by sampling seed and stage"
              head={stageHead("Seed")}
              rows={RESEARCH.seeds.map((row) => ({
                key: String(row.seed),
                cells: [row.seed, ...STAGES.map((s) => `${row.solved[s]}/${row.tasks}`)],
              }))}
              minWidth="min-w-[440px]"
            />
            <p className={prose}>
              Each seed covers the same 118 tasks. These results describe variation across sampled
              attempts on a fixed set. Fresh tasks are a separate test of generalization.
            </p>
          </Reveal>
        </Section>

        <Section id="research-06-applications" number="06" title="Where this could help">
          <Reveal className={prose}>
            <p>
              An engineer investigating a failing classifier could use weight space programming to
              test a repair on a copy. The agent could return the exact tensor edits and the
              measurements that led it to keep them. The engineer could then check the modified
              network on separate examples before deciding whether to use the edit.
            </p>
            <p>
              We tested this workflow on small networks under controlled conditions. In the final
              paired benchmark, the original model solved {realDigits.original} of{" "}
              {realDigits.episodes} episodes across Transfer and ModelZoo. Checkpoint 64 solved{" "}
              {realDigits.checkpoint}. The next question is whether an agent can do this when the
              cause of a failure is unknown and several changes interact.
            </p>
          </Reveal>
          <Reveal>
            <div className="rounded-3xl border border-dashed border-input p-8 sm:p-10">
              <p className="inline-flex rounded-full bg-muted px-3 py-1 text-xs font-semibold tracking-wide uppercase">
                Proposed experiment · not yet evaluated
              </p>
              <h4
                id="research-06-future-work"
                className="mt-5 text-2xl font-semibold tracking-tight text-balance"
              >
                Future work · Editing language model weights
              </h4>
              <div className={cn(prose, "mt-5 text-base")}>
                <p>
                  In this study, Nemotron edits small classifiers. A next step is to give it a
                  language model to edit. For example, could the agent update one outdated fact in
                  a small open-weight LLM while preserving its answers to unrelated questions?
                </p>
                <p>
                  We would start with a copy of the model and restrict edits to a few candidate
                  layers. The agent could try a low-rank weight update and check its effect on a
                  small set of prompts. We would then test the change on unseen paraphrases,
                  related facts that should stay the same and a broader set of language tasks. We
                  would measure how often the edit works, how often it changes unrelated answers
                  and whether it survives several successive edits.
                </p>
                <p className="font-medium text-foreground">
                  This is a proposed experiment. We have not yet evaluated the agent on LLM weight
                  editing.
                </p>
              </div>
            </div>
          </Reveal>
        </Section>

        <Section id="research-07-limitations" number="07" title="Limitations">
          <dl className="grid gap-x-10 gap-y-10 md:grid-cols-2">
            <Reveal>
              <dt className="text-lg font-semibold tracking-tight">Task diversity</dt>
              <dd className="mt-3 text-base text-pretty text-muted-foreground">
                Some hard tasks use familiar instructions and objectives, but different network
                weights can require different repairs. Our strongest evidence of transfer comes
                from ModelZoo, where checkpoint 64 solved {FINAL.suites.modelzoo.solved.checkpoint}{" "}
                of {FINAL.suites.modelzoo.episodes} episodes on independently pretrained MNIST
                networks, up from {FINAL.suites.modelzoo.solved.original} for the original model.
              </dd>
            </Reveal>
            <Reveal delay={100}>
              <dt className="text-lg font-semibold tracking-tight">Scale and scope</dt>
              <dd className="mt-3 text-base text-pretty text-muted-foreground">
                We studied small multilayer perceptrons and convolutional networks. We have yet to
                establish how well this approach works on large transformers or production
                failures.
              </dd>
            </Reveal>
            <Reveal>
              <dt className="text-lg font-semibold tracking-tight">
                Interface and general capabilities
              </dt>
              <dd className="mt-3 text-base text-pretty text-muted-foreground">
                Across a preliminary evaluation covering instruction following, general knowledge,
                mathematics and tool selection, the post-trained model passed 68 of 72 checks, compared
                with 72 for the base model. Three of the four missed checks contained correct
                answers with additional formatting. Both models achieved full scores on general
                knowledge and tool selection. Broader capability retention and transfer to unfamiliar
                interfaces require further evaluation.
              </dd>
            </Reveal>
            <Reveal delay={100}>
              <dt className="text-lg font-semibold tracking-tight">Attribution</dt>
              <dd className="mt-3 text-base text-pretty text-muted-foreground">
                The stage comparison shows how performance changed at each checkpoint. It cannot
                isolate the effect of individual reward penalties. We would need controlled
                training runs with one change at a time to answer that question.
              </dd>
            </Reveal>
          </dl>
        </Section>

        <Section id="research-08-reproduce" number="08" title="Reproducing the experiment">
          <Reveal className="space-y-6">
            <Sub id="research-08-artifacts">Model and data</Sub>
            <Table
              caption="Model and data artifacts"
              numeric={false}
              head={["Artifact", "Identifier or version"]}
              minWidth="min-w-[640px]"
              rows={[
                {
                  key: "original",
                  cells: [
                    "Original model",
                    <A
                      key="a"
                      href={`https://huggingface.co/nvidia/Nemotron-Orchestrator-8B/tree/${ids.originalRevision}`}
                    >
                      NVIDIA Nemotron-Orchestrator-8B
                    </A>,
                  ],
                },
                ...ARTIFACTS.map((artifact) => ({
                  key: artifact.label,
                  cells: [
                    artifact.label,
                    <div key="a" className="break-all">
                      <A href={artifact.href}>{artifact.repo}</A> ·{" "}
                      <InlineCode>{artifact.revision}</InlineCode>
                    </div>,
                  ],
                })),
              ]}
            />
            <p className={prose}>
              Load the GRPO adapter on the <B>merged SFT epoch-two backbone</B>. Loading it
              directly on the original NVIDIA model skips the supervised stage.
            </p>
          </Reveal>

          <Reveal className="space-y-6">
            <Sub id="research-08-evaluation">Run the evaluation</Sub>
            <p className={prose}>
              For the final paired benchmark, we served the two models sequentially in one Hugging
              Face job on the same H200. We ran the scorer against each local vLLM endpoint with{" "}
              <InlineCode>--base-url http://127.0.0.1:8000/v1</InlineCode> and 16 workers. We
              compared the per-episode network hashes and sampling settings before calculating the
              results. The SFT-only run belongs to the earlier training-stage comparison.
            </p>
            <p className={prose}>
              Use the submission checkout with Python 3.12, PyTorch, NumPy, scikit-learn, the
              Hugging Face CLI and vLLM 0.32.0. We used NVIDIA H200 hardware. The model can execute
              arbitrary Python. Run the evaluator in a disposable environment without credentials
              or access to unrelated files. Stage the evaluation files outside the checkout and set{" "}
              <InlineCode>DATA</InlineCode> to their directory.
            </p>
            <p className={prose}>
              For the public release, we regenerated all 118 starting networks and verified their
              hashes against the original paired run. The release scorer downloads the{" "}
              <A href={FROZEN_WEIGHTS_URL}>frozen weights</A> and checks each task’s initial hash.
              All 118 matched on Linux and macOS. Sampling seeds control the agent’s responses. Use
              the same <InlineCode>--seeds</InlineCode> list for both models. The default is{" "}
              <InlineCode>0,1,2</InlineCode>. <InlineCode>DATA</InlineCode> points to the dataset’s{" "}
              <InlineCode>data/</InlineCode> directory. The scorer fetches the weight archive
              separately unless <InlineCode>--weights-file</InlineCode> is supplied.
            </p>
            <CodeBlock code={COMMANDS.score} language="bash" title="Score both models (shell)" />
            <p className={prose}>
              The scorer checks the input files and writes a summary and per-seed episode logs.
              Each run uses reasoning mode, seeds 0, 1 and 2, temperature 0.6, top-p 0.95 and a
              limit of 15 turns. The release scorer uses a 40,960-token context and up to 8,192
              output tokens per turn. For an existing isolated vLLM server, pass{" "}
              <InlineCode>--base-url http://HOST:8000/v1</InlineCode> and verify the served weights
              first.
            </p>
            <p className={prose}>
              To reproduce the intermediate comparison, serve the epoch-two SFT adapter on the
              original NVIDIA backbone under the name <InlineCode>ep2</InlineCode>. From the
              checkout root, use the same evaluation files and a fresh output directory.
            </p>
            <CodeBlock
              code={COMMANDS.evalRunner}
              language="bash"
              title="Evaluate the SFT epoch-two adapter (shell)"
            />
            <p className={prose}>
              The standalone <InlineCode>eval_runner</InlineCode> command shown here generates
              networks from the evaluation rows. It also accepts fresh rows in a separate data
              directory. Compare the initial hashes before treating these results as a matched
              comparison with the archived runs.
            </p>
            <p className={prose}>
              Compare the task-set hashes in the summaries before comparing scores. The archived
              runs used <CopyText text={ids.hashHard} label="Hard task-set hash" /> for Hard,{" "}
              <CopyText text={ids.hashTransfer} label="Transfer task-set hash" /> for Transfer and{" "}
              <CopyText text={ids.hashModelzoo} label="ModelZoo task-set hash" /> for ModelZoo.
            </p>
          </Reveal>

          <Reveal className="space-y-6">
            <Sub id="research-08-training">Training recipe</Sub>
            <p className={prose}>
              The generators are <InlineCode>editor/wsp_py/build_dataset_v2.py</InlineCode> and{" "}
              <InlineCode>editor/wsp_py/grpo_tasks.py</InlineCode>. Place{" "}
              <InlineCode>sft_v3_train.jsonl</InlineCode> and{" "}
              <InlineCode>grpo_v3_train.jsonl</InlineCode> in{" "}
              <InlineCode>editor/wsp_py/data/</InlineCode> in a scratch checkout. The two Halo
              recipes are <InlineCode>sft_orchestrator_wsp_py_v3.yaml</InlineCode> and{" "}
              <InlineCode>grpo_orchestrator_wsp_py_v4.yaml</InlineCode> under{" "}
              <InlineCode>editor/wsp_py/jobs/</InlineCode>.
            </p>
            <p className={prose}>
              Run SFT in Halo 1.3.0. Set <InlineCode>EP2</InlineCode> to the epoch-two adapter
              directory and <InlineCode>MERGED</InlineCode> to an empty output directory before
              merging.
            </p>
            <CodeBlock code={COMMANDS.sft} language="bash" title="Train SFT and merge (shell)" />
            <p className={prose}>
              For online GRPO, use a separate rollout GPU and trainer GPU. The following preview
              prints the two job commands without submitting them. Configure your own storage,
              point both jobs to the merged backbone and disable automatic Hub uploads for a local
              reproduction. See <InlineCode>editor/wsp_py/README.md</InlineCode> for the
              environment setup.
            </p>
            <CodeBlock code={COMMANDS.grpo} language="bash" title="Preview the GRPO jobs (shell)" />
          </Reveal>
        </Section>

        <Section id="research-09-platforms" number="09" title="Platforms used">
          <Reveal>
            <Table
              caption="Platforms used and their role in the project"
              numeric={false}
              head={["Platform", "Role in the project"]}
              rows={[
                ["White Circle Halo 1.3.0", "Supervised fine-tuning and online GRPO"],
                [
                  "Hugging Face Jobs",
                  "Rollout serving, training and evaluation. The GRPO v4 trainer and rollout server used two H200s and cost $52.03 together.",
                ],
                [
                  "Hugging Face Hub and storage buckets",
                  "Training data, checkpoints, run logs and evaluation artifacts",
                ],
                ["Modal", "H200 inference, approximately $120"],
                [
                  "NVIDIA Brev",
                  "Exploratory external benchmark runs, separate from the three suites reported here",
                ],
                ["Lovable", "Interactive ModelZoo replay, benchmark explorer and writeup"],
                ["GitHub", "Source control and submission code"],
                ["Codex and Grok Bot", "Coding, experiment support and review"],
              ].map(([platform, role]) => ({ key: platform ?? "", cells: [platform, role] }))}
            />
          </Reveal>
        </Section>

        <Section id="research-10-credits" number="10" title="Data and credits">
          <Reveal>
            <ul className="max-w-3xl space-y-5 text-base text-pretty text-muted-foreground">
              <li>
                <A href="https://huggingface.co/nvidia/Nemotron-Orchestrator-8B">
                  NVIDIA Nemotron-Orchestrator-8B
                </A>{" "}
                supplied the base weights. We used revision{" "}
                <CopyText text={ids.originalRevision} label="base model revision" />.
              </li>
              <li>
                <A href="https://github.com/whitecircle/halo">White Circle Halo</A> supplied the
                training framework.
              </li>
              <li>
                <A href="https://scikit-learn.org/stable/modules/generated/sklearn.datasets.load_digits.html">
                  Scikit-learn digits
                </A>{" "}
                supplied the 8 × 8 handwritten digit images for Transfer. Original source:{" "}
                <A href="https://doi.org/10.24432/C50P49">
                  E. Alpaydin and C. Kaynak, Optical Recognition of Handwritten Digits (1998), UCI
                  Machine Learning Repository
                </A>
                .
              </li>
              <li>
                Yann LeCun, Corinna Cortes and Christopher Burges created MNIST. We used the
                original test images and labels for the ModelZoo evaluation.
              </li>
              <li>
                <A href="https://doi.org/10.5281/zenodo.6632086">ModelZoo by Schürholt et al.</A>,
                NeurIPS 2022 Datasets and Benchmarks, supplied the{" "}
                <A href="https://zenodo.org/records/6632087">MNIST seed archive</A> under{" "}
                <A href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</A>. We modified
                pretrained networks to create the evaluation tasks and reconstructed the featured
                repair for the replay.
              </li>
            </ul>
          </Reveal>
        </Section>
      </article>
    </section>
  );
}
