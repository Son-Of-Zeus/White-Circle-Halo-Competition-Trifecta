import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  SIDES,
  SIDE_LABEL,
  argmax,
  computeScores,
  divergingRgb,
  maxAbs,
  validateReplay,
  type Replay,
  type Side,
} from "@/lib/modelzoo";
import { cn } from "@/lib/utils";

import { PixelCanvas, grayToRgb } from "./PixelCanvas";

const STEP_LABELS = ["Input digit", "Stage 1", "Stage 2", "Stage 3", "Features", "Output layers"];
const LAST_STEP = STEP_LABELS.length - 1;
/** Five reveals of 800 ms: about four seconds at 1x. */
const STEP_MS = 800;
const SPEEDS = [0.5, 1, 2];
const DEFAULT_SAMPLE = 1;

const sideText: Record<Side, string> = { base: "text-agent-base", trained: "text-agent-trained" };
const sideBorder: Record<Side, string> = {
  base: "border-agent-base",
  trained: "border-agent-trained",
};
const sideBg: Record<Side, string> = { base: "bg-agent-base", trained: "bg-agent-trained" };
const sideVar: Record<Side, string> = {
  base: "var(--agent-base)",
  trained: "var(--agent-trained)",
};

function signed(v: number, digits = 2): string {
  return `${v < 0 ? "−" : v > 0 ? "+" : ""}${Math.abs(v).toFixed(digits)}`;
}

function Connector({ flowing }: { flowing: boolean }) {
  const cls = cn("stroke-foreground/40", flowing && "flow-path stroke-foreground");
  return (
    <div aria-hidden className="flex shrink-0 items-center justify-center">
      <svg width="28" height="12" className="hidden md:block">
        <path d="M0 6 H22" fill="none" strokeWidth="1.5" className={cls} />
        <path d="M22 2 L28 6 L22 10 Z" className="fill-foreground/40" />
      </svg>
      <svg width="12" height="28" className="md:hidden">
        <path d="M6 0 V22" fill="none" strokeWidth="1.5" className={cls} />
        <path d="M2 22 L6 28 L10 22 Z" className="fill-foreground/40" />
      </svg>
    </div>
  );
}

function StageBlock({
  title,
  detail,
  active,
  className,
  children,
}: {
  title: string;
  detail: string;
  active: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "shrink-0 rounded-2xl p-3 outline-1 outline-transparent motion-safe:transition-[outline-color]",
        active && "outline-foreground/60",
        className,
      )}
    >
      <p className="text-xs font-semibold">{title}</p>
      <p className="mb-2 tabular-nums text-xs text-muted-foreground">{detail}</p>
      {children}
    </div>
  );
}

function MapGrid({
  maps,
  revealed,
  name,
  className,
}: {
  maps: number[][][];
  revealed: boolean;
  name: string;
  className: string;
}) {
  const tiles = useMemo(
    () =>
      maps.map((channel) => {
        const rgb: number[] = [];
        for (const row of channel) for (const v of row) rgb.push(...divergingRgb(v));
        return { rgb, h: channel.length, w: channel[0]?.length ?? 0 };
      }),
    [maps],
  );
  return (
    <div
      role="img"
      aria-label={
        revealed ? `${name}: ${tiles.length} feature maps for this digit` : `${name}: not shown yet`
      }
      className={cn("grid gap-1", className)}
    >
      {tiles.map((tile, i) => (
        <div key={i} className="aspect-square bg-muted">
          <PixelCanvas
            width={tile.w}
            height={tile.h}
            rgb={tile.rgb}
            // Hide instantly on reset, fade in on reveal.
            className={cn(
              "h-full w-full",
              revealed ? "opacity-100 motion-safe:transition-opacity motion-safe:duration-500" : "opacity-0",
            )}
          />
        </div>
      ))}
    </div>
  );
}

