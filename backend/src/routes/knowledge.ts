import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { scanKnowledgeVault } from '../services/knowledgeGraphService';
import { ingestKnowledgeVault } from '../services/knowledgeIngestionService';

const router = Router();

router.get('/ingest/status', requireAuth, async (_req, res) => {
  try {
    const scanResult = await scanKnowledgeVault();
    res.json({
      vaultPath: scanResult.vaultPath,
      totalNotes: scanResult.totalNotes,
      recipeCount: scanResult.recipeCount,
      validRecipeCount: scanResult.validRecipeCount,
      invalidRecipeCount: scanResult.invalidRecipeCount,
      invalidRecipes: scanResult.notes
        .filter(
          (note) =>
            note.noteType === 'recipe' && !note.recipeValidation?.valid,
        )
        .map((note) => ({
          path: note.relativePath,
          title: note.frontmatter.title,
          errors: note.recipeValidation?.errors ?? [],
        })),
    });
  } catch (error) {
    console.error('Knowledge status failed:', error);
    res.status(500).json({ error: 'Unable to scan knowledge vault' });
  }
});

router.post('/ingest', requireAuth, async (req, res) => {
  try {
    const shouldPersist = req.body?.persist === true;
    const summary = await ingestKnowledgeVault({ persist: shouldPersist });
    res.status(shouldPersist && summary.persisted ? 201 : 200).json(summary);
  } catch (error) {
    console.error('Knowledge ingest failed:', error);
    res.status(500).json({ error: 'Unable to ingest knowledge vault' });
  }
});

export default router;
