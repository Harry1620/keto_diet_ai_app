import type { ExtractedKnowledgeDocument } from './knowledgeExtractionService';

export interface StructuredKnowledgeRecipe {
  title: string;
  meal_type: 'breakfast' | 'lunch' | 'snack' | 'dinner';
  diet: string[];
  supports: string[];
  conditions: string[];
  foods: string[];
  protein: number;
  fat: number;
  net_carbs: number;
  calories: number;
  vegetarian: boolean;
  vegan: boolean;
  non_veg: boolean;
  contains_dairy: boolean;
  contains_eggs: boolean;
  contains_meat: boolean;
  contains_seafood: boolean;
  keto_safe: boolean;
  servings: number;
  ingredients: Array<{ item: string; quantity: string }>;
  instructions: string[];
  confidence: number;
}

export interface StructuredKnowledgeDocument {
  type: 'recipe' | 'clinical_note' | 'research' | 'blog' | 'youtube_summary';
  title: string;
  summary: string;
  topics: string[];
  supports: string[];
  confidence: number;
  recipes: StructuredKnowledgeRecipe[];
}

export interface KnowledgeAiUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
}

export interface StructuredKnowledgeResult {
  document: StructuredKnowledgeDocument;
  usage: KnowledgeAiUsage;
}

const KNOWLEDGE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'type',
    'title',
    'summary',
    'topics',
    'supports',
    'confidence',
    'recipes',
  ],
  properties: {
    type: {
      type: 'string',
      enum: ['recipe', 'clinical_note', 'research', 'blog', 'youtube_summary'],
    },
    title: { type: 'string' },
    summary: { type: 'string' },
    topics: { type: 'array', items: { type: 'string' } },
    supports: { type: 'array', items: { type: 'string' } },
    confidence: { type: 'number', minimum: 0, maximum: 1 },
    recipes: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [
          'title',
          'meal_type',
          'diet',
          'supports',
          'conditions',
          'foods',
          'protein',
          'fat',
          'net_carbs',
          'calories',
          'vegetarian',
          'vegan',
          'non_veg',
          'contains_dairy',
          'contains_eggs',
          'contains_meat',
          'contains_seafood',
          'keto_safe',
          'servings',
          'ingredients',
          'instructions',
          'confidence',
        ],
        properties: {
          title: { type: 'string' },
          meal_type: {
            type: 'string',
            enum: ['breakfast', 'lunch', 'snack', 'dinner'],
          },
          diet: { type: 'array', items: { type: 'string' } },
          supports: { type: 'array', items: { type: 'string' } },
          conditions: { type: 'array', items: { type: 'string' } },
          foods: { type: 'array', items: { type: 'string' } },
          protein: { type: 'number' },
          fat: { type: 'number' },
          net_carbs: { type: 'number' },
          calories: { type: 'number' },
          vegetarian: { type: 'boolean' },
          vegan: { type: 'boolean' },
          non_veg: { type: 'boolean' },
          contains_dairy: { type: 'boolean' },
          contains_eggs: { type: 'boolean' },
          contains_meat: { type: 'boolean' },
          contains_seafood: { type: 'boolean' },
          keto_safe: { type: 'boolean' },
          servings: { type: 'number' },
          ingredients: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['item', 'quantity'],
              properties: {
                item: { type: 'string' },
                quantity: { type: 'string' },
              },
            },
          },
          instructions: { type: 'array', items: { type: 'string' } },
          confidence: { type: 'number', minimum: 0, maximum: 1 },
        },
      },
    },
  },
} as const;

function deterministicStructure(
  document: ExtractedKnowledgeDocument,
): StructuredKnowledgeDocument {
  return {
    type: document.sourceUrl?.includes('youtube.com')
      ? 'youtube_summary'
      : 'clinical_note',
    title: document.title,
    summary: document.text.slice(0, 1200),
    topics: [],
    supports: [],
    confidence: 0.5,
    recipes: [],
  };
}

export async function structureKnowledgeDocument(
  document: ExtractedKnowledgeDocument,
): Promise<StructuredKnowledgeResult> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    return {
      document: deterministicStructure(document),
      usage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
    };
  }

  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL?.trim() || 'gpt-5-mini',
      store: false,
      input: [
        {
          role: 'system',
          content:
            'Extract nutrition knowledge faithfully. Never invent missing recipe macros. Use zero and lower confidence when nutrition values are absent. Mark keto_safe false when ingredients conflict with ketogenic constraints.',
        },
        {
          role: 'user',
          content: `${document.title}\n\n${document.text.slice(0, 120_000)}`,
        },
      ],
      text: {
        format: {
          type: 'json_schema',
          name: 'keto_knowledge_document',
          strict: true,
          schema: KNOWLEDGE_SCHEMA,
        },
      },
    }),
    signal: AbortSignal.timeout(60_000),
  });

  if (!response.ok) {
    throw new Error(`OpenAI knowledge extraction returned ${response.status}.`);
  }

  const payload = (await response.json()) as {
    output_text?: string;
    output?: Array<{
      content?: Array<{ type?: string; text?: string }>;
    }>;
    usage?: {
      input_tokens?: number;
      output_tokens?: number;
      total_tokens?: number;
    };
  };
  const outputText =
    payload.output_text ||
    payload.output
      ?.flatMap((item) => item.content ?? [])
      .find((item) => item.type === 'output_text')?.text;
  if (!outputText) throw new Error('OpenAI returned no structured knowledge.');
  return {
    document: JSON.parse(outputText) as StructuredKnowledgeDocument,
    usage: {
      inputTokens: payload.usage?.input_tokens ?? 0,
      outputTokens: payload.usage?.output_tokens ?? 0,
      totalTokens: payload.usage?.total_tokens ?? 0,
    },
  };
}
