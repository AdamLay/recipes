import { test } from 'node:test';
import assert from 'node:assert/strict';

import { difficultyStars, ingredientLines, labelLines, parseRecipeForm } from './recipes.ts';

test('ingredientLines drops blanks and non-lists', () => {
  assert.deepEqual(ingredientLines([' 2 cups flour ', '', null, '1 tsp salt']), ['2 cups flour', '1 tsp salt']);
  assert.deepEqual(ingredientLines(undefined), []);
  assert.deepEqual(ingredientLines({ nope: true }), []);
});

test('parseRecipeForm rejects a missing name and instructions', () => {
  const result = parseRecipeForm(new FormData());
  assert.equal(result.ok, false);
  if (result.ok) assert.fail('should not be ok');
  assert.equal(result.errors.name, 'Give the recipe a name.');
  assert.equal(result.errors.instructions, 'Write down how to make it.');
});

test('labelLines drops blanks and non-lists', () => {
  assert.deepEqual(labelLines([' Sourdough ', '', null, '  ', 'Bread']), ['Sourdough', 'Bread']);
  assert.deepEqual(labelLines(undefined), []);
  assert.deepEqual(labelLines({ nope: true }), []);
});

test('labelLines dedupes case-insensitively, first occurrence kept', () => {
  assert.deepEqual(labelLines(['Bread', ' bread ', 'BREAD', 'Cake']), ['Bread', 'Cake']);
});

test('parseRecipeForm splits labels on commas and newlines', () => {
  const form = new FormData();
  form.set('name', 'Bread');
  form.set('instructions', 'Bake.');
  form.set('labels', 'bread, sourdough\nbakery ,, Bread');

  const result = parseRecipeForm(form);
  assert.equal(result.ok, true);
  if (!result.ok) assert.fail('should be ok');
  assert.deepEqual(result.data.labels, ['bread', 'sourdough', 'bakery']);
});

test('parseRecipeForm rejects too many labels', () => {
  const form = new FormData();
  form.set('name', 'Bread');
  form.set('instructions', 'Bake.');
  form.set('labels', Array.from({ length: 21 }, (_, i) => `tag${i}`).join(', '));

  const result = parseRecipeForm(form);
  assert.equal(result.ok, false);
  if (result.ok) assert.fail('should not be ok');
  assert.equal(result.errors.labels, 'Keep labels to 20 or fewer.');
});

test('parseRecipeForm rejects an over-long label', () => {
  const form = new FormData();
  form.set('name', 'Bread');
  form.set('instructions', 'Bake.');
  form.set('labels', 'x'.repeat(41));

  const result = parseRecipeForm(form);
  assert.equal(result.ok, false);
  if (result.ok) assert.fail('should not be ok');
  assert.equal(result.errors.labels, 'Labels must be 40 characters or fewer.');
});

test('parseRecipeForm splits ingredients one per line', () => {
  const form = new FormData();
  form.set('name', 'Pancakes');
  form.set('ingredients', '1 cup flour\n\n2 eggs\n');
  form.set('instructions', 'Mix. Fry.');

  const result = parseRecipeForm(form);
  assert.equal(result.ok, true);
  if (!result.ok) assert.fail('should be ok');
  assert.deepEqual(result.data, {
    name: 'Pancakes',
    ingredients: ['1 cup flour', '2 eggs'],
    instructions: 'Mix. Fry.',
    labels: [],
    difficulty: null,
  });
});

test('parseRecipeForm accepts a 1–5 star difficulty', () => {
  const form = new FormData();
  form.set('name', 'Bread');
  form.set('instructions', 'Bake.');
  form.set('difficulty', '4');

  const result = parseRecipeForm(form);
  assert.equal(result.ok, true);
  if (!result.ok) assert.fail('should be ok');
  assert.equal(result.data.difficulty, 4);
});

test('parseRecipeForm rejects a difficulty outside 1–5', () => {
  const form = new FormData();
  form.set('name', 'Bread');
  form.set('instructions', 'Bake.');
  form.set('difficulty', '9');

  const result = parseRecipeForm(form);
  assert.equal(result.ok, false);
  if (result.ok) assert.fail('should not be ok');
  assert.equal(result.errors.difficulty, 'Pick a difficulty from 1 to 5 stars, or leave it unset.');
  assert.equal(result.values.difficulty, '9');
});

test('difficultyStars renders filled and empty stars', () => {
  assert.equal(difficultyStars(3), '★★★☆☆');
  assert.equal(difficultyStars(5), '★★★★★');
});
