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
