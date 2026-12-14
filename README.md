# recipes

A small recipe book built with Astro (server-rendered), Tailwind CSS v4,
htmx, and Postgres via Prisma's ORM bindings.

Recipes are stored in a `recipes` table with a name, ingredients (one per line),
instructions, optional labels, and an optional 1–5 star difficulty rating.

## Requirements

- Node.js >= 22.23.4 (see `.nvmrc`)
- A Postgres database

## Setup

1. Install dependencies: `pnpm install`
2. Copy `.env.example` to `.env` and set `DATABASE_URL` to your Postgres connection string.
3. Apply migrations: `pnpm exec prisma db migrate` (migrations live in `migrations/`).

## Docker

Build and run the full stack (Postgres, migrations, app) in one command:

```bash
docker compose up --build
```

The app listens on `http://localhost:8080`. The `migrate` one-shot service applies
the on-disk migrations before the app starts; Postgres data persists in the `pgdata` volume.
Override the Postgres credentials via environment or a repo-local `.env` (compose reads it):
`PG_USER`, `PG_PASSWORD`, `PG_DB` (defaults `postgres` / `postgres` / `recipes`).

To build just the app image: `docker build -t recipes .`

## Commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the dev server |
| `pnpm build` | Production build (`dist/`) |
| `pnpm preview` | Serve the production build locally |
| `pnpm test` | Run unit tests (`node --test`) |
| `pnpm check` | Type-check the codebase (`astro check`) |

## Project layout

- `src/pages/` — routes: `/` (all recipes), `/recipes/new` (create), `/recipes/[id]` (detail, delete), `/recipes/[id]/edit` (edit), `/plan` (weekly meal planner), `/plan/presets` (list + delete meal-plan presets)
- `src/components/RecipeForm.astro` — the shared add/edit form
- `src/lib/recipes.ts` — form parsing/validation + its tests (`src/lib/recipes.test.ts`)
- `src/pages/breads/` — the bread calculator: `/breads` (list), `/breads/new` (create), `/breads/[id]` (detail + scale to a flour amount + save preset), `/breads/[id]/save` (preset save), `/breads/presets` (list of saved presets), `/breads/presets/[id]` (preset delete)
- `src/components/BreadForm.astro` — the shared bread-recipe form; `src/components/SavePresetForm.astro` — the shared preset-save form
- `src/lib/bread.ts` — baker's-percentage parsing/derivation + preset snapshot parsing + its tests (`src/lib/bread.test.ts`)
- `src/lib/mealplan.ts` — week arithmetic + meal-plan form/entries parsing + its tests (`src/lib/mealplan.test.ts`)

Bread recipes are stored as ingredients as a percent of the flour weight (flour is the 100% base), with an optional free-text `duration` (e.g. "4–5 hours") and free-text `steps` (one step per line) alongside the name. On a bread's detail page, entering a flour amount derives each ingredient: `grams = flour × percent / 100`. From a calculated result you can save a named preset (e.g. "2 bagels"): a snapshot of the derived amounts that survives edits to the recipe (spelled-out source name kept as display, plus a link to the source recipe by id). Presets are listed and deleted at `/breads/presets`.
- `src/prisma/` — contract + ORM bootstrap (`db.ts`, generated `contract.json`/`.d.ts`)

The meal planner lives at `/plan`: pick a recipe for each day (Monday–Sunday) of a week and save. A plan is keyed by the Monday of its week (`?week=YYYY-MM-DD`, any day of the week works); saving replaces that week's plan. Each day with a pick shows a **View** button that opens the selected recipe's page (it follows the select as you change it). Recipe names are snapshotted at save time, so a planned day still shows its meal after the recipe is deleted. Navigate weeks with the previous/next links, the "back to this week" link, or the date picker to jump to any week ("the week starting Monday the Nth").

Optionally, a save can also store the week as a named **preset** (`MealPlanPreset`, e.g. "Week A"): fill in the "Save as preset" field and save. Re-saving with the same name updates that preset. The "Preset" dropdown on `/plan` loads a saved week into the day selects (`?preset=<id>`) without saving anything — review the days, then save to apply it to that week. Presets are listed, viewed, and deleted at `/plan/presets`.
- `src/middleware.ts` — CSRF origin check + response security headers
- `migrations/` — SQL migrations (apply with `pnpm exec prisma db migrate`)

## Notes

- The list page shows all recipes; there is no pagination yet (fine for a small library).
- The detail page's delete action is a form POST, guarded by the same-origin check in `src/middleware.ts`.
