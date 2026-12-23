import { GoogleGenAI } from '@google/genai';
import {
  claimVerificationSchema,
  descriptionExtractionSchema,
  extractedAttributesSchema,
  smartSearchSchema,
  type ClaimVerificationDTO,
  type DescriptionExtractionDTO,
  type ExtractedAttributesDTO,
  type SmartSearchDTO,
} from './aiSchemas.ts';

export class AiServiceError extends Error {
  statusCode: number;
  code: 'KEY_MISSING' | 'RATE_LIMIT' | 'NETWORK_ERROR' | 'INVALID_JSON' | 'UPSTREAM_ERROR';
  provider: 'gemini' | 'groq';

  constructor(
    message: string,
    statusCode: number,
    code: 'KEY_MISSING' | 'RATE_LIMIT' | 'NETWORK_ERROR' | 'INVALID_JSON' | 'UPSTREAM_ERROR',
    provider: 'gemini' | 'groq'
  ) {
    super(message);
    this.name = 'AiServiceError';
    this.statusCode = statusCode;
    this.code = code;
    this.provider = provider;
  }
}

export const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-3.1-flash-lite';
export const GROQ_MODEL = process.env.GROQ_MODEL?.trim() || 'openai/gpt-oss-20b';

export const CAMPUS_CATEGORIES = [
  'Electronics',
  'Bags',
  'Wallets & IDs',
  'Keys',
  'Bottles',
  'Books & Stationery',
  'Clothing & Footwear',
  'Accessories',
  'Other',
];

export const CAMPUS_LOCATIONS = [
  'Central Library',
  'CS/IT Block',
  'EC Block',
  'Mechanical Block',
  'Main Auditorium',
  'Canteen & Food Court',
  'Sports Complex',
  'Admin Block',
  'Main Gate',
  'Parking Area',
  'Boys Hostel',
  'Girls Hostel',
  'Seminar Hall',
  'Computer Lab',
];

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new AiServiceError(
      'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets or use Offline Demo Mode.',
      503,
      'KEY_MISSING',
      'gemini'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getGroqApiKey(): string {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GROQ_API_KEY') {
    throw new AiServiceError(
      'GROQ_API_KEY is not configured on the server. Add it in Settings > Secrets or use Offline Demo Mode.',
      503,
      'KEY_MISSING',
      'groq'
    );
  }
  return apiKey;
}

export function getAiAvailability() {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const groqKey = process.env.GROQ_API_KEY?.trim();
  return {
    geminiConfigured: Boolean(geminiKey && geminiKey !== 'MY_GEMINI_API_KEY'),
    groqConfigured: Boolean(groqKey && groqKey !== 'MY_GROQ_API_KEY'),
    geminiModel: GEMINI_MODEL,
    groqModel: GROQ_MODEL,
  };
}

function safeExtractJson(rawText: string): unknown {
  const trimmed = rawText.trim();
  const withoutFences = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(withoutFences);
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function mapGeminiError(err: unknown): AiServiceError {
  if (err instanceof AiServiceError) return err;
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('429') || msg.toLowerCase().includes('resource_exhausted') || msg.toLowerCase().includes('rate limit')) {
    return new AiServiceError(
      'Gemini API rate limit reached. Please wait a moment and try again, or use Offline Demo Mode.',
      429,
      'RATE_LIMIT',
      'gemini'
    );
  }
  if (msg.includes('403') || msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
    return new AiServiceError(
      'Gemini API key was rejected. Check GEMINI_API_KEY in Settings > Secrets.',
      403,
      'KEY_MISSING',
      'gemini'
    );
  }
  if (err instanceof SyntaxError) {
    return new AiServiceError(
      'Gemini returned malformed JSON. You can retry or complete fields manually.',
      502,
      'INVALID_JSON',
      'gemini'
    );
  }
  return new AiServiceError(
    'Unable to reach Gemini image analysis service right now. You can enter item details manually.',
    502,
    'NETWORK_ERROR',
    'gemini'
  );
}

