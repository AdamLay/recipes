import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  dayLabel,
  formatWeek,
  mondayOf,
  parseMealPlanForm,
  parsePresetName,
  parseWeekParam,
  planEntries,
  shiftWeek,
  weekParam,
} from './mealplan.ts';

test('mondayOf normalises any day to that week\'s Monday', () => {
  assert.equal(weekParam(mondayOf(new Date('2026-12-03T15:00:00Z'))), '2026-11-30'); // Thursday
  assert.equal(weekParam(mondayOf(new Date('2026-11-30T08:00:00Z'))), '2026-11-30'); // already Monday
  assert.equal(weekParam(mondayOf(new Date('2026-12-06T23:59:00Z'))), '2026-11-30'); // Sunday, end of week
});

test('shiftWeek moves by whole weeks in both directions', () => {
  const monday = new Date('2026-11-30T00:00:00.000Z');
  assert.equal(weekParam(shiftWeek(monday, 1)), '2026-12-07');
  assert.equal(weekParam(shiftWeek(monday, -1)), '2026-11-23');
});

test('parseWeekParam accepts any day of the week and normalises to Monday', () => {
  assert.equal(weekParam(parseWeekParam('2026-12-10')!), '2026-12-07');
  assert.equal(weekParam(parseWeekParam('2026-12-07')!), '2026-12-07');
});

test('parseWeekParam rejects missing and malformed values', () => {
  assert.equal(parseWeekParam(null), null);
  assert.equal(parseWeekParam(''), null);
  assert.equal(parseWeekParam('next tuesday'), null);
  assert.equal(parseWeekParam('2026-13-01'), null); // month 13 rolls over to an invalid date check
});

test('formatWeek renders the Monday–Sunday span', () => {
  assert.equal(formatWeek(new Date('2026-12-07T00:00:00.000Z')), 'Monday 7 Dec 2026 – Sunday 13 Dec 2026');
});

test('dayLabel renders "Monday 7th" with the right ordinal suffix', () => {
  const monday = new Date('2026-12-07T00:00:00.000Z');
  assert.equal(dayLabel(monday, 0), 'Monday 7th');
  assert.equal(dayLabel(monday, 2), 'Wednesday 9th');
  assert.equal(dayLabel(monday, 6), 'Sunday 13th');
  // 1st/2nd/3rd vs "th" for 11th–13th and month rollover
  const monthStart = new Date('2026-11-30T00:00:00.000Z'); // Monday 30 Nov
  assert.equal(dayLabel(monthStart, 0), 'Monday 30th');
  assert.equal(dayLabel(monthStart, 1), 'Tuesday 1st');
  assert.equal(dayLabel(monthStart, 2), 'Wednesday 2nd');
  assert.equal(dayLabel(monthStart, 3), 'Thursday 3rd');
  assert.equal(dayLabel(monthStart, 4), 'Friday 4th');
  assert.equal(dayLabel(monthStart, 5), 'Saturday 5th');
  assert.equal(dayLabel(monthStart, 6), 'Sunday 6th');
  const teensStart = new Date('2026-01-05T00:00:00.000Z'); // Monday 5 Jan
  assert.equal(dayLabel(teensStart, 6), 'Sunday 11th');
  assert.equal(dayLabel(new Date('2026-01-11T00:00:00.000Z'), 1), 'Tuesday 12th');
  assert.equal(dayLabel(new Date('2026-01-11T00:00:00.000Z'), 2), 'Wednesday 13th');
});

test('planEntries drops malformed rows', () => {
  const value = [
    { day: 0, recipeId: 3, recipeName: 'Chili' },
    { day: 9, recipeId: 3, recipeName: 'Chili' }, // day out of range
    { day: 1, recipeId: 0, recipeName: 'Chili' }, // bad id
    { day: 1, recipeId: 4, recipeName: 42 }, // bad name
    'nope',
  ];
  assert.deepEqual(planEntries(value), [{ day: 0, recipeId: 3, recipeName: 'Chili' }]);
  assert.deepEqual(planEntries(undefined), []);
});

test('parsePresetName: blank is fine (no preset), long names are rejected', () => {
  const blank = new FormData();
  assert.deepEqual(parsePresetName(blank), { ok: true, name: '' });

  const whitespace = new FormData();
  whitespace.set('presetName', '   ');
  assert.deepEqual(parsePresetName(whitespace), { ok: true, name: '' });

  const named = new FormData();
  named.set('presetName', '  Week A ');
  assert.deepEqual(parsePresetName(named), { ok: true, name: 'Week A' });

  const tooLong = new FormData();
  tooLong.set('presetName', 'x'.repeat(101));
  const result = parsePresetName(tooLong);
  assert.equal(result.ok, false);
  if (result.ok) assert.fail('should not be ok');
  assert.match(result.error, /under 100 characters/);
});

test('parseMealPlanForm keeps numeric picks, drops blanks and junk', () => {
  const form = new FormData();
  form.set('day0', '3');
  form.set('day1', '');
  form.set('day2', 'banana');
  form.set('day3', '0');
  form.set('day6', ' 7 ');
  assert.deepEqual(parseMealPlanForm(form), [
    { day: 0, recipeId: 3 },
    { day: 6, recipeId: 7 },
  ]);
});