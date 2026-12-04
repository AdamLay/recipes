# recipes

Personal recipe book: Astro 7 (SSR only, `output: 'server'` + node adapter), Tailwind 4 via its Vite plugin, htmx, Postgres through Prisma 8's ORM bindings. README.md covers setup, routes, and project layout — read it before working on a feature.

## Commands

- `pnpm test`, `pnpm check`, `pnpm build` — CI runs all three on every push/PR; run them before committing.
- Dev server: start in background mode (`astro dev --background`; manage with `astro dev stop|status|logs`).
- Full stack with Postgres: `docker compose up --build` (app on :8080; a `migrate` one-shot applies migrations first). `docker_build.sh`/`docker_push.sh` publish to the LAN registry.

## Gotchas

- `pnpm test` runs `node --test` over an **explicit file list** in `package.json` — a new `src/lib/*.test.ts` must be added to the `test` script or it silently never runs.
- Tests only cover pure logic in `src/lib/` (no DB there by design). Schema/UI changes are verified with `pnpm check` + manual/`docker compose` runs.
- Deployed behind a reverse proxy at `recipes.home.arpa`. `astro.config.mjs` `security.allowedDomains` must list the forwarded host, or the middleware origin check 403s every POST.
- Tailwind is v4 via the Vite plugin — the `@astrojs/tailwind` integration (v3) does not apply here.

## Data layer (Prisma 8 ORM bindings — not the classic Prisma client)

Schema changes, in order:

1. Edit `src/prisma/contract.prisma`.
2. `pnpm exec prisma contract:emit` — regenerates `contract.json`/`contract.d.ts`; commit both.
3. `pnpm exec prisma migration plan --name <slug>` — writes a migration package under `migrations/app/`; commit it (destructive ops need `--rename`/`--delete` answers; the command refuses otherwise).
4. `pnpm exec prisma db migrate` — applies pending migrations.

Access the DB via `getDb()` from `src/prisma/db.ts` — lazy on purpose, so `astro build`/`astro check` work with no `DATABASE_URL`. List columns are `Jsonb`, never `json` (a plain `json` column can't be compared in `.where()`). Full CLI reference: `prisma-8.md` and `prisma <topic> --help`.

## Code patterns

- Pages are self-contained: frontmatter loads from the DB in a try/catch (failure → status 500 + friendly message; missing record → 404) and handles its own POST actions inline.
- Form parsing/validation lives in pure `src/lib/*` functions returning `{ ok: true, data } | { ok: false, errors, values }`; pages just wire them up and re-render with `values` on failure.
- Destructive actions are plain form POSTs (guarded by the same-origin check in `src/middleware.ts`). htmx-driven deletes return `204` + `HX-Redirect`.
- Every page wraps `src/layouts/Layout.astro`; styling is inline Tailwind utilities with `dark:` variants; shared forms live in `src/components/`.
- Recipe names are snapshotted into presets/plans at save time so deleted recipes still display.

## Astro docs

https://docs.astro.build — consult its routing, components, styling, and middleware guides when working on those areas.