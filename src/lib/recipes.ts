/**
 * Recipe form parsing and ingredient normalisation. Pure — no database, so it is testable.
 */

export interface RecipeFields {
  name: string;
  ingredients: string[];
  instructions: string;
  labels: string[];
  /** 1–5 stars, or null when unrated. */
  difficulty: number | null;
}

/** What the add-recipe form re-renders with when validation fails. */
export interface FormValues {
  name: string;
  /** Raw textarea text, one ingredient per line. */
  ingredients: string;
  instructions: string;
  /** Raw comma-separated tag text. */
  labels: string;
  /** Raw difficulty form value: '' or '1'–'5'. */
  difficulty: string;
}

export type RecipeErrors = Partial<Record<keyof FormValues, string>>;

export const emptyValues: FormValues = { name: '', ingredients: '', instructions: '', labels: '', difficulty: '' };

/** Read-only star display, e.g. 3 → "★★★☆☆". */
export function difficultyStars(difficulty: number): string {
  return '★'.repeat(difficulty) + '☆'.repeat(5 - difficulty);
}

/** FormValues re-render helper: unrated → '' (no star checked). */
export function difficultyInput(difficulty: number | null | undefined): string {
  return difficulty == null ? '' : String(difficulty);
}

export const MAX_LABELS = 20;
export const MAX_LABEL_LENGTH = 40;

/**
 * Read a jsonb column that should hold a list of ingredients.
 * Anything that is not a list comes back empty rather than throwing at render time.
 */
export function ingredientLines(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => (entry === null || entry === undefined ? '' : String(entry).trim()))
    .filter((entry) => entry !== '');
}

/**
 * Read a jsonb column that should hold a list of tags.
 * Blanks dropped, duplicates removed case-insensitively, first occurrence kept.
 */
export function labelLines(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of value) {
    const label = entry === null || entry === undefined ? '' : String(entry).trim();
    if (label === '') continue;
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(label);
  }
  return out;
}

export interface TagGroup<T> {
  /** Display tag; "No tags" for the group of untagged recipes. */
  tag: string;
  items: T[];
}

/**
 * Group recipes by tag for the index page: groups alphabetical by tag
 * (case-insensitive), items within a group by name, and untagged recipes in a
 * final "No tags" group so no recipe is dropped from the listing.
 */
export function groupByTags<T extends { name: string; tags: string[] }>(recipes: T[]): TagGroup<T>[] {
  const compare = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: 'base' });
  const groups = new Map<string, { tag: string; items: T[] }>();
  const untagged: T[] = [];
  for (const recipe of recipes) {
    if (recipe.tags.length === 0) {
      untagged.push(recipe);
      continue;
    }
    for (const tag of recipe.tags) {
      const key = tag.toLowerCase();
      const group = groups.get(key) ?? { tag, items: [] };
      groups.set(key, group);
      group.items.push(recipe);
    }
  }
  const sorted = [...groups.values()].sort((a, b) => compare(a.tag, b.tag));
  for (const group of sorted) group.items.sort((a, b) => compare(a.name, b.name));
  if (untagged.length > 0) sorted.push({ tag: 'No tags', items: untagged.sort((a, b) => compare(a.name, b.name)) });
  return sorted;
}

const field = (form: FormData, key: string): string => String(form.get(key) ?? '');

export function parseRecipeForm(
  form: FormData,
): { ok: true; data: RecipeFields } | { ok: false; errors: RecipeErrors; values: FormValues } {
  const name = field(form, 'name').trim();
  const instructions = field(form, 'instructions').trim();
  const labelsRaw = field(form, 'labels');
  const labels = labelLines(labelsRaw.split(/[,\n]/));
  const difficultyRaw = field(form, 'difficulty').trim();
  const errors: RecipeErrors = {};

  let difficulty: number | null = null;
  if (difficultyRaw !== '') {
    const n = Number(difficultyRaw);
    if (!Number.isInteger(n) || n < 1 || n > 5) {
      errors.difficulty = 'Pick a difficulty from 1 to 5 stars, or leave it unset.';
    } else {
      difficulty = n;
    }
  }

  if (name === '') {
    errors.name = 'Give the recipe a name.';
  } else if (name.length > 200) {
    errors.name = 'Keep the name under 200 characters.';
  }
  // Ingredients and method are intentionally optional — a recipe can be
  // planned now and filled in later.
  if (labels.length > MAX_LABELS) {
    errors.labels = `Keep labels to ${MAX_LABELS} or fewer.`;
  } else if (labels.some((label) => label.length > MAX_LABEL_LENGTH)) {
    errors.labels = `Labels must be ${MAX_LABEL_LENGTH} characters or fewer.`;
  }

  if (Object.keys(errors).length > 0) {
    return {
      ok: false,
      errors,
      values: {
        ...emptyValues,
        name,
        ingredients: field(form, 'ingredients'),
        instructions,
        labels: labelsRaw,
        difficulty: difficultyRaw,
      },
    };
  }

  return {
    ok: true,
    data: {
      name,
      instructions,
      ingredients: ingredientLines(field(form, 'ingredients').split('\n')),
      labels,
      difficulty,
    },
  };
}
