import { GoogleGenAI } from '@google/genai';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { normalizeMathTextForSpeech } from '../src/utils/ttsText.ts';

export { normalizeMathTextForSpeech };

// Persistent cache directory inside the workspace so audio survives restarts
const TTS_CACHE_DIR = path.resolve(process.cwd(), 'uploads', 'tts-cache');
const LEGACY_TMP_CACHE_DIR = path.resolve(os.tmpdir(), 'mw-tts-cache');
fs.mkdirSync(TTS_CACHE_DIR, { recursive: true });

// Dedicated module-scope TTS client with v1beta for speechMetadata & speechConfig
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const inFlightRequests = new Map<string, Promise<SynthesizeAudioResult>>();
const memoryCache = new Map<string, Buffer>();
const MAX_MEMORY_CACHE_ENTRIES = 250;
const QUOTA_COOLDOWN_MS = 15 * 60 * 1000;

let quotaCooldownUntil = 0;

export type TtsErrorCode =
  | 'TTS_QUOTA_EXCEEDED'
  | 'TTS_UNAVAILABLE'
  | 'TTS_INVALID_INPUT';

export interface SynthesizeAudioResult {
  buffer: Buffer;
  source: 'memory' | 'disk' | 'gemini';
  speechText: string;
}

export class TtsServiceError extends Error {
  public readonly statusCode: number;
  public readonly code: TtsErrorCode;

