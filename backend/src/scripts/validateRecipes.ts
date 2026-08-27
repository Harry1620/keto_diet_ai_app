import 'dotenv/config';
import { listValidatedRecipes } from '../services/recipeRepository';

async function main(): Promise<void> {
  const recipes = await listValidatedRecipes();
  const counts = recipes.reduce<Record<string, number>>((result, recipe) => {
    result[recipe.mealType] = (result[recipe.mealType] ?? 0) + 1;
    return result;
  }, {});

  console.log(`Validated bundled recipes: ${recipes.length}`);
  console.log(counts);
  if (['breakfast', 'lunch', 'snack', 'dinner'].some((type) => !counts[type])) {
    throw new Error('Every meal type needs at least one validated bundled recipe.');
  }
}

void main().catch((error) => {
  console.error('Recipe validation failed:', error);
  process.exitCode = 1;
});
