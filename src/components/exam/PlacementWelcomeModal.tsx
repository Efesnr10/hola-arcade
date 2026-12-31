import { Play, Sparkles, X } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { GAME_MODES, SKILL_SHORT_LABELS } from '../../data/meta';

export function PlacementWelcomeModal() {
  const { progress, activeView, setActiveView, dismissPlacementPrompt } = useGame();

  // Only show ONCE for brand-new users who have never completed/dismissed the exam or played yet
  if (
    activeView !== 'home' ||
    progress.skillProfile !== null ||
    progress.hasSeenPlacementPrompt ||
    progress.totalAnswered > 0 ||
    progress.xp > 0
  ) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-placement-title"
    >
      <div className="arcade-card animate-pop-in relative w-full max-w-lg rounded-3xl p-6 text-center sm:p-7">
        <button
          id="dismiss-placement-x-btn"
          type="button"
          onClick={dismissPlacementPrompt}
          aria-label="Kapat"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#14A3A8]/15 text-4xl">
          🎯
        </div>

        <span className="inline-flex items-center gap-1 rounded-full bg-[#F5B700]/20 px-3 py-1 text-[11px] font-extrabold text-[#B45309] dark:text-[#F5B700]">
          <Sparkles className="h-3 w-3" />
          ¡Bienvenido a ¡Hola! Arcade!
        </span>

        <h2
          id="welcome-placement-title"
          className="font-display mt-2 text-2xl font-bold text-[var(--ink-primary)] sm:text-3xl"
        >
          İlk Önce İspanyolca Seviyeni Ölçelim mi?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
          3 dakikalık tek seferlik sınavla 5 becerinin her birine ayrı puan verelim; sonucun kalıcı
          olarak kaydedilsin ve bir daha sorulmasın!
        </p>

        <div className="mt-4 flex flex-wrap justify-center gap-1.5">
          {GAME_MODES.map((m) => (
            <span
              key={m.id}
              className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-extrabold text-[var(--ink-primary)]"
            >
              {m.emoji} {SKILL_SHORT_LABELS[m.id]}
            </span>
          ))}
        </div>

        <div className="mt-6 space-y-2.5">
          <button
            id="welcome-start-exam-btn"
            type="button"
            onClick={() => {
              dismissPlacementPrompt();
              setActiveView('placement_exam');
            }}
            style={{ ['--btn-shadow' as string]: '#B83C22' }}
            className="arcade-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-[#E85D3F] px-5 py-3.5 text-sm font-extrabold text-white"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Seviye Tespit Sınavına Başla (15 Soru)</span>
          </button>

          <button
            id="welcome-skip-exam-btn"
            type="button"
            onClick={dismissPlacementPrompt}
            className="w-full rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] px-5 py-2.5 text-xs font-extrabold text-[var(--ink-secondary)] transition hover:text-[var(--ink-primary)]"
          >
            Şimdilik Atla, Seviyemi Kendim Seçeyim
          </button>
        </div>
      </div>
    </div>
  );
}
