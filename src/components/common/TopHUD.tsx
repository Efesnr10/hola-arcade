import {
  Award,
  BookOpenCheck,
  Flame,
  Heart,
  Moon,
  Sun,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { useGame } from '../../context/GameContext';

export function TopHUD() {
  const {
    progress,
    levelInfo,
    activeView,
    setActiveView,
    toggleMute,
    toggleDarkMode,
    isCheckedInToday,
    setShowBadgesModal,
    setShowNoHeartsModal,
    setShowStreakModal,
  } = useGame();

  const mistakeCount = progress.mistakes.length;
  const unlockedBadgeCount = Object.keys(progress.unlockedBadges).length;

  return (
    <header className="sticky top-0 z-40 border-b-2 border-[var(--border-warm)] bg-[var(--bg-surface)]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 sm:px-5">
        {/* Brand Home Button */}
        <button
          id="hud-home-btn"
          type="button"
          onClick={() => setActiveView('home')}
          className="group flex items-center gap-2.5 rounded-2xl px-2 py-1 text-left transition-transform active:scale-95"
          aria-label="Ana ekrana dön"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E85D3F] text-xl text-white shadow-[0_3px_0_0_#B83C22] transition-transform group-hover:-rotate-6">
            ☀️
          </span>
          <div className="leading-tight">
            <span className="font-display block text-lg font-bold tracking-tight text-[var(--ink-primary)] sm:text-xl">
              ¡Hola! Arcade
            </span>
            <span className="hidden text-[11px] font-semibold tracking-wide text-[var(--ink-secondary)] sm:block">
              İspanyolca Oyun Merkezi
            </span>
          </div>
        </button>

        {/* Center Gamification Stats */}
        <div className="order-3 flex w-full items-center justify-between gap-2 border-t border-[var(--border-warm)] pt-2 sm:order-2 sm:w-auto sm:justify-center sm:gap-3 sm:border-t-0 sm:pt-0">
          {/* Hearts */}
          <button
            id="hud-hearts-btn"
            type="button"
            onClick={() => {
              if (progress.hearts < progress.maxHearts) {
                setShowNoHeartsModal(true);
              }
            }}
            title={`Kalan Can: ${progress.hearts}/${progress.maxHearts}`}
            className="flex items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] px-2.5 py-1.5 transition hover:brightness-95"
          >
            <div className="flex items-center gap-0.5">
              {Array.from({ length: progress.maxHearts }).map((_, idx) => {
                const filled = idx < progress.hearts;
                return (
                  <Heart
                    key={idx}
                    className={`h-4 w-4 transition-all ${
                      filled
                        ? 'scale-100 fill-[#DC3B4B] text-[#DC3B4B]'
                        : 'scale-90 fill-transparent text-[var(--ink-secondary)]/40'
                    }`}
                  />
                );
              })}
            </div>
            <span className="ml-1 text-xs font-extrabold text-[#DC3B4B]">
              {progress.hearts}
            </span>
          </button>

          {/* Interactive Duolingo-Style Daily Streak Button */}
          <button
            id="hud-streak-btn"
            type="button"
            onClick={() => setShowStreakModal(true)}
            title={
              isCheckedInToday
                ? `Günlük Seri: ${progress.streak} gün (Takvimi görmek için tıkla)`
                : 'Günlük girişini onayla ve serini başlat!'
            }
            className={`relative flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 transition active:scale-95 ${
              isCheckedInToday
                ? 'border-[#E85D3F]/50 bg-[#E85D3F]/12 text-[#C44226] dark:text-[#FDBA74]'
                : 'border-[#F5B700] bg-[#F5B700]/18 text-[#92400E] hover:brightness-95 dark:text-[#FDE68A]'
            }`}
          >
            <Flame
              className={`h-4 w-4 ${
                isCheckedInToday
                  ? 'fill-[#F59E0B] text-[#E85D3F]'
                  : 'fill-transparent text-[#E85D3F]'
              }`}
            />
            <span className="text-xs font-extrabold">{progress.streak}</span>
            <span className="hidden text-[11px] font-bold md:inline">gün</span>
            {!isCheckedInToday && (
              <span
                className="flex h-2 w-2 rounded-full bg-[#E85D3F]"
                aria-label="Günlük giriş bekliyor"
              />
            )}
          </button>

          {/* Level & XP Progress */}
          <div
            id="hud-xp-bar"
            className="flex min-w-[138px] flex-1 items-center gap-2 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] px-2.5 py-1.5 sm:flex-initial md:min-w-[185px]"
          >
            <span className="font-display flex h-6 min-w-6 items-center justify-center rounded-lg bg-[#F5B700] px-1.5 text-xs font-bold text-[#251A14]">
              Sv.{levelInfo.level}
            </span>
            <div className="flex-1">
              <div className="mb-0.5 flex items-center justify-between text-[11px] font-bold">
                <span className="flex items-center gap-0.5 text-[#D97706] dark:text-[#F5B700]">
                  <Zap className="h-3 w-3 fill-current" />
                  {progress.xp} XP
                </span>
                <span className="text-[10px] text-[var(--ink-secondary)]">
                  {levelInfo.currentLevelXp}/{levelInfo.neededForNext}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-[#14A3A8] transition-all duration-500"
                  style={{ width: `${Math.max(6, levelInfo.progressPercent)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Controls */}
        <div className="order-2 flex items-center gap-1.5 sm:order-3">
          {/* Mistake Notebook Shortcut */}
          <button
            id="hud-mistakes-btn"
            type="button"
            onClick={() => setActiveView('mistake_notebook')}
            title="Hata Defteri"
            className={`relative flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
              activeView === 'mistake_notebook'
                ? 'border-[#E85D3F] bg-[#E85D3F] text-white'
                : 'border-[var(--border-warm)] bg-[var(--bg-subtle)] text-[var(--ink-primary)] hover:border-[#E85D3F]'
            }`}
          >
            <BookOpenCheck className="h-4 w-4" />
            <span className="hidden lg:inline">Hata Defteri</span>
            {mistakeCount > 0 && (
              <span
                className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-extrabold ${
                  activeView === 'mistake_notebook'
                    ? 'bg-white text-[#E85D3F]'
                    : 'bg-[#DC3B4B] text-white'
                }`}
              >
                {mistakeCount}
              </span>
            )}
          </button>

          {/* Badges / Trophy Room */}
          <button
            id="hud-badges-btn"
            type="button"
            onClick={() => setShowBadgesModal(true)}
            title="Rozetlerim ve İstatistikler"
            className="flex items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] px-2.5 py-2 text-xs font-bold text-[var(--ink-primary)] transition hover:border-[#F5B700]"
          >
            <Award className="h-4 w-4 text-[#D97706] dark:text-[#F5B700]" />
            <span className="hidden sm:inline">{unlockedBadgeCount}</span>
          </button>

          {/* Sound Mute Toggle */}
          <button
            id="hud-mute-btn"
            type="button"
            onClick={toggleMute}
            aria-label={progress.settings.muted ? 'Oyun seslerini aç' : 'Oyun seslerini kapat'}
            title={
              progress.settings.muted
                ? 'Efekt Sesleri Kapalı (Açmak için tıkla)'
                : 'Efekt Sesleri Açık (Kapatmak için tıkla)'
            }
            className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${
              progress.settings.muted
                ? 'border-[#DC3B4B]/40 bg-[#DC3B4B]/10 text-[#DC3B4B]'
                : 'border-[var(--border-warm)] bg-[var(--bg-subtle)] text-[var(--ink-primary)] hover:border-[#14A3A8]'
            }`}
          >
            {progress.settings.muted ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>

          {/* Dark / Light Mode Toggle */}
          <button
            id="hud-theme-btn"
            type="button"
            onClick={toggleDarkMode}
            aria-label={progress.settings.darkMode ? 'Açık moda geç' : 'Koyu moda geç'}
            title={progress.settings.darkMode ? 'Açık Tema' : 'Koyu Tema'}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] text-[var(--ink-primary)] transition hover:border-[#F5B700]"
          >
            {progress.settings.darkMode ? (
              <Sun className="h-4 w-4 text-[#F5B700]" />
            ) : (
              <Moon className="h-4 w-4 text-[#685549]" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
