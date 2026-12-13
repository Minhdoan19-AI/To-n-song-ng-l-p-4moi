import { api, onQuestionUpdated } from './api.ts';
import { audioManager } from './audioManager.ts';
import { normalizeMathTextForSpeech } from '../utils/ttsText.ts';

export interface ReadySpeechAudio {
  url: string;
  audioEl: HTMLAudioElement;
}

export type TtsFailureReason = 'quota' | 'network' | 'server' | 'unsupported';

export class TtsFallbackRequiredError extends Error {
  public readonly reason: TtsFailureReason;

  constructor(reason: TtsFailureReason, message = 'AI TTS unavailable') {
    super(message);
    this.reason = reason;
  }
}

const CACHE_NAME = 'mw-tts-audio-v1';
const CLIENT_QUOTA_COOLDOWN_MS = 10 * 60 * 1000;

const readyCache = new Map<string, ReadySpeechAudio>();
const inFlightMap = new Map<string, Promise<ReadySpeechAudio>>();
let queueToken = 0;
let aiTtsCoolingDownUntil = 0;

// Web Speech state & concurrency guards
let webSpeechSessionToken = 0;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let activeWebSpeechOnStop: (() => void) | null = null;

audioManager.setWebSpeechStopHook(() => {
  cancelActiveWebSpeechOnly();
});

onQuestionUpdated((questionId) => {
  void invalidateQuestionAudio(questionId);
});

export function isAiTtsCoolingDown(): boolean {
  return Date.now() < aiTtsCoolingDownUntil;
}

export function resetClientTtsCooldownForTest(): void {
  aiTtsCoolingDownUntil = 0;
}

function createPreloadedSpeechElement(url: string): HTMLAudioElement {
  const audioEl = new Audio(url);
  audioEl.preload = 'auto';
  try {
    audioEl.load();
  } catch {
    // Ignore
  }
  return audioEl;
}

async function readBrowserCache(questionId: string): Promise<Blob | null> {
  if (typeof window === 'undefined' || !('caches' in window)) return null;
  try {
    const cache = await window.caches.open(CACHE_NAME);
    const hit = await cache.match(
      `https://mw-tts.local/q/${encodeURIComponent(questionId)}`
    );
    if (!hit) return null;
    const blob = await hit.blob();
    return blob.size > 0 ? blob : null;
  } catch {
    return null;
  }
}

async function writeBrowserCache(questionId: string, blob: Blob): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    const cache = await window.caches.open(CACHE_NAME);
    await cache.put(
      `https://mw-tts.local/q/${encodeURIComponent(questionId)}`,
      new Response(blob, {
        headers: { 'Content-Type': blob.type || 'audio/wav' },
      })
    );
  } catch {
    // Ignore Cache API quota errors
  }
}

export function getCachedQuestionAudio(questionId: string): ReadySpeechAudio | null {
  return readyCache.get(questionId) || null;
}

export async function invalidateQuestionAudio(questionId: string): Promise<void> {
  const existing = readyCache.get(questionId);
  if (existing) {
    try {
      URL.revokeObjectURL(existing.url);
    } catch {
      // Ignore
    }
    readyCache.delete(questionId);
  }
  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      const cache = await window.caches.open(CACHE_NAME);
      await cache.delete(`https://mw-tts.local/q/${encodeURIComponent(questionId)}`);
    } catch {
      // Ignore
    }
  }
}

function classifyClientErrorReason(err: any): TtsFailureReason {
  const status = Number(err?.status || 0);
  const code = String(err?.code || '').toUpperCase();
  if (status === 429 || code === 'TTS_QUOTA_EXCEEDED') {
    return 'quota';
  }
  if (
    err?.name === 'TypeError' ||
    String(err?.message || '').toLowerCase().includes('fetch') ||
    String(err?.message || '').toLowerCase().includes('network')
  ) {
    return 'network';
  }
  return 'server';
}

export interface EnsureQuestionAudioOptions {
  textEn?: string;
  allowServerCacheCheckDuringCooldown?: boolean;
}

/**
 * Resolves high-quality audio using Priority 1 (RAM / browser Cache API / server disk cache)
 * then Priority 2 (Gemini TTS API when not in 429 cooldown).
 * Throws TtsFallbackRequiredError when Priority 3 (Web Speech API) should take over.
 */
