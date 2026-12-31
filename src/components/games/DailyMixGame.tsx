import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Keyboard,
  Lightbulb,
  Mic,
  MicOff,
  RotateCcw,
  SkipForward,
  Sparkles,
  Turtle,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useGame } from '../../context/GameContext';
import { SPANISH_SPECIAL_CHARS } from '../../data/meta';
import type {
  PronunciationEvaluation,
  SessionResult,
  WritingEvaluation,
} from '../../types/game';
import { buildDailyMixQuestions, type DailyMixQuestion } from '../../utils/selectors';
import { soundEngine } from '../../utils/sound';
import {
  isSttSupported,
  speakSpanish,
  startSpanishRecognition,
  stopSpeaking,
  type SttController,
} from '../../utils/speech';
import {
  evaluatePronunciation,
  evaluateWriting,
  normalizeStrictAccents,
  shuffleArray,
} from '../../utils/textCompare';
import { SessionHeader } from '../common/SessionHeader';
import { SessionSummary } from '../common/SessionSummary';

interface TokenChip {
  uid: string;
  word: string;
}

const KIND_BADGES: Record<
  DailyMixQuestion['kind'],
  { label: string; emoji: string; colorClass: string }
> = {
  vocab_quick: {
    label: 'Kelime Hız Turu',
    emoji: '⚡',
    colorClass: 'bg-[#E85D3F]/15 text-[#C44226] dark:text-[#FCA5A5]',
  },
  listening: {
    label: 'Kulak Kesil',
    emoji: '🎧',
    colorClass: 'bg-[#14A3A8]/15 text-[#0D7B7F] dark:text-[#5EEAD4]',
  },
  speaking: {
    label: 'Mikrofon Sende',
    emoji: '🎙️',
    colorClass: 'bg-[#E08E00]/15 text-[#B45309] dark:text-[#FDE68A]',
  },
  grammar: {
    label: 'Gramer Lab',
    emoji: '🧩',
    colorClass: 'bg-[#22A06B]/15 text-[#177A50] dark:text-[#4ADE80]',
  },
  writing: {
    label: 'Çeviri Sprinti',
    emoji: '✍️',
    colorClass: 'bg-[#D94862]/15 text-[#B8324B] dark:text-[#FDA4AF]',
  },
};

