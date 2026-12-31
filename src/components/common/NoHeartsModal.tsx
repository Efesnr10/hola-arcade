import { BookOpenCheck, Heart, Sparkles, X } from 'lucide-react';
import { useGame } from '../../context/GameContext';

export function NoHeartsModal() {
  const {
    showNoHeartsModal,
    setShowNoHeartsModal,
    refillHearts,
    progress,
    setActiveView,
  } = useGame();

  if (!showNoHeartsModal) return null;

  const isEmpty = progress.hearts === 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hearts-modal-title"
    >
      <div className="arcade-card animate-pop-in relative w-full max-w-md rounded-3xl p-6 text-center">
        <button
          type="button"
          onClick={() => setShowNoHeartsModal(false)}
          aria-label="Kapat"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#DC3B4B]/15">
          <Heart className="h-9 w-9 fill-[#DC3B4B] text-[#DC3B4B]" />
        </div>

        <h2
          id="hearts-modal-title"
          className="font-display text-2xl font-bold text-[var(--ink-primary)]"
        >
          {isEmpty ? 'Canların Bitti!' : 'Can Yenileme İstasyonu'}
        </h2>
        <p className="mt-2 text-sm text-[var(--ink-secondary)]">
          {isEmpty
            ? 'Merak etme! Hata Defterinden soru çözerek can kazanabilir ya da canlarını hemen doldurup oyuna devam edebilirsin.'
            : `Şu anda ${progress.hearts}/${progress.maxHearts} canın var. Dilediğin zaman canlarını doldurabilir veya Hata Defteriyle can kazanabilirsin.`}
        </p>

        <div className="mt-6 space-y-2.5">
          {progress.mistakes.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setShowNoHeartsModal(false);
                setActiveView('mistake_notebook');
              }}
              style={{ ['--btn-shadow' as string]: '#0C7579' }}
              className="arcade-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-[#14A3A8] px-4 py-3 text-sm font-extrabold text-white"
            >
              <BookOpenCheck className="h-4 w-4" />
              <span>Hata Defterini Çöz (+1 ❤️ / Soru)</span>
            </button>
          )}

          <button
            id="refill-hearts-btn"
            type="button"
            onClick={refillHearts}
            style={{ ['--btn-shadow' as string]: '#B83C22' }}
            className="arcade-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-[#E85D3F] px-4 py-3 text-sm font-extrabold text-white"
          >
            <Sparkles className="h-4 w-4" />
            <span>5 Canı Hemen Doldur</span>
          </button>
        </div>
      </div>
    </div>
  );
}
