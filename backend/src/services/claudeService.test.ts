import { afterEach, describe, expect, it, vi } from 'vitest';
import { callClaudeStructured } from './claudeService';

const originalKey = process.env.ANTHROPIC_API_KEY;
const originalModel = process.env.CLAUDE_MODEL;
const originalProvider = process.env.AI_PROVIDER;
const originalOpenRouterKey = process.env.OPENROUTER_API_KEY;
const originalOpenRouterModel = process.env.OPENROUTER_MODEL;

afterEach(() => {
  if (originalKey === undefined) delete process.env.ANTHROPIC_API_KEY;
  else process.env.ANTHROPIC_API_KEY = originalKey;
  if (originalModel === undefined) delete process.env.CLAUDE_MODEL;
  else process.env.CLAUDE_MODEL = originalModel;
  if (originalProvider === undefined) delete process.env.AI_PROVIDER;
  else process.env.AI_PROVIDER = originalProvider;
  if (originalOpenRouterKey === undefined) delete process.env.OPENROUTER_API_KEY;
  else process.env.OPENROUTER_API_KEY = originalOpenRouterKey;
  if (originalOpenRouterModel === undefined) delete process.env.OPENROUTER_MODEL;
  else process.env.OPENROUTER_MODEL = originalOpenRouterModel;
  vi.unstubAllGlobals();
});

describe('Claude structured output', () => {
  it('uses the Anthropic Messages API and sanitizes unsupported schema fields', async () => {
    process.env.AI_PROVIDER = 'anthropic';
    process.env.ANTHROPIC_API_KEY = 'test-key';
    process.env.CLAUDE_MODEL = 'test-claude-model';
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers({ 'request-id': 'request-header' }),
      json: async () => ({
        id: 'message-1',
        model: 'test-claude-model',
        content: [{ type: 'text', text: '{"ok":true}' }],
        usage: { input_tokens: 12, output_tokens: 4 },
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await callClaudeStructured<{ ok: boolean }>({
      system: 'Return JSON.',
      prompt: 'Check this.',
      schema: {
        type: 'object',
        properties: { score: { type: 'number', minimum: 0 } },
      },
    });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.anthropic.com/v1/messages',
      expect.objectContaining({ method: 'POST' }),
    );
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.model).toBe('test-claude-model');
    expect(body.output_config.format.schema.properties.score.minimum).toBeUndefined();
    expect(result).toMatchObject({ data: { ok: true }, requestId: 'message-1' });
    expect(result.usage.totalTokens).toBe(16);
  });

  it('fails clearly when the Claude key is absent', async () => {
    process.env.AI_PROVIDER = 'anthropic';
    delete process.env.ANTHROPIC_API_KEY;
    await expect(
      callClaudeStructured({
        system: 'Return JSON.',
        prompt: 'Check this.',
        schema: { type: 'object' },
      }),
    ).rejects.toThrow('ANTHROPIC_API_KEY is not configured');
  });

  it('uses OpenRouter strict structured output when selected', async () => {
    process.env.AI_PROVIDER = 'openrouter';
    process.env.OPENROUTER_API_KEY = 'openrouter-test-key';
    process.env.OPENROUTER_MODEL = 'test/openrouter-model';
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers({ 'request-id': 'openrouter-header' }),
      json: async () => ({
        id: 'generation-1',
        model: 'test/openrouter-model',
        choices: [{ message: { content: '{"ok":true}' } }],
        usage: {
          prompt_tokens: 10,
          completion_tokens: 3,
          total_tokens: 13,
        },
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await callClaudeStructured<{ ok: boolean }>({
      system: 'Return JSON.',
      prompt: 'Check this.',
      schema: {
        type: 'object',
        properties: { score: { type: 'number', minimum: 0 } },
      },
    });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://openrouter.ai/api/v1/chat/completions',
      expect.objectContaining({ method: 'POST' }),
    );
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.model).toBe('test/openrouter-model');
    expect(body.provider.require_parameters).toBe(true);
    expect(body.response_format.json_schema.strict).toBe(true);
    expect(body.response_format.json_schema.schema.properties.score.minimum)
      .toBeUndefined();
    expect(result).toMatchObject({
      data: { ok: true },
      requestId: 'generation-1',
    });
    expect(result.usage.totalTokens).toBe(13);
  });
});