export function DailyMixGame() {
  const {
    progress,
    selectedLevel,
    levelMode,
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

  const isAdaptive = levelMode === 'adaptive' && progress.skillProfile !== null;

  const createRound = (
    hist: typeof progress.questionHistory,
    sessionCounter: number,
    excludeIds: readonly string[]
  ) => {
    const levelArg =
      isAdaptive && progress.skillProfile
        ? progress.skillProfile.levels
        : selectedLevel;
    const picked = buildDailyMixQuestions(levelArg, selectedTheme, {
      history: hist,
      sessionCounter,
      excludeIds,
    });
    return {
      roundId: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      itemIds: picked.map((q) => q.item.id),
      questions: picked,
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

  const questions = round.questions;

  const preparedMeta = useMemo(() => {
    return questions.map((q) => {
      if (q.kind === 'listening') {
        return { options: shuffleArray(q.item.options), tokens: [] as TokenChip[] };
      }
      if (q.kind === 'grammar') {
        const options = q.item.options ? shuffleArray(q.item.options) : [];
        const rawTokens = [
          ...(q.item.targetTokens ?? []),
          ...(q.item.distractorTokens ?? []),
        ];
        const tokens = shuffleArray(
          rawTokens.map((word, idx) => ({ uid: `${q.id}-t-${idx}`, word }))
        );
        return { options, tokens };
      }
      if (q.kind === 'vocab_quick') {
        return { options: q.options, tokens: [] as TokenChip[] };
      }
      return { options: [] as string[], tokens: [] as TokenChip[] };
    });
  }, [questions]);

  const sttSupported = useMemo(() => isSttSupported(), []);
  const recognitionRef = useRef<SttController | null>(null);
  const textInputRef = useRef<HTMLInputElement | null>(null);

  const [index, setIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [placedTokens, setPlacedTokens] = useState<TokenChip[]>([]);
  const [textValue, setTextValue] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [sttError, setSttError] = useState<string | null>(null);
  const [speakTypedMode, setSpeakTypedMode] = useState(!sttSupported);
  const [status, setStatus] = useState<'idle' | 'correct' | 'partial' | 'wrong'>('idle');
  const [writingEval, setWritingEval] = useState<WritingEvaluation | null>(null);
  const [speakingEval, setSpeakingEval] = useState<PronunciationEvaluation | null>(null);

  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(1);
  const [sessionXp, setSessionXp] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [mistakeCount, setMistakeCount] = useState(0);
  const [summary, setSummary] = useState<SessionResult | null>(null);

  const current = questions[index];
  const meta = preparedMeta[index];

  useEffect(() => {
    if (!current || summary) return;
    if (current.kind === 'listening') {
      const timer = window.setTimeout(() => {
        speakSpanish(current.item.audioText, { rate: 1.0 });
      }, 260);
      return () => {
        window.clearTimeout(timer);
        stopSpeaking();
      };
    }
    return () => {
      recognitionRef.current?.abort();
      stopSpeaking();
    };
  }, [current, summary]);

  const scoreSuccess = (
    mode:
      | 'match_rush'
      | 'audio_detective'
      | 'pronunciation_arena'
      | 'grammar_lab'
      | 'accent_master',
    partial = false
  ) => {
    if (current) {
      recordQuestionAttempt(current.item.id, true);
    }
    if (partial) {
      soundEngine.playPartial();
      setStatus('partial');
      setSessionXp((x) => x + 10);
      setCorrectCount((c) => c + 1);
      awardXp(10, mode, true);
      return;
    }

    const nextCombo = combo + 1;
    const xpGain = 16 + Math.min(nextCombo, 4) * 3;
    if (nextCombo >= 2) soundEngine.playCombo(nextCombo);
    else soundEngine.playCorrect();
    if (nextCombo >= 3) triggerConfetti();

    setStatus('correct');
    setCombo(nextCombo);
    setBestCombo((b) => Math.max(b, nextCombo));
    setSessionXp((x) => x + xpGain);
    setCorrectCount((c) => c + 1);
    awardXp(xpGain, mode, true);
    recordCombo(nextCombo);
  };

  const scoreFailure = () => {
    if (current) {
      recordQuestionAttempt(current.item.id, false);
    }
    soundEngine.playWrong();
    setStatus('wrong');
    setCombo(0);
    setMistakeCount((m) => m + 1);
    loseHeart();
  };

  const handleOptionSelect = (option: string) => {
    if (!current || status !== 'idle') return;
    setSelectedOpt(option);

    if (current.kind === 'vocab_quick') {
      if (option === current.item.tr) {
        scoreSuccess('match_rush');
      } else {
        scoreFailure();
        recordMistake({
          id: `match-${current.item.id}`,
          mode: 'match_rush',
          level: current.item.level,
          theme: current.item.theme,
          prompt: `"${current.item.es}" kelimesinin Türkçe anlamı nedir?`,
          expectedAnswer: `${current.item.tr} (${current.item.emoji})`,
          audioText: current.item.es,
          explanation: `Örnek: ${current.item.exampleEs} — ${current.item.exampleTr}`,
          sourceItemId: current.item.id,
        });
      }
    } else if (current.kind === 'listening') {
      if (option === current.item.correctAnswer) {
        scoreSuccess('audio_detective');
      } else {
        scoreFailure();
        recordMistake({
          id: `listen-${current.item.id}`,
          mode: 'audio_detective',
          level: current.item.level,
          theme: current.item.theme,
          prompt:
            current.item.type === 'fill_blank' && current.item.promptWithBlank
              ? `Eksik kelimeyi bul: ${current.item.promptWithBlank}`
              : `Dinlediğin cümlenin anlamı: "${current.item.audioText}"`,
          expectedAnswer: current.item.correctAnswer,
          audioText: current.item.audioText,
          explanation: `${current.item.translationTr} — ${current.item.tipTr}`,
          sourceItemId: current.item.id,
        });
      }
    } else if (current.kind === 'grammar' && current.item.type === 'rule_duel') {
      if (option === current.item.correctAnswer) {
        scoreSuccess('grammar_lab');
      } else {
        scoreFailure();
        recordMistake({
          id: `grammar-${current.item.id}`,
          mode: 'grammar_lab',
          level: current.item.level,
          theme: current.item.theme,
          prompt: `${current.item.categoryLabelTr}: ${current.item.sentenceWithBlank ?? current.item.promptTr}`,
          expectedAnswer: current.item.correctAnswer,
          audioText: current.item.fullSentenceEs,
          explanation: current.item.grammarTipTr,
          sourceItemId: current.item.id,
        });
      }
    }
  };

  const handleCheckGrammarBuilder = () => {
    if (!current || current.kind !== 'grammar' || status !== 'idle') return;
    const built = placedTokens.map((t) => t.word).join(' ');
    const isOk =
      normalizeStrictAccents(built) === normalizeStrictAccents(current.item.correctAnswer);
    if (isOk) {
      scoreSuccess('grammar_lab');
    } else {
      scoreFailure();
      recordMistake({
        id: `grammar-${current.item.id}`,
        mode: 'grammar_lab',
        level: current.item.level,
        theme: current.item.theme,
        prompt: current.item.promptTr,
        expectedAnswer: current.item.correctAnswer,
        audioText: current.item.fullSentenceEs,
        explanation: current.item.grammarTipTr,
        sourceItemId: current.item.id,
      });
    }
  };

  const handleWritingCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!current || current.kind !== 'writing' || status !== 'idle' || !textValue.trim()) {
      return;
    }
    const result = evaluateWriting(
      textValue,
      current.item.expectedEs,
      current.item.acceptedVariants
    );
    setWritingEval(result);

    if (result.verdict === 'exact') {
      scoreSuccess('accent_master');
    } else if (result.verdict === 'accent_warning') {
      scoreSuccess('accent_master', true);
    } else {
      scoreFailure();
      recordMistake({
        id: `write-${current.item.id}`,
        mode: 'accent_master',
        level: current.item.level,
        theme: current.item.theme,
        prompt:
          current.item.type === 'dialogue_blank' && current.item.sentenceWithBlank
            ? `${current.item.promptTr} (${current.item.sentenceWithBlank})`
            : `İspanyolca yaz: "${current.item.promptTr}"`,
        expectedAnswer: current.item.expectedEs,
        audioText: current.item.expectedEs,
        explanation: current.item.hintTr,
        sourceItemId: current.item.id,
      });
    }
  };

  const evaluateSpokenInput = (transcript: string) => {
    if (!current || current.kind !== 'speaking' || status !== 'idle') return;
    const res = evaluatePronunciation(current.item.es, transcript);
    setSpeakingEval(res);

    if (res.passed) {
      scoreSuccess('pronunciation_arena');
    } else {
      scoreFailure();
      recordMistake({
        id: `speak-${current.item.id}`,
        mode: 'pronunciation_arena',
        level: current.item.level,
        theme: current.item.theme,
        prompt: `Şu ifadeyi telaffuz et: "${current.item.tr}"`,
        expectedAnswer: current.item.es,
        audioText: current.item.es,
        explanation: current.item.pronunciationTip,
        sourceItemId: current.item.id,
      });
    }
  };

  const handleToggleMic = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    setSttError(null);
    const rec = startSpanishRecognition({
      onStart: () => setIsListening(true),
      onFinal: (finalText) => evaluateSpokenInput(finalText),
      onError: (msg, code) => {
        setSttError(msg);
        if (code === 'not-allowed' || code === 'audio-capture' || code === 'unsupported') {
          setSpeakTypedMode(true);
        }
      },
      onEnd: () => {
        setIsListening(false);
        recognitionRef.current = null;
      },
    });
    recognitionRef.current = rec;
  };

  const insertChar = (char: string) => {
    soundEngine.playClick();
    const input = textInputRef.current;
    if (!input) {
      setTextValue((prev) => prev + char);
      return;
    }
    const start = input.selectionStart ?? textValue.length;
    const end = input.selectionEnd ?? textValue.length;
    const next = textValue.slice(0, start) + char + textValue.slice(end);
    setTextValue(next);
    window.requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start + char.length, start + char.length);
    });
  };

  const handleNext = () => {
    recognitionRef.current?.abort();
    stopSpeaking();
    setIsListening(false);

    if (index + 1 < questions.length) {
      setIndex((i) => i + 1);
      setSelectedOpt(null);
      setPlacedTokens([]);
      setTextValue('');
      setStatus('idle');
      setWritingEval(null);
      setSpeakingEval(null);
      setSttError(null);
    } else {
      const dailyBonus = 50;
      completeSession('daily_mix', {
        score: sessionXp + dailyBonus,
        bonusXp: dailyBonus,
      });
      setSummary({
        mode: 'daily_mix',
        modeTitleTr: 'Karışık Günlük Görev',
        earnedXp: sessionXp + dailyBonus,
        correctCount,
        totalCount: questions.length,
        bestCombo,
        newMistakesCount: mistakeCount,
        bonusLabel: '🏆 Günlük Görev Tamamlama Bonusu: +50 XP!',
      });
    }
  };

  const resetSession = () => {
    setRound((prev) =>
      createRound(progress.questionHistory, progress.sessionCounter, prev.itemIds)
    );
    setIndex(0);
    setSelectedOpt(null);
    setPlacedTokens([]);
    setTextValue('');
    setStatus('idle');
    setWritingEval(null);
    setSpeakingEval(null);
    setSttError(null);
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

  if (!current || !meta) return null;

  const badge = KIND_BADGES[current.kind];
  const answered = status !== 'idle';
  const placedIds = new Set(placedTokens.map((t) => t.uid));

  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <SessionHeader
        title="Karışık Günlük Görev"
        subtitle={`${
          isAdaptive ? '🎯 Kişisel Sınav Seviyelerine Göre' : `Seviye ${selectedLevel}`
        } · 5 Beceriden 12 Soruluk Karma Parkur`}
        current={index + (answered ? 1 : 0)}
        total={questions.length}
        combo={combo}
        sessionXp={sessionXp}
        rightExtra={
          <span className="hidden items-center gap-1 rounded-xl bg-[#F5B700]/20 px-2.5 py-1.5 text-xs font-extrabold text-[#B45309] sm:inline-flex dark:text-[#F5B700]">
            <Sparkles className="h-3.5 w-3.5" />
            +50 XP Bonus
          </span>
        }
      />

      <section
        key={current.id}
        className={`arcade-card animate-card-in rounded-3xl p-5 sm:p-7 ${
          status === 'wrong' ? 'animate-shake' : ''
        }`}
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold ${badge.colorClass}`}
          >
            <span>{badge.emoji}</span>
            <span>{badge.label}</span>
          </span>
          <span className="text-xs font-bold text-[var(--ink-secondary)]">
            Soru {index + 1} / {questions.length}
          </span>
        </div>

        {/* 1. VOCAB QUICK */}
        {current.kind === 'vocab_quick' && (
          <div>
            <div className="rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] p-6 text-center">
              <span className="text-4xl">{current.item.emoji}</span>
              <h2 className="font-display mt-2 text-2xl font-bold text-[var(--ink-primary)] sm:text-3xl">
                {current.item.es}
              </h2>
              <button
                type="button"
                onClick={() => speakSpanish(current.item.es)}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#14A3A8] px-3.5 py-1.5 text-xs font-extrabold text-white"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Telaffuzu Dinle
              </button>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {meta.options.map((opt) => {
                const isRight = opt === current.item.tr;
                const isChosen = selectedOpt === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={answered}
                    onClick={() => handleOptionSelect(opt)}
                    className={`rounded-2xl border-2 px-4 py-3.5 text-left text-sm font-extrabold transition ${
                      answered
                        ? isRight
                          ? 'border-[#22A06B] bg-[#22A06B]/15 text-[#177A50] dark:text-[#4ADE80]'
                          : isChosen
                            ? 'border-[#DC3B4B] bg-[#DC3B4B]/15 text-[#DC3B4B]'
                            : 'border-[var(--border-warm)] bg-[var(--bg-subtle)] opacity-50'
                        : 'border-[var(--border-warm)] bg-[var(--bg-surface)] hover:border-[#E85D3F]'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 2. LISTENING */}
        {current.kind === 'listening' && (
          <div>
            <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] p-5">
              <button
                type="button"
                onClick={() => speakSpanish(current.item.audioText, { rate: 1.0 })}
                style={{ ['--btn-shadow' as string]: '#0C7579' }}
                className="arcade-btn inline-flex items-center gap-2 rounded-2xl bg-[#14A3A8] px-4 py-2.5 text-sm font-extrabold text-white"
              >
                <Volume2 className="h-4 w-4" />
                Tekrar Dinle (1.0x)
              </button>
              <button
                type="button"
                onClick={() => speakSpanish(current.item.audioText, { rate: 0.7 })}
                style={{ ['--btn-shadow' as string]: '#C48E00' }}
                className="arcade-btn inline-flex items-center gap-2 rounded-2xl bg-[#F5B700] px-4 py-2.5 text-sm font-extrabold text-[#251A14]"
              >
                <Turtle className="h-4 w-4" />
                Yavaş (0.7x)
              </button>
            </div>

            {current.item.type === 'fill_blank' && current.item.promptWithBlank && (
              <p className="font-display mt-4 text-center text-xl font-bold text-[var(--ink-primary)]">
                {current.item.promptWithBlank}
              </p>
            )}

            <div className="mt-4 grid grid-cols-1 gap-2.5">
              {meta.options.map((opt) => {
                const isRight = opt === current.item.correctAnswer;
                const isChosen = selectedOpt === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={answered}
                    onClick={() => handleOptionSelect(opt)}
                    className={`rounded-2xl border-2 px-4 py-3 text-left text-sm font-bold transition ${
                      answered
                        ? isRight
                          ? 'border-[#22A06B] bg-[#22A06B]/15 text-[#177A50] dark:text-[#4ADE80]'
                          : isChosen
                            ? 'border-[#DC3B4B] bg-[#DC3B4B]/15 text-[#DC3B4B]'
                            : 'border-[var(--border-warm)] bg-[var(--bg-subtle)] opacity-50'
                        : 'border-[var(--border-warm)] bg-[var(--bg-surface)] hover:border-[#14A3A8]'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. SPEAKING */}
        {current.kind === 'speaking' && (
          <div>
            <div className="rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] p-5 text-center">
              <div className="mb-2 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => speakSpanish(current.item.es, { rate: 1.0 })}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#14A3A8] px-3 py-1.5 text-xs font-extrabold text-white"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Dinle
                </button>
                <button
                  type="button"
                  onClick={() => speakSpanish(current.item.es, { rate: 0.7 })}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#F5B700] px-3 py-1.5 text-xs font-extrabold text-[#251A14]"
                >
                  <Turtle className="h-3.5 w-3.5" />
                  Yavaş
                </button>
              </div>
              {speakingEval ? (
                <div className="my-2 flex flex-wrap justify-center gap-1.5">
                  {speakingEval.words.map((w, i) => (
                    <span
                      key={`${w.target}-${i}`}
                      className={`font-display rounded-xl border-2 px-2.5 py-1 text-xl font-bold ${
                        w.matched
                          ? 'border-[#22A06B] bg-[#22A06B]/15 text-[#177A50] dark:text-[#4ADE80]'
                          : 'border-[#DC3B4B] bg-[#DC3B4B]/15 text-[#DC3B4B]'
                      }`}
                    >
                      {w.target}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="font-display text-2xl font-bold text-[var(--ink-primary)]">
                  “{current.item.es}”
                </p>
              )}
              <p className="mt-1 text-sm font-semibold text-[var(--ink-secondary)]">
                🇹🇷 {current.item.tr}
              </p>
            </div>

            {sttError && (
              <p className="mt-3 rounded-xl bg-[#F5B700]/15 px-3 py-2 text-xs font-bold text-[#B45309] dark:text-[#FDE68A]">
                ⚠️ {sttError}
              </p>
            )}

            {!answered && (
              <div className="mt-4">
                {!speakTypedMode ? (
                  <div className="flex flex-col items-center gap-3">
                    <button
                      type="button"
                      onClick={handleToggleMic}
                      style={{ ['--btn-shadow' as string]: isListening ? '#A92432' : '#AD6B00' }}
                      className={`arcade-btn flex h-20 w-20 items-center justify-center rounded-full text-white ${
                        isListening ? 'bg-[#DC3B4B]' : 'bg-[#E08E00]'
                      }`}
                    >
                      {isListening ? <MicOff className="h-8 w-8" /> : <Mic className="h-8 w-8" />}
                    </button>
                    <p className="text-xs font-bold text-[var(--ink-secondary)]">
                      {isListening ? 'Dinliyorum...' : 'Mikrofona bas ve ifadeyi söyle'}
                    </p>
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => setSpeakTypedMode(true)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[var(--ink-secondary)] underline"
                      >
                        <Keyboard className="h-3.5 w-3.5" />
                        Yazılı Pratik
                      </button>
                      <button
                        type="button"
                        onClick={handleNext}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[var(--ink-secondary)] underline"
                      >
                        <SkipForward className="h-3.5 w-3.5" />
                        Atla
                      </button>
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (textValue.trim()) evaluateSpokenInput(textValue.trim());
                    }}
                    className="space-y-2.5"
                  >
                    <input
                      ref={textInputRef}
                      type="text"
                      value={textValue}
                      onChange={(e) => setTextValue(e.target.value)}
                      placeholder="İspanyolca ifadeyi yaz..."
                      className="w-full rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-surface)] px-4 py-3 text-base font-bold text-[var(--ink-primary)] outline-none focus:border-[#E08E00]"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {SPANISH_SPECIAL_CHARS.map((ch) => (
                        <button
                          key={ch}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => insertChar(ch)}
                          className="rounded-lg border border-[var(--border-warm)] bg-[var(--bg-subtle)] px-2.5 py-1 text-sm font-bold"
                        >
                          {ch}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        style={{ ['--btn-shadow' as string]: '#AD6B00' }}
                        className="arcade-btn flex-1 rounded-2xl bg-[#E08E00] py-3 text-sm font-extrabold text-white"
                      >
                        Kontrol Et
                      </button>
                      <button
                        type="button"
                        onClick={handleNext}
                        className="rounded-2xl border-2 border-[var(--border-warm)] px-4 py-3 text-xs font-extrabold text-[var(--ink-secondary)]"
                      >
                        Atla
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        )}

        {/* 4. GRAMMAR */}
        {current.kind === 'grammar' && (
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
              {current.item.promptTr}
            </h2>

            {current.item.type === 'rule_duel' && current.item.sentenceWithBlank ? (
              <>
                <p className="font-display mt-3 rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] p-4 text-center text-xl font-bold">
                  {current.item.sentenceWithBlank}
                </p>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  {meta.options.map((opt) => {
                    const isRight = opt === current.item.correctAnswer;
                    const isChosen = selectedOpt === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={answered}
                        onClick={() => handleOptionSelect(opt)}
                        className={`rounded-2xl border-2 px-4 py-3.5 text-base font-extrabold transition ${
                          answered
                            ? isRight
                              ? 'border-[#22A06B] bg-[#22A06B]/15 text-[#177A50] dark:text-[#4ADE80]'
                              : isChosen
                                ? 'border-[#DC3B4B] bg-[#DC3B4B]/15 text-[#DC3B4B]'
                                : 'border-[var(--border-warm)] bg-[var(--bg-subtle)] opacity-50'
                            : 'border-[var(--border-warm)] bg-[var(--bg-surface)] hover:border-[#22A06B]'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="mt-3 space-y-3">
                <div className="min-h-[72px] rounded-2xl border-2 border-dashed border-[#22A06B]/50 bg-[var(--bg-subtle)] p-3">
                  {placedTokens.length === 0 ? (
                    <p className="py-2 text-center text-xs font-semibold text-[var(--ink-secondary)]">
                      Kelime bloklarına tıklayarak cümleyi kur...
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {placedTokens.map((chip) => (
                        <button
                          key={chip.uid}
                          type="button"
                          disabled={answered}
                          onClick={() =>
                            setPlacedTokens((p) => p.filter((c) => c.uid !== chip.uid))
                          }
                          className="rounded-xl border-2 border-[#14A3A8] bg-[var(--bg-surface)] px-3 py-1.5 text-sm font-extrabold"
                        >
                          {chip.word}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap justify-center gap-2">
                  {meta.tokens.map((chip) => {
                    const used = placedIds.has(chip.uid);
                    return (
                      <button
                        key={chip.uid}
                        type="button"
                        disabled={used || answered}
                        onClick={() => {
                          soundEngine.playClick();
                          setPlacedTokens((p) => [...p, chip]);
                        }}
                        className={`rounded-xl border-2 px-3 py-1.5 text-sm font-extrabold ${
                          used
                            ? 'border-transparent bg-[var(--bg-subtle)] text-transparent'
                            : 'border-[var(--border-warm)] bg-[var(--bg-surface)] hover:border-[#22A06B]'
                        }`}
                      >
                        {chip.word}
                      </button>
                    );
                  })}
                </div>

                {!answered && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPlacedTokens([])}
                      className="rounded-2xl border-2 border-[var(--border-warm)] px-3.5 py-2.5 text-xs font-extrabold"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={placedTokens.length === 0}
                      onClick={handleCheckGrammarBuilder}
                      style={{ ['--btn-shadow' as string]: '#16754D' }}
                      className="arcade-btn flex-1 rounded-2xl bg-[#22A06B] py-3 text-sm font-extrabold text-white disabled:opacity-50"
                    >
                      Cümleyi Kontrol Et
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 5. WRITING */}
        {current.kind === 'writing' && (
          <div>
            <div className="rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] p-4">
              {current.item.dialogueContextEs && (
                <p className="mb-1.5 text-xs font-bold text-[var(--ink-secondary)]">
                  {current.item.dialogueContextEs}
                </p>
              )}
              {current.item.sentenceWithBlank && (
                <p className="font-display mb-2 text-lg font-bold text-[var(--ink-primary)]">
                  {current.item.sentenceWithBlank}
                </p>
              )}
              <p className="font-display text-xl font-bold text-[var(--ink-primary)]">
                🇹🇷 {current.item.promptTr}
              </p>
            </div>

            <form onSubmit={handleWritingCheck} className="mt-4 space-y-3">
              <input
                ref={textInputRef}
                type="text"
                disabled={answered}
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                placeholder="İspanyolca cevabını yaz..."
                className="w-full rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-surface)] px-4 py-3 text-base font-bold text-[var(--ink-primary)] outline-none focus:border-[#D94862]"
              />
              <div className="grid grid-cols-8 gap-1.5">
                {SPANISH_SPECIAL_CHARS.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    disabled={answered}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => insertChar(ch)}
                    className="font-display h-10 rounded-xl border-2 border-[var(--border-warm)] bg-[var(--bg-surface)] text-base font-bold hover:border-[#D94862]"
                  >
                    {ch}
                  </button>
                ))}
              </div>
              {!answered && (
                <button
                  type="submit"
                  disabled={!textValue.trim()}
                  style={{ ['--btn-shadow' as string]: '#A62D43' }}
                  className="arcade-btn w-full rounded-2xl bg-[#D94862] py-3 text-sm font-extrabold text-white disabled:opacity-50"
                >
                  Cevabı Kontrol Et
                </button>
              )}
            </form>
          </div>
        )}

        {/* Unified Post-Answer Feedback */}
        {answered && (
          <div
            className={`animate-pop-in mt-5 rounded-2xl border-2 p-4 ${
              status === 'correct'
                ? 'border-[#22A06B]/55 bg-[#22A06B]/10'
                : status === 'partial'
                  ? 'border-[#E68A00]/65 bg-[#F5B700]/16'
                  : 'border-[#DC3B4B]/55 bg-[#DC3B4B]/10'
            }`}
          >
            <div className="flex items-center gap-2">
              {status === 'correct' && <CheckCircle2 className="h-5 w-5 text-[#22A06B]" />}
              {status === 'partial' && <AlertCircle className="h-5 w-5 text-[#D97706]" />}
              {status === 'wrong' && <XCircle className="h-5 w-5 text-[#DC3B4B]" />}
              <p className="font-display text-base font-bold text-[var(--ink-primary)]">
                {status === 'correct'
                  ? '¡Genial! Doğru cevap!'
                  : status === 'partial'
                    ? 'Çok yaklaştın, aksana dikkat! (+10 XP)'
                    : 'Tam olmadı — Hata Defterine kaydedildi.'}
              </p>
            </div>

            {current.kind === 'grammar' && (
              <p className="mt-2 flex items-start gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#E08E00]" />
                <span>
                  <strong>{current.item.fullSentenceEs}</strong> — {current.item.grammarTipTr}
                </span>
              </p>
            )}
            {current.kind === 'listening' && (
              <p className="mt-2 text-xs font-semibold text-[var(--ink-secondary)]">
                🇪🇸 {current.item.audioText} · 🇹🇷 {current.item.translationTr}
              </p>
            )}
            {current.kind === 'writing' && writingEval && (
              <p className="mt-2 text-xs font-bold text-[var(--ink-primary)]">
                Doğru yazılış: <span className="text-[#14A3A8]">{writingEval.matchedTarget}</span>
              </p>
            )}
            {current.kind === 'speaking' && speakingEval && (
              <p className="mt-2 text-xs font-bold text-[var(--ink-primary)]">
                Telaffuz Skoru: <strong>%{speakingEval.score}</strong>
              </p>
            )}

            <button
              id="daily-next-btn"
              type="button"
              onClick={handleNext}
              style={{ ['--btn-shadow' as string]: '#B83C22' }}
              className="arcade-btn mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#E85D3F] py-3 text-sm font-extrabold text-white"
            >
              <span>
                {index + 1 < questions.length ? 'Sonraki Soru' : 'Günlük Görevi Tamamla'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
