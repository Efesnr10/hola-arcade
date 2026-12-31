import {
  ArrowRight,
  CheckCircle2,
  Headphones,
  Turtle,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useGame } from '../../context/GameContext';
import { LISTENING_DATA, THEME_LABELS } from '../../data';
import type { SessionResult } from '../../types/game';
import { selectBalancedBySubtype } from '../../utils/selectors';
import { soundEngine } from '../../utils/sound';
import {
  isTtsSupported,
  speakSpanish,
  stopSpeaking,
  type TtsEngineMode,
} from '../../utils/speech';
import { shuffleArray } from '../../utils/textCompare';
import { SessionHeader } from '../common/SessionHeader';
import { SessionSummary } from '../common/SessionSummary';

const QUESTIONS_PER_SESSION = 12;

export function AudioDetectiveGame() {
  const {
    progress,
    levelMode,
    getLevelForMode,
    selectedTheme,
    setTtsEngine,
    recordQuestionAttempt,
    recordPresentedQuestions,
    awardXp,
    loseHeart,
    recordCombo,
    recordMistake,
    completeSession,
    triggerConfetti,
  } = useGame();

  const activeLevel = getLevelForMode('audio_detective');
  const isAdaptive = levelMode === 'adaptive' && progress.skillProfile !== null;

  const createRound = (
    hist: typeof progress.questionHistory,
    sessionCounter: number,
    excludeIds: readonly string[]
  ) => {
    const picked = selectBalancedBySubtype(
      LISTENING_DATA,
      activeLevel,
      selectedTheme,
      QUESTIONS_PER_SESSION,
      'translate',
      'fill_blank',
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
      questions: picked.map((item) => ({
        ...item,
        shuffledOptions: shuffleArray(item.options),
      })),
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

  const [index, setIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeRate, setActiveRate] = useState<1 | 0.7>(1);
  const [activeEngineLabel, setActiveEngineLabel] = useState<'hd' | 'browser' | null>(null);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(1);
  const [sessionXp, setSessionXp] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [mistakeCount, setMistakeCount] = useState(0);
  const [summary, setSummary] = useState<SessionResult | null>(null);

  const current = questions[index];
  const ttsAvailable = isTtsSupported();
  const currentEnginePref = progress.settings.ttsEngine ?? 'auto';

  const playAudio = (rate: 1 | 0.7, engineOverride?: TtsEngineMode) => {
    if (!current) return;
    setActiveRate(rate);
    setAutoplayBlocked(false);
    speakSpanish(current.audioText, {
      rate,
      engine: engineOverride ?? currentEnginePref,
      onStart: (usedEngine) => {
        setIsSpeaking(true);
        setActiveEngineLabel(usedEngine);
      },
      onEnd: () => setIsSpeaking(false),
      onAutoplayBlocked: () => {
        setIsSpeaking(false);
        setAutoplayBlocked(true);
      },
      onError: () => setIsSpeaking(false),
    });
  };

  // Auto-play audio cleanly when moving to a new question
  useEffect(() => {
    if (!current || summary) return;
    const timer = window.setTimeout(() => {
      speakSpanish(current.audioText, {
        rate: 1.0,
        engine: currentEnginePref,
        onStart: (usedEngine) => {
          setIsSpeaking(true);
          setActiveEngineLabel(usedEngine);
          setAutoplayBlocked(false);
        },
        onEnd: () => setIsSpeaking(false),
        onAutoplayBlocked: () => {
          setIsSpeaking(false);
          setAutoplayBlocked(true);
        },
        onError: () => setIsSpeaking(false),
      });
    }, 180);
    return () => {
      window.clearTimeout(timer);
      stopSpeaking();
    };
  }, [current, summary, currentEnginePref]);

  const handleChoose = (option: string) => {
    if (!current || selectedOption !== null) return;
    setSelectedOption(option);

    const isCorrect = option === current.correctAnswer;
    recordQuestionAttempt(current.id, isCorrect);
    if (isCorrect) {
      const nextCombo = combo + 1;
      const xpGain = 15 + Math.min(nextCombo, 4) * 3;
      if (nextCombo >= 2) {
        soundEngine.playCombo(nextCombo);
      } else {
        soundEngine.playCorrect();
      }
      if (nextCombo >= 3) triggerConfetti();

      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      setSessionXp((x) => x + xpGain);
      setCorrectCount((c) => c + 1);
      awardXp(xpGain, 'audio_detective', true);
      recordCombo(nextCombo);
    } else {
      soundEngine.playWrong();
      setCombo(0);
      setMistakeCount((m) => m + 1);
      loseHeart();
      recordMistake({
        id: `listen-${current.id}`,
        mode: 'audio_detective',
        level: current.level,
        theme: current.theme,
        prompt:
          current.type === 'fill_blank' && current.promptWithBlank
            ? `Eksik kelimeyi bul: ${current.promptWithBlank}`
            : `Dinlediğin cümlenin anlamı: "${current.audioText}"`,
        expectedAnswer: current.correctAnswer,
        audioText: current.audioText,
        explanation: `${current.translationTr} — ${current.tipTr}`,
        sourceItemId: current.id,
      });
    }
  };

  const handleNext = () => {
    stopSpeaking();
    setAutoplayBlocked(false);
    if (index + 1 < questions.length) {
      setIndex((i) => i + 1);
      setSelectedOption(null);
    } else {
      const bonus = correctCount === questions.length ? 25 : 0;
      completeSession('audio_detective', {
        score: sessionXp + bonus,
        bonusXp: bonus,
      });
      setSummary({
        mode: 'audio_detective',
        modeTitleTr: 'Kulak Kesil',
        earnedXp: sessionXp + bonus,
        correctCount,
        totalCount: questions.length,
        bestCombo,
        newMistakesCount: mistakeCount,
        bonusLabel: bonus > 0 ? 'Kusursuz Kulak Bonusu: +25 XP!' : undefined,
      });
    }
  };

  const resetSession = () => {
    setRound((prev) =>
      createRound(progress.questionHistory, progress.sessionCounter, prev.itemIds)
    );
    setIndex(0);
    setSelectedOption(null);
    setAutoplayBlocked(false);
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

  const answered = selectedOption !== null;
  const isCorrect = selectedOption === current.correctAnswer;

  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <SessionHeader
        title="Kulak Kesil"
        subtitle={`${isAdaptive ? `🎯 Kişisel Seviye: ${activeLevel}` : `Seviye ${activeLevel}`} · ${THEME_LABELS[current.theme]} · ${
          current.type === 'translate' ? 'Anlamı Yakala' : 'Eksik Kelimeyi Bul'
        }`}
        current={index + (answered ? 1 : 0)}
        total={questions.length}
        combo={combo}
        sessionXp={sessionXp}
      />

      <section
        key={current.id}
        className={`arcade-card animate-card-in rounded-3xl p-5 sm:p-7 ${
          answered && !isCorrect ? 'animate-shake' : ''
        }`}
      >
        {/* Question Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#14A3A8]/15 px-3 py-1 text-xs font-extrabold text-[#0D7B7F] dark:text-[#4FD1C5]">
              <Headphones className="h-3.5 w-3.5" />
              {current.contextLabel ?? 'İspanyolca Ses Kaydı'}
            </span>
            {reinforcedIds.has(current.id) && (
              <span className="rounded-lg bg-[#F5B700]/20 px-2 py-0.5 text-[11px] font-extrabold text-[#B45309] dark:text-[#F5B700]">
                🔁 Pekiştirme
              </span>
            )}
          </div>
          <span className="rounded-xl bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-bold text-[var(--ink-secondary)]">
            {current.type === 'translate'
              ? 'Duyduğun cümlenin Türkçesini seç'
              : 'Duyduğun eksik İspanyolca kelimeyi seç'}
          </span>
        </div>

        {/* Audio Player Stage */}
        <div className="mt-5 flex flex-col items-center rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] px-4 py-6 text-center">
          {/* Animated Waveform */}
          <div className="mb-4 flex h-12 items-center justify-center gap-1.5" aria-hidden="true">
            {[0.45, 0.85, 1, 0.65, 0.95, 0.55, 0.9, 0.7, 0.5].map((h, idx) => (
              <span
                key={idx}
                className={`w-1.5 rounded-full bg-[#14A3A8] transition-all ${
                  isSpeaking ? 'animate-wave-bar' : 'opacity-45'
                }`}
                style={{
                  height: `${Math.round(h * 38)}px`,
                  animationDelay: `${idx * 90}ms`,
                }}
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              id="audio-play-normal-btn"
              type="button"
              onClick={() => playAudio(1)}
              style={{ ['--btn-shadow' as string]: '#0C7579' }}
              className="arcade-btn flex items-center gap-2 rounded-2xl bg-[#14A3A8] px-5 py-3 text-sm font-extrabold text-white"
            >
              <Volume2 className="h-5 w-5" />
              <span>Tekrar Dinle (1.0x)</span>
            </button>

            <button
              id="audio-play-slow-btn"
              type="button"
              onClick={() => playAudio(0.7)}
              style={{ ['--btn-shadow' as string]: '#C48E00' }}
              className="arcade-btn flex items-center gap-2 rounded-2xl bg-[#F5B700] px-4 py-3 text-sm font-extrabold text-[#251A14]"
            >
              <Turtle className="h-5 w-5" />
              <span>Yavaş Dinle (0.7x)</span>
            </button>
          </div>

          {autoplayBlocked && (
            <p className="mt-3 rounded-xl bg-[#E85D3F]/12 px-3 py-1.5 text-xs font-extrabold text-[#C44226] dark:text-[#FCA5A5]">
              🔊 Tarayıcı otomatik sesi bekletti — dinlemek için “Tekrar Dinle (1.0x)” butonuna tıkla!
            </p>
          )}

          {!ttsAvailable && (
            <p className="mt-3 text-xs font-bold text-[#DC3B4B]">
              Tarayıcında ses oynatıcı desteklenmiyor; cümle metni: “{current.audioText}”
            </p>
          )}

          {isSpeaking && (
            <p className="mt-2.5 text-xs font-bold text-[#14A3A8]">
              {activeRate === 0.7
                ? '🐢 Yavaş hızda okunuyor (es-ES)...'
                : '🔊 Normal hızda okunuyor (es-ES)...'}{' '}
              {activeEngineLabel === 'hd' ? '(Yerleşik HD Ses)' : '(Tarayıcı Sesi)'}
            </p>
          )}

          {/* Voice Engine Switcher */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-bold text-[var(--ink-secondary)]">
            <span>Ses Motoru:</span>
            {(
              [
                { id: 'auto', label: 'Otomatik (HD)' },
                { id: 'hd', label: 'Yerleşik es-ES' },
                { id: 'browser', label: 'Tarayıcı TTS' },
              ] as const
            ).map((eng) => (
              <button
                key={eng.id}
                id={`tts-engine-${eng.id}`}
                type="button"
                onClick={() => {
                  setTtsEngine(eng.id);
                  playAudio(1, eng.id);
                }}
                className={`rounded-lg px-2 py-0.5 transition ${
                  currentEnginePref === eng.id
                    ? 'bg-[#14A3A8] text-white'
                    : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {eng.label}
              </button>
            ))}
          </div>
        </div>

        {/* Fill-in-the-blank prompt */}
        {current.type === 'fill_blank' && current.promptWithBlank && (
          <div className="mt-5 rounded-2xl border-2 border-dashed border-[#14A3A8]/50 bg-[#14A3A8]/6 px-5 py-4 text-center">
            <p className="font-display text-lg font-bold leading-relaxed text-[var(--ink-primary)] sm:text-xl">
              {current.promptWithBlank.split('___').map((part, i, arr) => (
                <span key={i}>
                  {part}
                  {i < arr.length - 1 && (
                    <span
                      className={`mx-1.5 inline-block min-w-[90px] rounded-xl border-b-2 px-3 py-0.5 ${
                        answered
                          ? isCorrect
                            ? 'border-[#22A06B] bg-[#22A06B]/15 text-[#177A50] dark:text-[#4ADE80]'
                            : 'border-[#DC3B4B] bg-[#DC3B4B]/15 text-[#DC3B4B]'
                          : 'border-[#14A3A8] bg-[var(--bg-surface)] text-[#14A3A8]'
                      }`}
                    >
                      {answered ? current.correctAnswer : '_____'}
                    </span>
                  )}
                </span>
              ))}
            </p>
          </div>
        )}

        {/* Options */}
        <div
          className={`mt-5 grid gap-3 ${
            current.type === 'fill_blank' ? 'grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {current.shuffledOptions.map((option, optIdx) => {
            const isChosen = selectedOption === option;
            const isRightChoice = option === current.correctAnswer;

            let cardStyle =
              'border-[var(--border-warm)] bg-[var(--bg-surface)] hover:border-[#14A3A8]';
            if (answered) {
              if (isRightChoice) {
                cardStyle =
                  'border-[#22A06B] bg-[#22A06B]/14 text-[#14532D] dark:text-[#DCFCE7]';
              } else if (isChosen) {
                cardStyle =
                  'border-[#DC3B4B] bg-[#DC3B4B]/14 text-[#7F1D1D] dark:text-[#FECACA]';
              } else {
                cardStyle = 'border-[var(--border-warm)] bg-[var(--bg-subtle)] opacity-55';
              }
            }

            return (
              <button
                key={option}
                id={`audio-option-${optIdx}`}
                type="button"
                disabled={answered}
                onClick={() => handleChoose(option)}
                className={`flex items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3.5 text-left text-sm font-bold transition sm:text-base ${cardStyle}`}
              >
                <span className="flex items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-xs font-extrabold text-[var(--ink-secondary)]">
                    {String.fromCharCode(65 + optIdx)}
                  </span>
                  <span>{option}</span>
                </span>
                {answered && isRightChoice && (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#22A06B]" />
                )}
                {answered && isChosen && !isRightChoice && (
                  <XCircle className="h-5 w-5 shrink-0 text-[#DC3B4B]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Post-Answer Feedback & Transcript Reveal */}
        {answered && (
          <div
            className={`animate-pop-in mt-5 rounded-2xl border-2 p-4 ${
              isCorrect
                ? 'border-[#22A06B]/50 bg-[#22A06B]/10'
                : 'border-[#DC3B4B]/50 bg-[#DC3B4B]/10'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p
                className={`font-display text-base font-bold ${
                  isCorrect
                    ? 'text-[#177A50] dark:text-[#4ADE80]'
                    : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                }`}
              >
                {isCorrect ? '🎯 ¡Exacto! Harika yakaladın!' : '🎧 Kaçırdın ama şimdi net duyacaksın!'}
              </p>
              <button
                type="button"
                onClick={() => playAudio(1)}
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-bold text-[#14A3A8]"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Dinle
              </button>
            </div>

            <p className="mt-2 text-sm font-extrabold text-[var(--ink-primary)]">
              🇪🇸 {current.audioText}
            </p>
            <p className="mt-0.5 text-sm font-semibold text-[var(--ink-secondary)]">
              🇹🇷 {current.translationTr}
            </p>
            <p className="mt-2 text-xs font-medium text-[var(--ink-secondary)]">
              💡 {current.tipTr}
            </p>

            <button
              id="audio-next-btn"
              type="button"
              onClick={handleNext}
              style={{ ['--btn-shadow' as string]: '#B83C22' }}
              className="arcade-btn mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#E85D3F] px-5 py-3 text-sm font-extrabold text-white"
            >
              <span>
                {index + 1 < questions.length ? 'Sonraki Soru' : 'Sonuçları Gör'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
