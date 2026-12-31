import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  MessageSquareText,
  PenLine,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useGame } from '../../context/GameContext';
import { SPANISH_SPECIAL_CHARS, THEME_LABELS, WRITING_DATA } from '../../data';
import type { SessionResult, WritingEvaluation } from '../../types/game';
import { selectBalancedBySubtype } from '../../utils/selectors';
import { soundEngine } from '../../utils/sound';
import { speakSpanish, stopSpeaking } from '../../utils/speech';
import { evaluateWriting } from '../../utils/textCompare';
import { SessionHeader } from '../common/SessionHeader';
import { SessionSummary } from '../common/SessionSummary';

const QUESTIONS_PER_SESSION = 12;

export function AccentMasterGame() {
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

  const activeLevel = getLevelForMode('accent_master');
  const isAdaptive = levelMode === 'adaptive' && progress.skillProfile !== null;

  const createRound = (
    hist: typeof progress.questionHistory,
    sessionCounter: number,
    excludeIds: readonly string[]
  ) => {
    const picked = selectBalancedBySubtype(
      WRITING_DATA,
      activeLevel,
      selectedTheme,
      QUESTIONS_PER_SESSION,
      'translate_full',
      'dialogue_blank',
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

  const inputRef = useRef<HTMLInputElement | null>(null);

  const [index, setIndex] = useState(0);
  const [answerText, setAnswerText] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [evaluation, setEvaluation] = useState<WritingEvaluation | null>(null);

  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(1);
  const [sessionXp, setSessionXp] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [mistakeCount, setMistakeCount] = useState(0);
  const [summary, setSummary] = useState<SessionResult | null>(null);

  const current = questions[index];

  useEffect(() => {
    if (!summary && evaluation === null) {
      inputRef.current?.focus();
    }
  }, [index, summary, evaluation]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const insertCharAtCursor = (char: string) => {
    soundEngine.playClick();
    const input = inputRef.current;
    if (!input) {
      setAnswerText((prev) => prev + char);
      return;
    }
    const start = input.selectionStart ?? answerText.length;
    const end = input.selectionEnd ?? answerText.length;
    const nextValue = answerText.slice(0, start) + char + answerText.slice(end);
    setAnswerText(nextValue);

    window.requestAnimationFrame(() => {
      input.focus();
      const pos = start + char.length;
      input.setSelectionRange(pos, pos);
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!current || evaluation !== null || !answerText.trim()) return;

    const result = evaluateWriting(
      answerText,
      current.expectedEs,
      current.acceptedVariants
    );
    setEvaluation(result);
    recordQuestionAttempt(current.id, result.verdict !== 'wrong');

    if (result.verdict === 'exact') {
      const nextCombo = combo + 1;
      const xpGain = 18 + Math.min(nextCombo, 4) * 3;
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
      awardXp(xpGain, 'accent_master', true);
      recordCombo(nextCombo);
    } else if (result.verdict === 'accent_warning') {
      // Semi-correct! Partial XP, no heart lost, clear accent warning
      soundEngine.playPartial();
      const xpGain = 10;
      setSessionXp((x) => x + xpGain);
      setCorrectCount((c) => c + 1);
      awardXp(xpGain, 'accent_master', true);
    } else {
      soundEngine.playWrong();
      setCombo(0);
      setMistakeCount((m) => m + 1);
      loseHeart();
      recordMistake({
        id: `write-${current.id}`,
        mode: 'accent_master',
        level: current.level,
        theme: current.theme,
        prompt:
          current.type === 'dialogue_blank' && current.sentenceWithBlank
            ? `${current.promptTr} (${current.sentenceWithBlank})`
            : `İspanyolca yaz: "${current.promptTr}"`,
        expectedAnswer: current.expectedEs,
        audioText: current.expectedEs,
        explanation: current.hintTr,
        sourceItemId: current.id,
      });
    }
  };

  const handleNext = () => {
    stopSpeaking();
    if (index + 1 < questions.length) {
      setIndex((i) => i + 1);
      setAnswerText('');
      setShowHint(false);
      setEvaluation(null);
    } else {
      const bonus = correctCount === questions.length ? 25 : 0;
      completeSession('accent_master', {
        score: sessionXp + bonus,
        bonusXp: bonus,
      });
      setSummary({
        mode: 'accent_master',
        modeTitleTr: 'Çeviri Sprinti',
        earnedXp: sessionXp + bonus,
        correctCount,
        totalCount: questions.length,
        bestCombo,
        newMistakesCount: mistakeCount,
        bonusLabel: bonus > 0 ? 'Aksan Ustası Bonusu: +25 XP!' : undefined,
      });
    }
  };

  const resetSession = () => {
    setRound((prev) =>
      createRound(progress.questionHistory, progress.sessionCounter, prev.itemIds)
    );
    setIndex(0);
    setAnswerText('');
    setShowHint(false);
    setEvaluation(null);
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

  const answered = evaluation !== null;
  const fullAudioSentence =
    current.type === 'dialogue_blank' && current.sentenceWithBlank
      ? current.sentenceWithBlank.replace('___', current.expectedEs).replace(/^—\s*/, '')
      : current.expectedEs;

  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <SessionHeader
        title="Çeviri Sprinti"
        subtitle={`${isAdaptive ? `🎯 Kişisel Seviye: ${activeLevel}` : `Seviye ${activeLevel}`} · ${THEME_LABELS[current.theme]} · ${
          current.type === 'dialogue_blank' ? 'Diyalog Tamamlama' : 'Tam Çeviri'
        }`}
        current={index + (answered ? 1 : 0)}
        total={questions.length}
        combo={combo}
        sessionXp={sessionXp}
      />

      <section
        key={current.id}
        className={`arcade-card animate-card-in rounded-3xl p-5 sm:p-7 ${
          evaluation?.verdict === 'wrong' ? 'animate-shake' : ''
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#D94862]/14 px-3 py-1.5 text-xs font-extrabold text-[#B8324B] dark:text-[#FDA4AF]">
              {current.type === 'dialogue_blank' ? (
                <MessageSquareText className="h-3.5 w-3.5" />
              ) : (
                <PenLine className="h-3.5 w-3.5" />
              )}
              <span>
                {current.type === 'dialogue_blank'
                  ? 'Boşluklu Diyalog'
                  : 'Türkçeden İspanyolcaya Yaz'}
              </span>
            </span>
            {reinforcedIds.has(current.id) && (
              <span className="rounded-lg bg-[#F5B700]/20 px-2 py-0.5 text-[11px] font-extrabold text-[#B45309] dark:text-[#F5B700]">
                🔁 Pekiştirme
              </span>
            )}
          </div>

          {!answered && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setShowHint((h) => !h);
              }}
              className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-bold text-[#D97706] transition hover:brightness-95 dark:text-[#F5B700]"
            >
              <Lightbulb className="h-3.5 w-3.5" />
              <span>{showHint ? 'İpucunu Gizle' : 'İpucu Al'}</span>
            </button>
          )}
        </div>

        {/* Prompt Display */}
        <div className="mt-4 rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] p-5">
          {current.type === 'dialogue_blank' && current.dialogueContextEs && (
            <div className="mb-3 space-y-2">
              <p className="rounded-xl bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-bold text-[var(--ink-secondary)]">
                {current.dialogueContextEs}
              </p>
              {current.sentenceWithBlank && (
                <p className="font-display rounded-xl border-2 border-dashed border-[#D94862]/45 bg-[var(--bg-surface)] px-3.5 py-2.5 text-lg font-bold text-[var(--ink-primary)] sm:text-xl">
                  {current.sentenceWithBlank}
                </p>
              )}
            </div>
          )}

          <p
            className={`${
              current.type === 'translate_full'
                ? 'font-display text-center text-2xl font-bold text-[var(--ink-primary)] sm:text-3xl'
                : 'text-sm font-bold text-[var(--ink-primary)]'
            }`}
          >
            {current.type === 'translate_full' ? `🇹🇷 “${current.promptTr}”` : current.promptTr}
          </p>

          {showHint && !answered && (
            <p className="animate-pop-in mt-3 rounded-xl bg-[#F5B700]/15 px-3.5 py-2 text-xs font-bold text-[var(--ink-primary)]">
              💡 {current.hintTr}
            </p>
          )}
        </div>

        {/* Input & Special Spanish Character Keypad */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label htmlFor="writing-answer-input" className="sr-only">
              İspanyolca cevabın
            </label>
            <input
              ref={inputRef}
              id="writing-answer-input"
              type="text"
              disabled={answered}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
              placeholder={
                current.type === 'dialogue_blank'
                  ? 'Eksik İspanyolca kelimeyi yaz...'
                  : 'İspanyolca çeviriyi buraya yaz...'
              }
              className="w-full rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-surface)] px-4 py-3.5 text-lg font-bold text-[var(--ink-primary)] outline-none transition placeholder:text-[var(--ink-secondary)]/55 focus:border-[#D94862] disabled:opacity-70"
            />
          </div>

          {/* One-Click Spanish Character Keypad */}
          <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] p-3">
            <div className="mb-2 flex items-center justify-between text-[11px] font-bold text-[var(--ink-secondary)]">
              <span>İspanyolca Özel Karakter Tuş Takımı (Tek tıkla ekle)</span>
              <span>es-ES</span>
            </div>
            <div className="grid grid-cols-8 gap-1.5 sm:gap-2">
              {SPANISH_SPECIAL_CHARS.map((char) => (
                <button
                  key={char}
                  id={`spanish-key-${char}`}
                  type="button"
                  disabled={answered}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => insertCharAtCursor(char)}
                  style={{ ['--btn-shadow' as string]: 'var(--border-warm)' }}
                  className="arcade-btn font-display flex h-11 items-center justify-center rounded-xl border-2 border-[var(--border-warm)] bg-[var(--bg-surface)] text-lg font-bold text-[var(--ink-primary)] hover:border-[#D94862] disabled:opacity-50"
                  aria-label={`Özel karakter ekle: ${char}`}
                >
                  {char}
                </button>
              ))}
            </div>
          </div>

          {!answered && (
            <button
              id="writing-check-btn"
              type="submit"
              disabled={!answerText.trim()}
              style={{ ['--btn-shadow' as string]: '#A62D43' }}
              className="arcade-btn w-full rounded-2xl bg-[#D94862] px-5 py-3.5 text-sm font-extrabold text-white disabled:opacity-50"
            >
              Cevabı Kontrol Et
            </button>
          )}
        </form>

        {/* Verdict Feedback Panel */}
        {evaluation && (
          <div
            id="writing-feedback-box"
            className={`animate-pop-in mt-5 rounded-2xl border-2 p-4 ${
              evaluation.verdict === 'exact'
                ? 'border-[#22A06B]/55 bg-[#22A06B]/10'
                : evaluation.verdict === 'accent_warning'
                  ? 'border-[#E68A00]/65 bg-[#F5B700]/16'
                  : 'border-[#DC3B4B]/55 bg-[#DC3B4B]/10'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {evaluation.verdict === 'exact' && (
                  <CheckCircle2 className="h-5 w-5 text-[#22A06B]" />
                )}
                {evaluation.verdict === 'accent_warning' && (
                  <AlertCircle className="h-5 w-5 text-[#D97706]" />
                )}
                {evaluation.verdict === 'wrong' && (
                  <XCircle className="h-5 w-5 text-[#DC3B4B]" />
                )}

                <p
                  className={`font-display text-base font-bold ${
                    evaluation.verdict === 'exact'
                      ? 'text-[#177A50] dark:text-[#4ADE80]'
                      : evaluation.verdict === 'accent_warning'
                        ? 'text-[#B45309] dark:text-[#FDE68A]'
                        : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                  }`}
                >
                  {evaluation.verdict === 'accent_warning'
                    ? '⚠️ Çok yaklaştın, aksana dikkat! (Yarı Doğru · +10 XP)'
                    : evaluation.feedbackTr}
                </p>
              </div>

              <button
                type="button"
                onClick={() => speakSpanish(fullAudioSentence)}
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-bold text-[#14A3A8]"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Dinle
              </button>
            </div>

            <div className="mt-2.5 space-y-1.5 text-sm">
              <p className="font-extrabold text-[var(--ink-primary)]">
                Doğru yazılış: <span className="text-[#14A3A8]">{evaluation.matchedTarget}</span>
              </p>

              {evaluation.verdict === 'accent_warning' && evaluation.missingAccents.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-xs font-bold text-[var(--ink-secondary)]">
                    Eksik aksanlar:
                  </span>
                  {evaluation.missingAccents.map((diff) => (
                    <span
                      key={diff}
                      className="rounded-lg bg-[#F5B700]/30 px-2.5 py-0.5 text-xs font-extrabold text-[#251A14] dark:text-[#FEF3C7]"
                    >
                      {diff}
                    </span>
                  ))}
                </div>
              )}

              <p className="pt-1 text-xs font-semibold text-[var(--ink-secondary)]">
                💡 {current.hintTr}
              </p>
            </div>

            <button
              id="writing-next-btn"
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
