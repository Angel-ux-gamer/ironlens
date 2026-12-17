import { GoogleGenAI, type ContentListUnion, type GenerateContentConfig } from '@google/genai';

const BASE_MODEL_CHAIN = [
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash',
] as const;

export function getGeminiModelChain(): string[] {
  const custom = process.env.GEMINI_MODEL?.trim();
  if (!custom) return [...BASE_MODEL_CHAIN];
  return [custom, ...BASE_MODEL_CHAIN.filter((m) => m !== custom)];
}

export class GeminiServiceError extends Error {
  readonly code: 'MISSING_API_KEY' | 'AI_BUSY' | 'AI_ERROR';
  readonly status: number;

  constructor(code: 'MISSING_API_KEY' | 'AI_BUSY' | 'AI_ERROR', message: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

function getErrorStatusAndText(err: unknown): { status?: number; text: string } {
  if (!err || typeof err !== 'object') {
    return { text: String(err ?? '') };
  }
  const obj = err as { status?: unknown; message?: unknown };
  const status = typeof obj.status === 'number' ? obj.status : undefined;
  const text = typeof obj.message === 'string' ? obj.message : String(err);
  return { status, text };
}

function isTransientCapacityError(err: unknown): boolean {
  const { status, text } = getErrorStatusAndText(err);
  if (status === 503 || status === 429) return true;
  const lower = text.toLowerCase();
  return (
    lower.includes('503') ||
    lower.includes('429') ||
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('overloaded') ||
    lower.includes('resource_exhausted') ||
    lower.includes('rate limit') ||
    lower.includes('quota')
  );
}

function isModelUnavailableError(err: unknown): boolean {
  const { status, text } = getErrorStatusAndText(err);
  if (status === 404) return true;
  const lower = text.toLowerCase();
  return lower.includes('404') || lower.includes('not_found') || lower.includes('no longer available');
}

export function sanitizeGeminiErrorMessage(err: unknown, fallback: string): string {
  const { text } = getErrorStatusAndText(err);
  const trimmed = text.trim();
  if (!trimmed || trimmed.startsWith('{') || trimmed.startsWith('[')) {
    return fallback;
  }
  return trimmed.length > 180 ? fallback : trimmed;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function generateWithFallback(params: {
  contents: ContentListUnion;
  config: GenerateContentConfig;
}): Promise<{ text: string; model: string }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiServiceError(
      'MISSING_API_KEY',
      'GEMINI_API_KEY is not configured on the server yet.',
      503
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  const chain = getGeminiModelChain();
  let sawCapacitySpike = false;

  for (const model of chain) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: params.contents,
          config: params.config,
        });

        const text = response.text?.trim();
        if (!text) {
          throw new Error('Empty AI response.');
        }

        return { text, model };
      } catch (err) {
        if (isTransientCapacityError(err)) {
          sawCapacitySpike = true;
          if (attempt === 0) {
            await sleep(900);
            continue;
          }
          break;
        }

        if (isModelUnavailableError(err)) {
          break;
        }

        throw new GeminiServiceError(
          'AI_ERROR',
          sanitizeGeminiErrorMessage(
            err,
            'Could not analyze the equipment image right now. Please try again.'
          ),
          500
        );
      }
    }
  }

  if (sawCapacitySpike) {
    throw new GeminiServiceError(
      'AI_BUSY',
      'Gemini Vision is experiencing high demand right now — please tap Retry in a moment.',
      503
    );
  }

  throw new GeminiServiceError(
    'AI_ERROR',
    'AI service is temporarily unavailable. Please try again shortly.',
    503
  );
}
