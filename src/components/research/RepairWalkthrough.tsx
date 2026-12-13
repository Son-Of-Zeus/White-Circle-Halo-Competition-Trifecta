import { useState } from "react";

import { CodeBlock } from "@/components/research/CodeBlock";
import { REPAIR_CODE, REPAIR_STEPS } from "@/lib/research";
import { cn } from "@/lib/utils";

/** Steps through the recorded search, highlighting the lines each step refers to. Nothing is executed. */
export function RepairWalkthrough() {
  const [active, setActive] = useState<number | null>(null);
  const step = active === null ? undefined : REPAIR_STEPS[active];

  return (
    <div className="space-y-5">
      <CodeBlock
        code={REPAIR_CODE}
        language="python"
        title="The function the agent ran (Python)"
        {...(step ? { highlight: step.lines } : {})}
      />
      <div
        role="group"
        aria-labelledby="research-walkthrough-title"
        className="rounded-3xl bg-muted p-6 sm:p-8"
      >
        <h4 id="research-walkthrough-title" className="text-lg font-semibold tracking-tight">
          Walk through the search
        </h4>
        <ol className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {REPAIR_STEPS.map((s, i) => (
            <li key={s.title}>
              <button
                type="button"
                aria-pressed={active === i}
                aria-controls="research-walkthrough-detail"
                onClick={() => setActive(active === i ? null : i)}
                className={cn(
                  "flex h-full w-full items-baseline gap-3 rounded-2xl border px-4 py-3 text-left text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
                  active === i
                    ? "border-foreground bg-background font-semibold"
                    : "border-border bg-background/60 hover:bg-background",
                )}
              >
                <span className="text-muted-foreground tabular-nums">{i + 1}</span>
                <span>{s.title}</span>
              </button>
            </li>
          ))}
        </ol>
        <div id="research-walkthrough-detail" aria-live="polite" className="mt-5 min-h-12">
          {step ? (
            <p className="text-base text-pretty">
              {step.text}{" "}
              <span className="text-muted-foreground tabular-nums">
                {step.lines.length === 1
                  ? `Line ${step.lines[0]}.`
                  : `Lines ${step.lines[0]}–${step.lines[step.lines.length - 1]}.`}
              </span>
            </p>
          ) : (
            <p className="text-base text-muted-foreground">
              Choose a step to highlight its lines in the function above.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
