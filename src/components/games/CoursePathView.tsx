import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Crown,
  GraduationCap,
  Infinity as InfinityIcon,
  Lightbulb,
  Play,
  RotateCcw,
  Sparkles,
  Turtle,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useGame } from '../../context/GameContext';
import {
  buildEndlessMasteryLesson,
  COURSE_LESSONS,
  COURSE_UNITS,
  GRAMMAR_DATA,
  LISTENING_DATA,
  SPANISH_SPECIAL_CHARS,
  VOCAB_DATA,
  WRITING_DATA,
  type CourseLesson,
} from '../../data';
import type { Level, WritingEvaluation } from '../../types/game';
import { soundEngine } from '../../utils/sound';
import { speakSpanish, stopSpeaking } from '../../utils/speech';
import {
  evaluateWriting,
  normalizeStrictAccents,
  shuffleArray,
} from '../../utils/textCompare';
import { SessionHeader } from '../common/SessionHeader';

interface TokenChip {
  uid: string;
  word: string;
}

export function CoursePathView() {
  const {
    progress,
    awardXp,
    recordQuestionAttempt,
    markCourseLessonCompleted,
    setActiveView,
  } = useGame();

  const [activeLesson, setActiveLesson] = useState<CourseLesson | null>(null);
  const [lessonPhase, setLessonPhase] = useState<'teach' | 'practice' | 'complete'>('teach');
  const [endlessLevelPref, setEndlessLevelPref] = useState<Level | 'auto'>('auto');

  // Practice exercise state
  const [exIdx, setExIdx] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [placedTokens, setPlacedTokens] = useState<TokenChip[]>([]);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [writingEval, setWritingEval] = useState<WritingEvaluation | null>(null);
  const [status, setStatus] = useState<'idle' | 'correct' | 'accent_warning' | 'wrong'>('idle');
  const [sessionXp, setSessionXp] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [combo, setCombo] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);

  const completedSet = useMemo(
    () => new Set(progress.completedCourseLessons),
    [progress.completedCourseLessons]
  );

  const nextRecommendedLesson = useMemo(() => {
    return COURSE_LESSONS.find((l) => !completedSet.has(l.id)) ?? null;
  }, [completedSet]);

  // Pre-shuffle options & word tiles cleanly when a lesson opens
  const preparedExercises = useMemo(() => {
    if (!activeLesson) return [];
    return activeLesson.exercises.map((ex) => ({
      ex,
      shuffledOptions: ex.options ? shuffleArray(ex.options) : [],
      tokenPool: ex.targetTokens
        ? shuffleArray(
            [...ex.targetTokens, ...(ex.distractorTokens ?? [])].map((word, idx) => ({
              uid: `${ex.id}-t-${idx}`,
              word,
            }))
          )
        : [],
    }));
  }, [activeLesson]);

  const currentPrepared = preparedExercises[exIdx];
  const currentEx = currentPrepared?.ex;

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  // Auto-play listening exercise audio when entering a listen_pick question
  useEffect(() => {
    if (lessonPhase !== 'practice' || !currentEx) return;
    if (currentEx.type === 'listen_pick' && currentEx.audioEs) {
      const timer = window.setTimeout(() => {
        speakSpanish(currentEx.audioEs!, {
          rate: 1,
          engine: progress.settings.ttsEngine ?? 'auto',
        });
      }, 240);
      return () => window.clearTimeout(timer);
    }
  }, [lessonPhase, exIdx, currentEx, progress.settings.ttsEngine]);

  const openLesson = (lesson: CourseLesson) => {
    stopSpeaking();
    soundEngine.playClick();
    setActiveLesson(lesson);
    setLessonPhase('teach');
    setExIdx(0);
    setSelectedChoice(null);
    setPlacedTokens([]);
    setTypedAnswer('');
    setWritingEval(null);
    setStatus('idle');
    setSessionXp(0);
    setCorrectCount(0);
    setCombo(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startEndlessLesson = (tierNumber: number) => {
    const lesson = buildEndlessMasteryLesson(
      tierNumber,
      {
        vocab: VOCAB_DATA,
        listening: LISTENING_DATA,
        grammar: GRAMMAR_DATA,
        writing: WRITING_DATA,
      },
      progress.questionHistory,
      endlessLevelPref === 'auto' ? undefined : endlessLevelPref
    );
    openLesson(lesson);
  };

  const recordAnswerResult = (verdict: 'correct' | 'accent_warning' | 'wrong') => {
    setStatus(verdict);
    if (currentEx) {
      recordQuestionAttempt(currentEx.id, verdict !== 'wrong');
    }
    if (verdict === 'correct' || verdict === 'accent_warning') {
      const nextCombo = combo + 1;
      const gained = verdict === 'accent_warning' ? 10 : nextCombo >= 3 ? 18 : 14;
      setCombo(nextCombo);
      setCorrectCount((c) => c + 1);
      setSessionXp((x) => x + gained);
      awardXp(gained, undefined, true);
      soundEngine.playCorrect();
      if (currentEx?.audioEs) {
        speakSpanish(currentEx.audioEs, {
          rate: 1,
          engine: progress.settings.ttsEngine ?? 'auto',
        });
      }
    } else {
      setCombo(0);
      soundEngine.playWrong();
    }
  };

  const handleChoiceSelect = (option: string) => {
    if (!currentEx || status !== 'idle') return;
    setSelectedChoice(option);
    recordAnswerResult(option === currentEx.correctAnswer ? 'correct' : 'wrong');
  };

  const handleCheckSentence = () => {
    if (!currentEx || status !== 'idle' || placedTokens.length === 0) return;
    const built = placedTokens.map((t) => t.word).join(' ');
    const isMatch =
      normalizeStrictAccents(built) === normalizeStrictAccents(currentEx.correctAnswer);
    recordAnswerResult(isMatch ? 'correct' : 'wrong');
  };

  const handleCheckTyped = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentEx || status !== 'idle' || !typedAnswer.trim()) return;
    const evalRes = evaluateWriting(
      typedAnswer,
      currentEx.correctAnswer,
      currentEx.acceptedVariants
    );
    setWritingEval(evalRes);
    if (evalRes.verdict === 'exact') {
      recordAnswerResult('correct');
    } else if (evalRes.verdict === 'accent_warning') {
      recordAnswerResult('accent_warning');
    } else {
      recordAnswerResult('wrong');
    }
  };

  const insertSpecialChar = (ch: string) => {
    soundEngine.playClick();
    const input = inputRef.current;
    if (!input) {
      setTypedAnswer((prev) => prev + ch);
      return;
    }
    const start = input.selectionStart ?? typedAnswer.length;
    const end = input.selectionEnd ?? typedAnswer.length;
    const next = typedAnswer.slice(0, start) + ch + typedAnswer.slice(end);
    setTypedAnswer(next);
    window.requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start + ch.length, start + ch.length);
    });
  };

  const handleNextExercise = () => {
    stopSpeaking();
    soundEngine.playClick();
    if (!activeLesson) return;

    if (exIdx + 1 < preparedExercises.length) {
      setExIdx((i) => i + 1);
      setSelectedChoice(null);
      setPlacedTokens([]);
      setTypedAnswer('');
      setWritingEval(null);
      setStatus('idle');
    } else {
      const bonus = 40;
      markCourseLessonCompleted(activeLesson.id, bonus, Boolean(activeLesson.isEndless));
      setSessionXp((x) => x + bonus);
      setLessonPhase('complete');
    }
  };

  const handleAdvanceToNextLesson = () => {
    if (!activeLesson) return;
    if (activeLesson.isEndless) {
      startEndlessLesson(progress.endlessMasteryLevel + 1);
      return;
    }
    const currentIndex = COURSE_LESSONS.findIndex((l) => l.id === activeLesson.id);
    const nextStd = COURSE_LESSONS[currentIndex + 1];
    if (nextStd) {
      openLesson(nextStd);
    } else {
      startEndlessLesson(progress.endlessMasteryLevel + 1);
    }
  };

  // ==================== ACTIVE LESSON PLAYER ====================
  if (activeLesson) {
    // PHASE 1: TEACH (Grammar Guide + Audio Vocab Cards)
    if (lessonPhase === 'teach') {
      return (
        <main className="mx-auto max-w-3xl space-y-5 px-4 py-6">
          <SessionHeader
            title={`Ders ${activeLesson.order}: ${activeLesson.titleTr}`}
            subtitle={`📖 Öğrenme Kartı · Seviye ${activeLesson.level}`}
            current={0}
            total={activeLesson.exercises.length}
            sessionXp={0}
            onExit={() => {
              stopSpeaking();
              setActiveLesson(null);
            }}
          />

          <section className="arcade-card animate-card-in space-y-6 rounded-3xl p-5 sm:p-7">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#22A06B] text-3xl text-white shadow-[0_4px_0_0_#16754D]">
                {activeLesson.emoji}
              </div>
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#22A06B]">
                  1. Adım · Gramer & Kelime Rehberi
                </p>
                <h2 className="font-display mt-0.5 text-2xl font-bold text-[var(--ink-primary)]">
                  {activeLesson.guideTitleTr}
                </h2>
              </div>
            </div>

            {/* Clear Turkish Grammar Explanation */}
            <div className="rounded-2xl border-2 border-[#14A3A8]/35 bg-[#14A3A8]/8 p-4">
              <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#0D7B7F] dark:text-[#5EEAD4]">
                <Lightbulb className="h-4 w-4" />
                <span>Kuralı Hızlıca Kavra</span>
              </p>
              <p className="mt-2 text-sm leading-relaxed font-semibold text-[var(--ink-primary)]">
                {activeLesson.grammarNoteTr}
              </p>
            </div>

            {/* Compact Grammar Table */}
            {activeLesson.grammarTable && activeLesson.grammarTable.length > 0 && (
              <div className="overflow-hidden rounded-2xl border-2 border-[var(--border-warm)]">
                <div className="divide-y divide-[var(--border-warm)]">
                  {activeLesson.grammarTable.map((row, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 gap-1 bg-[var(--bg-subtle)] px-4 py-3 sm:grid-cols-12 sm:items-center sm:gap-3"
                    >
                      <span className="font-display text-sm font-bold text-[#E85D3F] sm:col-span-4">
                        {row.left}
                      </span>
                      <span className="text-xs font-semibold text-[var(--ink-secondary)] sm:col-span-4">
                        {row.right}
                      </span>
                      {row.example && (
                        <button
                          type="button"
                          onClick={() =>
                            speakSpanish(row.example!, {
                              rate: 1,
                              engine: progress.settings.ttsEngine ?? 'auto',
                            })
                          }
                          className="inline-flex items-center gap-1.5 text-left text-xs font-extrabold text-[#14A3A8] hover:underline sm:col-span-4 sm:justify-end"
                        >
                          <Volume2 className="h-3.5 w-3.5 shrink-0" />
                          <span>{row.example}</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tappable Audio Vocab Cards */}
            <div>
              <p className="mb-3 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[var(--ink-secondary)]">
                <BookOpen className="h-4 w-4 text-[#E85D3F]" />
                <span>Bu Dersin Anahtar Kelimeleri (Dinlemek İçin Dokun)</span>
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {activeLesson.keyVocab.map((kv) => (
                  <button
                    key={kv.es}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      speakSpanish(kv.es, {
                        rate: 1,
                        engine: progress.settings.ttsEngine ?? 'auto',
                      });
                    }}
                    className="flex items-center justify-between gap-3 rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] px-4 py-3 text-left transition hover:border-[#E85D3F] active:scale-[0.98]"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl">{kv.emoji}</span>
                      <div>
                        <p className="font-display text-sm font-bold text-[var(--ink-primary)]">
                          {kv.es}
                        </p>
                        <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                          {kv.tr}
                        </p>
                      </div>
                    </div>
                    <Volume2 className="h-4 w-4 shrink-0 text-[#14A3A8]" />
                  </button>
                ))}
              </div>
            </div>

            <button
              id="course-start-practice-btn"
              type="button"
              onClick={() => {
                stopSpeaking();
                soundEngine.playClick();
                setLessonPhase('practice');
              }}
              style={{ ['--btn-shadow' as string]: '#16754D' }}
              className="arcade-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-[#22A06B] px-5 py-4 text-base font-extrabold text-white"
            >
              <Play className="h-5 w-5 fill-current" />
              <span>Alıştırmalara Başla ({activeLesson.exercises.length} Soru)</span>
            </button>
          </section>
        </main>
      );
    }

    // PHASE 3: LESSON COMPLETE
    if (lessonPhase === 'complete') {
      const accuracy = Math.round((correctCount / preparedExercises.length) * 100);
      return (
        <main className="mx-auto max-w-xl px-4 py-8">
          <section className="arcade-card animate-pop-in space-y-5 rounded-3xl p-6 text-center sm:p-8">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-[#F5B700]/20 text-5xl">
              👑
            </div>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#22A06B]">
                Ders {activeLesson.order} Tamamlandı!
              </p>
              <h2 className="font-display mt-1 text-2xl font-bold text-[var(--ink-primary)] sm:text-3xl">
                ¡Magnífico! {activeLesson.titleTr}
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] p-4">
                <div className="font-display text-2xl font-bold text-[#D97706] dark:text-[#F5B700]">
                  +{sessionXp} XP
                </div>
                <div className="text-xs font-bold text-[var(--ink-secondary)]">Kazanılan XP</div>
              </div>
              <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] p-4">
                <div className="font-display text-2xl font-bold text-[#22A06B]">%{accuracy}</div>
                <div className="text-xs font-bold text-[var(--ink-secondary)]">
                  Doğruluk ({correctCount}/{preparedExercises.length})
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                id="course-next-lesson-btn"
                type="button"
                onClick={handleAdvanceToNextLesson}
                style={{ ['--btn-shadow' as string]: '#16754D' }}
                className="arcade-btn flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#22A06B] px-5 py-3.5 text-sm font-extrabold text-white"
              >
                <span>Sıradaki Derse İlerle</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setActiveLesson(null)}
                style={{ ['--btn-shadow' as string]: '#0C7579' }}
                className="arcade-btn flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#14A3A8] px-5 py-3.5 text-sm font-extrabold text-white"
              >
                <span>Öğrenme Yoluna Dön</span>
              </button>
            </div>
          </section>
        </main>
      );
    }

    // PHASE 2: INTERACTIVE PRACTICE EXERCISES
    if (!currentEx || !currentPrepared) return null;
    const placedIds = new Set(placedTokens.map((t) => t.uid));

    return (
      <main className="mx-auto max-w-3xl space-y-5 px-4 py-6">
        <SessionHeader
          title={`Ders ${activeLesson.order}: ${activeLesson.titleTr}`}
          subtitle={`Seviye ${activeLesson.level} · İspanyolca Akademi`}
          current={exIdx + (status !== 'idle' ? 1 : 0)}
          total={preparedExercises.length}
          combo={combo}
          sessionXp={sessionXp}
          rightExtra={
            <button
              type="button"
              onClick={() => setLessonPhase('teach')}
              className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-extrabold text-[#14A3A8]"
            >
              📖 Notlar
            </button>
          }
          onExit={() => {
            stopSpeaking();
            setActiveLesson(null);
          }}
        />

        <section
          key={currentEx.id}
          className={`arcade-card animate-card-in space-y-5 rounded-3xl p-5 sm:p-7 ${
            status === 'wrong' ? 'animate-shake' : ''
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-xl bg-[#22A06B]/15 px-3 py-1 text-xs font-extrabold text-[#177A50] dark:text-[#4ADE80]">
              {currentEx.type === 'vocab_pick' && '⚡ Kelime Seçimi'}
              {currentEx.type === 'fill_blank' && '🧩 Gramer Boşluk Doldurma'}
              {currentEx.type === 'sentence_build' && '🧱 Cümle İnşaatı'}
              {currentEx.type === 'listen_pick' && '🎧 Dinle & Anla'}
              {currentEx.type === 'type_es' && '✍️ İspanyolca Yaz'}
            </span>

            {currentEx.audioEs && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    speakSpanish(currentEx.audioEs!, {
                      rate: 1,
                      engine: progress.settings.ttsEngine ?? 'auto',
                    })
                  }
                  className="flex items-center gap-1 rounded-xl bg-[#14A3A8]/15 px-3 py-1.5 text-xs font-extrabold text-[#0D7B7F] dark:text-[#5EEAD4]"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Dinle</span>
                </button>
                {currentEx.type === 'listen_pick' && (
                  <button
                    type="button"
                    onClick={() =>
                      speakSpanish(currentEx.audioEs!, {
                        rate: 0.7,
                        engine: progress.settings.ttsEngine ?? 'auto',
                      })
                    }
                    className="flex items-center gap-1 rounded-xl bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs font-extrabold text-[var(--ink-secondary)]"
                  >
                    <Turtle className="h-3.5 w-3.5 text-[#14A3A8]" />
                    <span>0.7x</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <h2 className="font-display text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
            {currentEx.promptTr}
          </h2>

          {currentEx.displayEs && (
            <div className="rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] px-5 py-4 text-center">
              <p className="font-display text-xl font-bold text-[#E85D3F] sm:text-2xl">
                {currentEx.displayEs}
              </p>
            </div>
          )}

          {/* Audio Replay Big Button for listen_pick */}
          {currentEx.type === 'listen_pick' && currentEx.audioEs && (
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() =>
                  speakSpanish(currentEx.audioEs!, {
                    rate: 1,
                    engine: progress.settings.ttsEngine ?? 'auto',
                  })
                }
                style={{ ['--btn-shadow' as string]: '#0C7579' }}
                className="arcade-btn flex items-center gap-2 rounded-2xl bg-[#14A3A8] px-5 py-3 text-sm font-extrabold text-white"
              >
                <Volume2 className="h-5 w-5" />
                <span>Cümleyi Dinle</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  speakSpanish(currentEx.audioEs!, {
                    rate: 0.7,
                    engine: progress.settings.ttsEngine ?? 'auto',
                  })
                }
                className="flex items-center gap-1.5 rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] px-4 py-3 text-sm font-extrabold text-[var(--ink-primary)]"
              >
                <Turtle className="h-4 w-4 text-[#14A3A8]" />
                <span>Yavaş</span>
              </button>
            </div>
          )}

          {/* MECHANIC 1: Multiple Choice (vocab_pick / fill_blank / listen_pick) */}
          {(currentEx.type === 'vocab_pick' ||
            currentEx.type === 'fill_blank' ||
            currentEx.type === 'listen_pick') && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {currentPrepared.shuffledOptions.map((opt, idx) => {
                const isSelected = selectedChoice === opt;
                const isRight = opt === currentEx.correctAnswer;
                let cls =
                  'border-[var(--border-warm)] bg-[var(--bg-subtle)] text-[var(--ink-primary)] hover:border-[#22A06B]';
                if (status !== 'idle') {
                  if (isRight) {
                    cls =
                      'border-[#22A06B] bg-[#22A06B]/15 text-[#177A50] dark:text-[#4ADE80]';
                  } else if (isSelected) {
                    cls =
                      'border-[#DC3B4B] bg-[#DC3B4B]/15 text-[#B91C1C] dark:text-[#FCA5A5]';
                  } else {
                    cls = 'border-[var(--border-warm)] bg-[var(--bg-subtle)] opacity-55';
                  }
                }
                return (
                  <button
                    key={opt}
                    id={`course-opt-${idx}`}
                    type="button"
                    disabled={status !== 'idle'}
                    onClick={() => handleChoiceSelect(opt)}
                    className={`flex items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3.5 text-left text-sm font-bold transition ${cls}`}
                  >
                    <span>{opt}</span>
                    {status !== 'idle' && isRight && (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-[#22A06B]" />
                    )}
                    {status !== 'idle' && isSelected && !isRight && (
                      <XCircle className="h-5 w-5 shrink-0 text-[#DC3B4B]" />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* MECHANIC 2: Sentence Builder */}
          {currentEx.type === 'sentence_build' && (
            <div className="space-y-4">
              <div className="min-h-[68px] rounded-2xl border-2 border-dashed border-[var(--border-warm)] bg-[var(--bg-subtle)] p-3.5">
                {placedTokens.length === 0 ? (
                  <p className="text-center text-xs font-bold text-[var(--ink-secondary)]">
                    Aşağıdaki İspanyolca bloklara tıklayarak cümleyi oluştur...
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {placedTokens.map((tok) => (
                      <button
                        key={tok.uid}
                        type="button"
                        disabled={status !== 'idle'}
                        onClick={() => {
                          soundEngine.playClick();
                          setPlacedTokens((prev) => prev.filter((t) => t.uid !== tok.uid));
                        }}
                        className="rounded-xl border-2 border-[#14A3A8] bg-[#14A3A8] px-3.5 py-2 text-sm font-extrabold text-white shadow-[0_3px_0_0_#0C7579]"
                      >
                        {tok.word}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap justify-center gap-2">
                {currentPrepared.tokenPool.map((tok) => {
                  const used = placedIds.has(tok.uid);
                  return (
                    <button
                      key={tok.uid}
                      type="button"
                      disabled={used || status !== 'idle'}
                      onClick={() => {
                        soundEngine.playClick();
                        setPlacedTokens((prev) => [...prev, tok]);
                      }}
                      className={`rounded-xl border-2 px-3.5 py-2 text-sm font-extrabold transition ${
                        used
                          ? 'border-transparent bg-[var(--bg-subtle)] text-transparent'
                          : 'border-[var(--border-warm)] bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-[0_3px_0_0_var(--border-warm)] hover:border-[#E85D3F]'
                      }`}
                    >
                      {tok.word}
                    </button>
                  );
                })}
              </div>

              {status === 'idle' && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPlacedTokens([])}
                    disabled={placedTokens.length === 0}
                    className="flex items-center gap-1.5 rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] px-4 py-3 text-xs font-extrabold text-[var(--ink-primary)] disabled:opacity-45"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Temizle</span>
                  </button>
                  <button
                    id="course-check-sentence-btn"
                    type="button"
                    disabled={placedTokens.length === 0}
                    onClick={handleCheckSentence}
                    style={{ ['--btn-shadow' as string]: '#16754D' }}
                    className="arcade-btn flex-1 rounded-2xl bg-[#22A06B] px-5 py-3 text-sm font-extrabold text-white disabled:opacity-45"
                  >
                    Cümleyi Kontrol Et
                  </button>
                </div>
              )}
            </div>
          )}

          {/* MECHANIC 3: Type Spanish with Special Accent Keypad */}
          {currentEx.type === 'type_es' && (
            <form onSubmit={handleCheckTyped} className="space-y-3">
              <input
                ref={inputRef}
                id="course-type-input"
                type="text"
                disabled={status !== 'idle'}
                value={typedAnswer}
                onChange={(e) => setTypedAnswer(e.target.value)}
                placeholder="İspanyolca cevabını buraya yaz..."
                className="w-full rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] px-4 py-3.5 text-base font-bold text-[var(--ink-primary)] outline-none focus:border-[#22A06B]"
              />
              <div className="flex flex-wrap items-center gap-1.5">
                {SPANISH_SPECIAL_CHARS.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    disabled={status !== 'idle'}
                    onClick={() => insertSpecialChar(ch)}
                    className="rounded-xl border-2 border-[var(--border-warm)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm font-extrabold text-[var(--ink-primary)] transition hover:border-[#E85D3F] active:scale-95"
                  >
                    {ch}
                  </button>
                ))}
              </div>
              {status === 'idle' && (
                <button
                  id="course-check-type-btn"
                  type="submit"
                  disabled={!typedAnswer.trim()}
                  style={{ ['--btn-shadow' as string]: '#16754D' }}
                  className="arcade-btn w-full rounded-2xl bg-[#22A06B] px-5 py-3.5 text-sm font-extrabold text-white disabled:opacity-45"
                >
                  Kontrol Et
                </button>
              )}
            </form>
          )}

          {/* Feedback Banner */}
          {status !== 'idle' && (
            <div
              className={`animate-pop-in space-y-3 rounded-2xl border-2 p-4 ${
                status === 'correct'
                  ? 'border-[#22A06B] bg-[#22A06B]/12'
                  : status === 'accent_warning'
                    ? 'border-[#F5B700] bg-[#F5B700]/15'
                    : 'border-[#DC3B4B] bg-[#DC3B4B]/12'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {status === 'correct' && (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#22A06B]" />
                )}
                {status === 'accent_warning' && (
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706]" />
                )}
                {status === 'wrong' && (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#DC3B4B]" />
                )}
                <div className="space-y-1 text-sm">
                  <p className="font-extrabold text-[var(--ink-primary)]">
                    {status === 'correct' && '¡Excelente! Tam isabet!'}
                    {status === 'accent_warning' &&
                      (writingEval?.feedbackTr ?? 'Çok yaklaştın, aksana dikkat!')}
                    {status === 'wrong' && `Doğru cevap: ${currentEx.correctAnswer}`}
                  </p>
                  <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                    💡 {currentEx.tipTr}
                  </p>
                </div>
              </div>

              <button
                id="course-next-ex-btn"
                type="button"
                onClick={handleNextExercise}
                style={{ ['--btn-shadow' as string]: '#0C7579' }}
                className="arcade-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-[#14A3A8] px-5 py-3 text-sm font-extrabold text-white"
              >
                <span>
                  {exIdx + 1 < preparedExercises.length ? 'Devam Et' : 'Dersi Tamamla'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>
      </main>
    );
  }

  // ==================== DUOLINGO-STYLE WINDING PATH MAP ====================
  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-6">
      {/* Top Academy Header */}
      <div className="arcade-card rounded-3xl p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveView('home')}
              className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] text-[var(--ink-primary)] transition hover:border-[#E85D3F]"
              aria-label="Ana ekrana dön"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#22A06B]">
                Adım Adım Öğrenme Yolu · A1 → B1 → ∞
              </p>
              <h1 className="font-display text-2xl font-bold text-[var(--ink-primary)] sm:text-3xl">
                İspanyolca Akademi
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#22A06B]/14 px-3 py-2 text-xs font-extrabold text-[#177A50] dark:text-[#4ADE80]">
              <Crown className="h-4 w-4" />
              <span>
                {completedSet.size}/{COURSE_LESSONS.length} Ders
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5B700]/20 px-3 py-2 text-xs font-extrabold text-[#B45309] dark:text-[#F5B700]">
              <InfinityIcon className="h-4 w-4" />
              <span>Sonsuz Ustalık: {progress.endlessMasteryLevel}</span>
            </span>
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
          Her ders önce kısa Türkçe gramer rehberi ve sesli kelime kartlarıyla konuyu öğretir,
          ardından Duolingo tarzı karma alıştırmalarla pekiştirir. Tüm üniteler serbestçe açık ve
          18 dersin sonunda <strong>Sonsuz Ustalık Halkası</strong> ile istediğin kadar
          ilerleyebilirsin!
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            id="course-continue-recommended-btn"
            type="button"
            onClick={() =>
              nextRecommendedLesson
                ? openLesson(nextRecommendedLesson)
                : startEndlessLesson(progress.endlessMasteryLevel + 1)
            }
            style={{ ['--btn-shadow' as string]: '#16754D' }}
            className="arcade-btn flex items-center gap-2 rounded-2xl bg-[#22A06B] px-5 py-3 text-sm font-extrabold text-white"
          >
            <GraduationCap className="h-5 w-5" />
            <span>
              {nextRecommendedLesson
                ? `Sıradaki Ders: ${nextRecommendedLesson.order}. ${nextRecommendedLesson.titleTr}`
                : `Sonsuz Ustalık #${progress.endlessMasteryLevel + 1} Başlat`}
            </span>
          </button>

          <button
            id="course-jump-endless-btn"
            type="button"
            onClick={() => startEndlessLesson(progress.endlessMasteryLevel + 1)}
            style={{ ['--btn-shadow' as string]: '#B83C22' }}
            className="arcade-btn flex items-center gap-2 rounded-2xl bg-[#E85D3F] px-5 py-3 text-sm font-extrabold text-white"
          >
            <InfinityIcon className="h-5 w-5" />
            <span>Sonsuz Ustalık Turu (#{progress.endlessMasteryLevel + 1})</span>
          </button>
        </div>
      </div>

      {/* 6 Units Winding Path */}
      <div className="space-y-6">
        {COURSE_UNITS.map((unit) => {
          const unitLessons = COURSE_LESSONS.filter((l) => l.unitId === unit.id);
          const doneInUnit = unitLessons.filter((l) => completedSet.has(l.id)).length;

          return (
            <section
              key={unit.id}
              className="arcade-card overflow-hidden rounded-3xl"
            >
              {/* Unit Header Banner */}
              <div
                className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 text-white"
                style={{ backgroundColor: unit.accentHex }}
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20 text-2xl">
                    {unit.emoji}
                  </span>
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-widest text-white/85">
                      Ünite {unit.number} · Seviye {unit.level}
                    </p>
                    <h2 className="font-display text-lg font-bold sm:text-xl">
                      {unit.titleTr}
                    </h2>
                    <p className="text-xs font-semibold text-white/90">{unit.subtitleTr}</p>
                  </div>
                </div>
                <span className="rounded-xl bg-black/20 px-3 py-1.5 text-xs font-extrabold">
                  {doneInUnit}/{unitLessons.length} Tamamlandı
                </span>
              </div>

              {/* Winding Stepping-Stone Lesson Nodes */}
              <div className="relative space-y-4 px-5 py-6 sm:px-8">
                {unitLessons.map((lesson, idx) => {
                  const isDone = completedSet.has(lesson.id);
                  const isNext = nextRecommendedLesson?.id === lesson.id;
                  const alignClass =
                    idx === 0
                      ? 'sm:justify-start'
                      : idx === 1
                        ? 'sm:justify-center'
                        : 'sm:justify-end';

                  return (
                    <div key={lesson.id} className={`flex justify-center ${alignClass}`}>
                      <button
                        id={`course-lesson-${lesson.id}`}
                        type="button"
                        onClick={() => openLesson(lesson)}
                        className={`group flex w-full max-w-md items-center gap-4 rounded-2xl border-2 p-4 text-left transition hover:-translate-y-0.5 ${
                          isDone
                            ? 'border-[#22A06B]/60 bg-[#22A06B]/8'
                            : isNext
                              ? 'border-[#F5B700] bg-[#F5B700]/12 shadow-md'
                              : 'border-[var(--border-warm)] bg-[var(--bg-subtle)] hover:border-[#E85D3F]'
                        }`}
                      >
                        <div
                          className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-2xl text-white shadow-[0_5px_0_0_rgba(0,0,0,0.22)] transition group-hover:scale-105"
                          style={{
                            backgroundColor: isDone ? '#22A06B' : unit.accentHex,
                          }}
                        >
                          {isDone ? <Check className="h-7 w-7 stroke-[3]" /> : lesson.emoji}
                          {isNext && (
                            <span className="absolute -top-2.5 rounded-full bg-[#251A14] px-2 py-0.5 text-[9px] font-extrabold tracking-wider text-[#F5B700]">
                              BAŞLA
                            </span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--ink-secondary)]">
                              Ders {lesson.order}
                            </span>
                            {isDone && (
                              <span className="rounded-md bg-[#22A06B]/18 px-1.5 py-0.5 text-[10px] font-extrabold text-[#177A50] dark:text-[#4ADE80]">
                                ✓ Tamamlandı
                              </span>
                            )}
                          </div>
                          <h3 className="font-display text-base font-bold text-[var(--ink-primary)]">
                            {lesson.titleTr}
                          </h3>
                          <p className="mt-0.5 text-xs font-semibold text-[var(--ink-secondary)]">
                            {lesson.subtitleTr}
                          </p>
                        </div>

                        <ArrowRight className="h-5 w-5 shrink-0 text-[var(--ink-secondary)] transition group-hover:translate-x-1 group-hover:text-[#E85D3F]" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}

        {/* ENDLESS MASTERY RING (Infinite Progression!) */}
        <section
          id="course-endless-section"
          className="relative overflow-hidden rounded-3xl border-2 border-[#C48E00] bg-gradient-to-br from-[#F5B700] via-[#F59E0B] to-[#E85D3F] p-6 text-[#251A14] shadow-[0_12px_30px_-10px_rgba(232,93,63,0.45)] sm:p-8"
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#251A14]/15 px-3 py-1 text-xs font-extrabold uppercase tracking-wider">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Sınırsız İlerleme · Seviye 19 → ∞</span>
              </span>
              <h2 className="font-display text-2xl font-bold sm:text-3xl">
                Sonsuz Ustalık Halkası (#{progress.endlessMasteryLevel + 1})
              </h2>
              <p className="max-w-xl text-sm font-semibold text-[#251A14]/85">
                Hiç bitmeyen kişisel dersler! 780+ soruluk İspanyolca bankasından daha önce
                görmediğin kelime, gramer, dinleme ve yazma egzersizleriyle her seferinde yepyeni
                10 soruluk bir ders üretilir.
              </p>

              {/* Level focus selector for endless rounds */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-extrabold">Seviye odağı:</span>
                {(['auto', 'A1', 'A2', 'B1'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setEndlessLevelPref(opt)}
                    className={`rounded-xl px-3 py-1 text-xs font-extrabold transition ${
                      endlessLevelPref === opt
                        ? 'bg-[#251A14] text-[#F5B700]'
                        : 'bg-white/45 text-[#251A14] hover:bg-white/70'
                    }`}
                  >
                    {opt === 'auto' ? 'Karışık (A1→B1)' : opt}
                  </button>
                ))}
              </div>
            </div>

            <button
              id="course-start-endless-btn"
              type="button"
              onClick={() => startEndlessLesson(progress.endlessMasteryLevel + 1)}
              style={{ ['--btn-shadow' as string]: '#0E0907' }}
              className="arcade-btn flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#251A14] px-6 py-4 text-sm font-extrabold text-white"
            >
              <InfinityIcon className="h-5 w-5 text-[#F5B700]" />
              <span>Ustalık #{progress.endlessMasteryLevel + 1} Başlat</span>
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
