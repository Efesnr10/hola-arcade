import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  Heart,
  Play,
  Sparkles,
  Trash2,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useGame } from '../../context/GameContext';
import {
  MODE_TITLES,
  SPANISH_SPECIAL_CHARS,
  THEME_LABELS,
  VOCAB_DATA,
} from '../../data';
import type { GameModeId, MistakeItem, SessionResult } from '../../types/game';
import {
  findGrammarById,
  findListeningById,
  findVocabById,
  findWritingById,
} from '../../utils/selectors';
import { soundEngine } from '../../utils/sound';
import { speakSpanish } from '../../utils/speech';
import { evaluateWriting, shuffleArray } from '../../utils/textCompare';
import { SessionHeader } from '../common/SessionHeader';
import { SessionSummary } from '../common/SessionSummary';

export function MistakeNotebookView() {
  const {
    progress,
    setActiveView,
    clearMistake,
    awardXp,
    completeSession,
    triggerConfetti,
  } = useGame();

  const [modeFilter, setModeFilter] = useState<GameModeId | 'all'>('all');
  const [reviewQueue, setReviewQueue] = useState<MistakeItem[] | null>(null);
  const [reviewIdx, setReviewIdx] = useState(0);
  const [chosenOpt, setChosenOpt] = useState<string | null>(null);
  const [typedInput, setTypedInput] = useState('');
  const [verdict, setVerdict] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [feedbackNote, setFeedbackNote] = useState('');
  const [clearedInRun, setClearedInRun] = useState(0);
  const [earnedXpInRun, setEarnedXpInRun] = useState(0);
  const [summary, setSummary] = useState<SessionResult | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);

  const filteredMistakes = useMemo(() => {
    if (modeFilter === 'all') return progress.mistakes;
    return progress.mistakes.filter((m) => m.mode === modeFilter);
  }, [progress.mistakes, modeFilter]);

  const currentMistake = reviewQueue ? reviewQueue[reviewIdx] : null;

  // Build interactive options for multiple-choice mistakes (vocab, listening, grammar rule_duel)
  const reviewOptions = useMemo(() => {
    if (!currentMistake) return null;

    if (currentMistake.mode === 'audio_detective') {
      const src = findListeningById(currentMistake.sourceItemId);
      if (src) return { options: shuffleArray(src.options), answer: src.correctAnswer };
    }

    if (currentMistake.mode === 'grammar_lab') {
      const src = findGrammarById(currentMistake.sourceItemId);
      if (src && src.type === 'rule_duel' && src.options) {
        return { options: shuffleArray(src.options), answer: src.correctAnswer };
      }
    }

    if (currentMistake.mode === 'match_rush') {
      const src = findVocabById(currentMistake.sourceItemId);
      if (src) {
        const distractors = shuffleArray(
          VOCAB_DATA.filter((v) => v.level === src.level && v.id !== src.id)
        )
          .slice(0, 3)
          .map((v) => `${v.tr} (${v.emoji})`);
        const correct = `${src.tr} (${src.emoji})`;
        return { options: shuffleArray([correct, ...distractors]), answer: correct };
      }
    }

    return null;
  }, [currentMistake]);

  const startReview = (items: MistakeItem[]) => {
    if (items.length === 0) return;
    soundEngine.playClick();
    setReviewQueue(shuffleArray(items));
    setReviewIdx(0);
    setChosenOpt(null);
    setTypedInput('');
    setVerdict('idle');
    setFeedbackNote('');
    setClearedInRun(0);
    setEarnedXpInRun(0);
    setSummary(null);
  };

  const handleCorrectReview = (mistake: MistakeItem, note: string) => {
    soundEngine.playCorrect();
    triggerConfetti();
    setVerdict('correct');
    setFeedbackNote(note);
    clearMistake(mistake.id);
    awardXp(15, mistake.mode, true);
    setClearedInRun((c) => c + 1);
    setEarnedXpInRun((x) => x + 15);
  };

  const handleWrongReview = (note: string) => {
    soundEngine.playWrong();
    setVerdict('wrong');
    setFeedbackNote(note);
  };

  const handleOptionPick = (opt: string) => {
    if (!currentMistake || !reviewOptions || verdict !== 'idle') return;
    setChosenOpt(opt);
    if (opt === reviewOptions.answer) {
      handleCorrectReview(
        currentMistake,
        'Harika! Bu hatayı temizledin, Hata Defterinden silindi ve +1 ❤️ kazandın!'
      );
    } else {
      handleWrongReview(
        `Doğru cevap: "${reviewOptions.answer}". Defterde tutuyoruz, bir sonraki tekrarında yakalarsın!`
      );
    }
  };

  const handleTypedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentMistake || verdict !== 'idle' || !typedInput.trim()) return;

    const writingSrc = findWritingById(currentMistake.sourceItemId);
    const evalRes = evaluateWriting(
      typedInput,
      currentMistake.expectedAnswer,
      writingSrc?.acceptedVariants ?? []
    );

    if (evalRes.verdict === 'exact' || evalRes.verdict === 'accent_warning') {
      handleCorrectReview(
        currentMistake,
        evalRes.verdict === 'accent_warning'
          ? `Çok yaklaştın, aksana dikkat (${evalRes.matchedTarget})! Yine de defterden temizlendi ve +1 ❤️ kazandın!`
          : 'Kusursuz! Bu soru Hata Defterinden silindi ve +1 ❤️ kazandın!'
      );
    } else {
      handleWrongReview(
        `Doğru cevap: "${currentMistake.expectedAnswer}". Tekrar etmen için defterde saklıyoruz.`
      );
    }
  };

  const insertChar = (ch: string) => {
    soundEngine.playClick();
    const input = inputRef.current;
    if (!input) {
      setTypedInput((v) => v + ch);
      return;
    }
    const start = input.selectionStart ?? typedInput.length;
    const end = input.selectionEnd ?? typedInput.length;
    const next = typedInput.slice(0, start) + ch + typedInput.slice(end);
    setTypedInput(next);
    window.requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start + ch.length, start + ch.length);
    });
  };

  const handleNextReview = () => {
    if (!reviewQueue) return;
    if (reviewIdx + 1 < reviewQueue.length) {
      setReviewIdx((i) => i + 1);
      setChosenOpt(null);
      setTypedInput('');
      setVerdict('idle');
      setFeedbackNote('');
    } else {
      completeSession('mistake_review', { score: earnedXpInRun });
      setSummary({
        mode: 'mistake_review',
        modeTitleTr: 'Hata Defteri Tekrarı',
        earnedXp: earnedXpInRun,
        correctCount: clearedInRun,
        totalCount: reviewQueue.length,
        bestCombo: 1,
        newMistakesCount: 0,
        clearedMistakesCount: clearedInRun,
      });
      setReviewQueue(null);
    }
  };

  if (summary) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-6">
        <SessionSummary
          result={summary}
          onReplay={() => {
            if (progress.mistakes.length > 0) {
              startReview(progress.mistakes);
            } else {
              setSummary(null);
            }
          }}
        />
      </main>
    );
  }

  // Interactive Review Session
  if (reviewQueue && currentMistake) {
    const answered = verdict !== 'idle';
    return (
      <main className="mx-auto max-w-3xl px-4 py-6">
        <SessionHeader
          title="Hatalarımı Tekrar Et"
          subtitle={`${MODE_TITLES[currentMistake.mode]} · ${currentMistake.level} · Her doğru +1 ❤️`}
          current={reviewIdx + (answered ? 1 : 0)}
          total={reviewQueue.length}
          sessionXp={earnedXpInRun}
          onExit={() => setReviewQueue(null)}
        />

        <section
          key={currentMistake.id}
          className={`arcade-card animate-card-in rounded-3xl p-5 sm:p-7 ${
            verdict === 'wrong' ? 'animate-shake' : ''
          }`}
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-xl bg-[#E85D3F]/15 px-3 py-1 text-xs font-extrabold text-[#C44226] dark:text-[#FCA5A5]">
              {MODE_TITLES[currentMistake.mode]} · {THEME_LABELS[currentMistake.theme]}
            </span>
            {currentMistake.audioText && (
              <button
                type="button"
                onClick={() => speakSpanish(currentMistake.audioText!)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#14A3A8] px-3 py-1.5 text-xs font-extrabold text-white"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Dinle (es-ES)
              </button>
            )}
          </div>

          <h2 className="font-display text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
            {currentMistake.prompt}
          </h2>

          {reviewOptions ? (
            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {reviewOptions.options.map((opt) => {
                const isRight = opt === reviewOptions.answer;
                const isChosen = chosenOpt === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={answered}
                    onClick={() => handleOptionPick(opt)}
                    className={`rounded-2xl border-2 px-4 py-3.5 text-left text-sm font-extrabold transition ${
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
          ) : (
            <form onSubmit={handleTypedSubmit} className="mt-5 space-y-3">
              <input
                ref={inputRef}
                id="mistake-review-input"
                type="text"
                disabled={answered}
                value={typedInput}
                onChange={(e) => setTypedInput(e.target.value)}
                placeholder="Doğru İspanyolca ifadeyi yaz..."
                className="w-full rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-surface)] px-4 py-3 text-base font-bold text-[var(--ink-primary)] outline-none focus:border-[#14A3A8]"
              />
              <div className="grid grid-cols-8 gap-1.5">
                {SPANISH_SPECIAL_CHARS.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    disabled={answered}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => insertChar(ch)}
                    className="font-display h-10 rounded-xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] text-base font-bold hover:border-[#14A3A8]"
                  >
                    {ch}
                  </button>
                ))}
              </div>
              {!answered && (
                <button
                  id="mistake-check-btn"
                  type="submit"
                  disabled={!typedInput.trim()}
                  style={{ ['--btn-shadow' as string]: '#0C7579' }}
                  className="arcade-btn w-full rounded-2xl bg-[#14A3A8] py-3 text-sm font-extrabold text-white disabled:opacity-50"
                >
                  Kontrol Et ve Defterden Sil
                </button>
              )}
            </form>
          )}

          {answered && (
            <div
              className={`animate-pop-in mt-5 rounded-2xl border-2 p-4 ${
                verdict === 'correct'
                  ? 'border-[#22A06B]/55 bg-[#22A06B]/10'
                  : 'border-[#DC3B4B]/55 bg-[#DC3B4B]/10'
              }`}
            >
              <div className="flex items-center gap-2">
                {verdict === 'correct' ? (
                  <CheckCircle2 className="h-5 w-5 text-[#22A06B]" />
                ) : (
                  <XCircle className="h-5 w-5 text-[#DC3B4B]" />
                )}
                <p className="text-sm font-bold text-[var(--ink-primary)]">
                  {feedbackNote}
                </p>
              </div>
              {currentMistake.explanation && (
                <p className="mt-2 text-xs font-semibold text-[var(--ink-secondary)]">
                  💡 {currentMistake.explanation}
                </p>
              )}
              <button
                id="mistake-next-btn"
                type="button"
                onClick={handleNextReview}
                style={{ ['--btn-shadow' as string]: '#B83C22' }}
                className="arcade-btn mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#E85D3F] py-3 text-sm font-extrabold text-white"
              >
                <span>
                  {reviewIdx + 1 < reviewQueue.length ? 'Sonraki Hata' : 'Tekrarı Bitir'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>
      </main>
    );
  }

  // Notebook List Overview
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveView('home')}
            className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[var(--border-warm)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[#E85D3F]"
            aria-label="Ana ekrana dön"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold text-[var(--ink-primary)] sm:text-3xl">
              Hata Defteri
            </h1>
            <p className="text-xs font-semibold text-[var(--ink-secondary)] sm:text-sm">
              Yanlış yaptığın soruları tekrar çöz, defterden temizle ve can kazan!
            </p>
          </div>
        </div>

        {filteredMistakes.length > 0 && (
          <button
            id="start-mistake-review-btn"
            type="button"
            onClick={() => startReview(filteredMistakes)}
            style={{ ['--btn-shadow' as string]: '#B83C22' }}
            className="arcade-btn flex items-center gap-2 rounded-2xl bg-[#E85D3F] px-5 py-3 text-sm font-extrabold text-white"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Hataları Şimdi Tekrar Çöz ({filteredMistakes.length})</span>
          </button>
        )}
      </div>

      {/* Mode Filter Tabs */}
      {progress.mistakes.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setModeFilter('all')}
            className={`rounded-xl border-2 px-3.5 py-1.5 text-xs font-extrabold transition ${
              modeFilter === 'all'
                ? 'border-[#14A3A8] bg-[#14A3A8] text-white'
                : 'border-[var(--border-warm)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
            }`}
          >
            Tümü ({progress.mistakes.length})
          </button>
          {(Object.keys(MODE_TITLES) as GameModeId[]).map((m) => {
            const count = progress.mistakes.filter((x) => x.mode === m).length;
            if (count === 0) return null;
            return (
              <button
                key={m}
                type="button"
                onClick={() => setModeFilter(m)}
                className={`rounded-xl border-2 px-3.5 py-1.5 text-xs font-extrabold transition ${
                  modeFilter === m
                    ? 'border-[#14A3A8] bg-[#14A3A8] text-white'
                    : 'border-[var(--border-warm)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
                }`}
              >
                {MODE_TITLES[m]} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Empty State */}
      {progress.mistakes.length === 0 ? (
        <section className="arcade-card rounded-3xl p-8 text-center sm:p-12">
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#22A06B]/15 text-4xl">
            ✨
          </div>
          <h2 className="font-display text-2xl font-bold text-[var(--ink-primary)]">
            Hata Defterin Tertemiz!
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--ink-secondary)]">
            Şu an tekrar etmen gereken kayıtlı hata bulunmuyor. Mini oyunlarda yanlış yaptığın
            her soru otomatik olarak burada toplanacak.
          </p>
          <button
            type="button"
            onClick={() => setActiveView('home')}
            style={{ ['--btn-shadow' as string]: '#0C7579' }}
            className="arcade-btn mt-6 inline-flex items-center gap-2 rounded-2xl bg-[#14A3A8] px-6 py-3 text-sm font-extrabold text-white"
          >
            <Sparkles className="h-4 w-4" />
            <span>Mini Oyunlara Dön</span>
          </button>
        </section>
      ) : (
        <section className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filteredMistakes.map((item) => (
            <article
              key={item.id}
              className="arcade-card flex flex-col justify-between rounded-2xl p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] font-extrabold text-[var(--ink-secondary)]">
                    <BookOpenCheck className="h-3.5 w-3.5 text-[#E85D3F]" />
                    {MODE_TITLES[item.mode]} · {item.level}
                  </span>
                  <span className="rounded-lg bg-[#DC3B4B]/12 px-2 py-0.5 text-[11px] font-extrabold text-[#DC3B4B]">
                    {item.wrongCount}x hata
                  </span>
                </div>

                <p className="mt-3 text-sm font-bold text-[var(--ink-primary)]">
                  {item.prompt}
                </p>
                <p className="mt-1.5 text-sm font-extrabold text-[#14A3A8]">
                  ✅ {item.expectedAnswer}
                </p>
                {item.explanation && (
                  <p className="mt-1.5 text-xs text-[var(--ink-secondary)]">
                    💡 {item.explanation}
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border-warm)] pt-3">
                <div className="flex items-center gap-2">
                  {item.audioText && (
                    <button
                      type="button"
                      onClick={() => speakSpanish(item.audioText!)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs font-bold text-[#14A3A8] hover:brightness-95"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      Dinle
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => startReview([item])}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#E85D3F]/14 px-2.5 py-1.5 text-xs font-extrabold text-[#C44226] hover:bg-[#E85D3F] hover:text-white dark:text-[#FCA5A5]"
                  >
                    <Heart className="h-3.5 w-3.5" />
                    Çöz (+1 Can)
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    clearMistake(item.id);
                  }}
                  title="Defterden kaldır"
                  className="rounded-lg p-1.5 text-[var(--ink-secondary)] hover:bg-[#DC3B4B]/12 hover:text-[#DC3B4B]"
                  aria-label="Hatayı listeden sil"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
