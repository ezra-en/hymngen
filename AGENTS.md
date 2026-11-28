# hymngen — agent notes

## Secrets (vault)

Secrets live in the vault at `https://vault.ezraen.dev` and are injected by the
`keyfob` CLI. This repo pins its agent in `.keyfob-agent` (`hymngen`), which the
`keyfob` shim on `PATH` picks up automatically — no `KEYFOB_AGENT` needed.

- Available: `hymngen/cloudflare` → `CLOUDFLARE_API_TOKEN`.
- Run work through the CLI, never print a value:
  `keyfob run hymngen/cloudflare -- <command>`
- `keyfob run` execs the command directly — **it does not run a shell**, so
  `$VAR` in arguments is not expanded. Use `sh -c`:
  `keyfob run hymngen/cloudflare -- sh -c 'curl -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" ...'`

If something is missing, check `keyfob ls` before assuming it is ungranted, and
ask for the grant instead of working around it.

## Layout

- Live app: `app/`, `components/`, `lib/`, `test/`.
- `legacy/` is the old SvelteKit + Tauri app. It is excluded from `tsconfig.json`,
  oxlint and oxfmt, and nothing live imports it. Do not add it back to the build.
- Theme logic is split: `lib/theme.ts` is pure and testable;
  `components/theme/theme-provider.tsx` owns DOM state. Keep preferences in
  localStorage under `hymngen-theme`.
- The slide canvas stays light in both themes on purpose — it previews the
  exported PPTX.
- Vercel previews use `vercel.json` → `scripts/static-export.mjs`, a static
  snapshot of the single route. Do not point `outputDirectory` at `dist/client`
  or `dist/server`; neither is directly serveable.
- `public/sw.js` is a template: the export script replaces the version and
  precache placeholders. If the build says "sw.js is missing its build
  placeholders", restore the comments rather than editing `dist/`.
