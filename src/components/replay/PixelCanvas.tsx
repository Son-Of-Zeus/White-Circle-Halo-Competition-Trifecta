import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

/** Draws a small grid of RGB cells at native size; CSS scales it up with crisp pixels. */
export function PixelCanvas({
  width,
  height,
  rgb,
  className,
  label,
}: {
  width: number;
  height: number;
  /** Flat r,g,b triples, row-major. */
  rgb: number[];
  className?: string;
  label?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const image = ctx.createImageData(width, height);
    for (let i = 0; i < width * height; i++) {
      image.data[i * 4] = rgb[i * 3] ?? 0;
      image.data[i * 4 + 1] = rgb[i * 3 + 1] ?? 0;
      image.data[i * 4 + 2] = rgb[i * 3 + 2] ?? 0;
      image.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
  }, [width, height, rgb]);
  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      className={cn("pixelated block", className)}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    />
  );
}

/** 784 row-major grayscale bytes to RGB triples. */
export function grayToRgb(pixels: number[]): number[] {
  const out: number[] = [];
  for (const p of pixels) out.push(p, p, p);
  return out;
}