  constructor(
    message: string,
    statusCode = 500,
    code: TtsErrorCode = 'TTS_UNAVAILABLE'
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function isTtsQuotaCoolingDown(): boolean {
  return Date.now() < quotaCooldownUntil;
}

export function resetTtsQuotaCooldownForTest(): void {
  quotaCooldownUntil = 0;
}

function setMemoryCache(hash: string, buf: Buffer): void {
  if (memoryCache.has(hash)) return;
  if (memoryCache.size >= MAX_MEMORY_CACHE_ENTRIES) {
    const firstKey = memoryCache.keys().next().value;
    if (firstKey) memoryCache.delete(firstKey);
  }
  memoryCache.set(hash, buf);
}

function buildCacheKey(speechText: string): string {
  return crypto
    .createHash('sha256')
    .update(`v1|Kore|elementary-calm|${speechText}`)
    .digest('hex');
}

function readCachedAudioFromDisk(hash: string): Buffer | null {
  const persistentPath = path.resolve(TTS_CACHE_DIR, `${hash}.wav`);
  if (!persistentPath.startsWith(TTS_CACHE_DIR + path.sep)) {
    throw new TtsServiceError('Đường dẫn tệp âm thanh không hợp lệ.', 400, 'TTS_INVALID_INPUT');
  }

  if (fs.existsSync(persistentPath)) {
    try {
      const buf = fs.readFileSync(persistentPath);
      if (buf.length > 0) return buf;
    } catch {
      // Ignore read error and fall through
    }
  }

  // Migrate any legacy tmp cache hits into persistent workspace cache
  const legacyPath = path.resolve(LEGACY_TMP_CACHE_DIR, `${hash}.wav`);
  if (
    legacyPath.startsWith(LEGACY_TMP_CACHE_DIR + path.sep) &&
    fs.existsSync(legacyPath)
  ) {
    try {
      const buf = fs.readFileSync(legacyPath);
      if (buf.length > 0) {
        try {
          fs.writeFileSync(persistentPath, buf);
        } catch {
          // Non-fatal if copy fails
        }
        return buf;
      }
    } catch {
      // Ignore
    }
  }

  return null;
}

function classifyGeminiTtsError(err: any): {
  isQuota: boolean;
  statusCode: number;
} {
  const numericStatus = Number(err?.status || err?.statusCode || 0);
  const rawMessage = String(err?.message || '').toUpperCase();
  const isQuota =
    numericStatus === 429 ||
    rawMessage.includes('RESOURCE_EXHAUSTED') ||
    rawMessage.includes('QUOTA') ||
    rawMessage.includes('TOO MANY REQUESTS') ||
    rawMessage.includes('RATE LIMIT');

  if (isQuota) {
    return { isQuota: true, statusCode: 429 };
  }
  const statusCode =
    numericStatus >= 400 && numericStatus < 600 ? numericStatus : 502;
  return { isQuota: false, statusCode };
}

export async function synthesizeEnglishQuestionAudio(
  rawText: string,
  options?: { cacheOnly?: boolean }
): Promise<SynthesizeAudioResult> {
  const speechText = normalizeMathTextForSpeech(rawText);
  if (!speechText || speechText.length > 900) {
    throw new TtsServiceError(
      'Nội dung câu hỏi không hợp lệ để đọc.',
      400,
      'TTS_INVALID_INPUT'
    );
  }

  const hash = buildCacheKey(speechText);
  const cachePath = path.resolve(TTS_CACHE_DIR, `${hash}.wav`);
  if (!cachePath.startsWith(TTS_CACHE_DIR + path.sep)) {
    throw new TtsServiceError('Đường dẫn tệp âm thanh không hợp lệ.', 400, 'TTS_INVALID_INPUT');
  }

  // Priority 1: Serve directly from in-memory or persistent disk cache BEFORE checking API key or quota cooldown
  const memHit = memoryCache.get(hash);
  if (memHit && memHit.length > 0) {
    return { buffer: memHit, source: 'memory', speechText };
  }

  const diskHit = readCachedAudioFromDisk(hash);
  if (diskHit) {
    setMemoryCache(hash, diskHit);
    return { buffer: diskHit, source: 'disk', speechText };
  }

  // If caller only wants cached audio (or server is already in 429 cooldown), avoid calling Gemini API
  if (options?.cacheOnly || isTtsQuotaCoolingDown()) {
    throw new TtsServiceError(
      'Giọng đọc AI hiện tạm thời không khả dụng.',
      429,
      'TTS_QUOTA_EXCEEDED'
    );
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new TtsServiceError(
      'Giọng đọc AI hiện tạm thời không khả dụng.',
      503,
      'TTS_UNAVAILABLE'
    );
  }

  const pending = inFlightRequests.get(hash);
  if (pending) {
    return pending;
  }

  // Priority 2: Call Gemini TTS and persist generated WAV to disk cache for future reuse
  const generationPromise = (async (): Promise<SynthesizeAudioResult> => {
    try {
      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: speechText,
                speechMetadata: {
                  style:
                    'Warm, cheerful, articulate native English elementary school teacher speaking at a calm, clear, and easy-to-follow pace for Grade 4 students, pronouncing numbers and math terms distinctly.',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!base64Audio) {
        throw new TtsServiceError(
          'Giọng đọc AI hiện tạm thời không khả dụng.',
          502,
          'TTS_UNAVAILABLE'
        );
      }

      const wavBuffer = Buffer.from(base64Audio, 'base64');
      if (wavBuffer.length === 0) {
        throw new TtsServiceError(
          'Giọng đọc AI hiện tạm thời không khả dụng.',
          502,
          'TTS_UNAVAILABLE'
        );
      }

      setMemoryCache(hash, wavBuffer);
      try {
        fs.writeFileSync(cachePath, wavBuffer);
      } catch (writeErr) {
        console.warn('[TTS] Unable to persist cache file:', (writeErr as Error)?.message);
      }
      return { buffer: wavBuffer, source: 'gemini', speechText };
    } catch (err: any) {
      if (err instanceof TtsServiceError) {
        throw err;
      }
      const { isQuota, statusCode } = classifyGeminiTtsError(err);
      if (isQuota) {
        quotaCooldownUntil = Date.now() + QUOTA_COOLDOWN_MS;
        console.warn('[TTS] Gemini quota exceeded (429); activating fallback cooldown.');
        throw new TtsServiceError(
          'Giọng đọc AI hiện tạm thời không khả dụng.',
          429,
          'TTS_QUOTA_EXCEEDED'
        );
      }
      console.warn('[TTS] Gemini synthesis failed with status:', statusCode);
      throw new TtsServiceError(
        'Giọng đọc AI hiện tạm thời không khả dụng.',
        statusCode,
        'TTS_UNAVAILABLE'
      );
    } finally {
      inFlightRequests.delete(hash);
    }
  })();

  inFlightRequests.set(hash, generationPromise);
  return generationPromise;
}
