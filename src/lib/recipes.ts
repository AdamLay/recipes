/**
 * Recipe form parsing and ingredient normalisation. Pure — no database, so it is testable.
 */

export interface RecipeFields {
  name: string;
  ingredients: string[];
  instructions: string;
}

/** What the add-recipe form re-renders with when validation fails. */
export interface FormValues {
  name: string;
  /** Raw textarea text, one ingredient per line. */
  ingredients: string;
  instructions: string;
}

export type RecipeErrors = Partial<Record<keyof FormValues, string>>;

export const emptyValues: FormValues = { name: '', ingredients: '', instructions: '' };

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

const field = (form: FormData, key: string): string => String(form.get(key) ?? '');

export function parseRecipeForm(
  form: FormData,
): { ok: true; data: RecipeFields } | { ok: false; errors: RecipeErrors; values: FormValues } {
  const name = field(form, 'name').trim();
  const instructions = field(form, 'instructions').trim();
  const errors: RecipeErrors = {};

  if (name === '') {
    errors.name = 'Give the recipe a name.';
  } else if (name.length > 200) {
    errors.name = 'Keep the name under 200 characters.';
  }
  if (instructions === '') {
    errors.instructions = 'Write down how to make it.';
  }

  if (Object.keys(errors).length > 0) {
    return {
      ok: false,
      errors,
      values: { ...emptyValues, name, ingredients: field(form, 'ingredients'), instructions },
    };
  }

  return {
    ok: true,
    data: { name, instructions, ingredients: ingredientLines(field(form, 'ingredients').split('\n')) },
  };
}
