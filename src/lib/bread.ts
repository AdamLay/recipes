/**
 * Baker's-percentage bread recipe logic. Pure — no database, so it is testable.
 *
 * Ingredients are stored as a percent of the flour weight (flour is the 100%
 * base, so it is never listed). Given a flour amount, an ingredient's amount
 * is flour * percent / 100. Units are grams; the percentages are unit-agnostic.
 */

export type BreadIngredient = {
  name: string;
  /** Percentage of the flour weight, e.g. 60 for 60% hydration. */
  percent: number;
};

export interface BreadRecipeFields {
  name: string;
  /** Free text, e.g. "4–5 hours" — how long the bread takes to prove and make. */
  duration: string;
  /** Free text, one step per line — any specific steps or notes for this type of bread. */
  steps: string;
  ingredients: BreadIngredient[];
}

/** What the add-bread form re-renders with when validation fails. */
export interface BreadFormValues {
  name: string;
  /** Raw text, e.g. "4–5 hours". */
  duration: string;
  /** Raw textarea text, one step per line. */
  steps: string;
  /** Raw textarea text, one ingredient per line, "name: percent". */
  ingredients: string;
}

export type BreadErrors = Partial<Record<keyof BreadFormValues, string>>;

export const emptyBreadValues: BreadFormValues = { name: '', duration: '', steps: '', ingredients: '' };

export const MAX_PERCENT = 400;
const MAX_NAME_LENGTH = 200;
const MAX_DURATION_LENGTH = 200;
const MAX_STEPS_LENGTH = 2000;
const MAX_FLOUR_GRAMS = 100_000;

/**
 * Read the jsonb column that should hold the ingredient list.
 * Anything that is not a list of { name, percent } entries comes back (partially)
 * filtered rather than throwing at render time.
 */
export function breadIngredients(value: unknown): BreadIngredient[] {
  if (!Array.isArray(value)) return [];
  const out: BreadIngredient[] = [];
  for (const entry of value) {
    if (typeof entry !== 'object' || entry === null) continue;
    const raw = entry as Record<string, unknown>;
    const name = typeof raw['name'] === 'string' ? raw['name'].trim() : '';
    const percent = typeof raw['percent'] === 'number' ? raw['percent'] : Number(raw['percent']);
    if (name === '' || !Number.isFinite(percent) || percent <= 0) continue;
    out.push({ name, percent });
  }
  return out;
}

function parseIngredientLine(line: string, lineNo: number): { ok: true; ingredient: BreadIngredient } | { ok: false; error: string } {
  const colon = line.indexOf(':');
  if (colon === -1) {
    return { ok: false, error: `Line ${lineNo}: expected "name: percent", e.g. "Salt: 2".` };
  }
  const name = line.slice(0, colon).trim();
  const percent = Number(line.slice(colon + 1).trim());
  if (name === '') {
    return { ok: false, error: `Line ${lineNo}: give the ingredient a name.` };
  }
  if (!Number.isFinite(percent)) {
    return { ok: false, error: `Line ${lineNo}: "${line.slice(colon + 1).trim()}" is not a percent.` };
  }
  if (percent <= 0) {
    return { ok: false, error: `Line ${lineNo}: the percent must be greater than 0.` };
  }
  if (percent > MAX_PERCENT) {
    return { ok: false, error: `Line ${lineNo}: percents above ${MAX_PERCENT} are almost certainly a typo.` };
  }
  return { ok: true, ingredient: { name, percent } };
}

export function parseBreadIngredients(raw: string): { ok: true; ingredients: BreadIngredient[] } | { ok: false; error: string } {
  const ingredients: BreadIngredient[] = [];
  const seen = new Set<string>();

  const lines = raw.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!.trim();
    if (line === '') continue;
    const result = parseIngredientLine(line, i + 1);
    if (!result.ok) return result;
    const key = result.ingredient.name.toLowerCase();
    if (seen.has(key)) {
      return { ok: false, error: `Line ${i + 1}: duplicate ingredient "${result.ingredient.name}".` };
    }
    seen.add(key);
    ingredients.push(result.ingredient);
  }

  if (ingredients.length === 0) {
    return { ok: false, error: 'List at least one ingredient, e.g. "Water: 60".' };
  }
  return { ok: true, ingredients };
}

const field = (form: FormData, key: string): string => String(form.get(key) ?? '');

