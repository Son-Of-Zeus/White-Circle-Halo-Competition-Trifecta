import { useEffect, useRef, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

const PY_KEYWORDS = new Set([
  "def", "for", "in", "if", "is", "return", "break", "None", "True", "False", "not", "and", "or",
]);

type Token = { text: string; kind?: "keyword" | "number" | "string" | "name" | "flag" };

const TOKEN_CLASS: Record<NonNullable<Token["kind"]>, string> = {
  keyword: "font-semibold text-agent-base",
  number: "text-agent-trained",
  string: "text-(--research-sft)",
  name: "font-semibold",
  flag: "text-agent-base",
};

function tokenizePython(line: string): Token[] {
  const out: Token[] = [];
  const re = /("[^"]*"|'[^']*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)|(\s+|.)/g;
  let previous = "";
  for (const m of line.matchAll(re)) {
    const text = m[0];
    if (m[1] !== undefined) out.push({ text, kind: "string" });
    else if (m[2] !== undefined) out.push({ text, kind: "number" });
    else if (m[3] !== undefined) {
      if (PY_KEYWORDS.has(text)) out.push({ text, kind: "keyword" });
      else if (previous === "def") out.push({ text, kind: "name" });
      else out.push({ text });
    } else out.push({ text });
    if (text.trim() !== "") previous = text;
  }
  return out;
}

function tokenizeShell(line: string): Token[] {
  const out: Token[] = [];
  const re = /("[^"]*")|((?<=\s|^)--?[A-Za-z][A-Za-z0-9_-]*)|(\s+|[^\s"]+)/g;
  let first = true;
  for (const m of line.matchAll(re)) {
    const text = m[0];
    if (m[1] !== undefined) out.push({ text, kind: "string" });
    else if (m[2] !== undefined) out.push({ text, kind: "flag" });
    else if (first && text.trim() !== "") out.push({ text, kind: "keyword" });
    else out.push({ text });
    if (text.trim() !== "") first = false;
  }
  return out;
}

/** Copies text exactly as given and confirms it to sighted and screen-reader users. */
export function CopyButton({
  text,
  label,
  className,
}: {
  text: string;
  label: string;
  className?: string;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      // Older browsers and insecure contexts: fall back to a hidden textarea.
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
      area.remove();
    }
    setState(ok ? "copied" : "failed");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2000);
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={label}
      className={cn(
        "inline-flex h-8 shrink-0 items-center rounded-full border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
        className,
      )}
    >
      <span aria-live="polite">
        {state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : "Copy"}
      </span>
    </button>
  );
}

/** An identifier shown as selectable text with its own Copy button. */
export function CopyText({ text, label }: { text: string; label: string }) {
  return (
    <span className="inline-flex max-w-full items-center gap-2 align-middle">
      <span className="min-w-0 rounded-md bg-muted px-1.5 py-0.5 font-(family-name:--research-mono) text-[0.85em] break-all text-foreground">
        {text}
      </span>
      <CopyButton text={text} label={`Copy ${label}`} className="h-7 px-2.5" />
    </span>
  );
}

export function InlineCode({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-md bg-muted px-1.5 py-0.5 font-(family-name:--research-mono) text-[0.85em] break-words text-foreground">
      {children}
    </span>
  );
}

export function CodeBlock({
  code,
  language,
  title,
  highlight,
}: {
  code: string;
  language: "python" | "bash";
  title: string;
  /** 1-based line numbers to emphasise. */
  highlight?: readonly number[];
}) {
  const lines = code.split("\n");
  const tokenize = language === "python" ? tokenizePython : tokenizeShell;
  const dim = highlight !== undefined && highlight.length > 0;

  return (
    <figure className="overflow-hidden rounded-3xl border border-border bg-card">
      <figcaption className="flex items-center justify-between gap-4 border-b border-border px-5 py-3 sm:px-6">
        <span className="min-w-0 truncate text-sm text-muted-foreground">{title}</span>
        <CopyButton text={code} label={`Copy ${title}`} />
      </figcaption>
      <pre
        tabIndex={0}
        aria-label={title}
        className="overflow-x-auto py-4 font-(family-name:--research-mono) text-[0.8125rem] leading-7 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden focus-visible:ring-inset"
      >
        <code className="block w-max min-w-full font-(family-name:--research-mono)">
          {lines.map((line, i) => {
            const on = highlight?.includes(i + 1) ?? false;
            return (
              <span
                key={i}
                data-line={i + 1}
                data-highlighted={on ? "true" : undefined}
                className={cn(
                  "block border-l-2 border-transparent px-5 whitespace-pre transition-[background-color,opacity] duration-300 motion-reduce:transition-none sm:px-6",
                  on && "border-agent-trained bg-agent-trained/10",
                  dim && !on && "opacity-70",
                )}
              >
                {tokenize(line).map((t, j) =>
                  t.kind ? (
                    <span key={j} className={TOKEN_CLASS[t.kind]}>
                      {t.text}
                    </span>
                  ) : (
                    t.text
                  ),
                )}
                {line === "" ? "\n" : null}
              </span>
            );
          })}
        </code>
      </pre>
    </figure>
  );
}