export async function analyzeImageWithGemini(
  imageBase64: string,
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp'
): Promise<{ data: ExtractedAttributesDTO; model: string }> {
  const ai = getGeminiClient();
  const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');

  const prompt = [
    'Analyze this photograph of a lost or found campus item.',
    'Extract only visually observable facts. Do NOT guess or invent brands, text, or hidden contents.',
    'Return null for any field that is unknown or not clearly visible.',
    `Use one of these categories when possible: ${CAMPUS_CATEGORIES.join(', ')}.`,
    'Normalize color names to simple lowercase words (e.g., black, blue, navy, silver, white, brown, green, red, grey).',
    'Return strict JSON with keys: item_name, category, brand, primary_color, secondary_color, material, visible_text, unique_features, keywords.',
  ].join(' ');

  const schema = {
    type: 'object',
    properties: {
      item_name: { type: ['string', 'null'], description: 'Concise name of the main object or null.' },
      category: { type: ['string', 'null'], description: 'Closest campus item category or null.' },
      brand: { type: ['string', 'null'], description: 'Clearly visible brand name or null.' },
      primary_color: { type: ['string', 'null'], description: 'Main observable color or null.' },
      secondary_color: { type: ['string', 'null'], description: 'Secondary visible color or null.' },
      material: { type: ['string', 'null'], description: 'Visible material (leather, metal, fabric, plastic) or null.' },
      visible_text: { type: ['string', 'null'], description: 'Legible printed/engraved text or null.' },
      unique_features: { type: ['string', 'null'], description: 'Distinctive scuffs, stickers, straps, clasps, cases, or null.' },
      keywords: { type: 'array', items: { type: 'string' }, description: 'Up to 10 concise search keywords.' },
    },
    required: [
      'item_name',
      'category',
      'brand',
      'primary_color',
      'secondary_color',
      'material',
      'visible_text',
      'unique_features',
      'keywords',
    ],
  };

  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: cleanBase64,
          },
          {
            type: 'text',
            text: prompt,
          },
        ],
        system_instruction:
          'You are an objective campus property cataloging assistant for UIT RGPV Bhopal. Only report what is visibly present in the photo. Never fabricate details.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        throw new AiServiceError(
          'Gemini did not return any structured data for this image.',
          502,
          'INVALID_JSON',
          'gemini'
        );
      }
      const parsedJson = safeExtractJson(raw);
      const validated = extractedAttributesSchema.safeParse(parsedJson);
      if (!validated.success) {
        throw new AiServiceError(
          'Gemini returned data that did not match the expected format.',
          502,
          'INVALID_JSON',
          'gemini'
        );
      }
      return { data: validated.data, model: GEMINI_MODEL };
    } catch (err) {
      lastErr = err;
      const mapped = mapGeminiError(err);
      if (mapped.code === 'KEY_MISSING' || mapped.code === 'INVALID_JSON' || attempt === 1) {
        throw mapped;
      }
      await sleep(600 * (attempt + 1));
    }
  }
  throw mapGeminiError(lastErr);
}

async function callGroqJson(systemPrompt: string, userPrompt: string): Promise<unknown> {
  const apiKey = getGroqApiKey();
  const endpoint = 'https://api.groq.com/openai/v1/chat/completions';

  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 16_000);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: GROQ_MODEL,
          temperature: 0.1,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
        signal: controller.signal,
      });

      if (response.status === 429) {
        throw new AiServiceError(
          'Groq API rate limit reached. Please retry in a few seconds or use Offline Demo Mode.',
          429,
          'RATE_LIMIT',
          'groq'
        );
      }
      if (response.status === 401 || response.status === 403) {
        throw new AiServiceError(
          'Groq API key was rejected. Check GROQ_API_KEY in Settings > Secrets.',
          403,
          'KEY_MISSING',
          'groq'
        );
      }
      if (!response.ok) {
        throw new AiServiceError(
          `Groq service responded with status ${response.status}. You can continue manually.`,
          502,
          'UPSTREAM_ERROR',
          'groq'
        );
      }

      const payload = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = payload.choices?.[0]?.message?.content;
      if (!content) {
        throw new AiServiceError(
          'Groq returned an empty response.',
          502,
          'INVALID_JSON',
          'groq'
        );
      }
      return safeExtractJson(content);
    } catch (err) {
      lastErr = err;
      if (err instanceof AiServiceError) {
        if (err.code === 'KEY_MISSING' || err.code === 'INVALID_JSON' || attempt === 1) {
          throw err;
        }
      } else if (err instanceof SyntaxError) {
        throw new AiServiceError(
          'Groq returned malformed JSON. You can retry or enter details manually.',
          502,
          'INVALID_JSON',
          'groq'
        );
      } else if (attempt === 1) {
        throw new AiServiceError(
          'Could not connect to Groq AI service. Check your connection or use Offline Demo Mode.',
          502,
          'NETWORK_ERROR',
          'groq'
        );
      }
      await sleep(600 * (attempt + 1));
    } finally {
      clearTimeout(timer);
    }
  }
  throw new AiServiceError(
    lastErr instanceof Error ? lastErr.message : 'Groq AI request failed.',
    502,
    'UPSTREAM_ERROR',
    'groq'
  );
}

