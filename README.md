# HymnGen

Turn hymns from the SDA Hymnal into dated PowerPoint decks.

## Stack

- **React 19 + vinext** — Next-style app router on Vite.
- **Tailwind CSS v4** — CSS-first tokens in `app/globals.css`.
- **Bun** for installs, **Vitest** for tests, **oxlint/oxfmt** for lint/format,
  **tsrs** for typechecking.
- Static Songbook data (`lib/songbook/SDAH.json`), IndexedDB for recents.
  There is no server-side data store.

## Commands

```bash
bun install
bun run dev         # vite dev on :3000
bun run build
bun run test
bun run typecheck   # tsrs --noEmit
bun run lint        # oxlint
bun run format      # oxfmt
```

## Layout

```
app/            routes, layout, global CSS tokens
components/     theme/ (provider + toggle), ui/ (primitives), workspace/
lib/            songbook/ (data, arrange, export), search/, recent, theme
test/           vitest suites
legacy/         old SvelteKit + Tauri app — kept for reference, not built
```

`legacy/` is excluded from `tsconfig.json`, oxlint and oxfmt. Nothing in the
live app imports it.

## Theming

Three preferences: **Light**, **Dark**, **System** (default). `lib/theme.ts` holds
the pure logic; `components/theme/theme-provider.tsx` owns state.

- The `dark` class on `<html>` is the only switch; `color-scheme` follows it in
  CSS so native controls and scrollbars match.
- `themeInitScript` runs in `<head>` before first paint, so a dark preference
  never flashes light. The provider adopts the same value after mount.
- System mode listens to `prefers-color-scheme`; changes sync across tabs.
- The slide canvas (`--slide`, `--slide-foreground`, …) deliberately does **not**
  change with the theme: it previews the light PPTX, and presentation mode stays
  light too.

## Slide arrangement

`lib/songbook/arrange.ts` owns Verse→Slide composition: line-width reflow, verse
chunking, Refrain interleave, end-of-song marker. `MeasureLine` is the
measurement seam; the default is a character-class heuristic. See `CONTEXT.md`
for the domain terms.

## Search

FlexSearch handles number, title-prefix and lyric lookup. `lib/search/fuzzy.ts`
adds bounded Damerau-Levenshtein matching over title tokens for typos
("Ubder" → "Under His Wings"). Close matches render as their own group and only
when they beat every exact title hit, so ordinary queries stay clean.

Lyric results carry the matched line: `lib/search/preview.ts` picks the verse
line with the exact phrase (or the most query words), trims it, and the UI
highlights the query terms. FlexSearch stores only ids, so the preview is
recomputed from the Hymn at grouping time.

## Export

`lib/songbook/render.ts` builds the PPTX with PptxGenJS (loaded lazily in the
browser, since it ships CJS). The file is named for the coming Sabbath, e.g.
`2026-11-07 AH100 Great Is Thy Faithfulness.pptx`.

## Presentation

Fullscreen mode keeps the deck mounted across Hymn switches, so the bottom
overlay can jump to another Hymn number, step slides and exit without dropping
out of presentation. `f` toggles fullscreen; arrows and space step, Home/End
jump to the ends. The overlay also shows the current hymn title and counter.

## Offline

The app is an installable PWA. `public/manifest.webmanifest` and the icons in
`public/icons/` are served with the app; `scripts/static-export.mjs` bakes the
hashed asset list into `public/sw.js` at build time, so the first visit
precaches the whole app — including the lazily imported PptxGenJS chunk.
Hymn lookup, search and PPTX export all work with no network afterwards.

The worker registers only in production builds (`import.meta.env.PROD`); the dev
server never caches. `/sw.js` is served with `must-revalidate` so a deploy is
picked up on the next navigation.

## Preview and deploy

Production is Vercel (`hymngen.ezraen.dev`), currently still serving `main`.
Pushing a branch creates a preview deployment.

`vercel.json` builds the vinext app and then runs
`scripts/static-export.mjs`, which boots `vinext start`, fetches the single `/`
route, and writes the SSR HTML next to the hashed client assets into
`dist/static`. This works around vinext's `output: 'export'` prerender hook not
firing under the current Vite 8 / rolldown build. The result is a plain static
site with working hydration.
