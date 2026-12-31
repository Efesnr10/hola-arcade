import { Clock, Flame, Volume2, Zap } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGame } from '../../context/GameContext';
import { THEME_LABELS, VOCAB_DATA } from '../../data';
import type { SessionResult, VocabItem } from '../../types/game';
import { selectFilteredItems } from '../../utils/selectors';
import { soundEngine } from '../../utils/sound';
import { speakSpanish, stopSpeaking } from '../../utils/speech';
import { shuffleArray } from '../../utils/textCompare';
import { SessionHeader } from '../common/SessionHeader';
import { SessionSummary } from '../common/SessionSummary';

const TOTAL_WAVES = 4;
const PAIRS_PER_WAVE = 5;
const INITIAL_SECONDS = 85;

interface WaveState {
  leftItems: VocabItem[];
  rightItems: VocabItem[];
}

function buildWaves(items: VocabItem[]): WaveState[] {
  const waves: WaveState[] = [];
  for (let w = 0; w < TOTAL_WAVES; w++) {
    const slice = items.slice(w * PAIRS_PER_WAVE, (w + 1) * PAIRS_PER_WAVE);
    if (slice.length > 0) {
      waves.push({
        leftItems: shuffleArray(slice),
        rightItems: shuffleArray(slice),
      });
    }
  }
  return waves;
}

