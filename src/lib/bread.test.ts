import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  breadIngredients,
  breadPresetIngredients,
  deriveIngredients,
  parseBreadForm,
  parseBreadPresetForm,
  parseFlourAmount,
  presetIngredients,
  roundGrams,
} from './bread.ts';

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

test('parseBreadForm rejects a missing name and bad ingredients', () => {
  const result = parseBreadForm(form({}));
  assert.equal(result.ok, false);
  if (result.ok) assert.fail('should not be ok');
  assert.equal(result.errors.name, 'Give the bread a name.');
  assert.equal(result.errors.ingredients, 'List at least one ingredient, e.g. "Water: 60".');
});

test('parseBreadForm parses one "name: percent" per line', () => {
  const result = parseBreadForm(
    form({ name: 'Country loaf', ingredients: 'Water: 60\nSalt: 2\nYeast: 2\n\n' }),
  );
  assert.equal(result.ok, true);
  if (!result.ok) assert.fail('should be ok');
  assert.deepEqual(result.data, {
    name: 'Country loaf',
    duration: '',
    steps: '',
    ingredients: [
      { name: 'Water', percent: 60 },
      { name: 'Salt', percent: 2 },
      { name: 'Yeast', percent: 2 },
    ],
  });
});

test('parseBreadForm trims and stores duration and steps', () => {
  const result = parseBreadForm(
    form({
      name: 'Country loaf',
      duration: '  4–5 hours  ',
      steps: 'Mix dough\nProof 2 hours',
      ingredients: 'Water: 60',
    }),
  );
  assert.equal(result.ok, true);
  if (!result.ok) assert.fail('should be ok');
  assert.equal(result.data.duration, '4–5 hours');
  assert.equal(result.data.steps, 'Mix dough\nProof 2 hours');
});

test('parseBreadForm rejects over-long duration and steps', () => {
  const result = parseBreadForm(
    form({
      name: 'X',
      duration: 'x'.repeat(201),
      steps: 'y'.repeat(2001),
      ingredients: 'Water: 60',
    }),
  );
  assert.equal(result.ok, false);
  if (result.ok) assert.fail('should not be ok');
  assert.ok(result.errors.duration);
  assert.ok(result.errors.steps);
  // values round-trip so the form can re-render what was typed
  assert.equal(result.values.duration, 'x'.repeat(201));
  assert.equal(result.values.steps, 'y'.repeat(2001));
});

test('parseBreadForm reports the offending line', () => {
  const missingColon = parseBreadForm(form({ name: 'X', ingredients: 'Water 60' }));
  assert.equal(missingColon.ok, false);
  if (missingColon.ok) assert.fail('should not be ok');
  assert.equal(missingColon.errors.ingredients, 'Line 1: expected "name: percent", e.g. "Salt: 2".');

  const badPercent = parseBreadForm(form({ name: 'X', ingredients: 'Water: lots' }));
  assert.equal(badPercent.ok, false);
  if (badPercent.ok) assert.fail('should not be ok');
  assert.match(badPercent.errors.ingredients ?? '', /Line 1/);
});

test('parseBreadForm rejects zero, negative, absurd and duplicate percents', () => {
  for (const percent of ['0', '-1', '401']) {
    const result = parseBreadForm(form({ name: 'X', ingredients: `Salt: ${percent}` }));
    assert.equal(result.ok, false, `percent ${percent} should be rejected`);
  }

  const duplicate = parseBreadForm(form({ name: 'X', ingredients: 'Salt: 2\nsalt: 3' }));
  assert.equal(duplicate.ok, false);
  if (duplicate.ok) assert.fail('should not be ok');
  assert.equal(duplicate.errors.ingredients, 'Line 2: duplicate ingredient "salt".');
});

test('breadIngredients filters stored jsonb defensively', () => {
  assert.deepEqual(
    breadIngredients([
      { name: 'Water', percent: 60 },
      { name: 'Bad', percent: 'lots' },
      { name: '', percent: 2 },
      'junk',
      { name: 'Salt', percent: 2 },
    ]),
    [
      { name: 'Water', percent: 60 },
      { name: 'Salt', percent: 2 },
    ],
  );
  assert.deepEqual(breadIngredients('junk'), []);
});

test('deriveIngredients scales every ingredient off the flour weight', () => {
  const derived = deriveIngredients(
    [
      { name: 'Water', percent: 60 },
      { name: 'Salt', percent: 2 },
      { name: 'Yeast', percent: 2 },
    ],
    500,
  );
  assert.deepEqual(
    derived.map((d) => [d.name, d.grams]),
    [
      ['Water', 300],
      ['Salt', 10],
      ['Yeast', 10],
    ],
  );
});

test('roundGrams keeps one decimal', () => {
  assert.equal(roundGrams(10.04), 10);
  assert.equal(roundGrams(10.05), 10.1);
});

test('parseFlourAmount accepts a positive number, rejects the rest', () => {
  assert.equal(parseFlourAmount('500'), 500);
  assert.equal(parseFlourAmount(' 250.5 '), 250.5);
  for (const raw of ['', 'abc', '0', '-10', '100001']) {
    assert.equal(parseFlourAmount(raw), null, `"${raw}" should be rejected`);
  }
});

test('parseBreadPresetForm validates name and flour', () => {
  const bad = parseBreadPresetForm(form({ name: '', flour: '0' }));
  assert.equal(bad.ok, false);
  if (bad.ok) assert.fail('should not be ok');
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.flour);

  const good = parseBreadPresetForm(form({ name: '2 bagels', flour: '250' }));
  assert.equal(good.ok, true);
  if (!good.ok) assert.fail('should be ok');
  assert.equal(good.data.name, '2 bagels');
  assert.equal(good.data.flourGrams, 250);
});

test('presetIngredients rounds and snapshots derived amounts', () => {
  assert.deepEqual(
    presetIngredients(
      [
        { name: 'Water', percent: 60 },
        { name: 'Salt', percent: 2 },
      ],
      123.4,
    ),
    [
      { name: 'Water', grams: roundGrams(74.04) },
      { name: 'Salt', grams: roundGrams(2.468) },
    ],
  );
});

test('breadPresetIngredients filters stored jsonb defensively', () => {
  assert.deepEqual(
    breadPresetIngredients([
      { name: 'Water', grams: 150 },
      { name: '', grams: 1 },
      { name: 'Salt', grams: 'lots' },
      'junk',
    ]),
    [{ name: 'Water', grams: 150 }],
  );
  assert.deepEqual(breadPresetIngredients('junk'), []);
});
