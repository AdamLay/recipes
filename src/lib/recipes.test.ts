import { test } from 'node:test';
import assert from 'node:assert/strict';

import { ingredientLines, parseRecipeForm } from './recipes.ts';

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
  });
});
