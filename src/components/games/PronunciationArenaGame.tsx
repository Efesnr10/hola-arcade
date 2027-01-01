import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Keyboard,
  Mic,
  MicOff,
  RotateCcw,
  SkipForward,
  Turtle,
  Volume2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useGame } from '../../context/GameContext';
import { SPANISH_SPECIAL_CHARS, SPEAKING_DATA, THEME_LABELS } from '../../data';
import type { PronunciationEvaluation, SessionResult } from '../../types/game';
import { selectFilteredItems } from '../../utils/selectors';
import { soundEngine } from '../../utils/sound';
import {
  isRunningInIframe,
  isSttSupported,
  speakSpanish,
  startSpanishRecognition,
  stopSpeaking,
  type SttController,
} from '../../utils/speech';
import { evaluatePronunciation } from '../../utils/textCompare';
import { SessionHeader } from '../common/SessionHeader';
import { SessionSummary } from '../common/SessionSummary';

const QUESTIONS_PER_SESSION = 10;

export function PronunciationArenaGame() {
  const {
    progress,
    levelMode,
    getLevelForMode,
    selectedTheme,
    recordQuestionAttempt,
    recordPresentedQuestions,
    awardXp,
    loseHeart,
    recordCombo,
    recordMistake,
    completeSession,
    triggerConfetti,
  } = useGame();

  const activeLevel = getLevelForMode('pronunciation_arena');
  const isAdaptive = levelMode === 'adaptive' && progress.skillProfile !== null;

  const createRound = (
    hist: typeof progress.questionHistory,
    sessionCounter: number,
    excludeIds: readonly string[]
  ) => {
    const picked = selectFilteredItems(
      SPEAKING_DATA,
      activeLevel,
      selectedTheme,
      QUESTIONS_PER_SESSION,
      {
        history: hist,
        sessionCounter,
        excludeIds,
      }
    );
    const rIds = new Set(
      picked.filter((i) => hist[i.id]?.lastCorrect === false).map((i) => i.id)
    );
    return {
      roundId: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      itemIds: picked.map((i) => i.id),
      questions: picked,
      reinforcedIds: rIds,
    };
  };

  const [round, setRound] = useState(() =>
    createRound(progress.questionHistory, progress.sessionCounter, [])
  );
  const recordedRoundRef = useRef<string | null>(null);

  useEffect(() => {
    if (recordedRoundRef.current === round.roundId) return;
    recordedRoundRef.current = round.roundId;
    recordPresentedQuestions(round.itemIds);
  }, [round.roundId, round.itemIds, recordPresentedQuestions]);

  const { questions, reinforcedIds } = round;

  const sttSupported = useMemo(() => isSttSupported(), []);
  const inIframe = useMemo(() => isRunningInIframe(), []);
  const recognitionRef = useRef<SttController | null>(null);
  const fallbackInputRef = useRef<HTMLInputElement | null>(null);

  const [index, setIndex] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [sttError, setSttError] = useState<string | null>(
    !sttSupported
      ? 'Tarayıcın yerleşik konuşma tanıma özelliğini desteklemiyor (Chrome, Edge veya Safari önerilir). Aşağıdan Sesli Öz-Değerlendirme veya Yazılı Pratik ile devam edebilirsin.'
      : null
  );
  const [useTypedFallback, setUseTypedFallback] = useState(!sttSupported);
  const [typedText, setTypedText] = useState('');
  const [evaluation, setEvaluation] = useState<PronunciationEvaluation | null>(null);
  const [scoredCurrent, setScoredCurrent] = useState(false);

  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(1);
  const [sessionXp, setSessionXp] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [mistakeCount, setMistakeCount] = useState(0);
  const [summary, setSummary] = useState<SessionResult | null>(null);

  const current = questions[index];

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      stopSpeaking();
    };
  }, []);

  const applyEvaluation = (transcript: string, forcedScore?: number) => {
    if (!current) return;
    const result: PronunciationEvaluation =
      forcedScore !== undefined
        ? {
            score: forcedScore,
            passed: forcedScore >= 75,
            transcript,
            words: current.es.split(/\s+/).map((w) => ({
              target: w,
              matched: forcedScore >= 75,
              similarity: forcedScore / 100,
            })),
          }
        : evaluatePronunciation(current.es, transcript);

    setEvaluation(result);

    if (!scoredCurrent) {
      setScoredCurrent(true);
      recordQuestionAttempt(current.id, result.passed);
      if (result.passed) {
        const nextCombo = combo + 1;
        const xpGain = Math.round(14 + (result.score / 100) * 12);
        if (nextCombo >= 2) {
          soundEngine.playCombo(nextCombo);
        } else {
          soundEngine.playCorrect();
        }
        if (result.score >= 90) triggerConfetti();

        setCombo(nextCombo);
        setBestCombo((b) => Math.max(b, nextCombo));
        setSessionXp((x) => x + xpGain);
        setCorrectCount((c) => c + 1);
        awardXp(xpGain, 'pronunciation_arena', true);
        recordCombo(nextCombo);
      } else {
        soundEngine.playWrong();
        setCombo(0);
        setMistakeCount((m) => m + 1);
        loseHeart();
        recordMistake({
          id: `speak-${current.id}`,
          mode: 'pronunciation_arena',
          level: current.level,
          theme: current.theme,
          prompt: `Şu ifadeyi telaffuz et: "${current.tr}"`,
          expectedAnswer: current.es,
          audioText: current.es,
          explanation: current.pronunciationTip,
          sourceItemId: current.id,
        });
      }
    } else if (result.passed) {
      soundEngine.playCorrect();
      triggerConfetti();
    }
  };

  const startRecording = () => {
    if (!current) return;
    stopSpeaking();
    setSttError(null);
    setInterimText('');
    setEvaluation(null);

    const rec = startSpanishRecognition({
      manualStop: true,
      onStart: () => setIsListening(true),
      onInterim: (text) => setInterimText(text),
      onFinal: (finalText) => {
        setInterimText(finalText);
        applyEvaluation(finalText);
      },
      onError: (friendlyMsg, code) => {
        setSttError(friendlyMsg);
        if (
          code === 'iframe-blocked' ||
          code === 'not-allowed' ||
          code === 'audio-capture' ||
          code === 'unsupported'
        ) {
          setUseTypedFallback(true);
        }
      },
      onEnd: () => {
        setIsListening(false);
        recognitionRef.current = null;
      },
    });
    recognitionRef.current = rec;
  };

  const handleToggleMic = () => {
    if (!current) return;
    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }
    startRecording();
  };

  const handleRestartMic = () => {
    soundEngine.playClick();
    recognitionRef.current?.abort();
    setIsListening(false);
    setInterimText('');
    window.setTimeout(() => startRecording(), 100);
  };

  const handleTypedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedText.trim()) return;
    applyEvaluation(typedText.trim());
  };

  const insertSpecialChar = (char: string) => {
    soundEngine.playClick();
    const input = fallbackInputRef.current;
    if (!input) {
      setTypedText((t) => t + char);
      return;
    }
    const start = input.selectionStart ?? typedText.length;
    const end = input.selectionEnd ?? typedText.length;
    const next = typedText.slice(0, start) + char + typedText.slice(end);
    setTypedText(next);
    window.requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start + char.length, start + char.length);
    });
  };

  const advanceQuestion = () => {
    recognitionRef.current?.abort();
    stopSpeaking();
    setIsListening(false);

    if (index + 1 < questions.length) {
      setIndex((i) => i + 1);
      setEvaluation(null);
      setInterimText('');
      setTypedText('');
      setScoredCurrent(false);
    } else {
      const starBonus = correctCount >= 7 ? 25 : 0;
      completeSession('pronunciation_arena', {
        score: sessionXp + starBonus,
        bonusXp: starBonus,
      });
      setSummary({
        mode: 'pronunciation_arena',
        modeTitleTr: 'Mikrofon Sende',
        earnedXp: sessionXp + starBonus,
        correctCount,
        totalCount: questions.length,
        bestCombo,
        newMistakesCount: mistakeCount,
        bonusLabel: starBonus > 0 ? 'Telaffuz Yıldızı Bonusu: +25 XP!' : undefined,
      });
    }
  };

  const resetSession = () => {
    setRound((prev) =>
      createRound(progress.questionHistory, progress.sessionCounter, prev.itemIds)
    );
    setIndex(0);
    setEvaluation(null);
    setInterimText('');
    setTypedText('');
    setScoredCurrent(false);
    setCombo(0);
    setBestCombo(1);
    setSessionXp(0);
    setCorrectCount(0);
    setMistakeCount(0);
    setSummary(null);
  };

  if (summary) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-6">
        <SessionSummary result={summary} onReplay={resetSession} />
      </main>
    );
  }

  if (!current) return null;

  const isReinforcement = reinforcedIds.has(current.id);

  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <SessionHeader
        title="Mikrofon Sende"
        subtitle={`${isAdaptive ? `🎯 Kişisel Seviye: ${activeLevel}` : `Seviye ${activeLevel}`} · ${THEME_LABELS[current.theme]} · ${current.contextLabel}`}
        current={index + (evaluation ? 1 : 0)}
        total={questions.length}
        combo={combo}
        sessionXp={sessionXp}
      />

      <section
        key={current.id}
        className={`arcade-card animate-card-in rounded-3xl p-5 sm:p-7 ${
          evaluation && !evaluation.passed ? 'animate-shake' : ''
        }`}
      >
        {isReinforcement && (
          <div className="mb-3 flex justify-end">
            <span className="rounded-lg bg-[#F5B700]/20 px-2.5 py-1 text-[11px] font-extrabold text-[#B45309] dark:text-[#F5B700]">
              🔁 Pekiştirme Sorusu
            </span>
          </div>
        )}

        {/* Target Spanish Card */}
        <div className="rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] p-5 text-center">
          <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
            <button
              id="speak-listen-normal-btn"
              type="button"
              onClick={() => speakSpanish(current.es, { rate: 1.0 })}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#14A3A8] px-3.5 py-2 text-xs font-extrabold text-white transition hover:brightness-105 active:scale-95"
            >
              <Volume2 className="h-4 w-4" />
              <span>Önce Dinle (1.0x)</span>
            </button>
            <button
              id="speak-listen-slow-btn"
              type="button"
              onClick={() => speakSpanish(current.es, { rate: 0.7 })}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5B700] px-3.5 py-2 text-xs font-extrabold text-[#251A14] transition hover:brightness-105 active:scale-95"
            >
              <Turtle className="h-4 w-4" />
              <span>Yavaş Dinle (0.7x)</span>
            </button>
          </div>

          {evaluation ? (
            <div className="my-2 flex flex-wrap items-center justify-center gap-2">
              {evaluation.words.map((w, idx) => (
                <span
                  key={`${w.target}-${idx}`}
                  className={`font-display rounded-xl border-2 px-2.5 py-1 text-xl font-bold sm:text-2xl ${
                    w.matched
                      ? 'border-[#22A06B] bg-[#22A06B]/15 text-[#177A50] dark:text-[#4ADE80]'
                      : 'border-[#DC3B4B] bg-[#DC3B4B]/15 text-[#B91C1C] dark:text-[#FCA5A5]'
                  }`}
                >
                  {w.target}
                </span>
              ))}
            </div>
          ) : (
            <p className="font-display my-2 text-2xl font-bold leading-snug text-[var(--ink-primary)] sm:text-3xl">
              “{current.es}”
            </p>
          )}

          <p className="mt-2 text-sm font-bold text-[var(--ink-secondary)]">
            🇹🇷 {current.tr}
          </p>
          <p className="mt-2.5 inline-block rounded-xl bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
            💡 İpucu: {current.pronunciationTip}
          </p>
        </div>

        {/* Helpful Iframe Notice / STT Error Banner */}
        {sttError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-2xl border-2 border-[#E08E00]/50 bg-[#F5B700]/12 p-3.5 text-xs font-semibold leading-relaxed text-[var(--ink-primary)]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
            <span>{sttError}</span>
          </div>
        )}

        {/* Microphone Action Area */}
        {!useTypedFallback ? (
          <div className="mt-6 flex flex-col items-center">
            <div className="relative">
              {isListening && (
                <>
                  <span className="animate-pulse-ring pointer-events-none absolute inset-0 rounded-full bg-[#E85D3F]/40" />
                  <span
                    className="animate-pulse-ring pointer-events-none absolute inset-0 rounded-full bg-[#F5B700]/35"
                    style={{ animationDelay: '0.45s' }}
                  />
                </>
              )}
              <button
                id="speak-mic-btn"
                type="button"
                onClick={handleToggleMic}
                style={{ ['--btn-shadow' as string]: isListening ? '#A92432' : '#AD6B00' }}
                className={`arcade-btn relative flex h-24 w-24 items-center justify-center rounded-full text-white transition ${
                  isListening ? 'bg-[#DC3B4B]' : 'bg-[#E08E00]'
                }`}
                aria-label={isListening ? 'Dinlemeyi durdur' : 'Mikrofona konuş'}
              >
                {isListening ? <MicOff className="h-10 w-10" /> : <Mic className="h-10 w-10" />}
              </button>
            </div>

            <p className="mt-3 text-center text-sm font-extrabold text-[var(--ink-primary)]">
              {isListening
                ? 'Dinliyorum... Duraksasan bile kesilmez; bitirdiğinde kırmızı tuşa bas!'
                : 'Mikrofona bas ve cümleyi seslendir'}
            </p>

            {isListening && (
              <button
                id="speak-restart-mic-btn"
                type="button"
                onClick={handleRestartMic}
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] px-3.5 py-1.5 text-xs font-extrabold text-[var(--ink-primary)] transition hover:border-[#E85D3F]"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#E85D3F]" />
                <span>Beğenmedim, Baştan Söyle</span>
              </button>
            )}

            {inIframe && !sttError && (
              <p className="mt-1 text-center text-[11px] font-semibold text-[var(--ink-secondary)]">
                Not: Önizleme penceresi mikrofonu kısıtlarsa hemen aşağıdaki sesli öz-değerlendirme
                veya yazılı pratik açılır.
              </p>
            )}

            {interimText && (
              <p className="mt-2 rounded-xl bg-[var(--bg-subtle)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
                Algılanan: <strong className="text-[var(--ink-primary)]">“{interimText}”</strong>
              </p>
            )}
          </div>
        ) : (
          /* Clean Fallback: Voice Self-Assessment + Typed Practice */
          <div className="mt-5 space-y-4">
            {/* Voice Self-Assessment Box */}
            {!evaluation && (
              <div className="rounded-2xl border-2 border-[#22A06B]/40 bg-[#22A06B]/8 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold uppercase tracking-wide text-[#177A50] dark:text-[#4ADE80]">
                    🗣️ Sesli Söyle & Kendini Değerlendir
                  </p>
                  {sttSupported && (
                    <button
                      type="button"
                      onClick={() => {
                        setUseTypedFallback(false);
                        setSttError(null);
                      }}
                      className="text-xs font-bold text-[#14A3A8] underline"
                    >
                      Mikrofonu Tekrar Dene
                    </button>
                  )}
                </div>
                <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                  Yukarıdan <strong>Önce Dinle</strong>’ye bas, İspanyolca cümleyi yüksek sesle
                  tekrar et ve telaffuzunu işaretle:
                </p>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <button
                    id="speak-self-good-btn"
                    type="button"
                    onClick={() => applyEvaluation('Sesli tekrar (Akıcı)', 95)}
                    style={{ ['--btn-shadow' as string]: '#16754D' }}
                    className="arcade-btn flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#22A06B] px-4 py-2.5 text-xs font-extrabold text-white"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Akıcı & Net Söyledim (%95)</span>
                  </button>
                  <button
                    id="speak-self-practice-btn"
                    type="button"
                    onClick={() => applyEvaluation('Sesli tekrar (Tekrar gerekli)', 60)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-[var(--border-warm)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-extrabold text-[var(--ink-primary)] hover:border-[#E08E00]"
                  >
                    <span>Biraz Zorlandım (Hata Defterine Ekle)</span>
                  </button>
                </div>
              </div>
            )}

            {/* Typed Recall Practice */}
            <form onSubmit={handleTypedSubmit} className="space-y-3">
              <label
                htmlFor="speak-fallback-input"
                className="block text-xs font-extrabold uppercase tracking-wide text-[#E08E00]"
              >
                ⌨️ Veya Yazılı Pratik ile Kelime Eşleştir
              </label>

              <input
                ref={fallbackInputRef}
                id="speak-fallback-input"
                type="text"
                value={typedText}
                onChange={(e) => setTypedText(e.target.value)}
                placeholder="İspanyolca ifadeyi buraya yaz..."
                className="w-full rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-surface)] px-4 py-3 text-base font-bold text-[var(--ink-primary)] outline-none transition focus:border-[#E08E00]"
              />

              <div className="flex flex-wrap gap-1.5">
                {SPANISH_SPECIAL_CHARS.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => insertSpecialChar(ch)}
                    className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] px-3 py-1.5 text-sm font-extrabold text-[var(--ink-primary)] hover:border-[#E08E00]"
                  >
                    {ch}
                  </button>
                ))}
              </div>

              <button
                id="speak-fallback-submit-btn"
                type="submit"
                style={{ ['--btn-shadow' as string]: '#AD6B00' }}
                className="arcade-btn w-full rounded-2xl bg-[#E08E00] px-5 py-3 text-sm font-extrabold text-white"
              >
                Telaffuz / Eşleşme Skorunu Hesapla
              </button>
            </form>
          </div>
        )}

        {/* Score Result Panel */}
        {evaluation && (
          <div
            id="speak-score-panel"
            className={`animate-pop-in mt-5 rounded-2xl border-2 p-4 ${
              evaluation.passed
                ? 'border-[#22A06B]/50 bg-[#22A06B]/10'
                : 'border-[#DC3B4B]/50 bg-[#DC3B4B]/10'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--ink-secondary)]">
                  Telaffuz Skoru
                </p>
                <p
                  className={`font-display text-3xl font-bold ${
                    evaluation.passed
                      ? 'text-[#177A50] dark:text-[#4ADE80]'
                      : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                  }`}
                >
                  %{evaluation.score}
                </p>
              </div>
              <div className="flex-1">
                <div className="h-3.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      evaluation.passed ? 'bg-[#22A06B]' : 'bg-[#DC3B4B]'
                    }`}
                    style={{ width: `${Math.max(8, evaluation.score)}%` }}
                  />
                </div>
                <p className="mt-1.5 text-xs font-bold text-[var(--ink-primary)]">
                  {evaluation.score >= 90
                    ? '🔥 ¡Increíble! Anadil gibi söyledin!'
                    : evaluation.passed
                      ? '👏 ¡Muy bien! Yeşil kelimeler kusursuz.'
                      : '🎯 Kırmızı kelimelere odaklanıp tekrar dene!'}
                </p>
              </div>
            </div>

            <p className="mt-2.5 text-xs text-[var(--ink-secondary)]">
              Değerlendirme: <strong>“{evaluation.transcript}”</strong>
            </p>

            <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => {
                  setEvaluation(null);
                  setInterimText('');
                  setTypedText('');
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-extrabold text-[var(--ink-primary)] hover:border-[#E08E00]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Tekrar Dene</span>
              </button>

              <button
                id="speak-next-btn"
                type="button"
                onClick={advanceQuestion}
                style={{ ['--btn-shadow' as string]: '#B83C22' }}
                className="arcade-btn flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#E85D3F] px-4 py-2.5 text-sm font-extrabold text-white"
              >
                <span>
                  {index + 1 < questions.length ? 'Sonraki İfade' : 'Sonuçları Gör'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Secondary fallback controls */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-warm)] pt-4">
          {!useTypedFallback ? (
            <button
              id="speak-switch-typed-btn"
              type="button"
              onClick={() => {
                recognitionRef.current?.abort();
                setIsListening(false);
                setUseTypedFallback(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-[var(--ink-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
            >
              <Keyboard className="h-4 w-4" />
              <span>Mikrofonum Yok / Alternatif Pratik</span>
            </button>
          ) : (
            <span className="text-xs font-semibold text-[var(--ink-secondary)]">
              Sesli öz-değerlendirme & yazılı pratik aktif
            </span>
          )}

          <button
            id="speak-skip-btn"
            type="button"
            onClick={advanceQuestion}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-[var(--ink-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
          >
            <SkipForward className="h-4 w-4" />
            <span>Bu Soruyu Atla</span>
          </button>
        </div>
      </section>
    </main>
  );
}