export function parseBreadForm(
  form: FormData,
): { ok: true; data: BreadRecipeFields } | { ok: false; errors: BreadErrors; values: BreadFormValues } {
  const name = field(form, 'name').trim();
  const duration = field(form, 'duration').trim();
  const steps = field(form, 'steps').trim();
  const rawIngredients = field(form, 'ingredients');
  const errors: BreadErrors = {};

  if (name === '') {
    errors.name = 'Give the bread a name.';
  } else if (name.length > MAX_NAME_LENGTH) {
    errors.name = `Keep the name under ${MAX_NAME_LENGTH} characters.`;
  }
  if (duration.length > MAX_DURATION_LENGTH) {
    errors.duration = `Keep the duration under ${MAX_DURATION_LENGTH} characters.`;
  }
  if (steps.length > MAX_STEPS_LENGTH) {
    errors.steps = `Keep the steps under ${MAX_STEPS_LENGTH} characters.`;
  }

  const parsed = parseBreadIngredients(rawIngredients);
  let ingredients: BreadIngredient[] = [];
  if (!parsed.ok) {
    errors.ingredients = parsed.error;
  } else {
    ingredients = parsed.ingredients;
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors, values: { name, duration, steps, ingredients: rawIngredients } };
  }

  return { ok: true, data: { name, duration, steps, ingredients } };
}

export interface DerivedIngredient extends BreadIngredient {
  grams: number;
}

/** Round to 0.1 g — display precision, not a claim about the kitchen scale. */
export function roundGrams(value: number): number {
  return Math.round(value * 10) / 10;
}

export function deriveIngredients(ingredients: BreadIngredient[], flourGrams: number): DerivedIngredient[] {
  return ingredients.map((ingredient) => ({
    ...ingredient,
    grams: roundGrams((flourGrams * ingredient.percent) / 100),
  }));
}

/** Parse the flour amount in grams. Anything unusable comes back null. */
export function parseFlourAmount(raw: string): number | null {
  const value = Number(raw.trim());
  if (!Number.isFinite(value) || value <= 0 || value > MAX_FLOUR_GRAMS) return null;
  return value;
}

export type BreadPresetIngredient = {
  name: string;
  grams: number;
};

/** What the save-preset form re-renders with when validation fails. */
export interface BreadPresetFormValues {
  name: string;
  flour: string;
}

export type BreadPresetErrors = Partial<Record<keyof BreadPresetFormValues, string>>;

export const emptyBreadPresetValues: BreadPresetFormValues = { name: '', flour: '' };

export function parseBreadPresetForm(
  form: FormData,
):
  | { ok: true; data: { name: string; flourGrams: number } }
  | { ok: false; errors: BreadPresetErrors; values: BreadPresetFormValues } {
  const name = field(form, 'name').trim();
  const flourRaw = field(form, 'flour');
  const errors: BreadPresetErrors = {};

  if (name === '') {
    errors.name = 'Give the preset a name, e.g. "2 bagels".';
  } else if (name.length > MAX_NAME_LENGTH) {
    errors.name = `Keep the name under ${MAX_NAME_LENGTH} characters.`;
  }

  const flourGrams = parseFlourAmount(flourRaw);
  if (flourGrams === null) {
    errors.flour = 'Enter a flour amount in grams, e.g. 500.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors, values: { name, flour: flourRaw } };
  }
  return { ok: true, data: { name, flourGrams: flourGrams! } };
}

/** Derived, rounded ingredient list stored as a preset's snapshot. */
export function presetIngredients(ingredients: BreadIngredient[], flourGrams: number): BreadPresetIngredient[] {
  return deriveIngredients(ingredients, flourGrams).map(({ name, grams }) => ({ name, grams }));
}

/** Read the jsonb column that holds a preset's ingredient snapshot. */
export function breadPresetIngredients(value: unknown): BreadPresetIngredient[] {
  if (!Array.isArray(value)) return [];
  const out: BreadPresetIngredient[] = [];
  for (const entry of value) {
    if (typeof entry !== 'object' || entry === null) continue;
    const raw = entry as Record<string, unknown>;
    const name = typeof raw['name'] === 'string' ? raw['name'].trim() : '';
    const grams = typeof raw['grams'] === 'number' ? raw['grams'] : Number(raw['grams']);
    if (name === '' || !Number.isFinite(grams) || grams <= 0) continue;
    out.push({ name, grams });
  }
  return out;
}
