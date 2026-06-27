import type { ExtractedKnowledgeDocument } from './knowledgeExtractionService';
import {
  buildMealPlanningKnowledgeSchema,
  MEAL_PLANNING_EXTRACTION_PROFILE,
} from './knowledgeExtractionParameters';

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
  extractionProfileVersion: string;
}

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
      extractionProfileVersion: MEAL_PLANNING_EXTRACTION_PROFILE.version,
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
          schema: buildMealPlanningKnowledgeSchema(),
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
    extractionProfileVersion: MEAL_PLANNING_EXTRACTION_PROFILE.version,
  };
}
