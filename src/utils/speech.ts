// Dual-Engine Spanish (es-ES) TTS & STT utilities:
// 1. Pre-generated static Castilian Spanish (es-ES) MP3 clips via HTML5 <audio>
// 2. Fixed Web Speech API (window.speechSynthesis) with GC-safe refs, resume(), and delayed cancel()
// 3. Browser SpeechRecognition / webkitSpeechRecognition (es-ES) with pre-flight getUserMedia & iframe diagnosis

import { SPANISH_AUDIO_MANIFEST } from '../data/audioManifest';

export type TtsEngineMode = 'auto' | 'hd' | 'browser';

export interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

export interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

export interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

export interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

export interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}

export interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function isRunningInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function isTtsSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    (typeof Audio !== 'undefined' ||
      ('speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined'))
  );
}

export function isBrowserSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

export function isSttSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

let activeAudioEl: HTMLAudioElement | null = null;
let preferredEngine: TtsEngineMode = 'auto';

// Keep strong ref to SpeechSynthesisUtterance so Chromium GC never kills playback mid-sentence
let activeUtteranceRef: SpeechSynthesisUtterance | null = null;
let speechDelayTimer: number | null = null;
let speechFallbackTimer: number | null = null;
let playbackToken = 0;

export function setTtsEnginePreference(mode: TtsEngineMode) {
  preferredEngine = mode;
}

export function getTtsEnginePreference(): TtsEngineMode {
  return preferredEngine;
}

let cachedSpanishVoice: SpeechSynthesisVoice | null = null;

function pickSpanishVoice(): SpeechSynthesisVoice | null {
  if (!isBrowserSpeechSynthesisSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return cachedSpanishVoice;

  const esESVoices = voices.filter(
    (v) => v.lang.toLowerCase() === 'es-es' || v.lang.toLowerCase().startsWith('es-es')
  );
  const preferredEsES =
    esESVoices.find((v) => /google|mónica|monica|jorge|helena|pablo|lucía|natural/i.test(v.name)) ||
    esESVoices[0];

  if (preferredEsES) {
    cachedSpanishVoice = preferredEsES;
    return preferredEsES;
  }

  const anyEs = voices.find((v) => v.lang.toLowerCase().startsWith('es'));
  if (anyEs) {
    cachedSpanishVoice = anyEs;
    return anyEs;
  }

  return null;
}

export function getAvailableSpanishVoiceName(): string | null {
  return pickSpanishVoice()?.name ?? null;
}

if (isBrowserSpeechSynthesisSupported()) {
  pickSpanishVoice();
  window.speechSynthesis.addEventListener?.('voiceschanged', () => {
    pickSpanishVoice();
  });
}

export interface SpeakOptions {
  rate?: number;
  engine?: TtsEngineMode;
  onStart?: (usedEngine: 'hd' | 'browser') => void;
  onEnd?: () => void;
  onAutoplayBlocked?: () => void;
  onError?: () => void;
}

export function stopSpeaking() {
  playbackToken += 1;

  if (speechDelayTimer !== null) {
    window.clearTimeout(speechDelayTimer);
    speechDelayTimer = null;
  }
  if (speechFallbackTimer !== null) {
    window.clearTimeout(speechFallbackTimer);
    speechFallbackTimer = null;
  }

  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
      activeAudioEl.onended = null;
      activeAudioEl.onerror = null;
      activeAudioEl.onplay = null;
    } catch {
      // ignore
    }
    activeAudioEl = null;
  }

  if (isBrowserSpeechSynthesisSupported()) {
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore
    }
  }
  activeUtteranceRef = null;
}

