import { ArrowLeft, Flame, Zap } from 'lucide-react';
import { useGame } from '../../context/GameContext';

interface SessionHeaderProps {
  title: string;
  subtitle?: string;
  current: number;
  total: number;
  combo?: number;
  sessionXp: number;
  rightExtra?: React.ReactNode;
  onExit?: () => void;
}

export function SessionHeader({
  title,
  subtitle,
  current,
  total,
  combo = 0,
  sessionXp,
  rightExtra,
  onExit,
}: SessionHeaderProps) {
  const { setActiveView } = useGame();
  const pct = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;

  return (
    <div className="mb-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <button
            id="session-exit-btn"
            type="button"
            onClick={onExit ?? (() => setActiveView('home'))}
            className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[var(--border-warm)] bg-[var(--bg-surface)] text-[var(--ink-primary)] transition hover:border-[#E85D3F] active:scale-95"
            aria-label="Ana ekrana dön"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="font-display text-lg font-bold leading-tight text-[var(--ink-primary)] sm:text-xl">
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {rightExtra}

          {combo >= 2 && (
            <div
              key={combo}
              className="animate-pop-in flex items-center gap-1 rounded-xl bg-[#E85D3F] px-3 py-1.5 text-xs font-extrabold text-white shadow-[0_3px_0_0_#B83C22]"
            >
              <Flame className="h-3.5 w-3.5 fill-[#F5B700] text-[#F5B700]" />
              <span>Kombo x{Math.min(combo, 4)}</span>
            </div>
          )}

          <div className="flex items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-extrabold text-[#D97706] dark:text-[#F5B700]">
            <Zap className="h-3.5 w-3.5 fill-current" />
            <span>+{sessionXp} XP</span>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="flex items-center gap-3">
        <div className="h-3 flex-1 overflow-hidden rounded-full border border-[var(--border-warm)] bg-[var(--bg-subtle)]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#E85D3F] via-[#F5B700] to-[#14A3A8] transition-all duration-500 ease-out"
            style={{ width: `${Math.max(4, pct)}%` }}
          />
        </div>
        <span className="min-w-[44px] text-right text-xs font-extrabold text-[var(--ink-secondary)]">
          {Math.min(current, total)}/{total}
        </span>
      </div>
    </div>
  );
}
