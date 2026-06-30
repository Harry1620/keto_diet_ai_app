import { afterEach, describe, expect, it, vi } from 'vitest';
import { embedKnowledgeChunks } from './knowledgeEmbeddingService';

const originalOpenAiKey = process.env.OPENAI_API_KEY;
const originalOpenRouterKey = process.env.OPENROUTER_API_KEY;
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
  restoreEnvValue('AI_PROVIDER', originalAiProvider);
  vi.unstubAllGlobals();
});

describe('knowledge embeddings provider selection', () => {
  it('returns empty embeddings without a configured paid provider', async () => {
    process.env.AI_PROVIDER = 'deterministic';
    delete process.env.OPENAI_API_KEY;
    delete process.env.OPENROUTER_API_KEY;

    const result = await embedKnowledgeChunks(['one', 'two']);

    expect(result.embeddings).toEqual([[], []]);
    expect(result.usage.totalTokens).toBe(0);
  });

  it('uses OpenRouter embeddings when configured', async () => {
    process.env.AI_PROVIDER = 'openrouter';
    process.env.OPENROUTER_API_KEY = 'test-openrouter-key';
    delete process.env.OPENAI_API_KEY;
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [
          { index: 1, embedding: [0.3, 0.4] },
          { index: 0, embedding: [0.1, 0.2] },
        ],
        usage: { prompt_tokens: 4, total_tokens: 4 },
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await embedKnowledgeChunks(['one', 'two']);

    expect(fetchMock).toHaveBeenCalledWith(
      'https://openrouter.ai/api/v1/embeddings',
      expect.objectContaining({ method: 'POST' }),
    );
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string) as {
      model: string;
      input: string[];
    };
    expect(body.model).toBe('openai/text-embedding-3-small');
    expect(body.input).toEqual(['one', 'two']);
    expect(result.embeddings).toEqual([
      [0.1, 0.2],
      [0.3, 0.4],
    ]);
    expect(result.usage.promptTokens).toBe(4);
  });
});