export function ensureQuestionAudio(
  questionId: string,
  options?: EnsureQuestionAudioOptions
): Promise<ReadySpeechAudio> {
  const cached = readyCache.get(questionId);
  if (cached) {
    return Promise.resolve(cached);
  }

  const pending = inFlightMap.get(questionId);
  if (pending) {
    return pending;
  }

  const task = (async () => {
    try {
      // Priority 1a: Browser persistent Cache API
      let blob = await readBrowserCache(questionId);
      if (!blob) {
        const coolingDown = isAiTtsCoolingDown();
        if (coolingDown && !options?.allowServerCacheCheckDuringCooldown) {
          throw new TtsFallbackRequiredError('quota');
        }

        // Priority 1b (server disk cache via cacheOnly) or Priority 2 (Gemini TTS)
        try {
          blob = await api.speakEnglishQuestion({
            questionId,
            text: options?.textEn,
            cacheOnly: coolingDown,
          });
        } catch (err: any) {
          const reason = classifyClientErrorReason(err);
          if (reason === 'quota') {
            aiTtsCoolingDownUntil = Date.now() + CLIENT_QUOTA_COOLDOWN_MS;
            // Halt any remaining background prefetch requests immediately
            queueToken += 1;
          }
          throw new TtsFallbackRequiredError(reason);
        }

        if (!blob || blob.size === 0) {
          throw new TtsFallbackRequiredError('server');
        }
        void writeBrowserCache(questionId, blob);
      }

      const url = URL.createObjectURL(blob);
      const audioEl = createPreloadedSpeechElement(url);
      const entry: ReadySpeechAudio = { url, audioEl };
      readyCache.set(questionId, entry);
      return entry;
    } finally {
      inFlightMap.delete(questionId);
    }
  })();

  inFlightMap.set(questionId, task);
  return task;
}

export function prefetchQuestionAudioQueue(
  questionIds: string[],
  priorityId?: string
): void {
  if (isAiTtsCoolingDown()) {
    return;
  }

  const uniqueIds: string[] = [];
  if (priorityId) uniqueIds.push(priorityId);
  for (const id of questionIds) {
    if (id && id !== priorityId && !uniqueIds.includes(id)) {
      uniqueIds.push(id);
    }
  }
  if (uniqueIds.length === 0) return;

  const myToken = ++queueToken;
  const remaining = [...uniqueIds];

  // Immediately kick off priority question without waiting
  const first = remaining.shift();
  if (first) {
    void ensureQuestionAudio(first).catch(() => {});
  }

  // Prefetch remaining questions in background with concurrency = 2
  const runWorker = async () => {
    while (remaining.length > 0 && myToken === queueToken && !isAiTtsCoolingDown()) {
      const nextId = remaining.shift();
      if (!nextId) break;
      if (!readyCache.has(nextId)) {
        try {
          await ensureQuestionAudio(nextId);
        } catch (err) {
          if (
            err instanceof TtsFallbackRequiredError &&
            (err.reason === 'quota' || err.reason === 'network')
          ) {
            break;
          }
        }
      }
    }
  };

  window.setTimeout(() => {
    if (myToken !== queueToken || isAiTtsCoolingDown()) return;
    void runWorker();
    void runWorker();
  }, 150);
}

// ==================== PRIORITY 3: WEB SPEECH API FALLBACK ====================

export function isWebSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.speechSynthesis?.speak === 'function' &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

function selectPreferredEnglishVoice(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null;

  const preferredNames = [
    'Google US English',
    'Google UK English Female',
    'Samantha',
    'Daniel',
    'Karen',
    'Microsoft Aria',
    'Microsoft Jenny',
    'Alex',
  ];

  for (const target of preferredNames) {
    const found = voices.find(
      (v) => v.name.includes(target) && v.lang.toLowerCase().startsWith('en')
    );
    if (found) return found;
  }

  const enUs = voices.find((v) => v.lang.toLowerCase() === 'en-us');
  if (enUs) return enUs;

  const enGb = voices.find((v) => v.lang.toLowerCase() === 'en-gb');
  if (enGb) return enGb;

  const anyEn = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
  return anyEn || null;
}

