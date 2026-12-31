import { BookOpenCheck, Flame, Home, RotateCcw, Sparkles, Target, Zap } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import type { SessionResult } from '../../types/game';

interface SessionSummaryProps {
  result: SessionResult;
  onReplay: () => void;
}

export function SessionSummary({ result, onReplay }: SessionSummaryProps) {
  const { setActiveView, progress } = useGame();
  const accuracy =
    result.totalCount > 0
      ? Math.round((result.correctCount / result.totalCount) * 100)
      : 100;

  const cheerEmoji = accuracy >= 85 ? '🏆' : accuracy >= 60 ? '🌟' : '💪';
  const headline =
    accuracy >= 85
      ? '¡Fantástico! Harika Gittin!'
      : accuracy >= 60
      ? '¡Muy Bien! Çok İyi İlerleme!'
      : '¡Buen Intento! Pratikle Kusursuz Olacak!';

  return (
    <section className="animate-pop-in mx-auto max-w-xl py-4">
      <div className="arcade-card rounded-3xl p-6 text-center sm:p-8">
        <div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-3xl bg-[#F5B700]/20 text-5xl">
          {cheerEmoji}
        </div>

        <p className="text-xs font-extrabold uppercase tracking-wider text-[#14A3A8]">
          {result.modeTitleTr} Tamamlandı
        </p>
        <h2 className="font-display mt-1 text-2xl font-bold text-[var(--ink-primary)] sm:text-3xl">
          {headline}
        </h2>

        {result.bonusLabel && (
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#22A06B]/15 px-3.5 py-1 text-xs font-extrabold text-[#22A06B]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{result.bonusLabel}</span>
          </div>
        )}

        {/* Metrics Grid */}
        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] p-3.5">
            <Zap className="mx-auto mb-1 h-5 w-5 fill-[#F5B700] text-[#D97706]" />
            <div className="font-display text-2xl font-bold text-[var(--ink-primary)]">
              +{result.earnedXp}
            </div>
            <div className="text-[11px] font-bold text-[var(--ink-secondary)]">
              Kazanılan XP
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] p-3.5">
            <Target className="mx-auto mb-1 h-5 w-5 text-[#14A3A8]" />
            <div className="font-display text-2xl font-bold text-[var(--ink-primary)]">
              %{accuracy}
            </div>
            <div className="text-[11px] font-bold text-[var(--ink-secondary)]">
              Doğruluk ({result.correctCount}/{result.totalCount})
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] p-3.5">
            <Flame className="mx-auto mb-1 h-5 w-5 fill-[#E85D3F] text-[#E85D3F]" />
            <div className="font-display text-2xl font-bold text-[var(--ink-primary)]">
              x{Math.max(1, Math.min(result.bestCombo, 4))}
            </div>
            <div className="text-[11px] font-bold text-[var(--ink-secondary)]">
              En İyi Kombo
            </div>
          </div>
        </div>

        {result.clearedMistakesCount !== undefined && result.clearedMistakesCount > 0 && (
          <p className="mt-4 rounded-xl bg-[#22A06B]/12 px-4 py-2.5 text-sm font-bold text-[#177A50] dark:text-[#4ADE80]">
            🧹 {result.clearedMistakesCount} hata Hata Defterinden silindi ve canların yenilendi!
          </p>
        )}

        {result.newMistakesCount > 0 && (
          <p className="mt-4 rounded-xl bg-[#E85D3F]/10 px-4 py-2.5 text-xs font-bold text-[#C44226] dark:text-[#FCA5A5]">
            📝 {result.newMistakesCount} soru Hata Defterine kaydedildi. Dilediğin zaman tekrar çözüp silebilirsin.
          </p>
        )}

        {/* Action Buttons */}
        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <button
            id="summary-replay-btn"
            type="button"
            onClick={onReplay}
            style={{ ['--btn-shadow' as string]: '#B83C22' }}
            className="arcade-btn flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#E85D3F] px-5 py-3.5 text-sm font-extrabold text-white"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Tekrar Oyna</span>
          </button>

          <button
            id="summary-home-btn"
            type="button"
            onClick={() => setActiveView('home')}
            style={{ ['--btn-shadow' as string]: '#0C7579' }}
            className="arcade-btn flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#14A3A8] px-5 py-3.5 text-sm font-extrabold text-white"
          >
            <Home className="h-4 w-4" />
            <span>Oyun Merkezine Dön</span>
          </button>
        </div>

        {progress.mistakes.length > 0 && result.mode !== 'mistake_review' && (
          <button
            id="summary-review-mistakes-btn"
            type="button"
            onClick={() => setActiveView('mistake_notebook')}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] px-4 py-2.5 text-xs font-extrabold text-[var(--ink-primary)] transition hover:border-[#E85D3F]"
          >
            <BookOpenCheck className="h-4 w-4 text-[#E85D3F]" />
            <span>Hatalarımı Tekrar Et ({progress.mistakes.length})</span>
          </button>
        )}
      </div>
    </section>
  );
}
