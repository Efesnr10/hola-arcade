import { Award, Flame, Lock, Target, X, Zap } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { BADGES } from '../../data/meta';

export function BadgesModal() {
  const { showBadgesModal, setShowBadgesModal, progress, levelInfo } = useGame();

  if (!showBadgesModal) return null;

  const unlockedCount = Object.keys(progress.unlockedBadges).length;
  const overallAccuracy =
    progress.totalAnswered > 0
      ? Math.round((progress.totalCorrect / progress.totalAnswered) * 100)
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="badges-modal-title"
    >
      <div className="arcade-card animate-pop-in relative max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-5 sm:p-7">
        <button
          id="close-badges-modal-btn"
          type="button"
          onClick={() => setShowBadgesModal(false)}
          aria-label="Kapat"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F5B700]/20 text-[#D97706]">
            <Award className="h-7 w-7" />
          </div>
          <div>
            <h2
              id="badges-modal-title"
              className="font-display text-2xl font-bold text-[var(--ink-primary)]"
            >
              Rozet Odası & İstatistikler
            </h2>
            <p className="text-xs font-semibold text-[var(--ink-secondary)]">
              Seviye {levelInfo.level} · {levelInfo.titleTr} ({unlockedCount}/{BADGES.length} Rozet)
            </p>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="mt-5 grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] p-3 text-center">
            <Zap className="mx-auto mb-1 h-4 w-4 fill-[#F5B700] text-[#D97706]" />
            <div className="font-display text-xl font-bold text-[var(--ink-primary)]">
              {progress.xp}
            </div>
            <div className="text-[11px] font-bold text-[var(--ink-secondary)]">Toplam XP</div>
          </div>

          <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] p-3 text-center">
            <Flame className="mx-auto mb-1 h-4 w-4 fill-[#E85D3F] text-[#E85D3F]" />
            <div className="font-display text-xl font-bold text-[var(--ink-primary)]">
              x{Math.max(1, Math.min(progress.bestCombo, 4))}
            </div>
            <div className="text-[11px] font-bold text-[var(--ink-secondary)]">Rekor Kombo</div>
          </div>

          <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] p-3 text-center">
            <Target className="mx-auto mb-1 h-4 w-4 text-[#14A3A8]" />
            <div className="font-display text-xl font-bold text-[var(--ink-primary)]">
              %{overallAccuracy}
            </div>
            <div className="text-[11px] font-bold text-[var(--ink-secondary)]">Genel Başarı</div>
          </div>
        </div>

        {/* Badges Grid */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {BADGES.map((badge) => {
            const isUnlocked = Boolean(progress.unlockedBadges[badge.id]);
            return (
              <div
                key={badge.id}
                className={`flex items-start gap-3 rounded-2xl border-2 p-3.5 transition ${
                  isUnlocked
                    ? 'border-[#F5B700]/60 bg-[#F5B700]/8'
                    : 'border-[var(--border-warm)] bg-[var(--bg-subtle)]/70 opacity-65'
                }`}
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl ${
                    isUnlocked ? 'bg-white shadow-xs dark:bg-black/25' : 'bg-black/5 dark:bg-white/5 grayscale'
                  }`}
                >
                  {isUnlocked ? badge.icon : <Lock className="h-5 w-5 text-[var(--ink-secondary)]" />}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-display text-sm font-bold text-[var(--ink-primary)]">
                      {badge.titleTr}
                    </h3>
                    {isUnlocked && (
                      <span className="rounded-full bg-[#22A06B]/15 px-2 py-0.5 text-[10px] font-extrabold text-[#22A06B]">
                        Açıldı
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                    {badge.descriptionTr}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
