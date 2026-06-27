import { afterEach, describe, expect, it } from 'vitest';
import { structureKnowledgeDocument } from './knowledgeAiService';
import { MEAL_PLANNING_EXTRACTION_PROFILE } from './knowledgeExtractionParameters';

const originalOpenAiKey = process.env.OPENAI_API_KEY;

afterEach(() => {
  process.env.OPENAI_API_KEY = originalOpenAiKey;
});

describe('knowledge AI structuring fallback', () => {
  it('returns a deterministic meal-planning profile result without OpenAI', async () => {
    delete process.env.OPENAI_API_KEY;

    const result = await structureKnowledgeDocument({
      sourcePath: 'Clinical Nutrition Notes/Vitamin D.md',
      title: 'Vitamin D and Keto',
      text: 'Vitamin D can be supported with eggs, fish, and dairy in keto diets.',
      sourceUrl: null,
      metadata: {},
    });

    expect(result.extractionProfileVersion).toBe(
      MEAL_PLANNING_EXTRACTION_PROFILE.version,
    );
    expect(result.document).toMatchObject({
      title: 'Vitamin D and Keto',
      type: 'clinical_note',
      recipes: [],
      confidence: 0.5,
    });
  });
});
