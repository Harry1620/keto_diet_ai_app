import { afterEach, describe, expect, it, vi } from 'vitest';
import { structureKnowledgeDocument } from './knowledgeAiService';
import { MEAL_PLANNING_EXTRACTION_PROFILE } from './knowledgeExtractionParameters';

const originalOpenAiKey = process.env.OPENAI_API_KEY;
const originalOpenRouterKey = process.env.OPENROUTER_API_KEY;
const originalAnthropicKey = process.env.ANTHROPIC_API_KEY;
const originalAiProvider = process.env.AI_PROVIDER;

function restoreEnvValue(key: string, value: string | undefined) {
  if (value === undefined) {
    delete process.env[key];
    return;
  }
  process.env[key] = value;
}

afterEach(() => {
  restoreEnvValue('OPENAI_API_KEY', originalOpenAiKey);
  restoreEnvValue('OPENROUTER_API_KEY', originalOpenRouterKey);
  restoreEnvValue('ANTHROPIC_API_KEY', originalAnthropicKey);
  restoreEnvValue('AI_PROVIDER', originalAiProvider);
  vi.unstubAllGlobals();
});

describe('knowledge AI structuring fallback', () => {
  it('returns a deterministic meal-planning profile result without OpenAI', async () => {
    delete process.env.OPENAI_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.AI_PROVIDER;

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

  it('uses OpenRouter chat completions when configured', async () => {
    process.env.AI_PROVIDER = 'openrouter';
    process.env.OPENROUTER_API_KEY = 'test-openrouter-key';
    delete process.env.OPENAI_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                type: 'clinical_note',
                title: 'Vitamin D and Keto',
                summary: 'Vitamin D support note.',
                topics: ['vitamin_d'],
                supports: ['vitamin_d_low'],
                confidence: 0.9,
                recipes: [],
              }),
            },
          },
        ],
        usage: {
          prompt_tokens: 10,
          completion_tokens: 5,
          total_tokens: 15,
        },
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await structureKnowledgeDocument({
      sourcePath: 'Clinical Nutrition Notes/Vitamin D.md',
      title: 'Vitamin D and Keto',
      text: 'Vitamin D can be supported with eggs, fish, and dairy in keto diets.',
      sourceUrl: null,
      metadata: {},
    });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://openrouter.ai/api/v1/chat/completions',
      expect.objectContaining({
        method: 'POST',
      }),
    );
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string) as {
      response_format: { type: string; json_schema: { name: string } };
      provider: { require_parameters: boolean };
    };
    expect(body.response_format).toMatchObject({
      type: 'json_schema',
      json_schema: { name: 'keto_knowledge_document' },
    });
    expect(body.provider.require_parameters).toBe(true);
    expect(result.document.title).toBe('Vitamin D and Keto');
    expect(result.usage.totalTokens).toBe(15);
  });
});
