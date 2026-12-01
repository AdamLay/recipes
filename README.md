# recipes

A small recipe book built with Astro (server-rendered), Tailwind CSS v4,
htmx, and Postgres via Prisma's ORM bindings.

Recipes are stored in a `recipes` table with a name, ingredients (one per line),
and instructions.

## Requirements

- Node.js >= 22.23.4 (see `.nvmrc`)
- A Postgres database

## Setup

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and set `DATABASE_URL` to your Postgres connection string.
3. Apply migrations: `npx prisma db migrate` (migrations live in `migrations/`).

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build (`dist/`) |
| `npm run preview` | Serve the production build locally |
| `npm run test` | Run unit tests (`node --test`) |
| `npm run check` | Type-check the codebase (`astro check`) |

## Project layout

- `src/pages/` — routes: `/` (all recipes), `/recipes/new` (create), `/recipes/[id]` (detail, delete)
- `src/components/RecipeForm.astro` — the shared add/edit form
- `src/lib/recipes.ts` — form parsing/validation + its tests (`src/lib/recipes.test.ts`)
- `src/prisma/` — contract + ORM bootstrap (`db.ts`, generated `contract.json`/`.d.ts`)
- `src/middleware.ts` — CSRF origin check + response security headers
- `migrations/` — SQL migrations (apply with `npx prisma db migrate`)

## Notes

- The list page shows all recipes; there is no pagination yet (fine for a small library).
- The detail page's delete action is a form POST, guarded by the same-origin check in `src/middleware.ts`.
