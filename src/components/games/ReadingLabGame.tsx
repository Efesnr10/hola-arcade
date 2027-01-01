import {
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Languages,
  ListFilter,
  Shuffle,
  Sparkles,
  Square,
  Turtle,
  Volume2,
  XCircle,
} from 'lucide-react';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { useGame } from '../../context/GameContext';
import {
  READING_PASSAGES,
  type ReadingGlossaryEntry,
  type ReadingPassage,
} from '../../data';
import type { Level } from '../../types/game';
import { soundEngine } from '../../utils/sound';
import { speakSpanish, stopSpeaking } from '../../utils/speech';
import { shuffleArray } from '../../utils/textCompare';
import { sendToSpanishTranslator } from '../../utils/translator';
import { SessionHeader } from '../common/SessionHeader';

function pickInitialPassage(
  preferredLevel: Level,
  completedIds: readonly string[],
  excludeId?: string
): ReadingPassage {
  const doneSet = new Set(completedIds);
  const candidates = READING_PASSAGES.filter((p) => p.id !== excludeId);

  const unreadLevel = candidates.filter(
    (p) => p.level === preferredLevel && !doneSet.has(p.id)
  );
  if (unreadLevel.length > 0) {
    return unreadLevel[Math.floor(Math.random() * unreadLevel.length)];
  }

  const unreadAny = candidates.filter((p) => !doneSet.has(p.id));
  if (unreadAny.length > 0) {
    return unreadAny[Math.floor(Math.random() * unreadAny.length)];
  }

  const sameLevel = candidates.filter((p) => p.level === preferredLevel);
  if (sameLevel.length > 0) {
    return sameLevel[Math.floor(Math.random() * sameLevel.length)];
  }

  return candidates[Math.floor(Math.random() * candidates.length)] ?? READING_PASSAGES[0];
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

interface TextSegment {
  text: string;
  glossary?: ReadingGlossaryEntry;
}

function tokenizeParagraphWithGlossary(
  paragraph: string,
  glossary: readonly ReadingGlossaryEntry[]
): TextSegment[] {
  if (glossary.length === 0) return [{ text: paragraph }];

  const sorted = [...glossary].sort((a, b) => b.word.length - a.word.length);
  const pattern = new RegExp(
    `(${sorted.map((g) => escapeRegExp(g.word)).join('|')})`,
    'gi'
  );
  const parts = paragraph.split(pattern);

  return parts
    .filter((part) => part.length > 0)
    .map((part) => {
      const lower = part.toLowerCase();
      const match = sorted.find((g) => g.word.toLowerCase() === lower);
      return match ? { text: part, glossary: match } : { text: part };
    });
}

export function ReadingLabGame() {
  const {
    progress,
    selectedLevel,
    awardXp,
    markReadingCompleted,
    setActiveView,
  } = useGame();

  const [passage, setPassage] = useState<ReadingPassage>(() =>
    pickInitialPassage(selectedLevel, progress.completedReadingIds)
  );
  const [showPicker, setShowPicker] = useState(false);
  const [levelFilter, setLevelFilter] = useState<Level | 'all'>('all');

  const [activeGlossary, setActiveGlossary] = useState<ReadingGlossaryEntry | null>(null);
  const [showFullTranslation, setShowFullTranslation] = useState(false);
  const [readingParagraphIdx, setReadingParagraphIdx] = useState<number | null>(null);
  const [readingRate, setReadingRate] = useState<1 | 0.7>(1);
  const readAbortRef = useRef(false);

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [sessionXp, setSessionXp] = useState(0);
  const [passageFinished, setPassageFinished] = useState(false);

  const shuffledQuestionOptions = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const q of passage.questions) {
      map[q.id] = shuffleArray(q.options);
    }
    return map;
  }, [passage]);

  const stopReadAlong = () => {
    readAbortRef.current = true;
    stopSpeaking();
    setReadingParagraphIdx(null);
  };

  useEffect(() => {
    return () => {
      readAbortRef.current = true;
      stopSpeaking();
    };
  }, []);

  const playFromParagraph = (startIdx: number, rate: 1 | 0.7) => {
    readAbortRef.current = false;
    setReadingRate(rate);
    setReadingParagraphIdx(startIdx);

    const speakStep = (idx: number) => {
      if (readAbortRef.current || idx >= passage.paragraphsEs.length) {
        setReadingParagraphIdx(null);
        return;
      }
      setReadingParagraphIdx(idx);
      speakSpanish(passage.paragraphsEs[idx], {
        rate,
        engine: progress.settings.ttsEngine ?? 'auto',
        onEnd: () => {
          if (!readAbortRef.current) {
            window.setTimeout(() => speakStep(idx + 1), 220);
          }
        },
        onAutoplayBlocked: () => setReadingParagraphIdx(null),
        onError: () => setReadingParagraphIdx(null),
      });
    };

    speakStep(startIdx);
  };

  const openPassage = (next: ReadingPassage) => {
    stopReadAlong();
    soundEngine.playClick();
    setPassage(next);
    setShowPicker(false);
    setActiveGlossary(null);
    setShowFullTranslation(false);
    setAnswers({});
    setSessionXp(0);
    setPassageFinished(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectGlossaryWord = (entry: ReadingGlossaryEntry) => {
    stopReadAlong();
    soundEngine.playClick();
    setActiveGlossary(entry);
    speakSpanish(entry.word, {
      rate: 1,
      engine: progress.settings.ttsEngine ?? 'auto',
    });
  };

  const handleAnswerQuestion = (questionId: string, option: string, correctAnswer: string) => {
    if (answers[questionId]) return;

    const isCorrect = option === correctAnswer;
    const nextAnswers = { ...answers, [questionId]: option };
    setAnswers(nextAnswers);

    let gainedNow = 0;
    if (isCorrect) {
      soundEngine.playCorrect();
      gainedNow = 15;
      awardXp(gainedNow, undefined, true);
    } else {
      soundEngine.playWrong();
    }

    const totalAnswered = Object.keys(nextAnswers).length;
    if (totalAnswered === passage.questions.length && !passageFinished) {
      const correctTotal = passage.questions.filter(
        (q) => nextAnswers[q.id] === q.correctAnswer
      ).length;
      const bonus = correctTotal >= 3 ? 35 : 20;
      setPassageFinished(true);
      markReadingCompleted(passage.id, bonus);
      setSessionXp((x) => x + gainedNow + bonus);
    } else if (gainedNow > 0) {
      setSessionXp((x) => x + gainedNow);
    }
  };

  const answeredCount = Object.keys(answers).length;
  const correctCount = passage.questions.filter(
    (q) => answers[q.id] === q.correctAnswer
  ).length;
  const completedSet = useMemo(
    () => new Set(progress.completedReadingIds),
    [progress.completedReadingIds]
  );

  const filteredPassages = useMemo(
    () =>
      levelFilter === 'all'
        ? READING_PASSAGES
        : READING_PASSAGES.filter((p) => p.level === levelFilter),
    [levelFilter]
  );

  return (
    <main className="mx-auto max-w-4xl space-y-5 px-4 py-6">
      <SessionHeader
        title="Günlük Okuma Köşesi"
        subtitle={`${passage.emoji} ${passage.genreTr} · ${passage.level} · ${passage.readTimeTr}`}
        current={answeredCount}
        total={passage.questions.length}
        sessionXp={sessionXp}
        rightExtra={
          <button
            id="reading-toggle-picker-btn"
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setShowPicker((v) => !v);
            }}
            className="flex items-center gap-1.5 rounded-xl border-2 border-[var(--border-warm)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-extrabold text-[var(--ink-primary)] transition hover:border-[#14A3A8]"
          >
            <ListFilter className="h-3.5 w-3.5 text-[#14A3A8]" />
            <span>Metin Seç ({completedSet.size}/{READING_PASSAGES.length})</span>
          </button>
        }
      />

      {/* Passage Switcher Drawer */}
      {showPicker && (
        <section
          id="reading-passage-picker"
          className="arcade-card animate-card-in space-y-4 rounded-3xl p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                15 Farklı Günlük İspanyolca Metin
              </h2>
              <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                Kartpostallar, WhatsApp sohbetleri, kısa öyküler, şef röportajları ve şehir rehberleri
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                openPassage(
                  pickInitialPassage(selectedLevel, progress.completedReadingIds, passage.id)
                )
              }
              className="flex items-center gap-1.5 rounded-xl bg-[#14A3A8] px-3.5 py-2 text-xs font-extrabold text-white shadow-[0_3px_0_0_#0C7579]"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>Rastgele Yeni Metin</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {(['all', 'A1', 'A2', 'B1'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                  levelFilter === lvl
                    ? 'bg-[#E85D3F] text-white'
                    : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {lvl === 'all' ? 'Tümü (15)' : `${lvl} Seviye`}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {filteredPassages.map((p) => {
              const isCurrent = p.id === passage.id;
              const isDone = completedSet.has(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => openPassage(p)}
                  className={`flex items-start gap-3 rounded-2xl border-2 p-3 text-left transition ${
                    isCurrent
                      ? 'border-[#14A3A8] bg-[#14A3A8]/10'
                      : 'border-[var(--border-warm)] bg-[var(--bg-subtle)] hover:border-[#E85D3F]'
                  }`}
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-surface)] text-2xl">
                    {p.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-md bg-[#14A3A8]/15 px-1.5 py-0.5 text-[10px] font-extrabold text-[#0D7B7F] dark:text-[#5EEAD4]">
                        {p.level}
                      </span>
                      <span className="truncate text-[11px] font-bold text-[var(--ink-secondary)]">
                        {p.genreTr}
                      </span>
                      {isDone && (
                        <CheckCircle2 className="ml-auto h-4 w-4 shrink-0 text-[#22A06B]" />
                      )}
                    </div>
                    <p className="font-display mt-0.5 truncate text-sm font-bold text-[var(--ink-primary)]">
                      {p.titleEs}
                    </p>
                    <p className="truncate text-[11px] font-semibold text-[var(--ink-secondary)]">
                      {p.titleTr}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Main Reading Card */}
      <article className="arcade-card rounded-3xl p-5 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-warm)] pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-xl bg-[#14A3A8]/15 px-2.5 py-1 text-xs font-extrabold text-[#0D7B7F] dark:text-[#5EEAD4]">
                {passage.emoji} {passage.genreTr}
              </span>
              <span className="rounded-xl bg-[#E85D3F]/15 px-2.5 py-1 text-xs font-extrabold text-[#C44226] dark:text-[#FCA5A5]">
                Seviye {passage.level}
              </span>
              <span className="text-xs font-bold text-[var(--ink-secondary)]">
                ⏱️ {passage.readTimeTr}
              </span>
            </div>
            <h2
              id="reading-title-es"
              className="font-display mt-2.5 text-2xl font-bold text-[var(--ink-primary)] sm:text-3xl"
            >
              {passage.titleEs}
            </h2>
            <p className="mt-1 text-sm font-semibold text-[var(--ink-secondary)]">
              {passage.titleTr}
            </p>
          </div>

          {/* Read-Along Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {readingParagraphIdx !== null ? (
              <button
                id="reading-stop-audio-btn"
                type="button"
                onClick={stopReadAlong}
                className="flex items-center gap-1.5 rounded-xl bg-[#DC3B4B] px-3.5 py-2 text-xs font-extrabold text-white shadow-[0_3px_0_0_#991B1B]"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                <span>Durdur ({readingRate === 0.7 ? '0.7x' : '1.0x'})</span>
              </button>
            ) : (
              <>
                <button
                  id="reading-play-normal-btn"
                  type="button"
                  onClick={() => playFromParagraph(0, 1)}
                  style={{ ['--btn-shadow' as string]: '#0C7579' }}
                  className="arcade-btn flex items-center gap-1.5 rounded-xl bg-[#14A3A8] px-3.5 py-2 text-xs font-extrabold text-white"
                >
                  <Volume2 className="h-4 w-4" />
                  <span>Sesli Dinle (1.0x)</span>
                </button>
                <button
                  id="reading-play-slow-btn"
                  type="button"
                  onClick={() => playFromParagraph(0, 0.7)}
                  className="flex items-center gap-1.5 rounded-xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-extrabold text-[var(--ink-primary)] transition hover:border-[#14A3A8]"
                >
                  <Turtle className="h-4 w-4 text-[#14A3A8]" />
                  <span>Yavaş (0.7x)</span>
                </button>
              </>
            )}

            <button
              id="reading-toggle-translation-btn"
              type="button"
              onClick={() => setShowFullTranslation((v) => !v)}
              className="flex items-center gap-1.5 rounded-xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-extrabold text-[var(--ink-primary)] transition hover:border-[#E85D3F]"
            >
              {showFullTranslation ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              <span>{showFullTranslation ? 'Çeviriyi Gizle' : 'Türkçe Çeviri'}</span>
            </button>
          </div>
        </div>

        {/* Tip Banner for Interactive Words */}
        <p className="mt-4 text-xs font-bold text-[#14A3A8]">
          💡 Altı çizili günlük İspanyolca kelimelere dokunarak Türkçe anlamını ve telaffuzunu anında gör!
        </p>

        {/* Active Glossary Popover Card */}
        {activeGlossary && (
          <div
            id="reading-glossary-popover"
            className="animate-pop-in mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#E85D3F]/45 bg-[#E85D3F]/8 px-4 py-3"
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl">{activeGlossary.emoji}</span>
              <div>
                <p className="font-display text-base font-bold text-[#C44226] dark:text-[#FCA5A5]">
                  {activeGlossary.word}
                </p>
                <p className="text-sm font-bold text-[var(--ink-primary)]">
                  🇹🇷 {activeGlossary.tr}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                speakSpanish(activeGlossary.word, {
                  rate: 1,
                  engine: progress.settings.ttsEngine ?? 'auto',
                })
              }
              className="flex items-center gap-1.5 rounded-xl bg-[#E85D3F] px-3 py-1.5 text-xs font-extrabold text-white"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>Tekrar Dinle</span>
            </button>
          </div>
        )}

        {/* Interactive Spanish Paragraphs */}
        <div className="mt-5 space-y-4 text-base leading-relaxed text-[var(--ink-primary)] sm:text-lg sm:leading-8">
          {passage.paragraphsEs.map((para, pIdx) => {
            const segments = tokenizeParagraphWithGlossary(para, passage.glossary);
            const isBeingRead = readingParagraphIdx === pIdx;
            return (
              <p
                key={pIdx}
                className={`rounded-2xl px-3.5 py-2.5 transition-colors ${
                  isBeingRead
                    ? 'bg-[#F5B700]/22 ring-2 ring-[#F5B700]/60'
                    : 'bg-transparent'
                }`}
              >
                {segments.map((seg, sIdx) =>
                  seg.glossary ? (
                    <button
                      key={`${pIdx}-${sIdx}`}
                      type="button"
                      onClick={() => handleSelectGlossaryWord(seg.glossary!)}
                      className="mx-0.5 inline rounded-md border-b-2 border-dashed border-[#E85D3F] bg-[#E85D3F]/10 px-1 py-0.5 font-bold text-[#B83C22] transition hover:bg-[#E85D3F]/22 dark:text-[#FCA5A5]"
                    >
                      {seg.text}
                    </button>
                  ) : (
                    <Fragment key={`${pIdx}-${sIdx}`}>{seg.text}</Fragment>
                  )
                )}
              </p>
            );
          })}
        </div>

        {/* Full Turkish Translation Accordion */}
        {showFullTranslation && (
          <div className="animate-card-in mt-5 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] p-4">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#14A3A8]">
              🇹🇷 Tam Türkçe Çeviri
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
              {passage.translationTr}
            </p>
          </div>
        )}

        {/* Quick Word Chips Strip */}
        <div className="mt-6 border-t border-[var(--border-warm)] pt-5">
          <p className="mb-2.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[var(--ink-secondary)]">
            <BookOpen className="h-3.5 w-3.5 text-[#E85D3F]" />
            <span>Metinden Günlük Kelimeler ({passage.glossary.length})</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {passage.glossary.map((g) => (
              <button
                key={g.word}
                type="button"
                onClick={() => handleSelectGlossaryWord(g)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  activeGlossary?.word === g.word
                    ? 'border-[#E85D3F] bg-[#E85D3F] text-white'
                    : 'border-[var(--border-warm)] bg-[var(--bg-subtle)] text-[var(--ink-primary)] hover:border-[#E85D3F]'
                }`}
              >
                <span>{g.emoji}</span>
                <span>{g.word}</span>
              </button>
            ))}
          </div>
        </div>
      </article>

      {/* Comprehension Questions (In Spanish!) */}
      <section className="arcade-card space-y-5 rounded-3xl p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-xl font-bold text-[var(--ink-primary)]">
              Preguntas de comprensión · Anlama Soruları
            </h3>
            <p className="text-xs font-semibold text-[var(--ink-secondary)]">
              Sorular ve seçenekler İspanyolca! Takıldığın ifadeyi sağdaki çeviri kutusuna tek tıkla gönderebilirsin.
            </p>
          </div>
          <span className="rounded-xl bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-extrabold text-[var(--ink-primary)]">
            Doğru: {correctCount}/{passage.questions.length}
          </span>
        </div>

        <div className="space-y-4">
          {passage.questions.map((q, qIdx) => {
            const chosen = answers[q.id];
            const isCorrect = chosen === q.correctAnswer;
            const opts = shuffledQuestionOptions[q.id] ?? q.options;

            return (
              <div
                key={q.id}
                className="rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p
                    id={`reading-q${qIdx}-prompt`}
                    className="font-display flex-1 text-sm font-bold text-[var(--ink-primary)] sm:text-base"
                  >
                    {qIdx + 1}. {q.promptEs}
                  </p>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        stopReadAlong();
                        speakSpanish(q.promptEs, {
                          rate: 1,
                          engine: progress.settings.ttsEngine ?? 'auto',
                        });
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-warm)] bg-[var(--bg-surface)] text-[#14A3A8] transition hover:border-[#14A3A8]"
                      title="Soruyu İspanyolca dinle"
                      aria-label={`Soruyu dinle: ${q.promptEs}`}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      id={`reading-q${qIdx}-translate-btn`}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        sendToSpanishTranslator(q.promptEs);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-extrabold text-[var(--ink-secondary)] transition hover:border-[#E85D3F] hover:text-[#E85D3F]"
                      title="Soruyu sağdaki çeviri kutusunda Türkçeye çevir"
                    >
                      <Languages className="h-3.5 w-3.5" />
                      <span>Çevir</span>
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {opts.map((opt, oIdx) => {
                    const isSelected = chosen === opt;
                    const isRightOpt = opt === q.correctAnswer;
                    let cls =
                      'border-[var(--border-warm)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[#14A3A8]';
                    if (chosen) {
                      if (isRightOpt) {
                        cls =
                          'border-[#22A06B] bg-[#22A06B]/15 text-[#177A50] dark:text-[#4ADE80]';
                      } else if (isSelected) {
                        cls =
                          'border-[#DC3B4B] bg-[#DC3B4B]/15 text-[#B91C1C] dark:text-[#FCA5A5]';
                      } else {
                        cls =
                          'border-[var(--border-warm)] bg-[var(--bg-surface)] opacity-55 text-[var(--ink-secondary)]';
                      }
                    }

                    return (
                      <button
                        key={opt}
                        id={`reading-q${qIdx}-opt${oIdx}`}
                        type="button"
                        disabled={Boolean(chosen)}
                        onClick={() => handleAnswerQuestion(q.id, opt, q.correctAnswer)}
                        className={`flex items-center justify-between gap-2 rounded-xl border-2 px-3.5 py-2.5 text-left text-xs font-bold transition sm:text-sm ${cls}`}
                      >
                        <span>{opt}</span>
                        {chosen && isRightOpt && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22A06B]" />
                        )}
                        {chosen && isSelected && !isRightOpt && (
                          <XCircle className="h-4 w-4 shrink-0 text-[#DC3B4B]" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {chosen && (
                  <p
                    className={`mt-2.5 rounded-xl px-3 py-2 text-xs font-bold ${
                      isCorrect
                        ? 'bg-[#22A06B]/12 text-[#177A50] dark:text-[#4ADE80]'
                        : 'bg-[#E85D3F]/12 text-[#B83C22] dark:text-[#FCA5A5]'
                    }`}
                  >
                    {isCorrect ? '✅ Doğru! ' : '💡 Açıklama: '}
                    {q.explanationTr}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Completion Banner */}
        {passageFinished && (
          <div className="animate-pop-in space-y-4 rounded-2xl border-2 border-[#22A06B]/45 bg-[#22A06B]/10 p-5 text-center">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#22A06B] px-3.5 py-1 text-xs font-extrabold text-white">
              <Sparkles className="h-3.5 w-3.5" />
              <span>¡Excelente lectura! +{sessionXp} XP</span>
            </div>
            <p className="text-sm font-bold text-[var(--ink-primary)]">
              {correctCount}/{passage.questions.length} doğru cevapla “{passage.titleEs}” metnini tamamladın!
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                id="reading-next-passage-btn"
                type="button"
                onClick={() =>
                  openPassage(
                    pickInitialPassage(
                      selectedLevel,
                      [...progress.completedReadingIds, passage.id],
                      passage.id
                    )
                  )
                }
                style={{ ['--btn-shadow' as string]: '#B83C22' }}
                className="arcade-btn flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#E85D3F] px-5 py-3.5 text-sm font-extrabold text-white"
              >
                <Shuffle className="h-4 w-4" />
                <span>Yeni Okunmamış Metne Geç</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveView('home')}
                style={{ ['--btn-shadow' as string]: '#0C7579' }}
                className="arcade-btn flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#14A3A8] px-5 py-3.5 text-sm font-extrabold text-white"
              >
                <span>Oyun Merkezine Dön</span>
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
