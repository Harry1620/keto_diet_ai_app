import { describe, expect, it } from 'vitest';
import { parseMarkdownNote, validateRecipeNote } from './knowledgeGraphService';

describe('recipe validation', () => {
  it('rejects forbidden high-carb ingredients', () => {
    const note = parseMarkdownNote(
      'recipe.md',
      '.',
      `---
type: recipe
title: Rice Bowl
meal_type: lunch
diet:
  - keto
supports:
  - maintenance
protein: 20
fat: 25
net_carbs: 8
calories: 400
vegetarian: true
vegan: false
non_veg: false
keto_safe: true
---
## Ingredients
- rice
`,
    );
    expect(validateRecipeNote(note).errors.join(' ')).toContain('rice');
  });
});
