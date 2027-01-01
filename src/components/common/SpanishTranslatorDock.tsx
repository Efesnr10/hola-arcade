import {
  ChevronRight,
  Clock,
  Globe,
  Languages,
  Loader2,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGame } from '../../context/GameContext';
import { SPANISH_SPECIAL_CHARS } from '../../data';
import { soundEngine } from '../../utils/sound';
import { speakSpanish } from '../../utils/speech';
import {
  searchLocalSuggestions,
  translateSpanishToTurkish,
  type TranslationResult,
} from '../../utils/translator';

interface SpanishTranslatorDockProps {
  isOpen: boolean;
  onToggle: (open: boolean) => void;
}

interface RecentItem {
  es: string;
  tr: string;
}

const QUICK_EXAMPLES = ['¿Qué significa?', 'Sin embargo', 'Por favor', 'Echar de menos'] as const;

export function SpanishTranslatorDock({ isOpen, onToggle }: SpanishTranslatorDockProps) {
  const { progress } = useGame();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TranslationResult | null>(null);
  const [recent, setRecent] = useState<RecentItem[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const suggestions = useMemo(() => searchLocalSuggestions(query, 4), [query]);

  const runTranslation = useCallback(async (textToTranslate: string) => {
    const cleaned = textToTranslate.trim();
    if (!cleaned) {
      setResult(null);
      return;
    }
    setLoading(true);
    try {
      const res = await translateSpanishToTurkish(cleaned);
      setResult(res);
      if (res.source !== 'not_found' && res.translation) {
        setRecent((prev) => {
          const filtered = prev.filter(
            (item) => item.es.toLowerCase() !== cleaned.toLowerCase()
          );
          return [{ es: cleaned, tr: res.translation }, ...filtered].slice(0, 6);
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Listen for "hola:translate" events triggered from Reading Lab questions or elsewhere
  useEffect(() => {
    const handler = (event: Event) => {
      const custom = event as CustomEvent<string>;
      const incoming = (custom.detail ?? '').trim();
      if (!incoming) return;
      onToggle(true);
      setQuery(incoming);
      void runTranslation(incoming);
    };
    window.addEventListener('hola:translate', handler);
    return () => window.removeEventListener('hola:translate', handler);
  }, [onToggle, runTranslation]);

  const insertChar = (ch: string) => {
    soundEngine.playClick();
    const el = textareaRef.current;
    if (!el) {
      setQuery((prev) => prev + ch);
      return;
    }
    const start = el.selectionStart ?? query.length;
    const end = el.selectionEnd ?? query.length;
    const next = query.slice(0, start) + ch + query.slice(end);
    setQuery(next);
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + ch.length, start + ch.length);
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    soundEngine.playClick();
    void runTranslation(query);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (query.trim()) {
        soundEngine.playClick();
        void runTranslation(query);
      }
    }
  };

  return (
    <>
      {/* Collapsed Floating Right-Side Toggle Tab (Always Visible When Dock Closed) */}
      {!isOpen && (
        <button
          id="translator-open-tab-btn"
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onToggle(true);
          }}
          style={{ ['--btn-shadow' as string]: '#0C7579' }}
          className="arcade-btn fixed right-3 bottom-5 z-40 flex items-center gap-2 rounded-2xl bg-[#14A3A8] px-4 py-3 text-xs font-extrabold text-white shadow-xl lg:top-24 lg:bottom-auto"
          aria-label="İspanyolca Türkçe çeviri kutusunu aç"
        >
          <Languages className="h-4 w-4" />
          <span>🇪🇸→🇹🇷 Çeviri</span>
        </button>
      )}

      {/* Mobile backdrop when open on small screens */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/35 backdrop-blur-[1px] lg:hidden"
          onClick={() => onToggle(false)}
          aria-hidden="true"
        />
      )}

      {/* Right-Side Pinned Spanish -> Turkish Translator Panel */}
      {isOpen && (
        <aside
          id="spanish-translator-dock"
          aria-label="İspanyolca Türkçe Çeviri Kutusu"
          className="fixed top-[72px] right-3 bottom-3 z-40 flex w-[calc(100vw-24px)] max-w-[316px] flex-col overflow-hidden rounded-3xl border-2 border-[var(--border-warm)] bg-[var(--bg-surface)] shadow-[0_18px_40px_-14px_rgba(37,26,20,0.28)]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-[#14A3A8] to-[#0D7B7F] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20">
                <Languages className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-display text-sm font-bold leading-tight">
                  Hızlı Çeviri Kutusu
                </h2>
                <p className="text-[10px] font-extrabold tracking-wide text-white/85">
                  🇪🇸 İspanyolca → 🇹🇷 Türkçe
                </p>
              </div>
            </div>
            <button
              id="translator-collapse-btn"
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onToggle(false);
              }}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 text-white transition hover:bg-white/25"
              title="Çeviri kutusunu gizle"
              aria-label="Çeviri kutusunu gizle"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 space-y-3.5 overflow-y-auto p-3.5">
            <form onSubmit={handleSubmit} className="space-y-2.5">
              <div className="relative">
                <textarea
                  ref={textareaRef}
                  id="translator-input"
                  rows={3}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="İspanyolca kelime veya cümle yaz..."
                  className="w-full resize-none rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] px-3 py-2.5 pr-8 text-sm font-semibold text-[var(--ink-primary)] outline-none transition focus:border-[#14A3A8]"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setResult(null);
                      textareaRef.current?.focus();
                    }}
                    className="absolute top-2.5 right-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--border-warm)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                    aria-label="Metni temizle"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>

              {/* Compact Spanish Special Characters */}
              <div className="flex flex-wrap gap-1">
                {SPANISH_SPECIAL_CHARS.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => insertChar(ch)}
                    className="rounded-lg border border-[var(--border-warm)] bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-extrabold text-[var(--ink-primary)] transition hover:border-[#E85D3F]"
                  >
                    {ch}
                  </button>
                ))}
              </div>

              {/* Translate & Listen Buttons */}
              <div className="flex gap-2">
                <button
                  id="translator-submit-btn"
                  type="submit"
                  disabled={!query.trim() || loading}
                  style={{ ['--btn-shadow' as string]: '#B83C22' }}
                  className="arcade-btn flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#E85D3F] px-3.5 py-2.5 text-xs font-extrabold text-white disabled:opacity-45"
                >
                  {loading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Languages className="h-3.5 w-3.5" />
                  )}
                  <span>{loading ? 'Çevriliyor...' : 'Türkçeye Çevir'}</span>
                </button>
                <button
                  id="translator-speak-btn"
                  type="button"
                  disabled={!query.trim()}
                  onClick={() =>
                    speakSpanish(query.trim(), {
                      rate: 1,
                      engine: progress.settings.ttsEngine ?? 'auto',
                    })
                  }
                  className="flex items-center justify-center rounded-xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] px-3 text-[#14A3A8] transition hover:border-[#14A3A8] disabled:opacity-40"
                  title="İspanyolca telaffuzunu dinle"
                  aria-label="İspanyolca telaffuzunu dinle"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>
            </form>

            {/* Instant Autocomplete Suggestions */}
            {suggestions.length > 0 && !loading && (
              <div className="space-y-1.5">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--ink-secondary)]">
                  Hızlı Sözlük Önerileri
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {suggestions.map((sug) => (
                    <button
                      key={sug.es}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setQuery(sug.es);
                        void runTranslation(sug.es);
                      }}
                      className="max-w-full truncate rounded-xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] px-2.5 py-1 text-left text-[11px] font-bold text-[var(--ink-primary)] transition hover:border-[#14A3A8]"
                    >
                      {sug.es}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Translation Result Card */}
            {result && (
              <div
                id="translator-result-card"
                className="animate-pop-in space-y-2.5 rounded-2xl border-2 border-[#14A3A8]/45 bg-[#14A3A8]/8 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#14A3A8]/15 px-2 py-0.5 text-[10px] font-extrabold text-[#0D7B7F] dark:text-[#5EEAD4]">
                    {result.source === 'dictionary' && (
                      <>
                        <Sparkles className="h-3 w-3" />
                        <span>Anında Sözlük</span>
                      </>
                    )}
                    {result.source === 'online' && (
                      <>
                        <Globe className="h-3 w-3" />
                        <span>Canlı Çeviri</span>
                      </>
                    )}
                    {result.source === 'word_by_word' && (
                      <>
                        <Sparkles className="h-3 w-3" />
                        <span>Kelime Çözümleme</span>
                      </>
                    )}
                    {result.source === 'not_found' && <span>Bilgi</span>}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      speakSpanish(result.query, {
                        rate: 1,
                        engine: progress.settings.ttsEngine ?? 'auto',
                      })
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#14A3A8] hover:underline"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Dinle</span>
                  </button>
                </div>

                <div>
                  <p className="text-[11px] font-bold text-[var(--ink-secondary)]">
                    🇪🇸 {result.query}
                  </p>
                  <p
                    id="translator-result-text"
                    className="font-display mt-1 text-base font-bold leading-snug text-[var(--ink-primary)]"
                  >
                    🇹🇷 {result.translation}
                  </p>
                </div>

                {/* Word-by-word glossary hints for multi-word Spanish sentences */}
                {result.wordNotes.length > 0 && result.source !== 'word_by_word' && (
                  <div className="border-t border-[#14A3A8]/20 pt-2">
                    <p className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[var(--ink-secondary)]">
                      Kelime İpuçları
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {result.wordNotes.slice(0, 6).map((note) => (
                        <span
                          key={note.es}
                          className="rounded-lg bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-primary)]"
                        >
                          <strong className="text-[#E85D3F]">{note.es}</strong>: {note.tr}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Quick Starter Examples when idle */}
            {!result && !query && (
              <div className="space-y-2 rounded-2xl border border-dashed border-[var(--border-warm)] bg-[var(--bg-subtle)] p-3">
                <p className="text-[11px] font-extrabold text-[var(--ink-secondary)]">
                  💡 İspanyolca bir kelime veya cümle yaz, hemen Türkçesini gör!
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_EXAMPLES.map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setQuery(ex);
                        void runTranslation(ex);
                      }}
                      className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-bold text-[var(--ink-primary)] transition hover:border-[#E85D3F]"
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Recent Translations History */}
            {recent.length > 0 && (
              <div className="space-y-1.5 border-t border-[var(--border-warm)] pt-3">
                <p className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[var(--ink-secondary)]">
                  <Clock className="h-3 w-3" />
                  <span>Son Çeviriler</span>
                </p>
                <div className="space-y-1.5">
                  {recent.map((item) => (
                    <button
                      key={item.es}
                      type="button"
                      onClick={() => {
                        setQuery(item.es);
                        void runTranslation(item.es);
                      }}
                      className="flex w-full flex-col rounded-xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-left transition hover:border-[#14A3A8]"
                    >
                      <span className="truncate text-xs font-extrabold text-[var(--ink-primary)]">
                        {item.es}
                      </span>
                      <span className="truncate text-[11px] font-semibold text-[var(--ink-secondary)]">
                        {item.tr}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>
      )}
    </>
  );
}