function cancelActiveWebSpeechOnly(): void {
  webSpeechSessionToken += 1;
  activeUtterance = null;
  if (activeWebSpeechOnStop) {
    const cb = activeWebSpeechOnStop;
    activeWebSpeechOnStop = null;
    try {
      cb();
    } catch {
      // Ignore
    }
  }
}

export function stopAllSpeech(): void {
  cancelActiveWebSpeechOnly();
  audioManager.stopSpeech();
}

export interface WebSpeechPlaybackOptions {
  rate?: number;
  onStart?: () => void;
  onEnded?: () => void;
  onError?: () => void;
}

/**
 * Priority 3 fallback: Speaks the exact English math question via browser Web Speech API
 * with normalized math symbols, preferred English voice, and single-stream cancellation.
 */
export function playWebSpeechFallback(
  rawText: string,
  options?: WebSpeechPlaybackOptions
): boolean {
  if (!isWebSpeechSupported()) {
    options?.onError?.();
    return false;
  }

  const spokenText = normalizeMathTextForSpeech(rawText);
  if (!spokenText) {
    options?.onError?.();
    return false;
  }

  // Stop any prior HTMLAudio or SpeechSynthesis stream first
  stopAllSpeech();
  const sessionToken = ++webSpeechSessionToken;

  const startUtterance = () => {
    if (sessionToken !== webSpeechSessionToken) return;
    try {
      const synth = window.speechSynthesis;
      const utterance = new SpeechSynthesisUtterance(spokenText);
      utterance.lang = 'en-US';
      utterance.rate = Math.min(1.4, Math.max(0.6, options?.rate ?? 0.94));
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      const voices = synth.getVoices ? synth.getVoices() : [];
      const bestVoice = selectPreferredEnglishVoice(voices);
      if (bestVoice) {
        utterance.voice = bestVoice;
        utterance.lang = bestVoice.lang || 'en-US';
      }

      activeUtterance = utterance;
      activeWebSpeechOnStop = () => {
        if (activeUtterance === utterance) {
          activeUtterance = null;
        }
      };

      let settled = false;
      const finalize = (kind: 'end' | 'error') => {
        if (settled) return;
        settled = true;
        if (activeUtterance === utterance) {
          activeUtterance = null;
          activeWebSpeechOnStop = null;
        }
        if (sessionToken !== webSpeechSessionToken) {
          return;
        }
        if (kind === 'end') {
          options?.onEnded?.();
        } else {
          options?.onError?.();
        }
      };

      utterance.onstart = () => {
        if (sessionToken !== webSpeechSessionToken) return;
        options?.onStart?.();
      };

      utterance.onend = () => {
        finalize('end');
      };

      utterance.onerror = (event: SpeechSynthesisErrorEvent) => {
        // 'canceled' / 'interrupted' occurs naturally when user stops or switches questions
        if (
          sessionToken !== webSpeechSessionToken ||
          event?.error === 'canceled' ||
          event?.error === 'interrupted'
        ) {
          if (activeUtterance === utterance) {
            activeUtterance = null;
            activeWebSpeechOnStop = null;
          }
          return;
        }
        finalize('error');
      };

      if (synth.paused) {
        try {
          synth.resume();
        } catch {
          // Ignore
        }
      }

      synth.speak(utterance);
      if (!settled && sessionToken === webSpeechSessionToken) {
        options?.onStart?.();
      }
    } catch {
      if (sessionToken === webSpeechSessionToken) {
        activeUtterance = null;
        activeWebSpeechOnStop = null;
        options?.onError?.();
      }
    }
  };

  // Some browsers populate getVoices() asynchronously right after first call
  try {
    const initialVoices = window.speechSynthesis.getVoices?.() || [];
    if (initialVoices.length > 0 || typeof window.speechSynthesis.addEventListener !== 'function') {
      startUtterance();
    } else {
      let triggered = false;
      const handleVoicesChanged = () => {
        if (triggered) return;
        triggered = true;
        window.speechSynthesis.removeEventListener('voiceschanged', handleVoicesChanged);
        startUtterance();
      };
      window.speechSynthesis.addEventListener('voiceschanged', handleVoicesChanged);
      window.setTimeout(() => {
        if (!triggered) {
          triggered = true;
          window.speechSynthesis.removeEventListener('voiceschanged', handleVoicesChanged);
          startUtterance();
        }
      }, 120);
    }
  } catch {
    startUtterance();
  }

  return true;
}