function speakWithBrowserSynthesis(
  text: string,
  rate: number,
  token: number,
  options: SpeakOptions
): boolean {
  if (!isBrowserSpeechSynthesisSupported()) {
    options.onError?.();
    options.onEnd?.();
    return false;
  }

  const synth = window.speechSynthesis;
  const needCancel = synth.speaking || synth.pending;

  const launch = () => {
    if (token !== playbackToken) return;
    try {
      synth.resume();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'es-ES';
      utterance.rate = rate;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      const voice = pickSpanishVoice();
      if (voice) {
        utterance.voice = voice;
      }

      activeUtteranceRef = utterance;
      let started = false;
      let finished = false;

      const finishOnce = () => {
        if (finished) return;
        finished = true;
        if (speechFallbackTimer !== null) {
          window.clearTimeout(speechFallbackTimer);
          speechFallbackTimer = null;
        }
        if (activeUtteranceRef === utterance) {
          activeUtteranceRef = null;
        }
        options.onEnd?.();
      };

      utterance.onstart = () => {
        if (token !== playbackToken) return;
        started = true;
        options.onStart?.('browser');
      };

      utterance.onend = () => {
        finishOnce();
      };

      utterance.onerror = (ev) => {
        if (token !== playbackToken) return;
        if (ev.error === 'not-allowed') {
          options.onAutoplayBlocked?.();
        } else if (ev.error !== 'interrupted' && ev.error !== 'canceled') {
          options.onError?.();
        }
        finishOnce();
      };

      synth.speak(utterance);

      const estimatedMs = Math.max(2400, Math.min(11000, text.length * (rate < 0.85 ? 125 : 88)));
      speechFallbackTimer = window.setTimeout(() => {
        if (token !== playbackToken) return;
        if (!started || !synth.speaking) {
          finishOnce();
        }
      }, estimatedMs);
    } catch {
      options.onError?.();
      options.onEnd?.();
    }
  };

  if (needCancel) {
    try {
      synth.cancel();
    } catch {
      // ignore
    }
    speechDelayTimer = window.setTimeout(launch, 65);
  } else {
    launch();
  }

  return true;
}

function playStaticSpanishMp3(
  mp3Url: string,
  text: string,
  rate: number,
  token: number,
  options: SpeakOptions
): boolean {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return false;

  try {
    const audio = new Audio(mp3Url);
    audio.preload = 'auto';
    audio.volume = 1.0;
    audio.playbackRate = rate;

    const audioAny = audio as HTMLAudioElement & {
      preservesPitch?: boolean;
      webkitPreservesPitch?: boolean;
    };
    if ('preservesPitch' in audioAny) audioAny.preservesPitch = true;
    if ('webkitPreservesPitch' in audioAny) audioAny.webkitPreservesPitch = true;

    activeAudioEl = audio;

    audio.onplay = () => {
      if (token !== playbackToken) return;
      audio.playbackRate = rate;
      options.onStart?.('hd');
    };

    audio.onended = () => {
      if (activeAudioEl === audio) activeAudioEl = null;
      if (token === playbackToken) {
        options.onEnd?.();
      }
    };

    audio.onerror = () => {
      if (activeAudioEl === audio) activeAudioEl = null;
      if (token === playbackToken) {
        speakWithBrowserSynthesis(text, rate, token, options);
      }
    };

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err: unknown) => {
        if (token !== playbackToken) return;
        const isAutoplayErr =
          err instanceof DOMException &&
          (err.name === 'NotAllowedError' || err.name === 'AbortError');
        if (isAutoplayErr) {
          options.onAutoplayBlocked?.();
          options.onEnd?.();
        } else {
          speakWithBrowserSynthesis(text, rate, token, options);
        }
      });
    }

    return true;
  } catch {
    return false;
  }
}

export function speakSpanish(text: string, options: SpeakOptions = {}): boolean {
  const cleaned = text.trim();
  if (!isTtsSupported() || !cleaned) {
    options.onError?.();
    options.onEnd?.();
    return false;
  }

  stopSpeaking();
  const token = playbackToken;
  const rate = options.rate ?? 1.0;
  const mode = options.engine ?? preferredEngine;

  if (mode === 'browser') {
    return speakWithBrowserSynthesis(cleaned, rate, token, options);
  }

  const staticMp3 = SPANISH_AUDIO_MANIFEST[cleaned];
  if (staticMp3) {
    const base = import.meta.env.BASE_URL || './';
    const normalizedBase = base.endsWith('/') ? base : `${base}/`;
    const resolvedUrl = `${normalizedBase}${staticMp3.replace(/^\//, '')}`;
    const started = playStaticSpanishMp3(resolvedUrl, cleaned, rate, token, options);
    if (started) return true;
  }

  return speakWithBrowserSynthesis(cleaned, rate, token, options);
}

