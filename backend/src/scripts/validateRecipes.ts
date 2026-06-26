import 'dotenv/config';
import { scanKnowledgeVault } from '../services/knowledgeGraphService';

async function main(): Promise<void> {
  const result = await scanKnowledgeVault();
  const invalidRecipes = result.notes.filter(
    (note) => note.noteType === 'recipe' && !note.recipeValidation?.valid,
  );

  console.log(`Vault: ${result.vaultPath}`);
  console.log(`Notes: ${result.totalNotes}`);
  console.log(`Recipes: ${result.recipeCount}`);
  console.log(`Valid recipes: ${result.validRecipeCount}`);
  console.log(`Invalid recipes: ${result.invalidRecipeCount}`);

  if (invalidRecipes.length > 0) {
    console.log('\nInvalid recipe details:');
    for (const note of invalidRecipes) {
      console.log(`- ${note.relativePath}`);
      for (const error of note.recipeValidation?.errors ?? []) {
        console.log(`  - ${error}`);
      }
    }

    process.exitCode = 1;
    return;
  }

  console.log('\nAll recipe notes passed validation.');
}

void main().catch((error) => {
  console.error('Recipe validation failed:', error);
  process.exitCode = 1;
});
