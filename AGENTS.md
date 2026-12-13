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
- One font family site-wide (`--font-sans`: system face on Apple devices, bundled `@fontsource-variable/inter` elsewhere); no serif or monospace, use `tabular-nums` for figures. Why: owner wants one consistent typeface and the page makes no external requests.
- Replay playback is a single pass that stops on the result; it starts when the stage scrolls into view and is skipped under prefers-reduced-motion.
- Scroll-in animation goes through `src/components/Reveal.tsx`, which leaves on-screen content and reduced-motion visitors untouched. Why: content must stay visible without JavaScript.
