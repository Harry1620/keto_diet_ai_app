export interface EmbeddingUsage {
  promptTokens: number;
  totalTokens: number;
}

export interface EmbeddingResult {
  embeddings: number[][];
  usage: EmbeddingUsage;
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

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    return {
      embeddings: inputs.map(() => []),
      usage: { promptTokens: 0, totalTokens: 0 },
    };
  }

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
