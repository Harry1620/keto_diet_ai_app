import type { ExtractedKnowledgeDocument } from './knowledgeExtractionService';
import {
  buildMealPlanningKnowledgeSchema,
  MEAL_PLANNING_EXTRACTION_PROFILE,
} from './knowledgeExtractionParameters';
import { callClaudeStructured } from './claudeService';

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

type KnowledgeAiProvider =
  | 'deterministic'
  | 'anthropic'
  | 'openai'
  | 'openrouter';

const EXTRACTION_SYSTEM_PROMPT =
  'Extract nutrition knowledge faithfully. Respond only with JSON that matches the provided schema. Never invent missing recipe macros. Use zero and lower confidence when nutrition values are absent. Mark keto_safe false when ingredients conflict with ketogenic constraints.';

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

function getKnowledgeAiProvider(): KnowledgeAiProvider {
  const configuredProvider = process.env.AI_PROVIDER?.trim().toLowerCase();
  if (configuredProvider === 'deterministic') return 'deterministic';
  if (configuredProvider === 'anthropic' || configuredProvider === 'claude') {
    return process.env.ANTHROPIC_API_KEY?.trim()
      ? 'anthropic'
      : 'deterministic';
  }
  if (configuredProvider === 'openrouter') {
    return process.env.OPENROUTER_API_KEY?.trim()
      ? 'openrouter'
      : 'deterministic';
  }
  if (configuredProvider === 'openai') {
    return process.env.OPENAI_API_KEY?.trim() ? 'openai' : 'deterministic';
  }
  if (process.env.ANTHROPIC_API_KEY?.trim()) return 'anthropic';
  if (process.env.OPENROUTER_API_KEY?.trim()) return 'openrouter';
  if (process.env.OPENAI_API_KEY?.trim()) return 'openai';
  return 'deterministic';
}

async function structureWithClaude(
  document: ExtractedKnowledgeDocument,
): Promise<StructuredKnowledgeResult> {
  const result = await callClaudeStructured<StructuredKnowledgeDocument>({
    system: EXTRACTION_SYSTEM_PROMPT,
    prompt: `${document.title}\n\n${document.text.slice(0, 120_000)}`,
    schema: buildMealPlanningKnowledgeSchema(),
    maxTokens: 8_000,
  });
  return {
    document: result.data,
    usage: {
      inputTokens: result.usage.inputTokens,
      outputTokens: result.usage.outputTokens,
      totalTokens: result.usage.totalTokens,
    },
    extractionProfileVersion: MEAL_PLANNING_EXTRACTION_PROFILE.version,
  };
}

function deterministicResult(
  document: ExtractedKnowledgeDocument,
): StructuredKnowledgeResult {
  return {
    document: deterministicStructure(document),
    usage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
    extractionProfileVersion: MEAL_PLANNING_EXTRACTION_PROFILE.version,
  };
}

async function structureWithOpenAi(
  document: ExtractedKnowledgeDocument,
): Promise<StructuredKnowledgeResult> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return deterministicResult(document);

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
          content: EXTRACTION_SYSTEM_PROMPT,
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

async function structureWithOpenRouter(
  document: ExtractedKnowledgeDocument,
): Promise<StructuredKnowledgeResult> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) return deterministicResult(document);

  const response = await fetch(
    'https://openrouter.ai/api/v1/chat/completions',
    {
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
          process.env.OPENROUTER_MODEL?.trim() ||
          'google/gemini-2.5-flash',
        messages: [
          {
            role: 'system',
            content: EXTRACTION_SYSTEM_PROMPT,
          },
          {
            role: 'user',
            content: `${document.title}\n\n${document.text.slice(0, 120_000)}`,
          },
        ],
        provider: {
          require_parameters: true,
        },
        response_format: {
          type: 'json_schema',
          json_schema: {
            name: 'keto_knowledge_document',
            strict: true,
            schema: buildMealPlanningKnowledgeSchema(),
          },
        },
      }),
      signal: AbortSignal.timeout(60_000),
    },
  );

  if (!response.ok) {
    throw new Error(
      `OpenRouter knowledge extraction returned ${response.status}.`,
    );
  }

  const payload = (await response.json()) as {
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
  if (!outputText) {
    throw new Error('OpenRouter returned no structured knowledge.');
  }

  return {
    document: JSON.parse(outputText) as StructuredKnowledgeDocument,
    usage: {
      inputTokens: payload.usage?.prompt_tokens ?? 0,
      outputTokens: payload.usage?.completion_tokens ?? 0,
      totalTokens: payload.usage?.total_tokens ?? 0,
    },
    extractionProfileVersion: MEAL_PLANNING_EXTRACTION_PROFILE.version,
  };
}

export async function structureKnowledgeDocument(
  document: ExtractedKnowledgeDocument,
): Promise<StructuredKnowledgeResult> {
  const provider = getKnowledgeAiProvider();
  if (provider === 'anthropic') return structureWithClaude(document);
  if (provider === 'openrouter') return structureWithOpenRouter(document);
  if (provider === 'openai') return structureWithOpenAi(document);
  return deterministicResult(document);
}
