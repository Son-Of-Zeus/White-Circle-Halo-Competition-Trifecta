<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Results data lives in one file under `src/data/`, read only through `src/lib/modelzoo.ts` (`getData`, `summarize`, `familyStats`, `computeScores`, `validateReplay`). Why: every displayed number must be derived from the file, never typed into a component.
- The data file is imported twice from the same path: `?raw` (parsed once, avoids TS inferring a huge literal type) and `?url` (the download link). Why: one source for both the page and the download.
- Rules for totals and replay maths are covered in `src/test/modelzoo.test.ts`; update it when the data file or those functions change.
- Canvas colours for signed values come from `divergingRgb` in `src/lib/modelzoo.ts`, which mirrors the `--div-*` tokens in `src/styles.css`; change both together.
- One font family site-wide (`--font-sans`: bundled `@fontsource-variable/geist`, same on every device); no serif, use `tabular-nums` for figures. Only code in the research writeup is fixed-width, via bundled Geist Mono in `--research-mono`. Why: owner wants one consistent typeface and the page makes no external requests.
- Section titles use `sectionTitle`; the opening h1 has its own fluid size (owner's hero brief) and the writeup title keeps its own classes.
- Replay playback is a single pass that stops on the result; it starts when the stage scrolls into view and is skipped under prefers-reduced-motion.
- Scroll-in animation goes through `src/components/Reveal.tsx`, which leaves on-screen content and reduced-motion visitors untouched. Why: content must stay visible without JavaScript.
- The research writeup lives in `src/components/research/` and takes every figure, code sample and identifier from `src/lib/research.ts`, transcribed from the owner's README; it never reads `src/data/` or the route's search params. Why: its 354-episode totals already include the demo's 168, and its controls must not affect the demo.
- Writeup-only colours and fonts are CSS variables set on the article root (`--research-sft`, `--research-mono`), not in `src/styles.css`. Why: the writeup's styles stay scoped to the article.
- Writeup data and chart controls are covered in `src/test/research.test.tsx`; update it with `src/lib/research.ts`.
- `src/lib/research.ts` holds two experiments kept apart: `RESEARCH` (earlier three-stage comparison, feeds the chart) and `FINAL` (final paired benchmark, two models). Why: the owner reports them separately and SFT exists only in the earlier one.
- Public model identifiers in the pipeline and reproduction links share `ARTIFACTS`; archived `RESEARCH.ids` remain unchanged. Why: displayed and copied release values must agree without modifying archived run data.

- Replay weights and class scores share one compact card per agent; never put them in separate scroll regions or behind an expansion control. Why: weight-row interaction must keep the matching score visible.

- Replay stage timing controls emphasis only, never the visibility of maps, features or results. Why: digit changes and Play again must show results immediately.

- The opening h1 is two phrase-level lines without the model name; the writeup title keeps phrase-level breaks with a smaller model-name line. The full title stays in the page metadata.

- Replay order is digit picker, playback controls, stages, then the agent cards; stages sit side by side from the `md` breakpoint. Why: every control that restarts playback must be next to the stages it animates.

- The opening section is scoped: `bg-paper`/`paper-ink` tokens and `font-mono` (eyebrow only) are used nowhere else. Why: the owner's hero brief must not change the global theme.
- `src/components/HeroFigure.tsx` keeps its own sample index and derives everything from the replay via `findContrastSample`, `computeScores`, `argmax` and `divergingRgb`; it never shares state with `ReplayStage`. Server render and reduced motion show the finished figure; the draw-in runs once on mount and never on sample changes.
- Hero links are native hash anchors. Why: they must keep the current query parameters and not restart playback.
- The dataset revision lives once in `DATASET_REVISION` (`src/lib/research.ts`); the dataset row link and `FROZEN_WEIGHTS_URL` derive from it.
- The results table footer uses `meanReward(episodes, side)` over the unfiltered episode list, covered in `src/test/modelzoo.test.ts`.
- Efficiency figures live in `EFFICIENCY` (`src/lib/research.ts`); reductions and the tool-call difference are derived (`reductionPercent`, `toolCallsSaved`), covered in `src/test/research.test.tsx`. Why: displayed percentages must follow from the reported values.
