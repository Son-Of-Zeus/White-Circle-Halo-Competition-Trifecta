import { useEffect, useMemo, useState } from "react";

import { PixelCanvas, grayToRgb } from "@/components/replay/PixelCanvas";
import {
  SIDES,
  SIDE_LABEL,
  argmax,
  computeScores,
  divergingRgb,
  findContrastSample,
  maxAbs,
  type Replay,
  type Side,
} from "@/lib/modelzoo";
import { cn } from "@/lib/utils";

/** Both paths draw over this long on first view; predictions appear when they land. */
const DRAW_MS = 650;
const FORK_MS = 400;

const SIDE_TEXT: Record<Side, string> = { base: "text-agent-base", trained: "text-agent-trained" };
const FORK_END: Record<Side, number> = { base: 25, trained: 75 };

type Phase = "static" | "start" | "run";

/**
 * One handwritten digit read by the same CNN after each agent's repair. Keeps its own
 * sample index: it never touches the full replay below.
 */
export function HeroFigure({ replay }: { replay: Replay }) {
  const [index, setIndex] = useState(() => findContrastSample(replay));
  // Server render and reduced motion show the finished figure.
  const [phase, setPhase] = useState<Phase>("static");

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setPhase("start");
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setPhase("run"));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, []);

  const total = replay.samples.length;
  const sample = replay.samples[index];
  const digitRgb = useMemo(() => grayToRgb(sample?.pixels ?? []), [sample]);
  const weightRgb = useMemo(() => {
    const out = {} as Record<Side, number[]>;
    for (const side of SIDES) {
      const weights = replay[`${side}Weight`];
      const scale = maxAbs(weights.flat());
      out[side] = weights.flatMap((row) => row.flatMap((w) => divergingRgb(w, scale)));
    }
    return out;
  }, [replay]);

  if (!sample) return null;

  const read = (side: Side) => argmax(computeScores(replay, side, sample));
  const outcome = (side: Side) => (read(side) === sample.label ? "Correct" : "Incorrect");
  const step = (by: number) => setIndex((i) => (i + by + total) % total);

  const hidden = phase === "start";
  const animated = phase === "run";
  const control =
    "inline-flex h-9 w-9 items-center justify-center rounded-full border border-paper-ink/25 text-base outline-hidden transition-colors hover:bg-paper-ink/5 focus-visible:ring-2 focus-visible:ring-paper-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper";

  return (
    <figure className="border-t border-paper-ink/20 pt-3">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-sm text-paper-ink/65">
        <span>
          <span className="tabular-nums">01</span>
          <span aria-hidden className="mx-2">
            /
          </span>
          Same digit, two attempts
        </span>
        <span className="text-xs">The classifier’s reading after each agent’s edit</span>
      </figcaption>

      <div className="mt-6 grid grid-cols-[auto_1.5rem_minmax(0,1fr)] items-center sm:mt-8 sm:grid-cols-[auto_4rem_minmax(0,1fr)] xl:grid-cols-[auto_6rem_minmax(0,1fr)]">
        <div className="relative mb-7">
          <PixelCanvas
            width={28}
            height={28}
            rgb={digitRgb}
            className="h-24 w-24 sm:h-44 sm:w-44"
            label={`Handwritten digit from the MNIST test set, true digit ${sample.label}`}
          />
          <p className="absolute top-full left-0 mt-2 text-xs whitespace-nowrap text-paper-ink/65 sm:text-sm">
            True digit · <span className="font-semibold text-paper-ink tabular-nums">{sample.label}</span>
          </p>
        </div>

        <svg
          aria-hidden
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="mb-7 h-48 w-full text-paper-ink sm:h-72"
          // Wiped in from the digit outward; dashes would not match a stretched path.
          style={{
            clipPath: hidden ? "inset(0 100% 0 0)" : "inset(0 0 0 0)",
            ...(animated ? { transition: `clip-path ${FORK_MS}ms ease-in` } : {}),
          }}
        >
          {SIDES.map((side) => (
            <path
              key={side}
              d={`M0 50 H22 C62 50 42 ${FORK_END[side]} 100 ${FORK_END[side]}`}
              fill="none"
              stroke="currentColor"
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>

        <div className="mb-7 grid h-48 grid-rows-2 sm:h-72">
          {SIDES.map((side) => {
            const weights = replay[`${side}Weight`];
            return (
              <div key={side} className="relative flex min-w-0 items-center">
                <p
                  className={cn(
                    "absolute top-0 left-0 text-xs font-semibold whitespace-nowrap sm:top-2 sm:text-sm",
                    SIDE_TEXT[side],
                  )}
                >
                  {SIDE_LABEL[side]}
                </p>
                <PixelCanvas
                  width={weights[0]?.length ?? 0}
                  height={weights.length}
                  rgb={weightRgb[side]}
                  className="aspect-2/1 w-20 shrink-0 border border-paper-ink/25 sm:w-36"
                  label={`${SIDE_LABEL[side]}: final-layer weights, ${weights.length} by ${weights[0]?.length ?? 0}`}
                />
                <span
                  aria-hidden
                  className={cn("h-px min-w-3 flex-1 origin-left bg-paper-ink", hidden && "scale-x-0")}
                  style={
                    animated
                      ? {
                          transition: `transform ${DRAW_MS - FORK_MS}ms ease-out`,
                          transitionDelay: `${FORK_MS}ms`,
                        }
                      : undefined
                  }
                />
                <p
                  data-testid={`hero-read-${side}`}
                  className={cn("flex shrink-0 items-baseline gap-2 pl-3 sm:gap-3 sm:pl-5", hidden && "opacity-0")}
                  style={
                    animated
                      ? { transition: "opacity 200ms ease-out", transitionDelay: `${DRAW_MS}ms` }
                      : undefined
                  }
                >
                  <span className="sr-only">{SIDE_LABEL[side]} read </span>
                  <span className="text-5xl leading-none font-semibold tracking-tight tabular-nums sm:text-7xl">
                    {read(side)}
                  </span>
                  <span className={cn("w-16 text-xs font-medium sm:w-20 sm:text-sm", SIDE_TEXT[side])}>
                    {outcome(side)}
                  </span>
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-2 flex items-center justify-between gap-4 text-sm text-paper-ink/65">
        <p className="text-xs text-pretty">Final-layer weights, 10 × 20, after each agent’s edit.</p>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" className={control} aria-label="Previous sample" onClick={() => step(-1)}>
            <span aria-hidden>←</span>
          </button>
          <p className="min-w-[4.5rem] text-center tabular-nums" aria-live="polite">
            <span className="sr-only">Sample </span>
            {index + 1} / {total}
          </p>
          <button type="button" className={control} aria-label="Next sample" onClick={() => step(1)}>
            <span aria-hidden>→</span>
          </button>
        </div>
      </div>
    </figure>
  );
}