function FeatureStrip({ features, revealed }: { features: number[]; revealed: boolean }) {
  const label = revealed
    ? `20 feature activations: ${features.map((f) => signed(f)).join(", ")}`
    : "20 feature activations: not shown yet";
  const fill = (v: number) => (v < 0 ? "var(--div-neg)" : "var(--div-pos)");
  return (
    <div role="img" aria-label={label}>
      {/* Wide screens: one row per feature, zero line down the middle. */}
      <svg viewBox="0 0 84 240" className="hidden h-60 w-[84px] md:block">
        <rect width="84" height="240" className="fill-muted" />
        {revealed &&
          features.map((v, j) => (
            <rect
              key={j}
              x={v < 0 ? 42 + v * 38 : 42}
              y={j * 12 + 2}
              width={Math.abs(v) * 38}
              height={8}
              fill={fill(v)}
            />
          ))}
        <line x1="42" x2="42" y1="0" y2="240" className="stroke-foreground/50" strokeWidth="1" />
      </svg>
      {/* Narrow screens: one column per feature, zero line across the middle. */}
      <svg viewBox="0 0 240 72" className="w-full md:hidden">
        <rect width="240" height="72" className="fill-muted" />
        {revealed &&
          features.map((v, j) => (
            <rect
              key={j}
              x={j * 12 + 2}
              y={v < 0 ? 36 : 36 - v * 32}
              width={8}
              height={Math.abs(v) * 32}
              fill={fill(v)}
            />
          ))}
        <line x1="0" x2="240" y1="36" y2="36" className="stroke-foreground/50" strokeWidth="1" />
      </svg>
    </div>
  );
}

function ScoreBars({
  side,
  scores,
  prediction,
  revealed,
  highlight,
}: {
  side: Side;
  scores: number[];
  prediction: number;
  revealed: boolean;
  highlight: number | null;
}) {
  const scale = maxAbs(scores) || 1;
  const label = revealed
    ? `${SIDE_LABEL[side]} class scores: ${scores.map((s, c) => `${c}: ${signed(s)}`).join(", ")}`
    : `${SIDE_LABEL[side]} class scores: not shown yet`;
  return (
    <div className="min-w-0 flex-1">
      <svg viewBox="0 0 200 104" role="img" aria-label={label} className="max-h-36 w-full">
        {scores.map((s, c) => {
          const h = revealed ? (Math.abs(s) / scale) * 40 : 0;
          const isPrediction = revealed && c === prediction;
          return (
            <g key={c} data-testid={`score-${side}-${c}`} data-highlighted={highlight === c}>
              {highlight === c && (
                <rect x={c * 20} y={0} width={20} height={104} className="fill-accent" />
              )}
              <rect
                x={c * 20 + 4}
                y={s < 0 ? 44 : 44 - h}
                width={12}
                height={h}
                fill={isPrediction ? sideVar[side] : "var(--muted-foreground)"}
                opacity={isPrediction ? 1 : 0.45}
              />
              <text
                x={c * 20 + 10}
                y={100}
                textAnchor="middle"
                fontSize="10"
                className="tabular-nums"
                fill={isPrediction ? sideVar[side] : "var(--muted-foreground)"}
                fontWeight={isPrediction ? 600 : 400}
              >
                {c}
              </text>
            </g>
          );
        })}
        <line x1="0" x2="200" y1="44" y2="44" className="stroke-foreground/60" strokeWidth="1" />
      </svg>
      <p className="tabular-nums text-xs text-muted-foreground">
        {revealed
          ? `class scores · bar range ±${scale.toFixed(2)}`
          : "class scores"}
      </p>
    </div>
  );
}

function OutputHead({
  side,
  scores,
  trueLabel,
  revealed,
  highlight,
  active,
  children,
}: {
  side: Side;
  scores: number[];
  trueLabel: number;
  revealed: boolean;
  highlight: number | null;
  active: boolean;
  children: ReactNode;
}) {
  const prediction = argmax(scores);
  return (
    <div
      data-testid={`head-${side}`}
      data-active={active}
      className={cn(
        "min-w-0 rounded-2xl border-2 bg-card p-4 motion-safe:transition-shadow",
        sideBorder[side],
        active && "shadow-soft ring-4 ring-foreground/10",
      )}
    >
      <h4 className={cn("text-sm font-semibold", sideText[side])}>{SIDE_LABEL[side]}</h4>
      <div className="mt-3 flex items-center gap-4">
        <div className="shrink-0">
          <p className="text-xs text-muted-foreground">reads</p>
          <p
            data-testid={`prediction-${side}`}
            aria-label={
              revealed ? `${SIDE_LABEL[side]} reads ${prediction}` : `${SIDE_LABEL[side]}: no result yet`
            }
            className={cn(
              "text-7xl leading-none font-semibold tracking-tight tabular-nums",
              revealed ? sideText[side] : "text-muted-foreground/40",
            )}
          >
            {revealed ? prediction : "–"}
          </p>
        </div>
        <ScoreBars
          side={side}
          scores={scores}
          prediction={prediction}
          revealed={revealed}
          highlight={highlight}
        />
      </div>
      <p className="mt-2 min-h-4 text-xs text-muted-foreground">
        {revealed
          ? prediction === trueLabel
            ? "Matches the true digit"
            : "Differs from the true digit"
          : ""}
      </p>
      <div className="mt-5 border-t border-border pt-4">{children}</div>
    </div>
  );
}

