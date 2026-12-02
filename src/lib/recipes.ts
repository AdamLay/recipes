/**
 * Recipe form parsing and ingredient normalisation. Pure — no database, so it is testable.
 */

export interface RecipeFields {
  name: string;
  ingredients: string[];
  instructions: string;
  labels: string[];
}

/** What the add-recipe form re-renders with when validation fails. */
export interface FormValues {
  name: string;
  /** Raw textarea text, one ingredient per line. */
  ingredients: string;
  instructions: string;
  /** Raw comma-separated tag text. */
  labels: string;
}

export type RecipeErrors = Partial<Record<keyof FormValues, string>>;

export const emptyValues: FormValues = { name: '', ingredients: '', instructions: '', labels: '' };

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
  const errors: RecipeErrors = {};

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
      values: { ...emptyValues, name, ingredients: field(form, 'ingredients'), instructions, labels: labelsRaw },
    };
  }

  return {
    ok: true,
    data: {
      name,
      instructions,
      ingredients: ingredientLines(field(form, 'ingredients').split('\n')),
      labels,
    },
  };
}