export function MatchRushGame() {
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

  const activeLevel = getLevelForMode('match_rush');
  const isAdaptive = levelMode === 'adaptive' && progress.skillProfile !== null;

  const createRound = useCallback(
    (
      history: typeof progress.questionHistory,
      sessionCounter: number,
      excludeIds: readonly string[]
    ) => {
      const pool = selectFilteredItems(
        VOCAB_DATA,
        activeLevel,
        selectedTheme,
        TOTAL_WAVES * PAIRS_PER_WAVE,
        {
          history,
          sessionCounter,
          excludeIds,
          maxReinforce: 1,
        }
      );
      return {
        roundId: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        itemIds: pool.map((i) => i.id),
        waves: buildWaves(pool),
      };
    },
    [activeLevel, selectedTheme]
  );

  const [round, setRound] = useState(() =>
    createRound(progress.questionHistory, progress.sessionCounter, [])
  );
  const recordedRoundRef = useRef<string | null>(null);

  useEffect(() => {
    if (recordedRoundRef.current === round.roundId) return;
    recordedRoundRef.current = round.roundId;
    recordPresentedQuestions(round.itemIds);
  }, [round.roundId, round.itemIds, recordPresentedQuestions]);

  const waves = round.waves;

  const totalPairs = useMemo(
    () => waves.reduce((sum, w) => sum + w.leftItems.length, 0),
    [waves]
  );

  const [waveIdx, setWaveIdx] = useState(0);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [selectedRightId, setSelectedRightId] = useState<string | null>(null);
  const [errorPair, setErrorPair] = useState<{ left: string; right: string } | null>(null);

  const [secondsLeft, setSecondsLeft] = useState(INITIAL_SECONDS);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(1);
  const [sessionXp, setSessionXp] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [mistakeCount, setMistakeCount] = useState(0);
  const [lastMatchedItem, setLastMatchedItem] = useState<VocabItem | null>(null);
  const [floatingXp, setFloatingXp] = useState<{ id: number; text: string } | null>(null);
  const [summary, setSummary] = useState<SessionResult | null>(null);

  const currentWave = waves[waveIdx];

  const finishGame = useCallback(
    (finalXp: number, finalCorrect: number, finalBestCombo: number, finalMistakes: number, timedOut = false) => {
      stopSpeaking();
      const timeBonus = timedOut ? 0 : Math.min(30, Math.floor(secondsLeft / 3));
      const totalEarned = finalXp + timeBonus;
      completeSession('match_rush', {
        score: totalEarned,
        bonusXp: timeBonus,
      });
      setSummary({
        mode: 'match_rush',
        modeTitleTr: 'Hızlı Eşleştirme',
        earnedXp: totalEarned,
        correctCount: finalCorrect,
        totalCount: finalCorrect + finalMistakes || totalPairs,
        bestCombo: finalBestCombo,
        newMistakesCount: finalMistakes,
        bonusLabel:
          timeBonus > 0
            ? `Hız Bonusu: +${timeBonus} XP (${secondsLeft} sn kaldı!)`
            : timedOut
              ? 'Süre Doldu — Harika Mücadele!'
              : undefined,
      });
    },
    [completeSession, secondsLeft, totalPairs]
  );

  // Countdown clock
  useEffect(() => {
    if (summary) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          window.clearInterval(timer);
          window.setTimeout(() => {
            finishGame(sessionXp, correctCount, bestCombo, mistakeCount, true);
          }, 0);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [summary, finishGame, sessionXp, correctCount, bestCombo, mistakeCount]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const resetSession = () => {
    setRound((prev) =>
      createRound(progress.questionHistory, progress.sessionCounter, prev.itemIds)
    );
    setWaveIdx(0);
    setMatchedIds([]);
    setSelectedLeftId(null);
    setSelectedRightId(null);
    setErrorPair(null);
    setSecondsLeft(INITIAL_SECONDS);
    setCombo(0);
    setBestCombo(1);
    setSessionXp(0);
    setCorrectCount(0);
    setMistakeCount(0);
    setLastMatchedItem(null);
    setFloatingXp(null);
    setSummary(null);
  };

  const evaluatePair = (leftId: string, rightId: string) => {
    if (!currentWave) return;
    const leftItem = currentWave.leftItems.find((i) => i.id === leftId);
    if (!leftItem) return;

    if (leftId === rightId) {
      const nextCombo = combo + 1;
      const multiplier = Math.min(4, Math.max(1, nextCombo >= 4 ? 4 : nextCombo));
      const gainedXp = 10 * multiplier;

      if (nextCombo >= 2) {
        soundEngine.playCombo(multiplier);
      } else {
        soundEngine.playMatch();
      }
      if (multiplier === 4) {
        triggerConfetti();
      }

      const nextBestCombo = Math.max(bestCombo, nextCombo);
      const nextSessionXp = sessionXp + gainedXp;
      const nextCorrect = correctCount + 1;

      setCombo(nextCombo);
      setBestCombo(nextBestCombo);
      setSessionXp(nextSessionXp);
      setCorrectCount(nextCorrect);
      setLastMatchedItem(leftItem);
      setFloatingXp({
        id: Date.now(),
        text: multiplier > 1 ? `+${gainedXp} XP (x${multiplier}!)` : `+${gainedXp} XP`,
      });

      awardXp(gainedXp, 'match_rush', true);
      recordCombo(nextCombo);
      recordQuestionAttempt(leftItem.id, true);

      const nextMatched = [...matchedIds, leftId];
      setMatchedIds(nextMatched);
      setSelectedLeftId(null);
      setSelectedRightId(null);

      // Wave cleared?
      if (nextMatched.length === currentWave.leftItems.length) {
        if (waveIdx + 1 < waves.length) {
          triggerConfetti();
          window.setTimeout(() => {
            setWaveIdx((w) => w + 1);
            setMatchedIds([]);
            setSecondsLeft((s) => s + 10);
          }, 520);
        } else {
          window.setTimeout(() => {
            finishGame(nextSessionXp, nextCorrect, nextBestCombo, mistakeCount, false);
          }, 500);
        }
      }
    } else {
      // Mismatch
      soundEngine.playWrong();
      setCombo(0);
      setMistakeCount((m) => m + 1);
      setErrorPair({ left: leftId, right: rightId });
      loseHeart();
      recordQuestionAttempt(leftItem.id, false);

      recordMistake({
        id: `match-${leftItem.id}`,
        mode: 'match_rush',
        level: leftItem.level,
        theme: leftItem.theme,
        prompt: `"${leftItem.es}" kelimesinin Türkçe anlamı nedir?`,
        expectedAnswer: `${leftItem.tr} (${leftItem.emoji})`,
        audioText: leftItem.es,
        explanation: `Örnek: ${leftItem.exampleEs} — ${leftItem.exampleTr}`,
        sourceItemId: leftItem.id,
      });

      window.setTimeout(() => {
        setErrorPair(null);
        setSelectedLeftId(null);
        setSelectedRightId(null);
      }, 480);
    }
  };

  const handleSelectLeft = (id: string) => {
    if (matchedIds.includes(id) || errorPair) return;
    soundEngine.playClick();
    if (selectedRightId) {
      setSelectedLeftId(id);
      evaluatePair(id, selectedRightId);
    } else {
      setSelectedLeftId((prev) => (prev === id ? null : id));
    }
  };

  const handleSelectRight = (id: string) => {
    if (matchedIds.includes(id) || errorPair) return;
    soundEngine.playClick();
    if (selectedLeftId) {
      setSelectedRightId(id);
      evaluatePair(selectedLeftId, id);
    } else {
      setSelectedRightId((prev) => (prev === id ? null : id));
    }
  };

  if (summary) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-6">
        <SessionSummary result={summary} onReplay={resetSession} />
      </main>
    );
  }

  const multiplier = Math.min(4, Math.max(1, combo >= 4 ? 4 : combo));
  const timerUrgent = secondsLeft <= 12;

  return (
    <main className="mx-auto max-w-4xl px-4 py-6">
      <SessionHeader
        title="Hızlı Eşleştirme"
        subtitle={`${isAdaptive ? `🎯 Kişisel Seviye: ${activeLevel}` : `Seviye ${activeLevel}`} · Dalga ${waveIdx + 1}/${waves.length}`}
        current={correctCount}
        total={totalPairs}
        combo={combo}
        sessionXp={sessionXp}
        rightExtra={
          <div
            id="match-timer"
            className={`flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition ${
              timerUrgent
                ? 'animate-pulse border-[#DC3B4B] bg-[#DC3B4B] text-white'
                : 'border-[var(--border-warm)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>{secondsLeft} sn</span>
          </div>
        }
      />

      {/* Combo Multiplier Bar & Floating XP */}
      <div className="relative mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-surface)] px-4 py-3">
        <div className="flex items-center gap-2 text-xs font-bold text-[var(--ink-secondary)]">
          <span>İspanyolca kelimeyi seç, sonra Türkçe karşılığıyla eşleştir!</span>
        </div>

        <div className="flex items-center gap-1.5">
          {[1, 2, 3, 4].map((step) => {
            const lit = multiplier >= step && combo >= (step === 1 ? 0 : step);
            return (
              <span
                key={step}
                className={`flex items-center gap-0.5 rounded-lg px-2 py-1 text-xs font-extrabold transition ${
                  lit
                    ? step === 4
                      ? 'bg-[#E85D3F] text-white shadow-xs'
                      : 'bg-[#F5B700] text-[#251A14]'
                    : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]/60'
                }`}
              >
                {step >= 2 && <Flame className="h-3 w-3" />}x{step}
              </span>
            );
          })}
        </div>

        {floatingXp && (
          <div
            key={floatingXp.id}
            className="animate-float-xp pointer-events-none absolute right-6 -top-4 flex items-center gap-1 rounded-full bg-[#22A06B] px-3 py-1 text-xs font-extrabold text-white shadow-md"
          >
            <Zap className="h-3.5 w-3.5 fill-current" />
            {floatingXp.text}
          </div>
        )}
      </div>

      {/* Matching Columns */}
      {currentWave && (
        <section
          key={waveIdx}
          className="animate-card-in grid grid-cols-2 gap-3 sm:gap-5"
          aria-label="Eşleştirme Kartları"
        >
          {/* Left Column: Spanish */}
          <div className="space-y-3">
            <h2 className="text-center text-xs font-extrabold uppercase tracking-wider text-[#E85D3F]">
              🇪🇸 İspanyolca
            </h2>
            {currentWave.leftItems.map((item) => {
              const isMatched = matchedIds.includes(item.id);
              const isSelected = selectedLeftId === item.id;
              const isWrong = errorPair?.left === item.id;

              return (
                <div
                  key={item.id}
                  className={`relative flex items-center rounded-2xl border-2 transition-all ${
                    isMatched
                      ? 'scale-95 border-[#22A06B]/40 bg-[#22A06B]/12 opacity-45'
                      : isWrong
                        ? 'animate-shake border-[#DC3B4B] bg-[#DC3B4B]/12'
                        : isSelected
                          ? 'border-[#E85D3F] bg-[#E85D3F]/12 shadow-[0_4px_0_0_#E85D3F]'
                          : 'border-[var(--border-warm)] bg-[var(--bg-surface)] shadow-[0_3px_0_0_var(--border-warm)] hover:border-[#E85D3F]/70'
                  }`}
                >
                  <button
                    id={`match-es-${item.id}`}
                    type="button"
                    disabled={isMatched}
                    onClick={() => handleSelectLeft(item.id)}
                    className="flex min-h-[68px] flex-1 flex-col justify-center px-3.5 py-3 text-left sm:px-4"
                  >
                    <span className="font-display text-base font-bold text-[var(--ink-primary)] sm:text-lg">
                      {item.es}
                    </span>
                    <span className="text-[11px] font-semibold text-[var(--ink-secondary)]">
                      {THEME_LABELS[item.theme]}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      speakSpanish(item.es, { rate: 1.0 });
                    }}
                    aria-label={`${item.es} telaffuzunu dinle`}
                    title="Telaffuzu dinle"
                    className="mr-2.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[#14A3A8] transition hover:bg-[#14A3A8] hover:text-white active:scale-90"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Right Column: Turkish + Emoji */}
          <div className="space-y-3">
            <h2 className="text-center text-xs font-extrabold uppercase tracking-wider text-[#14A3A8]">
              🇹🇷 Türkçe Karşılık
            </h2>
            {currentWave.rightItems.map((item) => {
              const isMatched = matchedIds.includes(item.id);
              const isSelected = selectedRightId === item.id;
              const isWrong = errorPair?.right === item.id;

              return (
                <button
                  key={item.id}
                  id={`match-tr-${item.id}`}
                  type="button"
                  disabled={isMatched}
                  onClick={() => handleSelectRight(item.id)}
                  className={`flex min-h-[68px] w-full items-center gap-3 rounded-2xl border-2 px-3.5 py-3 text-left transition-all sm:px-4 ${
                    isMatched
                      ? 'scale-95 border-[#22A06B]/40 bg-[#22A06B]/12 opacity-45'
                      : isWrong
                        ? 'animate-shake border-[#DC3B4B] bg-[#DC3B4B]/12'
                        : isSelected
                          ? 'border-[#14A3A8] bg-[#14A3A8]/12 shadow-[0_4px_0_0_#14A3A8]'
                          : 'border-[var(--border-warm)] bg-[var(--bg-surface)] shadow-[0_3px_0_0_var(--border-warm)] hover:border-[#14A3A8]/70'
                  }`}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-2xl">
                    {item.emoji}
                  </span>
                  <span className="text-sm font-bold leading-snug text-[var(--ink-primary)] sm:text-base">
                    {item.tr}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Contextual Example Strip after each match */}
      {lastMatchedItem && (
        <div
          key={lastMatchedItem.id}
          className="animate-pop-in mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#22A06B]/40 bg-[#22A06B]/10 px-4 py-3"
        >
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold text-[#177A50] dark:text-[#4ADE80]">
              {lastMatchedItem.emoji} {lastMatchedItem.es} = {lastMatchedItem.tr}
            </p>
            <p className="mt-0.5 text-sm font-bold text-[var(--ink-primary)]">
              “{lastMatchedItem.exampleEs}”
            </p>
            <p className="text-xs text-[var(--ink-secondary)]">
              {lastMatchedItem.exampleTr}
            </p>
          </div>
          <button
            type="button"
            onClick={() => speakSpanish(lastMatchedItem.exampleEs)}
            className="flex items-center gap-1.5 rounded-xl bg-[#22A06B] px-3 py-2 text-xs font-extrabold text-white transition hover:brightness-105 active:scale-95"
          >
            <Volume2 className="h-3.5 w-3.5" />
            <span>Örneği Dinle</span>
          </button>
        </div>
      )}
    </main>
  );
}