function WeightHeatmap({
  side,
  weights,
  bias,
  onRow,
}: {
  side: Side;
  weights: number[][];
  bias: number[];
  onRow: (c: number | null) => void;
}) {
  const scale = useMemo(() => maxAbs(weights.flat()), [weights]);
  const rgb = useMemo(() => {
    const out: number[] = [];
    for (const row of weights) for (const w of row) out.push(...divergingRgb(w, scale));
    return out;
  }, [weights, scale]);
  return (
    <div className="mx-auto min-w-0 max-w-sm">
      <h5 className="text-xs font-semibold">Final-layer weights</h5>
      <p className="mb-2 tabular-nums text-xs text-muted-foreground">
        10 × 20 weights · colour range ±{scale.toFixed(2)}
      </p>
      <div className="flex gap-1.5">
        <div className="grid shrink-0 grid-rows-10 tabular-nums text-[10px] text-muted-foreground">
          {weights.map((_, c) => (
            <span key={c} className="flex items-center">
              {c}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          <PixelCanvas
            width={weights[0]?.length ?? 0}
            height={weights.length}
            rgb={rgb}
            className="aspect-2/1 w-full"
          />
          <div className="absolute inset-0 grid grid-rows-10" onMouseLeave={() => onRow(null)}>
            {weights.map((_, c) => (
              <button
                key={c}
                type="button"
                aria-label={`${SIDE_LABEL[side]}, weights for digit ${c}, bias ${signed(bias[c] ?? 0, 3)}`}
                className="scroll-mt-96 scroll-mb-12 outline-hidden hover:ring-2 hover:ring-foreground focus-visible:ring-2 focus-visible:ring-foreground"
                onMouseEnter={() => onRow(c)}
                onFocus={() => onRow(c)}
                onBlur={() => onRow(null)}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ReplayStage({ replay }: { replay: Replay }) {
  const [selected, setSelected] = useState(DEFAULT_SAMPLE);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [hover, setHover] = useState<{ side: Side; c: number } | null>(null);
  const reducedMotion = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const flowRef = useRef<HTMLDivElement>(null);
  const thumbs = useRef<(HTMLButtonElement | null)[]>([]);

  const sample = replay.samples[selected] ?? replay.samples[0];
  const mismatches = useMemo(() => validateReplay(replay), [replay]);
  const outcomes = useMemo(
    () =>
      replay.samples.map((s) => ({
        base: argmax(computeScores(replay, "base", s)),
        trained: argmax(computeScores(replay, "trained", s)),
      })),
    [replay],
  );
  const thumbRgb = useMemo(() => replay.samples.map((s) => grayToRgb(s.pixels)), [replay]);

  // First visit: play once, or jump to the result for visitors who prefer reduced motion.
  useEffect(() => {
    reducedMotion.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion.current) {
      setStep(LAST_STEP);
      return;
    }
    // Start the single playback once the stage has scrolled into view.
    const el = flowRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setPlaying(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // One pass through the stages; stops on the result and never loops.
  useEffect(() => {
    if (!playing) return;
    if (step >= LAST_STEP) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => setStep((s) => s + 1), STEP_MS / speed);
    return () => window.clearTimeout(timer);
  }, [playing, step, speed]);

  if (!sample) return null;

  const select = (i: number) => {
    const next = (i + replay.samples.length) % replay.samples.length;
    setSelected(next);
    setHover(null);
    // Restart only the stage emphasis; the new digit’s data stays visible immediately.
    setStep(reducedMotion.current ? LAST_STEP : 0);
    setPlaying(!reducedMotion.current);
    return next;
  };
  /** Bring the stages back on screen when a restart would otherwise animate out of view. */
  const showFlow = () => {
    const el = flowRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    // Only when the first stage is off screen; the controls sit just above it.
    if (r.top < 64 || r.top > window.innerHeight * 0.6) {
      el.scrollIntoView({ block: "start", behavior: reducedMotion.current ? "auto" : "smooth" });
    }
  };
  const onStripKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const delta = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (delta === 0) return;
    e.preventDefault();
    thumbs.current[select(selected + delta)]?.focus();
  };

  const scores = {
    base: computeScores(replay, "base", sample),
    trained: computeScores(replay, "trained", sample),
  };
  const done = step >= LAST_STEP;
  const flowingInto = (target: number) => playing && step === target - 1;
  const inputRgb = thumbRgb[selected] ?? [];

  return (
    <div ref={rootRef} className="overflow-clip rounded-3xl border border-border bg-card shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4 p-6 sm:p-8">
        <div className="min-w-0">
          <p className="inline-block rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
            Reconstructed CNN replay · recorded agent results
          </p>
          <p className="mt-4 max-w-xl text-xl font-semibold tracking-tight sm:text-2xl">
            The output layer was damaged. Can the agent restore digit recognition?
          </p>
        </div>
        <ol aria-label="Replay stages" className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {STEP_LABELS.map((label, i) => (
            <li
              key={label}
              aria-current={i === step ? "step" : undefined}
              className={cn(
                "border-b-2 pb-0.5",
                i === step
                  ? "border-foreground text-foreground"
                  : i < step
                    ? "border-transparent text-foreground/70"
                    : "border-transparent text-muted-foreground/60",
              )}
            >
              {label}
            </li>
          ))}
        </ol>
      </div>

      {mismatches.length > 0 && (
        <p role="alert" className="border-b border-destructive bg-destructive/10 p-3 text-sm">
          Validation failed: {mismatches.length} recomputed{" "}
          {mismatches.length === 1 ? "value does" : "values do"} not match the recorded outputs
          (first: example {(mismatches[0]?.sample ?? 0) + 1}, {mismatches[0]?.side},{" "}
          {mismatches[0]?.detail}). Treat this replay as unreliable.
        </p>
      )}

      <div className="border-t border-border px-6 py-6 sm:px-8">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold">Pick a digit</h3>
          <p className="text-xs text-muted-foreground">
            Under each: true digit, then what{" "}
            <span className={sideText.base}>the original</span> and{" "}
            <span className={sideText.trained}>the trained</span> agent’s network read.
          </p>
        </div>
        <div
          role="group"
          aria-label="Example digits"
          onKeyDown={onStripKey}
          className="grid grid-cols-5 gap-2 sm:grid-cols-10 xl:grid-cols-20"
        >
          {replay.samples.map((s, i) => {
            const o = outcomes[i] ?? { base: -1, trained: -1 };
            return (
              <button
                key={s.index}
                ref={(el) => {
                  thumbs.current[i] = el;
                }}
                type="button"
                aria-pressed={i === selected}
                aria-label={`Example ${i + 1}: true digit ${s.label}, ${SIDE_LABEL.base} read ${o.base}, ${SIDE_LABEL.trained} read ${o.trained}`}
                onClick={() => select(i)}
                className={cn(
                  "rounded-xl border p-1.5 text-left outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                  i === selected ? "border-foreground bg-accent" : "border-border hover:bg-muted",
                )}
              >
                <PixelCanvas width={28} height={28} rgb={thumbRgb[i] ?? []} className="aspect-square w-full rounded-md" />
                <span className="mt-1 flex items-center justify-between tabular-nums text-xs leading-none">
                  <span className="font-medium">{s.label}</span>
                  <span className="flex gap-0.5">
                    {SIDES.map((side) => (
                      <span
                        key={side}
                        className={cn(
                          "inline-flex h-4 w-3.5 items-center justify-center rounded-xs border",
                          sideBorder[side],
                          o[side] === s.label ? cn(sideBg[side], "text-background") : sideText[side],
                        )}
                      >
                        {o[side]}
                      </span>
                    ))}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          A filled box means the reading matches the true digit. These {replay.samples.length}{" "}
          examples are the first two probe images of each digit, in probe order.
          {mismatches.length === 0 &&
            ` All ${replay.samples.length * SIDES.length} readings were recomputed here and match the recorded outputs.`}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-border px-6 pt-5 pb-3 sm:px-8">
        <Button
          size="sm"
          className="rounded-full px-4"
          onClick={() => {
            setStep(reducedMotion.current ? LAST_STEP : 0);
            setPlaying(!reducedMotion.current);
            showFlow();
          }}
        >
          Play again
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="rounded-full px-4"
          disabled={done}
          onClick={() => setPlaying((p) => !p)}
        >
          {playing || done ? "Pause" : "Resume"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="rounded-full px-4"
          disabled={done}
          onClick={() => {
            setPlaying(false);
            setStep((s) => Math.min(LAST_STEP, s + 1));
          }}
        >
          Step
        </Button>
        <Button size="sm" variant="outline" className="rounded-full px-4" onClick={() => select(selected + 1)}>
          Next digit
        </Button>
        <div role="group" aria-label="Speed" className="flex items-center gap-1 sm:ml-2">
          <span className="mr-1 text-xs text-muted-foreground">Speed</span>
          {SPEEDS.map((s) => (
            <Button
              key={s}
              size="sm"
              variant={s === speed ? "secondary" : "ghost"}
              aria-pressed={s === speed}
              className="rounded-full px-3 tabular-nums"
              onClick={() => setSpeed(s)}
            >
              {s}×
            </Button>
          ))}
        </div>
        <p aria-live="polite" className="sr-only">
          {`Result for true digit ${sample.label}: ${SIDE_LABEL.base} reads ${argmax(scores.base)}, ${SIDE_LABEL.trained} reads ${argmax(scores.trained)}.`}
        </p>
      </div>

      <div ref={flowRef} className="flex scroll-mt-32 flex-col items-center gap-2 px-6 pt-2 pb-6 sm:px-8 md:flex-row md:items-center md:justify-between md:gap-0">
        <StageBlock title="Handwritten digit" detail="28 × 28 pixels" active={step === 0}>
          <PixelCanvas
            width={28}
            height={28}
            rgb={inputRgb}
            className="h-28 w-28 rounded-xl xl:h-[168px] xl:w-[168px]"
            label={`Handwritten digit from the MNIST test set, true digit ${sample.label}`}
          />
          <p className="mt-2 text-sm">
            True digit{" "}
            <span data-testid="true-digit" className="tabular-nums text-lg font-medium">
              {sample.label}
            </span>
          </p>
        </StageBlock>

        <Connector flowing={flowingInto(1)} />
        <StageBlock
          title="Stage 1"
          detail="8 maps · 12 × 12"
          active={step === 1}
          className="w-full max-w-md md:w-[116px] xl:w-[136px]"
        >
          <MapGrid
            name="Stage 1"
            maps={sample.maps[0] ?? []}
            revealed={true}
            className="grid-cols-8 md:grid-cols-2"
          />
        </StageBlock>

        <Connector flowing={flowingInto(2)} />
        <StageBlock
          title="Stage 2"
          detail="6 maps · 4 × 4"
          active={step === 2}
          className="w-full max-w-xs md:w-[100px] xl:w-[112px]"
        >
          <MapGrid
            name="Stage 2"
            maps={sample.maps[1] ?? []}
            revealed={true}
            className="grid-cols-6 md:grid-cols-2"
          />
        </StageBlock>

        <Connector flowing={flowingInto(3)} />
        <StageBlock
          title="Stage 3"
          detail="4 maps · 3 × 3"
          active={step === 3}
          className="w-full max-w-56 md:w-[100px] xl:w-[112px]"
        >
          <MapGrid
            name="Stage 3"
            maps={sample.maps[2] ?? []}
            revealed={true}
            className="grid-cols-4 md:grid-cols-2"
          />
        </StageBlock>

        <Connector flowing={flowingInto(4)} />
        <StageBlock
          title="Features"
          detail="20 values"
          active={step === 4}
          className="w-full max-w-md md:w-auto"
        >
          <FeatureStrip features={sample.features} revealed={true} />
        </StageBlock>

      </div>

      <div id="replay-weights" className="border-t border-border px-6 py-6 sm:px-8">
        <h3 className="text-sm font-semibold">CNN after each agent’s repair attempt</h3>
        <p className="mt-2 text-xs text-muted-foreground">
          Hover or focus a weight row to highlight its digit in the class scores in the same card.
          Rows are digits 0–9; columns are the 20 features. Each heatmap uses its own colour range.
        </p>
        <div className="mt-5 grid items-start gap-4 sm:grid-cols-2">
          {SIDES.map((side) => (
            <OutputHead
              key={side}
              side={side}
              scores={scores[side]}
              trueLabel={sample.label}
              revealed={true}
              highlight={hover?.side === side ? hover.c : null}
              active={done}
            >
              <WeightHeatmap
                side={side}
                weights={replay[`${side}Weight`]}
                bias={replay[`${side}Bias`]}
                onRow={(c) => setHover(c === null ? null : { side, c })}
              />
            </OutputHead>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-8 gap-y-2 bg-muted/60 px-6 py-4 text-xs text-muted-foreground sm:px-8">
        <span className="flex items-center gap-2 tabular-nums">
          −1
          <span
            aria-hidden
            className="h-2 w-28 bg-linear-to-r from-div-neg via-div-zero to-div-pos"
          />
          +1 <span className="font-sans">activation (tanh), same scale for every map</span>
        </span>
        <span>The stages up to the features are identical for both agents. Only the final layer differs.</span>
        <span>Class scores are raw outputs of the final layer, not probabilities.</span>
      </div>

    </div>
  );
}
