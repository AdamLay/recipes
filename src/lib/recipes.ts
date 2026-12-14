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
  if (instructions === '') {
    errors.instructions = 'Write down how to make it.';
  }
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
