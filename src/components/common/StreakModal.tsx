import { Check, Flame, Shield, Sparkles, Trophy, X, Zap } from 'lucide-react';
import { useMemo } from 'react';
import { useGame } from '../../context/GameContext';
import { STREAK_MILESTONES } from '../../data/meta';
import { getCurrentWeekStreakDays } from '../../utils/storage';

export function StreakModal() {
  const {
    showStreakModal,
    setShowStreakModal,
    progress,
    isCheckedInToday,
    claimDailyCheckIn,
  } = useGame();

  const weekDays = useMemo(
    () => getCurrentWeekStreakDays(progress.checkedInDates),
    [progress.checkedInDates]
  );

  if (!showStreakModal) return null;

  const nextMilestone =
    STREAK_MILESTONES.find((m) => m > progress.streak) ?? 30;
  const milestonePct = Math.min(100, Math.round((progress.streak / nextMilestone) * 100));
  const dailyGoalPct = Math.min(
    100,
    Math.round((progress.dailyXpToday / Math.max(1, progress.dailyGoalXp)) * 100)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="streak-modal-title"
    >
      <div className="arcade-card animate-pop-in relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6">
        <button
          id="close-streak-modal-btn"
          type="button"
          onClick={() => setShowStreakModal(false)}
          aria-label="Kapat"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Giant Duolingo-Style Flame Hero */}
        <div className="flex flex-col items-center text-center">
          <div
            className={`relative flex h-24 w-24 items-center justify-center rounded-3xl ${
              isCheckedInToday
                ? 'bg-gradient-to-b from-[#F5B700] to-[#E85D3F] shadow-[0_8px_24px_-4px_rgba(232,93,63,0.5)]'
                : 'border-2 border-dashed border-[#E85D3F]/60 bg-[#E85D3F]/10'
            }`}
          >
            <Flame
              className={`h-12 w-12 ${
                isCheckedInToday
                  ? 'fill-[#FFF9F2] text-[#FFF9F2]'
                  : 'fill-[#E85D3F]/30 text-[#E85D3F]'
              }`}
            />
          </div>

          <h2
            id="streak-modal-title"
            className="font-display mt-3 text-3xl font-bold text-[var(--ink-primary)]"
          >
            {progress.streak > 0
              ? `${progress.streak} Günlük Seri!`
              : 'Serini Bugün Başlat!'}
          </h2>
          <p className="mt-1 text-sm font-semibold text-[var(--ink-secondary)]">
            {isCheckedInToday
              ? 'Bugünkü alevini yaktın! Yarın tekrar gelerek serini büyüt.'
              : 'Günlük girişini onayla, +20 Bonus XP kazan ve alevini yak!'}
          </p>

          {!isCheckedInToday ? (
            <button
              id="streak-modal-checkin-btn"
              type="button"
              onClick={() => claimDailyCheckIn(false)}
              style={{ ['--btn-shadow' as string]: '#B83C22' }}
              className="arcade-btn mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#E85D3F] px-5 py-3.5 text-sm font-extrabold text-white"
            >
              <Sparkles className="h-4 w-4" />
              <span>Günlük Girişi Onayla (+20 Bonus XP)</span>
            </button>
          ) : (
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#22A06B]/15 px-4 py-1.5 text-xs font-extrabold text-[#177A50] dark:text-[#4ADE80]">
              <Check className="h-4 w-4" />
              <span>Bugünkü giriş tamamlandı!</span>
            </div>
          )}
        </div>

        {/* 7-Day Weekly Strip */}
        <div className="mt-6 rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] p-4">
          <p className="mb-3 text-xs font-extrabold uppercase tracking-wider text-[var(--ink-secondary)]">
            Bu Haftaki Seri Takvimi
          </p>
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {weekDays.map((day) => {
              const lit = day.status === 'completed' || day.status === 'today_done';
              const isTodayPending = day.status === 'today_pending';

              return (
                <div key={day.dateKey} className="flex flex-col items-center gap-1.5">
                  <span
                    className={`text-[11px] font-extrabold ${
                      day.status === 'today_done' || isTodayPending
                        ? 'text-[#E85D3F]'
                        : 'text-[var(--ink-secondary)]'
                    }`}
                  >
                    {day.labelTr}
                  </span>
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition ${
                      lit
                        ? 'border-[#E85D3F] bg-gradient-to-b from-[#F5B700] to-[#E85D3F] text-white shadow-xs'
                        : isTodayPending
                          ? 'animate-pulse border-dashed border-[#E85D3F] bg-[#E85D3F]/10 text-[#E85D3F]'
                          : 'border-[var(--border-warm)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]/50'
                    }`}
                  >
                    {lit ? (
                      <Flame className="h-5 w-5 fill-white text-white" />
                    ) : (
                      <span className="text-xs font-bold">{day.dayNumber}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Daily Goal & Streak Stats */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] p-3.5">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#14A3A8]">
              <Shield className="h-4 w-4" />
              <span>Seri Dondurma</span>
            </div>
            <p className="font-display mt-1 text-2xl font-bold text-[var(--ink-primary)]">
              ❄️ {progress.streakFreezes} Kalkan
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
              1 gün kaçırırsan serini otomatik korur. Her 7 günde +1 kazan!
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] p-3.5">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#D97706] dark:text-[#F5B700]">
              <Trophy className="h-4 w-4" />
              <span>En Uzun Seri</span>
            </div>
            <p className="font-display mt-1 text-2xl font-bold text-[var(--ink-primary)]">
              {progress.longestStreak} Gün
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
              Sonraki hedef: {nextMilestone} günlük seri (%{milestonePct})
            </p>
          </div>
        </div>

        {/* Daily XP Goal Bar */}
        <div className="mt-4 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] p-3.5">
          <div className="mb-1.5 flex items-center justify-between text-xs font-extrabold">
            <span className="flex items-center gap-1 text-[var(--ink-primary)]">
              <Zap className="h-3.5 w-3.5 fill-[#F5B700] text-[#D97706]" />
              Günlük XP Hedefi
            </span>
            <span className="text-[#14A3A8]">
              {progress.dailyXpToday} / {progress.dailyGoalXp} XP
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#F5B700] to-[#22A06B] transition-all duration-500"
              style={{ width: `${Math.max(4, dailyGoalPct)}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
