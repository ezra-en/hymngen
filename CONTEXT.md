# CONTEXT.md — hymngen domain glossary

Names for good seams. Use these terms when naming modules and interfaces.

- **Hymn**: one numbered song with a title, verses, and an optional refrain (`icoHymn`).
- **Songbook**: the full collection (SDAH) plus its prefix; owns the data seam (`SDAH.json`).
- **Verse / Stanza**: a numbered block of lines. **Refrain** (aka Chorus): the unnumbered block interleaved after every verse.
- **Slide**: one presentable unit of text (`{ text, name }`). The ` Ø` marker on the final slide signals end-of-song.
- **Slide arrangement**: the Verse→Slide composition — line-width reflow, verse chunking, Refrain interleave, end marker. Lives behind `arrangeSlides(hymn)`.
- **Slide deck**: the ordered slides for one Hymn with navigation state (current/total). Computed once per Hymn.
- **Presentation**: fullscreen + clipboard behavior over a Slide deck.
- **Hymn search**: number / title / lyric lookup over the Songbook, returning results grouped by match kind.
- **Hymn match**: one search result — a Hymn plus the context that explains the hit.
- **Lyric preview**: the verse line that best answers a lyric query, trimmed and shown under
  the title. Recomputed from the Hymn because the index stores only ids.
- **Close match**: a title within a small edit budget of the query (Damerau-Levenshtein,
  per word). Shown only when it is strictly better than the exact title hits, so it
  rescues typos without adding noise to good queries.
- **Recent hymns**: the last few selected Hymns, persisted locally. Writes happen at the selection seam only.
- **Workspace**: the Hymn selection shell (input + search + export + present actions).
- **Theme preference**: Light / Dark / System, persisted per browser. System is the
  default and follows the OS.
- **Resolved theme**: the concrete light/dark result of a preference; the only
  thing that touches the DOM.
- **Slide surface**: the always-light canvas that previews the light PPTX deck,
  independent of the app chrome's theme.
- **Presenter overlay**: the in-fullscreen control pill (title, step, hymn jump,
  exit). The slide surface stays mounted while the Hymn changes so fullscreen is
  never dropped.
