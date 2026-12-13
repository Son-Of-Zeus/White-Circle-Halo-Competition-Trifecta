import { SIDES, SIDE_LABEL, type Attempt, type Episode, type Side } from "@/lib/modelzoo";

const sideText: Record<Side, string> = {
  base: "text-agent-base",
  trained: "text-agent-trained",
};

function AttemptTimeline({ side, attempt }: { side: Side; attempt: Attempt }) {
  return (
    <div className="min-w-0">
      <h4 className={`text-sm font-semibold ${sideText[side]}`}>{SIDE_LABEL[side]}</h4>
      <p className="mt-0.5 font-mono text-xs text-muted-foreground">
        {attempt.timeline.length} {attempt.timeline.length === 1 ? "turn" : "turns"}
      </p>
      <ol className="mt-3 space-y-1.5">
        {attempt.timeline.map((turn, i) => (
          <li key={i} className="flex items-baseline gap-2 text-sm">
            <span className="w-6 shrink-0 text-right font-mono text-xs text-muted-foreground">
              {i + 1}
            </span>
            <span className="flex min-w-0 flex-wrap gap-1">
              {turn.tools.length === 0 ? (
                <span className="text-xs text-muted-foreground">no tool call</span>
              ) : (
                turn.tools.map((tool, j) => (
                  <span
                    key={j}
                    className="rounded-sm border border-border bg-background px-1.5 py-0.5 font-mono text-xs"
                  >
                    {tool}
                  </span>
                ))
              )}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-3 border-t border-border pt-2 text-sm">
        Final reward <span className="font-mono font-medium">{attempt.reward.toFixed(2)}</span>
        <span className="text-muted-foreground"> · {attempt.solved ? "solved" : "not solved"}</span>
      </p>
    </div>
  );
}

/** The recorded turns of one paired episode, tool names and final rewards only. */
export function TimelinePair({ episode }: { episode: Episode }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      {SIDES.map((side) => (
        <AttemptTimeline key={side} side={side} attempt={episode[side]} />
      ))}
    </div>
  );
}
