import { X } from 'lucide-react';
import { useGame } from '../../context/GameContext';

export function ToastBanner() {
  const { toasts, dismissToast } = useGame();

  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2.5">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`animate-pop-in pointer-events-auto flex items-center gap-3 rounded-2xl border-2 px-4 py-3 shadow-xl ${
            toast.variant === 'level'
              ? 'border-[#F5B700] bg-[#251A14] text-white'
              : toast.variant === 'streak'
                ? 'border-[#E85D3F] bg-gradient-to-r from-[#E85D3F] to-[#D97706] text-white'
                : 'border-[#14A3A8] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
          }`}
        >
          <span className="text-2xl">{toast.icon}</span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-sm font-bold leading-snug">
              {toast.title}
            </p>
            <p
              className={`text-xs ${
                toast.variant === 'level'
                  ? 'text-[#FDE68A]'
                  : toast.variant === 'streak'
                    ? 'text-white/90'
                    : 'text-[var(--ink-secondary)]'
              }`}
            >
              {toast.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Bildirimi kapat"
            className="rounded-lg p-1 opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