export interface SttCallbacks {
  /**
   * When true, keeps the microphone open across pauses and browser silence timeouts
   * until the caller explicitly invokes controller.stop() or controller.abort().
   */
  manualStop?: boolean;
  onStart?: () => void;
  onInterim?: (transcript: string) => void;
  onFinal?: (transcript: string) => void;
  onError?: (friendlyMessageTr: string, code: string) => void;
  onEnd?: () => void;
}

export function translateSttError(code: string): string {
  const inFrame = isRunningInIframe();

  switch (code) {
    case 'iframe-blocked':
      return 'Uygulama şu an yerleşik önizleme penceresi (iframe) içinde açıldığı için tarayıcı güvenlik kuralı mikrofona izin vermiyor. Mikrofon için uygulamayı doğrudan Chrome / Safari / Edge sekmesinde açabilir veya hemen aşağıdan Sesli Öz-Değerlendirme / Yazılı Pratik ile devam edebilirsin.';
    case 'not-allowed':
    case 'service-not-allowed':
      return inFrame
        ? 'Önizleme penceresi (iframe) güvenlik politikası mikrofon erişimini engelliyor; bu senin ayarlarınla ilgili bir hata değil. İstersen aşağıdan “Sesli Söyle & Kendini Değerlendir” veya “Yazılı Pratik” ile devam edebilirsin.'
        : 'Tarayıcıda mikrofon izni kapalı görünüyor. Adres çubuğunun solundaki kilit/site ayarları simgesinden (veya cihazında kullandığın Chrome / Safari / Edge tarayıcısına) Mikrofon izni verip sayfayı yenileyebilirsin.';
    case 'audio-capture':
      return 'Cihazda aktif bir mikrofon algılanamadı. Aşağıdan Sesli Öz-Değerlendirme veya Yazılı Pratik modunu kullanabilirsin.';
    case 'no-speech':
      return 'Ses algılanamadı. Mikrofona biraz daha yakın ve net konuşup tekrar dene.';
    case 'network':
      return 'Tarayıcının konuşma tanıma servisine şu an ulaşılamıyor. Yazılı Pratik veya Sesli Öz-Değerlendirme ile devam edebilirsin.';
    case 'aborted':
      return 'Dinleme durduruldu.';
    default:
      return 'Konuşma algılama sırasında bir sorun oluştu. Tekrar deneyebilir veya aşağıdaki alternatif pratik modlarına geçebilirsin.';
  }
}

/**
 * Explicitly probes & requests microphone access via getUserMedia before launching
 * SpeechRecognition so standard browser tabs reliably trigger the native permission dialog,
 * while embedded iframes receive a clear, accurate diagnosis instead of a confusing error.
 */
async function ensureMicrophoneAccess(): Promise<{ ok: boolean; code?: string }> {
  if (typeof navigator === 'undefined') return { ok: false, code: 'unsupported' };

  // In secure contexts, try explicit getUserMedia to trigger native permission prompt cleanly
  if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function') {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Release raw mic stream immediately so SpeechRecognition can claim the microphone
      stream.getTracks().forEach((track) => track.stop());
      return { ok: true };
    } catch (err) {
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        return { ok: false, code: 'audio-capture' };
      }
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
        return { ok: false, code: isRunningInIframe() ? 'iframe-blocked' : 'not-allowed' };
      }
      // For any other edge case, still let SpeechRecognition attempt to start
      return { ok: true };
    }
  }

  return { ok: true };
}

export interface SttController {
  stop: () => void;
  abort: () => void;
}

