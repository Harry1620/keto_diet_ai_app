export interface EmbeddingUsage {
  promptTokens: number;
  totalTokens: number;
}

export interface EmbeddingResult {
  embeddings: number[][];
  usage: EmbeddingUsage;
}

type EmbeddingProvider = 'deterministic' | 'openai' | 'openrouter';

function getEmbeddingProvider(): EmbeddingProvider {
  const configuredProvider = process.env.AI_PROVIDER?.trim().toLowerCase();
  if (configuredProvider === 'deterministic') return 'deterministic';
  if (configuredProvider === 'openrouter') {
    return process.env.OPENROUTER_API_KEY?.trim()
      ? 'openrouter'
      : 'deterministic';
  }
  if (configuredProvider === 'openai') {
    return process.env.OPENAI_API_KEY?.trim() ? 'openai' : 'deterministic';
  }
  if (process.env.OPENROUTER_API_KEY?.trim()) return 'openrouter';
  if (process.env.OPENAI_API_KEY?.trim()) return 'openai';
  return 'deterministic';
}

function emptyEmbeddingResult(inputs: string[]): EmbeddingResult {
  return {
    embeddings: inputs.map(() => []),
    usage: { promptTokens: 0, totalTokens: 0 },
  };
}

async function embedWithOpenAi(inputs: string[]): Promise<EmbeddingResult> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return emptyEmbeddingResult(inputs);

  const response = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model:
        process.env.OPENAI_EMBEDDING_MODEL?.trim() ||
        'text-embedding-3-small',
      input: inputs,
      encoding_format: 'float',
    }),
    signal: AbortSignal.timeout(60_000),
  });

  if (!response.ok) {
    throw new Error(`OpenAI embeddings returned ${response.status}.`);
  }

  const payload = (await response.json()) as {
    data: Array<{ index: number; embedding: number[] }>;
    usage?: { prompt_tokens?: number; total_tokens?: number };
  };

  return {
    embeddings: [...payload.data]
      .sort((left, right) => left.index - right.index)
      .map((item) => item.embedding),
    usage: {
      promptTokens: payload.usage?.prompt_tokens ?? 0,
      totalTokens: payload.usage?.total_tokens ?? 0,
    },
  };
}

async function embedWithOpenRouter(inputs: string[]): Promise<EmbeddingResult> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) return emptyEmbeddingResult(inputs);

  const response = await fetch('https://openrouter.ai/api/v1/embeddings', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer':
        process.env.OPENROUTER_SITE_URL?.trim() ||
        process.env.FRONTEND_URL?.trim() ||
        'http://localhost:5173',
      'X-Title': process.env.OPENROUTER_APP_NAME?.trim() || 'Keto Diet AI',
    },
    body: JSON.stringify({
      model:
        process.env.OPENROUTER_EMBEDDING_MODEL?.trim() ||
        process.env.OPENAI_EMBEDDING_MODEL?.trim() ||
        'openai/text-embedding-3-small',
      input: inputs,
    }),
    signal: AbortSignal.timeout(60_000),
  });

  if (!response.ok) {
    throw new Error(`OpenRouter embeddings returned ${response.status}.`);
  }

  const payload = (await response.json()) as {
    data: Array<{ index?: number; embedding: number[] }>;
    usage?: { prompt_tokens?: number; total_tokens?: number };
  };

  return {
    embeddings: [...payload.data]
      .sort((left, right) => (left.index ?? 0) - (right.index ?? 0))
      .map((item) => item.embedding),
    usage: {
      promptTokens: payload.usage?.prompt_tokens ?? 0,
      totalTokens: payload.usage?.total_tokens ?? 0,
    },
  };
}

export async function embedKnowledgeChunks(
  inputs: string[],
): Promise<EmbeddingResult> {
  if (inputs.length === 0) {
    return {
      embeddings: [],
      usage: { promptTokens: 0, totalTokens: 0 },
    };
  }

  const provider = getEmbeddingProvider();
  if (provider === 'openrouter') return embedWithOpenRouter(inputs);
  if (provider === 'openai') return embedWithOpenAi(inputs);
  return emptyEmbeddingResult(inputs);
}