export async function extractDescriptionWithGroq(
  description: string,
  hintType?: 'LOST' | 'FOUND'
): Promise<{ data: DescriptionExtractionDTO; model: string }> {
  const todayIso = new Date().toISOString().slice(0, 10);
  const systemPrompt = [
    'You extract structured lost-and-found item details from English or Hinglish text for UIT RGPV Bhopal.',
    `Today is ${todayIso}. Interpret relative words like "aaj"/"today" or "kal"/"yesterday" carefully.`,
    `Allowed categories: ${CAMPUS_CATEGORIES.join(', ')}.`,
    `Known campus locations: ${CAMPUS_LOCATIONS.join(', ')}.`,
    'Normalize synonyms (e.g., "earphone/headset/airpods" -> headphones/earbuds, "chashma" -> spectacles, "chabi" -> keys, "batua/purse" -> wallet, "kala" -> black, "neela" -> blue, "safed" -> white).',
    'Never invent brands, colors, dates, or serial numbers that are not in the text. Return null for unknown fields.',
    'Return ONLY a valid JSON object with keys: item_name, category, brand, primary_color, secondary_color, material, visible_text, unique_features, keywords (string[]), report_type ("LOST"|"FOUND"|null), location, date ("YYYY-MM-DD"|null), time ("HH:MM"|null), summary.',
  ].join(' ');

  const userPrompt = `${hintType ? `Report context: ${hintType}\n` : ''}User description: ${description}`;
  const rawJson = await callGroqJson(systemPrompt, userPrompt);
  const validated = descriptionExtractionSchema.safeParse(rawJson);
  if (!validated.success) {
    throw new AiServiceError(
      'Groq extraction response did not match the required schema.',
      502,
      'INVALID_JSON',
      'groq'
    );
  }
  return { data: validated.data, model: GROQ_MODEL };
}

export async function smartSearchWithGroq(
  query: string
): Promise<{ data: SmartSearchDTO; model: string }> {
  const todayIso = new Date().toISOString().slice(0, 10);
  const systemPrompt = [
    'You convert natural language English or Hinglish campus lost-and-found search queries into structured filters.',
    `Today is ${todayIso}.`,
    `Allowed categories: ${CAMPUS_CATEGORIES.join(', ')}.`,
    `Known campus locations: ${CAMPUS_LOCATIONS.join(', ')}.`,
    'Normalize Hinglish synonyms ("batua" -> wallet, "chabi" -> keys, "chashma" -> spectacles, "kala" -> black, "neela" -> blue, "hila/mil gaya/mila" -> FOUND, "kho gaya/gaya/gum" -> LOST).',
    'Return null for filters not mentioned by the user.',
    'Return ONLY valid JSON with keys: keywords (string[]), category, location, color, brand, type ("LOST"|"FOUND"|null), status ("ACTIVE"|"CLAIMED"|"RECOVERED"|null), date_from ("YYYY-MM-DD"|null), date_to ("YYYY-MM-DD"|null), normalized_query.',
  ].join(' ');

  const rawJson = await callGroqJson(systemPrompt, `Search query: ${query}`);
  const validated = smartSearchSchema.safeParse(rawJson);
  if (!validated.success) {
    throw new AiServiceError(
      'Groq search filter response did not match the required schema.',
      502,
      'INVALID_JSON',
      'groq'
    );
  }
  return { data: validated.data, model: GROQ_MODEL };
}

export async function verifyClaimWithGroq(
  itemTitle: string,
  privateVerification: string,
  claimantAnswer: string
): Promise<{ data: ClaimVerificationDTO; model: string }> {
  const systemPrompt = [
    'You assist a college lost-and-found finder in comparing a claimant’s identifying answer against the finder’s private verification note.',
    'CRITICAL: Never quote or reveal the finder’s private verification details verbatim in your explanation. Summarize abstractly whether clues align.',
    'Return verdict as exactly one of: "consistent", "inconsistent", or "manual_review".',
    'Use "manual_review" whenever information is partial, ambiguous, or inconclusive.',
    'Always remind that final approval is performed manually by the finder.',
    'Return ONLY valid JSON with keys: verdict, confidence_note, explanation, matched_clues (string[]), mismatched_clues (string[]).',
  ].join(' ');

  const userPrompt = [
    `Item: ${itemTitle}`,
    `Finder Private Note (DO NOT REVEAL VERBATIM): ${privateVerification}`,
    `Claimant Answer: ${claimantAnswer}`,
  ].join('\n');

  const rawJson = await callGroqJson(systemPrompt, userPrompt);
  const validated = claimVerificationSchema.safeParse(rawJson);
  if (!validated.success) {
    throw new AiServiceError(
      'Groq verification response did not match the required schema.',
      502,
      'INVALID_JSON',
      'groq'
    );
  }
  return { data: validated.data, model: GROQ_MODEL };
}
