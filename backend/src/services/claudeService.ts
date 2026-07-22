export interface ClaudeUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
}

export interface ClaudeStructuredResult<T> {
  data: T;
  model: string;
  usage: ClaudeUsage;
  requestId: string | null;
}

type JsonSchema = Record<string, unknown>;

export type StructuredAiProvider = 'anthropic' | 'openrouter';

export function getClaudeConfiguration() {
  const requestedProvider = process.env.AI_PROVIDER?.trim().toLowerCase();
  const provider: StructuredAiProvider =
    requestedProvider === 'openrouter'
      ? 'openrouter'
      : requestedProvider === 'anthropic' || requestedProvider === 'claude'
        ? 'anthropic'
        : process.env.ANTHROPIC_API_KEY?.trim()
          ? 'anthropic'
          : 'openrouter';
  const isOpenRouter = provider === 'openrouter';
  return {
    provider,
    isConfigured: Boolean(
      isOpenRouter
        ? process.env.OPENROUTER_API_KEY?.trim()
        : process.env.ANTHROPIC_API_KEY?.trim(),
    ),
    model: isOpenRouter
      ? process.env.OPENROUTER_MODEL?.trim() || 'google/gemini-2.5-flash'
      : process.env.CLAUDE_MODEL?.trim() || 'claude-sonnet-4-6',
  };
}

function sanitizeSchema(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sanitizeSchema);
  if (!value || typeof value !== 'object') return value;
  const unsupported = new Set([
    '$schema', 'default', 'examples', 'minimum', 'maximum',
    'minItems', 'maxItems', 'minLength', 'maxLength', 'pattern',
  ]);
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .filter(([key]) => !unsupported.has(key))
      .map(([key, entry]) => [key, sanitizeSchema(entry)]),
  );
}

export async function callClaudeStructured<T>(input: {
  system: string;
  prompt: string;
  schema: JsonSchema;
  maxTokens?: number;
}): Promise<ClaudeStructuredResult<T>> {
  const configuration = getClaudeConfiguration();
  if (!configuration.isConfigured) {
    throw new Error(
      configuration.provider === 'openrouter'
        ? 'OPENROUTER_API_KEY is not configured.'
        : 'ANTHROPIC_API_KEY is not configured.',
    );
  }

  if (configuration.provider === 'openrouter') {
    const response = await fetch(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY!.trim()}`,
          'Content-Type': 'application/json',
          'HTTP-Referer':
            process.env.OPENROUTER_SITE_URL?.trim() ||
            process.env.FRONTEND_URL?.trim() ||
            'http://localhost:5173',
          'X-Title':
            process.env.OPENROUTER_APP_NAME?.trim() || 'Keto Diet AI',
        },
        body: JSON.stringify({
          model: configuration.model,
          max_tokens: input.maxTokens ?? 4096,
          stream: false,
          messages: [
            { role: 'system', content: input.system },
            { role: 'user', content: input.prompt },
          ],
          provider: { require_parameters: true },
          response_format: {
            type: 'json_schema',
            json_schema: {
              name: 'keto_structured_response',
              strict: true,
              schema: sanitizeSchema(input.schema),
            },
          },
        }),
        signal: AbortSignal.timeout(
          Number(process.env.OPENROUTER_TIMEOUT_MS) ||
            Number(process.env.CLAUDE_TIMEOUT_MS) ||
            60_000,
        ),
      },
    );
    if (!response.ok) {
      throw new Error(`OpenRouter request returned ${response.status}.`);
    }
    const payload = (await response.json()) as {
      id?: string;
      model?: string;
      choices?: Array<{
        message?: {
          content?: string | Array<{ type?: string; text?: string }>;
        };
      }>;
      usage?: {
        prompt_tokens?: number;
        completion_tokens?: number;
        total_tokens?: number;
      };
    };
    const content = payload.choices?.[0]?.message?.content;
    const outputText =
      typeof content === 'string'
        ? content
        : content?.find((item) => item.type === 'text')?.text;
    if (!outputText) throw new Error('OpenRouter returned no structured response.');
    const inputTokens = payload.usage?.prompt_tokens ?? 0;
    const outputTokens = payload.usage?.completion_tokens ?? 0;
    return {
      data: JSON.parse(outputText) as T,
      model: payload.model || configuration.model,
      requestId: payload.id ?? response.headers.get('request-id'),
      usage: {
        inputTokens,
        outputTokens,
        totalTokens:
          payload.usage?.total_tokens ?? inputTokens + outputTokens,
      },
    };
  }

  const apiKey = process.env.ANTHROPIC_API_KEY!.trim();

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: configuration.model,
      max_tokens: input.maxTokens ?? 4096,
      system: input.system,
      messages: [{ role: 'user', content: input.prompt }],
      output_config: {
        format: {
          type: 'json_schema',
          schema: sanitizeSchema(input.schema),
        },
      },
    }),
    signal: AbortSignal.timeout(Number(process.env.CLAUDE_TIMEOUT_MS) || 60_000),
  });

  if (!response.ok) {
    throw new Error(`Claude request returned ${response.status}.`);
  }
  const payload = (await response.json()) as {
    id?: string;
    model?: string;
    content?: Array<{ type?: string; text?: string }>;
    usage?: { input_tokens?: number; output_tokens?: number };
  };
  const text = payload.content?.find((block) => block.type === 'text')?.text;
  if (!text) throw new Error('Claude returned no structured response.');
  const inputTokens = payload.usage?.input_tokens ?? 0;
  const outputTokens = payload.usage?.output_tokens ?? 0;
  return {
    data: JSON.parse(text) as T,
    model: payload.model || configuration.model,
    requestId: payload.id ?? response.headers.get('request-id'),
    usage: { inputTokens, outputTokens, totalTokens: inputTokens + outputTokens },
  };
}
