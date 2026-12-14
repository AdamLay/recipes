/**
 * Week arithmetic and plan-entry parsing for the meal planner. Pure — no database, so it is testable.
 */

export const DAY_NAMES = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export const DAY_NAMES_SHORT = [
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
  'Sun',
] as const;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** A week's Monday as a `YYYY-MM-DD` string (the `?week=` query param format). */
export function weekParam(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Monday of the week containing `date` (ISO weeks start on Monday), at 00:00 UTC. */
export function mondayOf(date: Date): Date {
  const monday = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  return monday;
}

/** The Monday `weeks` away from `weekStart` (negative goes back). */
export function shiftWeek(weekStart: Date, weeks: number): Date {
  const shifted = new Date(weekStart);
  shifted.setUTCDate(shifted.getUTCDate() + weeks * 7);
  return shifted;
}

/**
 * Parse a `YYYY-MM-DD` query param (any day of the wanted week) and normalise to
 * that week's Monday. Missing or malformed values come back null.
 */
export function parseWeekParam(value: string | null | undefined): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return null;
  return mondayOf(date);
}

/** "Monday 7 Dec 2026 – Sunday 13 Dec 2026" for a week's Monday. */
export function formatWeek(weekStart: Date): string {
  const sunday = new Date(weekStart);
  sunday.setUTCDate(sunday.getUTCDate() + 6);
  //const fmt = (d: Date) => `${DAY_NAMES_SHORT[(d.getUTCDay() + 6) % 7]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
  const fmt = (d: Date) => `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
  return `${fmt(weekStart)} – ${fmt(sunday)}`;
}

/** "Monday 25th" — the day-name label for `day` (0 = Monday) in the week starting at `weekStart`. */
export function dayLabel(weekStart: Date, day: number): string {
  const date = new Date(weekStart);
  date.setUTCDate(date.getUTCDate() + day);
  const n = date.getUTCDate();
  const suffix =
    n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th';
  return `${DAY_NAMES[day]} ${n}${suffix}`;
}

/** One planned day: 0 = Monday … 6 = Sunday, with the recipe name snapshotted at save time. */
export interface PlanEntry {
  day: number;
  recipeId: number;
  recipeName: string;
}

/**
 * Parse the optional "save as preset" name field. An empty name means "just save the
 * week, no preset"; a too-long name is the only error the planner form can raise here.
 */
export const MAX_PRESET_NAME = 100;

export function parsePresetName(form: FormData): { ok: true; name: string } | { ok: false; error: string } {
  const name = String(form.get('presetName') ?? '').trim();
  if (name === '') return { ok: true, name: '' };
  if (name.length > MAX_PRESET_NAME) {
    return { ok: false, error: `Keep the preset name under ${MAX_PRESET_NAME} characters.` };
  }
  return { ok: true, name };
}

/**
 * Read the entries jsonb column into a normalised list.
 * Anything malformed is dropped rather than throwing at render time.
 */
export function planEntries(value: unknown): PlanEntry[] {
  if (!Array.isArray(value)) return [];
  const out: PlanEntry[] = [];
  for (const entry of value) {
    if (entry === null || typeof entry !== 'object') continue;
    const { day, recipeId, recipeName } = entry as Record<string, unknown>;
    if (typeof day !== 'number' || !Number.isInteger(day) || day < 0 || day > 6) continue;
    if (typeof recipeId !== 'number' || !Number.isInteger(recipeId) || recipeId <= 0) continue;
    if (typeof recipeName !== 'string' || recipeName === '') continue;
    out.push({ day, recipeId, recipeName });
  }
  return out;
}

/**
 * Parse the planner form: one select per day (`day0`…`day6`), value = recipe id or ''.
 * Blank and malformed picks are dropped; the caller still resolves ids to live recipes.
 */
export function parseMealPlanForm(form: FormData): { day: number; recipeId: number }[] {
  const out: { day: number; recipeId: number }[] = [];
  for (let day = 0; day < 7; day++) {
    const raw = String(form.get(`day${day}`) ?? '').trim();
    if (!/^\d+$/.test(raw)) continue;
    const recipeId = Number(raw);
    if (recipeId > 0) out.push({ day, recipeId });
  }
  return out;
}