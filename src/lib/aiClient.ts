import type {
  AiCallMeta,
  ExtractedAttributes,
  SmartSearchFilters,
  VerificationVerdict,
} from './types.ts';
import {
  offlineAnalyzeImageSample,
  offlineExtractDescription,
  offlineSmartSearch,
  offlineVerifyClaim,
} from './offlineFallback.ts';

export interface AiStatusResponse {
  geminiConfigured: boolean;
  groqConfigured: boolean;
  geminiModel: string;
  groqModel: string;
}

export interface AiResult<T> {
  data: T;
  meta: AiCallMeta;
}

export async function fetchAiStatus(): Promise<AiStatusResponse> {
  try {
    const res = await fetch('/api/ai-status');
    if (!res.ok) throw new Error('Status check failed');
    return (await res.json()) as AiStatusResponse;
  } catch {
    return {
      geminiConfigured: false,
      groqConfigured: false,
      geminiModel: 'gemini-3.1-flash-lite',
      groqModel: 'openai/gpt-oss-20b',
    };
  }
}

export async function analyzeImageApi(
  imageBase64: string,
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp',
  filename?: string
): Promise<AiResult<ExtractedAttributes>> {
  try {
    const res = await fetch('/api/analyze-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64, mimeType }),
    });
    const payload = await res.json();
    if (!res.ok) {
      return {
        data: offlineAnalyzeImageSample(filename),
        meta: {
          source: 'offline-demo',
          provider: 'local',
          notice: payload.error || 'Gemini API unavailable — showing clearly labeled Offline Sample AI result.',
        },
      };
    }
    return {
      data: payload.data as ExtractedAttributes,
      meta: {
        source: 'live',
        provider: 'gemini',
        model: payload.model,
      },
    };
  } catch {
    return {
      data: offlineAnalyzeImageSample(filename),
      meta: {
        source: 'offline-demo',
        provider: 'local',
        notice: 'Network error reaching Gemini endpoint — showing Offline Sample AI result.',
      },
    };
  }
}

export interface DescriptionExtractionResult extends ExtractedAttributes {
  report_type?: 'LOST' | 'FOUND' | null;
  location?: string | null;
  date?: string | null;
  time?: string | null;
  summary?: string | null;
}

export async function extractDescriptionApi(
  description: string,
  hintType?: 'LOST' | 'FOUND'
): Promise<AiResult<DescriptionExtractionResult>> {
  try {
    const res = await fetch('/api/extract-description', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description, hintType }),
    });
    const payload = await res.json();
    if (!res.ok) {
      return {
        data: offlineExtractDescription(description),
        meta: {
          source: 'offline-demo',
          provider: 'local',
          notice: payload.error || 'Groq API unavailable — using labeled Offline Demo parser.',
        },
      };
    }
    return {
      data: payload.data as DescriptionExtractionResult,
      meta: {
        source: 'live',
        provider: 'groq',
        model: payload.model,
      },
    };
  } catch {
    return {
      data: offlineExtractDescription(description),
      meta: {
        source: 'offline-demo',
        provider: 'local',
        notice: 'Network error reaching Groq endpoint — using Offline Demo parser.',
      },
    };
  }
}

export async function smartSearchApi(query: string): Promise<AiResult<SmartSearchFilters>> {
  try {
    const res = await fetch('/api/smart-search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    });
    const payload = await res.json();
    if (!res.ok) {
      return {
        data: offlineSmartSearch(query),
        meta: {
          source: 'offline-demo',
          provider: 'local',
          notice: payload.error || 'Groq Smart Search unavailable — using local keyword & Hinglish filter extraction.',
        },
      };
    }
    return {
      data: payload.data as SmartSearchFilters,
      meta: {
        source: 'live',
        provider: 'groq',
        model: payload.model,
      },
    };
  } catch {
    return {
      data: offlineSmartSearch(query),
      meta: {
        source: 'offline-demo',
        provider: 'local',
        notice: 'Network error reaching Smart Search — using local keyword & Hinglish search.',
      },
    };
  }
}

export interface ClaimVerificationResult {
  verdict: VerificationVerdict;
  confidence_note: string;
  explanation: string;
  matched_clues: string[];
  mismatched_clues: string[];
}

export async function verifyClaimApi(
  itemTitle: string,
  privateVerification: string,
  claimantAnswer: string
): Promise<AiResult<ClaimVerificationResult>> {
  try {
    const res = await fetch('/api/verify-claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemTitle, privateVerification, claimantAnswer }),
    });
    const payload = await res.json();
    if (!res.ok) {
      return {
        data: offlineVerifyClaim(privateVerification, claimantAnswer),
        meta: {
          source: 'offline-demo',
          provider: 'local',
          notice: payload.error || 'Groq verification unavailable — using labeled Offline Demo comparison.',
        },
      };
    }
    return {
      data: payload.data as ClaimVerificationResult,
      meta: {
        source: 'live',
        provider: 'groq',
        model: payload.model,
      },
    };
  } catch {
    return {
      data: offlineVerifyClaim(privateVerification, claimantAnswer),
      meta: {
        source: 'offline-demo',
        provider: 'local',
        notice: 'Network error reaching Groq verification — using Offline Demo comparison.',
      },
    };
  }
}
