import 'dotenv/config';
import { ingestKnowledgeVault } from '../services/knowledgeIngestionService';
import { scanKnowledgeVault } from '../services/knowledgeGraphService';

function getArgValue(name: string): string | null {
  const index = process.argv.indexOf(name);
  if (index === -1) return null;
  return process.argv[index + 1]?.trim() || null;
}

async function main(): Promise<void> {
  const result = await scanKnowledgeVault();
  const recipeNotes = result.notes.filter((note) => note.noteType === 'recipe');
  const validRecipeNotes = recipeNotes.filter(
    (note) => note.recipeValidation?.valid,
  );
  const invalidRecipeNotes = recipeNotes.filter(
    (note) => !note.recipeValidation?.valid,
  );

  console.log(
    JSON.stringify(
      {
        vaultPath: result.vaultPath,
        totalNotes: result.totalNotes,
        recipeCount: result.recipeCount,
        validRecipeCount: result.validRecipeCount,
        invalidRecipeCount: result.invalidRecipeCount,
        validRecipes: validRecipeNotes.map((note) => ({
          path: note.relativePath,
          title: note.frontmatter.title,
          mealType: note.frontmatter.meal_type,
          diet: note.frontmatter.diet,
          supports: note.frontmatter.supports,
          macros: {
            protein: note.frontmatter.protein,
            fat: note.frontmatter.fat,
            netCarbs: note.frontmatter.net_carbs,
            calories: note.frontmatter.calories,
          },
          wikilinks: note.wikilinks,
          contentHash: note.contentHash,
        })),
        invalidRecipes: invalidRecipeNotes.map((note) => ({
          path: note.relativePath,
          title: note.frontmatter.title,
          errors: note.recipeValidation?.errors ?? [],
        })),
      },
      null,
      2,
    ),
  );

  const shouldPersist = process.argv.includes('--persist');
  const organizationId = getArgValue('--organization-id');
  const ingestionSummary = await ingestKnowledgeVault({
    persist: shouldPersist,
    organizationId,
  });

  console.log('\nIngestion summary:');
  console.log(JSON.stringify(ingestionSummary, null, 2));
}

void main().catch((error) => {
  console.error('Knowledge ingestion scan failed:', error);
  process.exitCode = 1;
});
