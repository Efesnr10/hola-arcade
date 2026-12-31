import { Download, Laptop, Share, Smartphone, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useGame } from '../../context/GameContext';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function InstallAppModal() {
  const { showInstallModal, setShowInstallModal } = useGame();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [tab, setTab] = useState<'iphone' | 'android' | 'desktop'>('iphone');
  const [installedMsg, setInstalledMsg] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (!showInstallModal) return null;

  const handleNativeInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstalledMsg(true);
    }
    setDeferredPrompt(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-modal-title"
    >
      <div className="arcade-card animate-pop-in relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6">
        <button
          id="close-install-modal-btn"
          type="button"
          onClick={() => setShowInstallModal(false)}
          aria-label="Kapat"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E85D3F] text-2xl text-white shadow-[0_3px_0_0_#B83C22]">
            ☀️
          </span>
          <div>
            <h2
              id="install-modal-title"
              className="font-display text-2xl font-bold text-[var(--ink-primary)]"
            >
              Ana Ekrana Kısayol Ekle
            </h2>
            <p className="text-xs font-semibold text-[var(--ink-secondary)]">
              ¡Hola! Arcade’i gerçek bir mobil/masaüstü uygulama gibi tek tıkla aç!
            </p>
          </div>
        </div>

        {/* Native One-Click PWA Install when supported */}
        {deferredPrompt && !installedMsg && (
          <button
            type="button"
            onClick={handleNativeInstall}
            style={{ ['--btn-shadow' as string]: '#16754D' }}
            className="arcade-btn mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#22A06B] px-5 py-3.5 text-sm font-extrabold text-white"
          >
            <Download className="h-4 w-4" />
            <span>Tek Tıkla Ana Ekrana Yükle</span>
          </button>
        )}

        {installedMsg && (
          <p className="mt-4 rounded-2xl bg-[#22A06B]/15 px-4 py-3 text-xs font-extrabold text-[#177A50] dark:text-[#4ADE80]">
            🎉 Harika! Uygulama kısayolu cihazına eklendi.
          </p>
        )}

        {/* Platform Tabs */}
        <div className="mt-5 grid grid-cols-3 gap-2">
          {(
            [
              { id: 'iphone', label: 'iPhone / iPad', icon: Smartphone },
              { id: 'android', label: 'Android', icon: Smartphone },
              { id: 'desktop', label: 'Bilgisayar', icon: Laptop },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex items-center justify-center gap-1.5 rounded-xl border-2 px-2.5 py-2 text-xs font-extrabold transition ${
                tab === id
                  ? 'border-[#14A3A8] bg-[#14A3A8] text-white'
                  : 'border-[var(--border-warm)] bg-[var(--bg-subtle)] text-[var(--ink-primary)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Step-by-step instructions */}
        <div className="mt-4 rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] p-4 text-sm text-[var(--ink-primary)]">
          {tab === 'iphone' && (
            <ol className="list-decimal space-y-2 pl-5 text-xs font-semibold leading-relaxed sm:text-sm">
              <li>
                Uygulamanın canlı web bağlantısını <strong>Safari</strong> tarayıcısında aç.
              </li>
              <li>
                Alt ortadaki <strong>Paylaş</strong>{' '}
                <Share className="inline h-3.5 w-3.5 text-[#14A3A8]" /> simgesine dokun.
              </li>
              <li>
                Aşağı kaydırıp <strong>“Ana Ekrana Ekle” (Add to Home Screen)</strong> seçeneğine
                dokun ve sağ üstten <strong>Ekle</strong> de.
              </li>
            </ol>
          )}

          {tab === 'android' && (
            <ol className="list-decimal space-y-2 pl-5 text-xs font-semibold leading-relaxed sm:text-sm">
              <li>
                Uygulamanın canlı web bağlantısını <strong>Chrome</strong> tarayıcısında aç.
              </li>
              <li>
                Sağ üstteki <strong>üç nokta (⋮)</strong> menüsüne dokun.
              </li>
              <li>
                <strong>“Ana ekrana ekle”</strong> veya <strong>“Uygulamayı yükle”</strong>{' '}
                seçeneğine dokunarak onayla — güneş ikonlu kısayol ana ekranına gelir!
              </li>
            </ol>
          )}

          {tab === 'desktop' && (
            <ol className="list-decimal space-y-2 pl-5 text-xs font-semibold leading-relaxed sm:text-sm">
              <li>
                Uygulamayı <strong>Chrome</strong> veya <strong>Edge</strong> tarayıcısında aç.
              </li>
              <li>
                Adres çubuğunun sağındaki <strong>Yükle (⊕)</strong> simgesine (veya menüden{' '}
                <em>Kaydet ve Paylaş → Kısayol Oluştur / Uygulama olarak yükle</em>) tıkla.
              </li>
              <li>
                Masaüstüne ve Başlat/Dock çubuğuna uygulama kısayolu eklenir!
              </li>
            </ol>
          )}
        </div>

        {/* Important note about temporary preview vs permanent live URL */}
        <div className="mt-4 flex items-start gap-2 rounded-2xl border border-[#F5B700]/60 bg-[#F5B700]/14 p-3.5 text-xs font-semibold leading-relaxed text-[var(--ink-primary)]">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
          <span>
            <strong>Önemli Not:</strong> Uygulama şu an bu sohbetin geçici önizleme sunucusunda
            çalışıyor. Telefon veya bilgisayar ana ekranında <strong>her zaman açık kalan</strong>{' '}
            ve <strong>mikrofon izni</strong> sorunsuz çalışan kalıcı bir kısayol için uygulamayı
            canlı bir web adresine (HTTPS) yayınlaman gerekir.
          </span>
        </div>
      </div>
    </div>
  );
}