export function startSpanishRecognition(callbacks: SttCallbacks): SttController | null {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) {
    callbacks.onError?.(
      'Tarayıcın yerleşik ses tanıma (SpeechRecognition) özelliğini desteklemiyor (Chrome, Edge veya Safari önerilir). Aşağıdan Sesli Öz-Değerlendirme veya Yazılı Pratik ile devam edebilirsin.',
      'unsupported'
    );
    return null;
  }

  const manualStop = Boolean(callbacks.manualStop);
  let recognition: SpeechRecognitionLike | null = null;
  let restartTimer: number | null = null;
  let userRequestedStop = false;
  let userAborted = false;
  let fatalError = false;
  let hasNotifiedStart = false;
  let accumulatedFinals = '';
  let sessionFinal = '';
  let sessionInterim = '';

  const clearRestartTimer = () => {
    if (restartTimer !== null) {
      window.clearTimeout(restartTimer);
      restartTimer = null;
    }
  };

  const getCombinedTranscript = () =>
    [accumulatedFinals, sessionFinal, sessionInterim]
      .filter((part) => part && part.trim().length > 0)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();

  const finalizeAndEnd = () => {
    clearRestartTimer();
    const combined = getCombinedTranscript();
    if (!userAborted && !fatalError) {
      if (combined) {
        callbacks.onFinal?.(combined);
      } else {
        callbacks.onError?.(translateSttError('no-speech'), 'no-speech');
      }
    }
    callbacks.onEnd?.();
  };

  const controller: SttController = {
    stop: () => {
      userRequestedStop = true;
      clearRestartTimer();
      if (recognition) {
        try {
          recognition.stop();
        } catch {
          finalizeAndEnd();
        }
      } else {
        finalizeAndEnd();
      }
    },
    abort: () => {
      userAborted = true;
      userRequestedStop = true;
      clearRestartTimer();
      if (recognition) {
        try {
          recognition.abort();
        } catch {
          callbacks.onEnd?.();
        }
      } else {
        callbacks.onEnd?.();
      }
    },
  };

  const launchInstance = () => {
    if (userAborted || fatalError || (manualStop && userRequestedStop)) return;

    try {
      const rec = new Ctor();
      recognition = rec;
      rec.lang = 'es-ES';
      rec.continuous = manualStop;
      rec.interimResults = true;
      rec.maxAlternatives = 3;

      sessionFinal = '';
      sessionInterim = '';

      rec.onstart = () => {
        if (!hasNotifiedStart) {
          hasNotifiedStart = true;
          callbacks.onStart?.();
        }
      };

      rec.onresult = (event) => {
        let localFinal = '';
        let localInterim = '';
        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result[0]?.transcript ?? '';
          if (result.isFinal) {
            localFinal += (localFinal ? ' ' : '') + text;
          } else {
            localInterim += text;
          }
        }
        sessionFinal = localFinal.trim();
        sessionInterim = localInterim.trim();

        const liveCombined = getCombinedTranscript();
        if (liveCombined) {
          callbacks.onInterim?.(liveCombined);
        }
      };

      rec.onerror = (event) => {
        // In manualStop mode, natural thinking pauses can emit 'no-speech' or 'aborted' before auto-restart
        if (manualStop && !userRequestedStop && !userAborted && event.error === 'no-speech') {
          return;
        }
        if (userAborted && event.error === 'aborted') {
          return;
        }
        fatalError = true;
        const effectiveCode =
          (event.error === 'not-allowed' || event.error === 'service-not-allowed') &&
          isRunningInIframe()
            ? 'iframe-blocked'
            : event.error;
        callbacks.onError?.(translateSttError(effectiveCode), effectiveCode);
      };

      rec.onend = () => {
        recognition = null;
        if (userAborted || fatalError) {
          clearRestartTimer();
          callbacks.onEnd?.();
          return;
        }

        // Preserve everything spoken in this segment
        const segmentText = (sessionFinal || sessionInterim).trim();
        if (segmentText) {
          accumulatedFinals = [accumulatedFinals, segmentText]
            .filter(Boolean)
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim();
        }
        sessionFinal = '';
        sessionInterim = '';

        // If manualStop is enabled and the user has NOT clicked Stop yet, keep the mic alive!
        if (manualStop && !userRequestedStop) {
          clearRestartTimer();
          restartTimer = window.setTimeout(() => {
            if (!userRequestedStop && !userAborted && !fatalError) {
              launchInstance();
            }
          }, 120);
          return;
        }

        finalizeAndEnd();
      };

      rec.start();
    } catch {
      fatalError = true;
      callbacks.onError?.(
        translateSttError(isRunningInIframe() ? 'iframe-blocked' : 'start-failed'),
        isRunningInIframe() ? 'iframe-blocked' : 'start-failed'
      );
      callbacks.onEnd?.();
    }
  };

  void (async () => {
    const micCheck = await ensureMicrophoneAccess();
    if (userAborted || userRequestedStop) return;

    if (!micCheck.ok) {
      fatalError = true;
      const code = micCheck.code ?? 'not-allowed';
      callbacks.onError?.(translateSttError(code), code);
      callbacks.onEnd?.();
      return;
    }

    launchInstance();
  })();

  return controller;
}
