import {
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  Puzzle,
  RotateCcw,
  Swords,
  Timer,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useGame } from '../../context/GameContext';
import { GRAMMAR_DATA, THEME_LABELS } from '../../data';
import type { GrammarItem, SessionResult } from '../../types/game';
import { selectBalancedBySubtype } from '../../utils/selectors';
import { soundEngine } from '../../utils/sound';
import { speakSpanish, stopSpeaking } from '../../utils/speech';
import { normalizeStrictAccents, shuffleArray } from '../../utils/textCompare';
import { SessionHeader } from '../common/SessionHeader';
import { SessionSummary } from '../common/SessionSummary';

const QUESTIONS_PER_SESSION = 12;
const DUEL_SPEED_SECONDS = 15;

interface TokenChip {
  uid: string;
  word: string;
}

interface PreparedGrammarQuestion {
  item: GrammarItem;
  shuffledOptions: string[];
  tokenPool: TokenChip[];
  isReinforcement: boolean;
}

export function GrammarLabGame() {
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

  const activeLevel = getLevelForMode('grammar_lab');
  const isAdaptive = levelMode === 'adaptive' && progress.skillProfile !== null;

  const createRound = (
    hist: typeof progress.questionHistory,
    sessionCounter: number,
    excludeIds: readonly string[]
  ) => {
    const picked = selectBalancedBySubtype(
      GRAMMAR_DATA,
      activeLevel,
      selectedTheme,
      QUESTIONS_PER_SESSION,
      'sentence_builder',
      'rule_duel',
      {
        history: hist,
        sessionCounter,
        excludeIds,
      }
    );

    const prepared: PreparedGrammarQuestion[] = picked.map((item) => {
      const shuffledOptions = item.options ? shuffleArray(item.options) : [];
      const rawTokens = [
        ...(item.targetTokens ?? []),
        ...(item.distractorTokens ?? []),
      ];
      const tokenPool = shuffleArray(
        rawTokens.map((word, i) => ({ uid: `${item.id}-tok-${i}`, word }))
      );
      return {
        item,
        shuffledOptions,
        tokenPool,
        isReinforcement: hist[item.id]?.lastCorrect === false,
      };
    });

    return {
      roundId: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      itemIds: picked.map((i) => i.id),
      questions: prepared,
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

  const [index, setIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [placedTokens, setPlacedTokens] = useState<TokenChip[]>([]);
  const [checkedStatus, setCheckedStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [speedTimer, setSpeedTimer] = useState(DUEL_SPEED_SECONDS);
  const [speedBonusEarned, setSpeedBonusEarned] = useState(false);

  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(1);
  const [sessionXp, setSessionXp] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [mistakeCount, setMistakeCount] = useState(0);
  const [summary, setSummary] = useState<SessionResult | null>(null);

  const current = questions[index];

  // Speed bonus countdown for rule_duel questions
  useEffect(() => {
    if (!current || summary || checkedStatus !== 'idle') return;
    if (current.item.type !== 'rule_duel') return;
    if (speedTimer <= 0) return;

    const interval = window.setInterval(() => {
      setSpeedTimer((t) => Math.max(0, t - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [current, summary, checkedStatus, speedTimer]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const registerOutcome = (isCorrect: boolean, isFastDuel = false) => {
    if (!current) return;
    setCheckedStatus(isCorrect ? 'correct' : 'wrong');
    recordQuestionAttempt(current.item.id, isCorrect);

    if (isCorrect) {
      const nextCombo = combo + 1;
      const speedBonus = isFastDuel ? 5 : 0;
      const xpGain = 15 + Math.min(nextCombo, 4) * 3 + speedBonus;
      setSpeedBonusEarned(isFastDuel);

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
      awardXp(xpGain, 'grammar_lab', true);
      recordCombo(nextCombo);
    } else {
      soundEngine.playWrong();
      setCombo(0);
      setSpeedBonusEarned(false);
      setMistakeCount((m) => m + 1);
      loseHeart();
      recordMistake({
        id: `grammar-${current.item.id}`,
        mode: 'grammar_lab',
        level: current.item.level,
        theme: current.item.theme,
        prompt:
          current.item.type === 'rule_duel' && current.item.sentenceWithBlank
            ? `${current.item.categoryLabelTr}: ${current.item.sentenceWithBlank}`
            : current.item.promptTr,
        expectedAnswer: current.item.correctAnswer,
        audioText: current.item.fullSentenceEs,
        explanation: current.item.grammarTipTr,
        sourceItemId: current.item.id,
      });
    }
  };

  const handleRuleChoice = (option: string) => {
    if (!current || checkedStatus !== 'idle') return;
    setSelectedChoice(option);
    const isCorrect = option === current.item.correctAnswer;
    registerOutcome(isCorrect, isCorrect && speedTimer > 0);
  };

  const handleAddToken = (chip: TokenChip) => {
    if (checkedStatus !== 'idle') return;
    soundEngine.playClick();
    setPlacedTokens((prev) => [...prev, chip]);
  };

  const handleRemoveToken = (uid: string) => {
    if (checkedStatus !== 'idle') return;
    soundEngine.playClick();
    setPlacedTokens((prev) => prev.filter((c) => c.uid !== uid));
  };

  const handleCheckSentence = () => {
    if (!current || checkedStatus !== 'idle' || placedTokens.length === 0) return;
    const built = placedTokens.map((t) => t.word).join(' ');
    const isCorrect =
      normalizeStrictAccents(built) === normalizeStrictAccents(current.item.correctAnswer);
    registerOutcome(isCorrect, false);
  };

  const handleNext = () => {
    stopSpeaking();
    if (index + 1 < questions.length) {
      setIndex((i) => i + 1);
      setSelectedChoice(null);
      setPlacedTokens([]);
      setCheckedStatus('idle');
      setSpeedTimer(DUEL_SPEED_SECONDS);
      setSpeedBonusEarned(false);
    } else {
      const bonus = correctCount === questions.length ? 25 : 0;
      completeSession('grammar_lab', {
        score: sessionXp + bonus,
        bonusXp: bonus,
      });
      setSummary({
        mode: 'grammar_lab',
        modeTitleTr: 'Cümle İnşaatı & Fiil Düellosu',
        earnedXp: sessionXp + bonus,
        correctCount,
        totalCount: questions.length,
        bestCombo,
        newMistakesCount: mistakeCount,
        bonusLabel: bonus > 0 ? 'Kusursuz Gramer Mimarı: +25 XP!' : undefined,
      });
    }
  };

  const resetSession = () => {
    setRound((prev) =>
      createRound(progress.questionHistory, progress.sessionCounter, prev.itemIds)
    );
    setIndex(0);
    setSelectedChoice(null);
    setPlacedTokens([]);
    setCheckedStatus('idle');
    setSpeedTimer(DUEL_SPEED_SECONDS);
    setSpeedBonusEarned(false);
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

  const { item } = current;
  const answered = checkedStatus !== 'idle';
  const placedIds = new Set(placedTokens.map((t) => t.uid));

  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <SessionHeader
        title="Cümle İnşaatı & Fiil Düellosu"
        subtitle={`${isAdaptive ? `🎯 Kişisel Seviye: ${activeLevel}` : `Seviye ${activeLevel}`} · ${THEME_LABELS[item.theme]} · ${item.categoryLabelTr}`}
        current={index + (answered ? 1 : 0)}
        total={questions.length}
        combo={combo}
        sessionXp={sessionXp}
      />

      <section
        key={item.id}
        className={`arcade-card animate-card-in rounded-3xl p-5 sm:p-7 ${
          checkedStatus === 'wrong' ? 'animate-shake' : ''
        }`}
      >
        {/* Top Mode Pill + Speed Bar for Rule Duel */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold ${
                item.type === 'rule_duel'
                  ? 'bg-[#E85D3F]/14 text-[#C44226] dark:text-[#FCA5A5]'
                  : 'bg-[#22A06B]/14 text-[#177A50] dark:text-[#4ADE80]'
              }`}
            >
              {item.type === 'rule_duel' ? (
                <Swords className="h-3.5 w-3.5" />
              ) : (
                <Puzzle className="h-3.5 w-3.5" />
              )}
              <span>
                {item.type === 'rule_duel'
                  ? `Hızlı Düello · ${item.categoryLabelTr}`
                  : 'Cümle İnşaatı'}
              </span>
            </span>
            {current.isReinforcement && (
              <span className="rounded-lg bg-[#F5B700]/20 px-2 py-0.5 text-[11px] font-extrabold text-[#B45309] dark:text-[#F5B700]">
                🔁 Pekiştirme
              </span>
            )}
          </div>

          {item.type === 'rule_duel' && (
            <div className="flex items-center gap-2">
              <Timer className="h-4 w-4 text-[#E08E00]" />
              <div className="h-2 w-24 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                <div
                  className="h-full rounded-full bg-[#F5B700] transition-all duration-1000"
                  style={{ width: `${(speedTimer / DUEL_SPEED_SECONDS) * 100}%` }}
                />
              </div>
              <span className="text-xs font-extrabold text-[var(--ink-secondary)]">
                {speedTimer > 0 ? `+5 XP (${speedTimer}s)` : 'Normal XP'}
              </span>
            </div>
          )}
        </div>

        <h2 className="font-display mt-4 text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
          {item.promptTr}
        </h2>

        {/* SUB-MECHANIC A: RULE DUEL */}
        {item.type === 'rule_duel' && item.sentenceWithBlank && (
          <>
            <div className="mt-4 rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] px-5 py-6 text-center">
              <p className="font-display text-xl font-bold leading-relaxed text-[var(--ink-primary)] sm:text-2xl">
                {item.sentenceWithBlank.split('___').map((part, i, arr) => (
                  <span key={i}>
                    {part}
                    {i < arr.length - 1 && (
                      <span
                        className={`mx-1.5 inline-block min-w-[78px] rounded-xl border-b-2 px-3 py-0.5 ${
                          answered
                            ? checkedStatus === 'correct'
                              ? 'border-[#22A06B] bg-[#22A06B]/18 text-[#177A50] dark:text-[#4ADE80]'
                              : 'border-[#DC3B4B] bg-[#DC3B4B]/18 text-[#DC3B4B]'
                            : 'border-[#E85D3F] bg-[var(--bg-surface)] text-[#E85D3F]'
                        }`}
                      >
                        {answered ? item.correctAnswer : '___'}
                      </span>
                    )}
                  </span>
                ))}
              </p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              {current.shuffledOptions.map((opt, idx) => {
                const isChosen = selectedChoice === opt;
                const isRight = opt === item.correctAnswer;

                let style =
                  'border-[var(--border-warm)] bg-[var(--bg-surface)] shadow-[0_3px_0_0_var(--border-warm)] hover:border-[#22A06B]';
                if (answered) {
                  if (isRight) {
                    style =
                      'border-[#22A06B] bg-[#22A06B]/15 text-[#177A50] dark:text-[#4ADE80]';
                  } else if (isChosen) {
                    style =
                      'border-[#DC3B4B] bg-[#DC3B4B]/15 text-[#B91C1C] dark:text-[#FCA5A5]';
                  } else {
                    style = 'border-[var(--border-warm)] bg-[var(--bg-subtle)] opacity-50';
                  }
                }

                return (
                  <button
                    key={opt}
                    id={`grammar-opt-${idx}`}
                    type="button"
                    disabled={answered}
                    onClick={() => handleRuleChoice(opt)}
                    className={`flex items-center justify-between rounded-2xl border-2 px-4 py-4 text-left text-base font-extrabold transition active:translate-y-0.5 sm:text-lg ${style}`}
                  >
                    <span>{opt}</span>
                    {answered && isRight && (
                      <CheckCircle2 className="h-5 w-5 text-[#22A06B]" />
                    )}
                    {answered && isChosen && !isRight && (
                      <XCircle className="h-5 w-5 text-[#DC3B4B]" />
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* SUB-MECHANIC B: SENTENCE BUILDER */}
        {item.type === 'sentence_builder' && (
          <div className="mt-4 space-y-4">
            {/* Construction Tray */}
            <div
              id="grammar-sentence-tray"
              className={`min-h-[82px] rounded-2xl border-2 border-dashed p-3.5 transition ${
                checkedStatus === 'correct'
                  ? 'border-[#22A06B] bg-[#22A06B]/10'
                  : checkedStatus === 'wrong'
                    ? 'border-[#DC3B4B] bg-[#DC3B4B]/10'
                    : 'border-[#14A3A8]/55 bg-[var(--bg-subtle)]'
              }`}
            >
              {placedTokens.length === 0 ? (
                <p className="py-3 text-center text-sm font-semibold text-[var(--ink-secondary)]">
                  Aşağıdaki kelime bloklarına sırayla tıklayarak İspanyolca cümleyi oluştur...
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {placedTokens.map((chip) => (
                    <button
                      key={chip.uid}
                      type="button"
                      disabled={answered}
                      onClick={() => handleRemoveToken(chip.uid)}
                      className="animate-pop-in rounded-xl border-2 border-[#14A3A8] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-extrabold text-[var(--ink-primary)] shadow-[0_3px_0_0_#0C7579] transition hover:-translate-y-0.5 active:translate-y-0.5 sm:text-base"
                    >
                      {chip.word}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Word Bank */}
            <div className="flex flex-wrap justify-center gap-2.5 py-1">
              {current.tokenPool.map((chip, idx) => {
                const used = placedIds.has(chip.uid);
                return (
                  <button
                    key={chip.uid}
                    id={`grammar-token-${idx}`}
                    type="button"
                    disabled={used || answered}
                    onClick={() => handleAddToken(chip)}
                    className={`rounded-xl border-2 px-3.5 py-2 text-sm font-extrabold transition sm:text-base ${
                      used
                        ? 'border-transparent bg-[var(--bg-subtle)] text-transparent select-none'
                        : 'border-[var(--border-warm)] bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-[0_3px_0_0_var(--border-warm)] hover:border-[#22A06B] active:translate-y-0.5'
                    }`}
                  >
                    {chip.word}
                  </button>
                );
              })}
            </div>

            {item.distractorTokens && item.distractorTokens.length > 0 && !answered && (
              <p className="text-center text-xs font-semibold text-[var(--ink-secondary)]">
                👀 Dikkat: Havuzda cümleye ait olmayan 1 şaşırtmaca kelime olabilir!
              </p>
            )}

            {!answered && (
              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setPlacedTokens([]);
                  }}
                  disabled={placedTokens.length === 0}
                  className="flex items-center justify-center gap-1.5 rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] px-4 py-3 text-xs font-extrabold text-[var(--ink-primary)] disabled:opacity-45"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Temizle</span>
                </button>
                <button
                  id="grammar-check-btn"
                  type="button"
                  disabled={placedTokens.length === 0}
                  onClick={handleCheckSentence}
                  style={{ ['--btn-shadow' as string]: '#16754D' }}
                  className="arcade-btn flex-1 rounded-2xl bg-[#22A06B] px-5 py-3 text-sm font-extrabold text-white disabled:opacity-50"
                >
                  Cümleyi Kontrol Et
                </button>
              </div>
            )}
          </div>
        )}

        {/* Post-Answer Feedback & Mandatory Clear Turkish Grammar Tip */}
        {answered && (
          <div
            id="grammar-feedback-box"
            className={`animate-pop-in mt-5 rounded-2xl border-2 p-4 ${
              checkedStatus === 'correct'
                ? 'border-[#22A06B]/50 bg-[#22A06B]/10'
                : 'border-[#DC3B4B]/50 bg-[#DC3B4B]/10'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p
                className={`font-display text-base font-bold ${
                  checkedStatus === 'correct'
                    ? 'text-[#177A50] dark:text-[#4ADE80]'
                    : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                }`}
              >
                {checkedStatus === 'correct'
                  ? speedBonusEarned
                    ? '⚡ ¡Genial! Doğru +5 Hız Bonusu XP!'
                    : '✅ ¡Correcto! Cümle kusursuz!'
                  : '❌ Tam olmadı — işte kuralın özeti:'}
              </p>

              <button
                type="button"
                onClick={() => speakSpanish(item.fullSentenceEs)}
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-bold text-[#14A3A8]"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Dinle
              </button>
            </div>

            <p className="mt-2 text-sm font-extrabold text-[var(--ink-primary)]">
              🇪🇸 {item.fullSentenceEs}
            </p>

            {/* Clear 1-2 sentence Turkish grammar explanation */}
            <div className="mt-3 flex items-start gap-2 rounded-xl bg-[var(--bg-surface)] p-3 text-xs leading-relaxed font-semibold text-[var(--ink-primary)]">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#E08E00]" />
              <span>
                <strong className="text-[#E08E00]">Gramer İpucu:</strong> {item.grammarTipTr}
              </span>
            </div>

            <button
              id="grammar-next-btn"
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
