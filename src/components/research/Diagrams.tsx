import { CopyText } from "@/components/research/CodeBlock";
import { LOOP_STEPS, RESEARCH } from "@/lib/research";

/** Arrow between diagram steps: points down in a stacked layout, right in a row. */
function Arrow({ rowFrom }: { rowFrom: "md" | "lg" }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className={`mx-auto h-6 w-6 shrink-0 rotate-90 text-muted-foreground ${
        rowFrom === "md" ? "md:mx-0 md:rotate-0" : "lg:mx-0 lg:mt-7 lg:rotate-0"
      }`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 12h15M13 6l6 6-6 6" />
    </svg>
  );
}

export function LoopDiagram() {
  return (
    <figure className="rounded-3xl bg-muted p-6 sm:p-8">
      <figcaption className="sr-only">The six steps of the interaction loop, in order.</figcaption>
      <ol className="flex flex-col gap-2 md:flex-row md:items-center">
        {LOOP_STEPS.map((label, i) => (
          <li key={label} className="contents">
            {i > 0 && <Arrow rowFrom="md" />}
            <span className="flex flex-1 items-center gap-3 rounded-2xl bg-background px-4 py-3 text-sm font-medium md:flex-col md:items-start md:gap-1">
              <span className="text-xs text-muted-foreground tabular-nums">{i + 1}</span>
              {label}
            </span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

const sft = RESEARCH.settings.map((s) => ({ name: s.name, value: s.sft }));
const grpo = RESEARCH.settings.map((s) => ({ name: s.name, value: s.grpo }));

function Settings({ rows }: { rows: { name: string; value: string }[] }) {
  return (
    <dl className="space-y-2 text-sm">
      {rows.map((r) => (
        <div key={r.name} className="flex justify-between gap-4">
          <dt className="text-muted-foreground">{r.name}</dt>
          <dd className="text-right tabular-nums">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Identifier({ label, text }: { label: string; text: string }) {
  return (
    <div className="text-sm">
      <p className="text-muted-foreground">{label}</p>
      <p className="mt-1">
        <CopyText text={text} label={label} />
      </p>
    </div>
  );
}

const STAGES = [
  {
    name: "Original Nemotron",
    note: "NVIDIA Nemotron-Orchestrator-8B",
    accent: "text-agent-base",
    body: <Identifier label="Revision" text={RESEARCH.ids.originalRevision} />,
  },
  {
    name: "SFT v3",
    note: "Supervised fine-tuning with Halo 1.3.0",
    accent: "text-(--research-sft)",
    body: <Settings rows={sft} />,
  },
  {
    name: "Merged epoch 2",
    note: "Backbone for the next stage",
    accent: "text-foreground",
    body: (
      <div className="space-y-3">
        <p className="text-sm text-pretty">
          We selected epoch two at step 106 and merged the adapter into the NVIDIA model.
        </p>
        <Identifier label="Model" text={RESEARCH.ids.mergedRepo} />
        <Identifier label="Revision" text={RESEARCH.ids.mergedRevision} />
      </div>
    ),
  },
  {
    name: "GRPO v4 step 64",
    note: "Online reinforcement learning",
    accent: "text-agent-trained",
    body: (
      <div className="space-y-3">
        <Settings rows={grpo} />
        <Identifier label="Adapter" text={RESEARCH.ids.grpoRepo} />
        <Identifier label="Revision" text={RESEARCH.ids.grpoRevision} />
      </div>
    ),
  },
];

export function PipelineDiagram() {
  return (
    <figure className="rounded-3xl bg-muted p-6 sm:p-8">
      <figcaption className="text-base font-semibold tracking-tight">Training stages</figcaption>
      <ol className="mt-5 flex flex-col gap-2 lg:flex-row lg:items-start">
        {STAGES.map((stage, i) => (
          <li key={stage.name} className="contents">
            {i > 0 && <Arrow rowFrom="lg" />}
            <details className="group min-w-0 flex-1 rounded-2xl bg-background">
              <summary className="cursor-pointer list-none rounded-2xl px-4 py-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden [&::-webkit-details-marker]:hidden">
                <span className={`block text-base font-semibold tracking-tight ${stage.accent}`}>
                  {stage.name}
                </span>
                <span className="mt-1 block text-sm text-muted-foreground">{stage.note}</span>
                <span className="mt-3 block text-xs font-medium underline underline-offset-4">
                  <span className="group-open:hidden">Show settings</span>
                  <span className="hidden group-open:inline">Hide settings</span>
                </span>
              </summary>
              <div className="border-t border-border px-4 py-4">{stage.body}</div>
            </details>
          </li>
        ))}
      </ol>
    </figure>
  );
}
