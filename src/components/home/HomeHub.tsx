import {
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  Flame,
  GraduationCap,
  MapPin,
  MessageCircle,
  Play,
  Shield,
  Smartphone,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { useMemo } from 'react';
import { useGame } from '../../context/GameContext';
import {
  CONVERSATION_SCENARIOS,
  COURSE_LESSONS,
  GAME_MODES,
  LEVELS,
  READING_PASSAGES,
  THEMES,
} from '../../data';
import { getCurrentWeekStreakDays, getLocalDateKey } from '../../utils/storage';

export function HomeHub() {
  const {
    progress,
    levelInfo,
    selectedLevel,
    levelMode,
    selectedTheme,
    setSelectedLevel,
    setLevelMode,
    getLevelForMode,
    setSelectedTheme,
    setActiveView,
    isCheckedInToday,
    claimDailyCheckIn,
    setShowStreakModal,
    setShowInstallModal,
  } = useGame();

  const today = getLocalDateKey();
  const isDailyDone = progress.dailyMixCompletedDate === today;
  const mistakeCount = progress.mistakes.length;
  const profile = progress.skillProfile;
  const weekDays = useMemo(
    () => getCurrentWeekStreakDays(progress.checkedInDates),
    [progress.checkedInDates]
  );

  return (
    <main className="mx-auto max-w-6xl space-y-7 px-4 py-6 sm:px-6 sm:py-8">
      {/* Hero Banner & Daily Challenge */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="arcade-card flex flex-col justify-between rounded-3xl p-6 sm:p-8 lg:col-span-7">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-widest text-[#E85D3F]">
              ¡Vamos a jugar! · {levelInfo.titleTr}
            </p>
            <h1 className="font-display mt-2 text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
              İspanyolcayı Oyun, Sohbet ve Akademiyle Keşfet
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
              Sıkıcı testleri unut! 780+ özgün soruluk 5 mini oyun, Málaga sokaklarında canlı
              sohbet, 15 günlük okuma metni ve sınırsız İspanyolca Akademi dersleriyle her gün
              tekrara düşmeden ilerle.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2.5 text-xs font-bold">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-subtle)] px-3 py-2 text-[var(--ink-primary)]">
              <Flame className="h-4 w-4 fill-[#F59E0B] text-[#E85D3F]" />
              Bugünkü XP: <strong>{progress.dailyXpToday}/{progress.dailyGoalXp}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-subtle)] px-3 py-2 text-[var(--ink-primary)]">
              <Trophy className="h-4 w-4 text-[#14A3A8]" />
              Toplam Doğru: <strong>{progress.totalCorrect}</strong>
            </span>
            <button
              id="home-placement-cta-btn"
              type="button"
              onClick={() => setActiveView('placement_exam')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#14A3A8]/50 bg-[#14A3A8]/12 px-3 py-2 text-[#0D7B7F] transition hover:bg-[#14A3A8] hover:text-white dark:text-[#5EEAD4]"
            >
              <GraduationCap className="h-4 w-4" />
              <span>{profile ? 'Kayıtlı Seviye Raporum' : 'Seviye Tespit Sınavı Yap'}</span>
            </button>
            <button
              id="home-install-app-btn"
              type="button"
              onClick={() => setShowInstallModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] px-3 py-2 text-[var(--ink-primary)] transition hover:border-[#E85D3F]"
            >
              <Smartphone className="h-4 w-4 text-[#E85D3F]" />
              <span>Ana Ekrana Ekle</span>
            </button>
          </div>
        </div>

        {/* Daily Mix Card */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl border-2 border-[#C48E00] bg-[#F5B700] p-6 text-[#251A14] shadow-[0_10px_28px_-10px_rgba(196,142,0,0.45),0_4px_0_0_#C48E00] sm:p-7 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#251A14]/12 px-3 py-1 text-xs font-extrabold uppercase tracking-wide">
                <Sparkles className="h-3.5 w-3.5" />
                Karışık Günlük Görev
              </span>
              {isDailyDone && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#22A06B] px-2.5 py-1 text-[11px] font-extrabold text-white">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Tamamlandı
                </span>
              )}
            </div>

            <h2 className="font-display mt-3 text-2xl font-bold leading-snug sm:text-3xl">
              Günlük Meydan Okuma
            </h2>
            <p className="mt-2 text-sm font-medium text-[#251A14]/85">
              5 beceriden rastgele seçilmiş <strong>12 soruluk</strong> taze karma parkur!{' '}
              {levelMode === 'adaptive' && profile
                ? 'Her beceri sınav seviyene göre uyarlanır.'
                : 'Bitirince +50 Bonus XP ve özel rozet kazan.'}
            </p>
          </div>

          <button
            id="start-daily-mix-btn"
            type="button"
            onClick={() => setActiveView('daily_mix')}
            style={{ ['--btn-shadow' as string]: '#0E0907' }}
            className="arcade-btn mt-6 flex w-full items-center justify-between rounded-2xl bg-[#251A14] px-5 py-3.5 text-sm font-extrabold text-white"
          >
            <span>{isDailyDone ? 'Günlük Görevi Tekrar Oyna' : '12 Soruluk Görevi Başlat'}</span>
            <ArrowRight className="h-5 w-5 text-[#F5B700]" />
          </button>
        </div>
      </section>

      {/* Duolingo-Style Daily Login Streak Strip */}
      <section
        id="home-streak-card"
        aria-label="Günlük Giriş Serisi"
        className="arcade-card rounded-3xl p-5 sm:p-6"
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <div
              className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl ${
                isCheckedInToday
                  ? 'bg-gradient-to-b from-[#F5B700] to-[#E85D3F] text-white shadow-[0_4px_0_0_#B83C22]'
                  : 'border-2 border-dashed border-[#E85D3F] bg-[#E85D3F]/10 text-[#E85D3F]'
              }`}
            >
              <Flame
                className={`h-9 w-9 ${isCheckedInToday ? 'fill-white text-white' : ''}`}
              />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
                  {progress.streak > 0
                    ? `${progress.streak} Günlük Giriş Serisi`
                    : 'Günlük Giriş Serisi'}
                </h2>
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#14A3A8]/12 px-2 py-0.5 text-[11px] font-extrabold text-[#0D7B7F] dark:text-[#5EEAD4]">
                  <Shield className="h-3 w-3" />
                  ❄️ {progress.streakFreezes} Kalkan
                </span>
              </div>
              <p className="mt-0.5 text-xs font-semibold text-[var(--ink-secondary)] sm:text-sm">
                {isCheckedInToday
                  ? `Harika! Bugünkü alevini yaktın. En uzun serin: ${progress.longestStreak} gün.`
                  : 'Her gün giriş yap, +20 Bonus XP kap ve Duolingo tarzı haftalık serini büyüt!'}
              </p>
            </div>
          </div>

          {/* 7-Day Mini Calendar */}
          <div className="flex flex-wrap items-center justify-between gap-4 lg:justify-end">
            <div className="grid grid-cols-7 gap-2 text-center">
              {weekDays.map((day) => {
                const lit = day.status === 'completed' || day.status === 'today_done';
                const pending = day.status === 'today_pending';
                return (
                  <div key={day.dateKey} className="flex flex-col items-center gap-1">
                    <span
                      className={`text-[10px] font-extrabold ${
                        day.status === 'today_done' || pending
                          ? 'text-[#E85D3F]'
                          : 'text-[var(--ink-secondary)]'
                      }`}
                    >
                      {day.labelTr}
                    </span>
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-extrabold ${
                        lit
                          ? 'border-[#E85D3F] bg-gradient-to-b from-[#F5B700] to-[#E85D3F] text-white'
                          : pending
                            ? 'animate-pulse border-dashed border-[#E85D3F] bg-[#E85D3F]/10 text-[#E85D3F]'
                            : 'border-[var(--border-warm)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)]/55'
                      }`}
                    >
                      {lit ? <Check className="h-4 w-4 stroke-[3]" /> : day.dayNumber}
                    </div>
                  </div>
                );
              })}
            </div>

            {!isCheckedInToday ? (
              <button
                id="home-daily-checkin-btn"
                type="button"
                onClick={() => claimDailyCheckIn(false)}
                style={{ ['--btn-shadow' as string]: '#B83C22' }}
                className="arcade-btn flex items-center gap-2 rounded-2xl bg-[#E85D3F] px-4 py-3 text-xs font-extrabold text-white sm:text-sm"
              >
                <Flame className="h-4 w-4 fill-[#F5B700] text-[#F5B700]" />
                <span>Günlük Giriş Yap (+20 XP)</span>
              </button>
            ) : (
              <button
                id="home-open-streak-modal-btn"
                type="button"
                onClick={() => setShowStreakModal(true)}
                className="flex items-center gap-1.5 rounded-2xl border-2 border-[#22A06B]/40 bg-[#22A06B]/12 px-4 py-2.5 text-xs font-extrabold text-[#177A50] transition hover:bg-[#22A06B]/20 dark:text-[#4ADE80]"
              >
                <CalendarDays className="h-4 w-4" />
                <span>Bugün Onaylandı ✓</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Featured New Experiences: Academy Path, Málaga Street Chat, Reading Lab */}
      <section aria-label="Öne Çıkan Öğrenme Alanları" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#E85D3F]">
              Yeni · Zenginleştirilmiş Pratik Alanları
            </p>
            <h2 className="font-display text-2xl font-bold text-[var(--ink-primary)]">
              Akademi, Málaga Sohbet & Okuma Köşesi
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* 1. Duolingo-Style Spanish Academy */}
          <article className="arcade-card flex flex-col justify-between overflow-hidden rounded-3xl transition-transform duration-200 hover:-translate-y-1">
            <div>
              <div className="flex items-center justify-between bg-gradient-to-r from-[#22A06B] to-[#14A3A8] px-5 py-4 text-white">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20 text-2xl">
                    🎓
                  </span>
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-widest text-white/85">
                      Duolingo Tarzı Yol · A1 → B1 → ∞
                    </p>
                    <h3 className="font-display text-lg font-bold">İspanyolca Akademi</h3>
                  </div>
                </div>
                <span className="rounded-xl bg-black/20 px-2.5 py-1 text-[11px] font-extrabold">
                  {progress.completedCourseLessons.length}/{COURSE_LESSONS.length}
                </span>
              </div>

              <div className="p-5 pb-0">
                <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                  Her derste önce net Türkçe <strong>gramer rehberi + sesli kelime kartları</strong>,
                  sonra karma alıştırmalar! 6 üniteyi geç veya <strong>Sonsuz Ustalık Halkası</strong>{' '}
                  ile sınırsız ilerle.
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-extrabold">
                  <span className="rounded-lg bg-[#22A06B]/14 px-2.5 py-1 text-[#177A50] dark:text-[#4ADE80]">
                    18 Temel Ders
                  </span>
                  <span className="rounded-lg bg-[#F5B700]/20 px-2.5 py-1 text-[#B45309] dark:text-[#F5B700]">
                    ♾️ Sonsuz Ustalık: {progress.endlessMasteryLevel}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-5">
              <button
                id="open-course-path-btn"
                type="button"
                onClick={() => setActiveView('course_path')}
                style={{ ['--btn-shadow' as string]: '#16754D' }}
                className="arcade-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-[#22A06B] px-4 py-3 text-sm font-extrabold text-white"
              >
                <GraduationCap className="h-4 w-4" />
                <span>Öğrenme Yoluna Gir</span>
              </button>
            </div>
          </article>

          {/* 2. Málaga Street Conversation Practice */}
          <article className="arcade-card flex flex-col justify-between overflow-hidden rounded-3xl transition-transform duration-200 hover:-translate-y-1">
            <div>
              <div className="relative h-36 w-full overflow-hidden bg-[#251A14]">
                <img
                  src={`${import.meta.env.BASE_URL}images/malaga-sofia.jpg`}
                  alt="Málaga sokaklarında Sofía ile sohbet"
                  className="h-full w-full object-cover object-[center_20%]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                <div className="absolute inset-x-4 top-3 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-extrabold text-white backdrop-blur-sm">
                    <MapPin className="h-3 w-3 text-[#F5B700]" />
                    <span>Málaga Sokakları</span>
                  </span>
                  <span className="rounded-full bg-[#E85D3F] px-2.5 py-1 text-[10px] font-extrabold text-white">
                    {progress.completedConversationIds.length}/{CONVERSATION_SCENARIOS.length} Sohbet
                  </span>
                </div>
                <div className="absolute inset-x-4 bottom-3 text-white">
                  <h3 className="font-display text-lg font-bold leading-tight">
                    Málaga Sokaklarında Sohbet
                  </h3>
                </div>
              </div>

              <div className="p-5 pb-0">
                <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                  Arkasında güneşli Málaga sokaklarıyla <strong>Sofía, Mateo ve Carmen</strong>{' '}
                  soruları yönetsin; mikrofonla konuşarak veya doğal cevaplarla 12 farklı günlük
                  diyalog yaşa!
                </p>
              </div>
            </div>

            <div className="p-5">
              <button
                id="open-malaga-chat-btn"
                type="button"
                onClick={() => setActiveView('malaga_chat')}
                style={{ ['--btn-shadow' as string]: '#B83C22' }}
                className="arcade-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-[#E85D3F] px-4 py-3 text-sm font-extrabold text-white"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Málaga Sohbetini Başlat</span>
              </button>
            </div>
          </article>

          {/* 3. Everyday Spanish Reading Lab */}
          <article className="arcade-card flex flex-col justify-between overflow-hidden rounded-3xl transition-transform duration-200 hover:-translate-y-1">
            <div>
              <div className="flex items-center justify-between bg-gradient-to-r from-[#14A3A8] to-[#0D7B7F] px-5 py-4 text-white">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20 text-2xl">
                    📖
                  </span>
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-widest text-white/85">
                      Günlük Metinler · Sesli Okuma
                    </p>
                    <h3 className="font-display text-lg font-bold">Günlük Okuma Köşesi</h3>
                  </div>
                </div>
                <span className="rounded-xl bg-black/20 px-2.5 py-1 text-[11px] font-extrabold">
                  {progress.completedReadingIds.length}/{READING_PASSAGES.length}
                </span>
              </div>

              <div className="p-5 pb-0">
                <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                  WhatsApp sohbeti, Málaga kartpostalı, şef röportajı ve kısa öyküler dahil{' '}
                  <strong>15 özgün metin</strong>. Bilmediğin kelimeye dokun, anlamını & sesini
                  anında gör!
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-extrabold">
                  <span className="rounded-lg bg-[#14A3A8]/14 px-2.5 py-1 text-[#0D7B7F] dark:text-[#5EEAD4]">
                    Tıklanabilir Sözlük
                  </span>
                  <span className="rounded-lg bg-[#E85D3F]/14 px-2.5 py-1 text-[#C44226] dark:text-[#FCA5A5]">
                    60 Anlama Sorusu
                  </span>
                </div>
              </div>
            </div>

            <div className="p-5">
              <button
                id="open-reading-lab-btn"
                type="button"
                onClick={() => setActiveView('reading_lab')}
                style={{ ['--btn-shadow' as string]: '#0C7579' }}
                className="arcade-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-[#14A3A8] px-4 py-3 text-sm font-extrabold text-white"
              >
                <BookOpen className="h-4 w-4" />
                <span>Okuma Köşesini Aç</span>
              </button>
            </div>
          </article>
        </div>
      </section>

      {/* Level & Theme Controls (With Per-Skill Adaptive Profile Switch) */}
      <section
        aria-label="Seviye ve Tema Seçimi"
        className="arcade-card space-y-5 rounded-3xl p-5 sm:p-6"
      >
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-center">
          {/* Level Selector */}
          <div className="lg:col-span-6">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
                1. Alıştırma Seviyesi
              </h2>
              {profile && (
                <span className="text-[11px] font-extrabold text-[#14A3A8]">
                  Sınav Profili: Genel {profile.overallLevel}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {profile ? (
                <button
                  id="level-mode-adaptive-btn"
                  type="button"
                  onClick={() => setLevelMode('adaptive')}
                  style={{
                    ['--btn-shadow' as string]:
                      levelMode === 'adaptive' ? '#0C7579' : 'var(--border-warm)',
                  }}
                  className={`arcade-btn rounded-2xl border-2 px-3 py-2.5 text-left transition ${
                    levelMode === 'adaptive'
                      ? 'border-[#14A3A8] bg-[#14A3A8] text-white'
                      : 'border-[var(--border-warm)] bg-[var(--bg-subtle)] text-[var(--ink-primary)] hover:border-[#14A3A8]'
                  }`}
                >
                  <div className="font-display flex items-center gap-1 text-sm font-bold">
                    <Target className="h-3.5 w-3.5" />
                    <span>Kişisel</span>
                  </div>
                  <div
                    className={`text-[10px] font-semibold leading-tight ${
                      levelMode === 'adaptive' ? 'text-white/90' : 'text-[var(--ink-secondary)]'
                    }`}
                  >
                    Beceriye göre
                  </div>
                </button>
              ) : (
                <button
                  id="level-take-exam-btn"
                  type="button"
                  onClick={() => setActiveView('placement_exam')}
                  style={{ ['--btn-shadow' as string]: '#0C7579' }}
                  className="arcade-btn rounded-2xl border-2 border-[#14A3A8] bg-[#14A3A8] px-3 py-2.5 text-left text-white"
                >
                  <div className="font-display flex items-center gap-1 text-sm font-bold">
                    <GraduationCap className="h-3.5 w-3.5" />
                    <span>Seviye Bul</span>
                  </div>
                  <div className="text-[10px] font-semibold leading-tight text-white/90">
                    15 soruluk test
                  </div>
                </button>
              )}

              {LEVELS.map((lvl) => {
                const active = levelMode === 'manual' && selectedLevel === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    id={`level-btn-${lvl.id}`}
                    type="button"
                    onClick={() => setSelectedLevel(lvl.id)}
                    style={{
                      ['--btn-shadow' as string]: active ? '#B83C22' : 'var(--border-warm)',
                    }}
                    className={`arcade-btn rounded-2xl border-2 px-3 py-2.5 text-left transition ${
                      active
                        ? 'border-[#E85D3F] bg-[#E85D3F] text-white'
                        : 'border-[var(--border-warm)] bg-[var(--bg-subtle)] text-[var(--ink-primary)] hover:border-[#E85D3F]/60'
                    }`}
                  >
                    <div className="font-display text-base font-bold">{lvl.id}</div>
                    <div
                      className={`text-[11px] font-semibold leading-tight ${
                        active ? 'text-white/90' : 'text-[var(--ink-secondary)]'
                      }`}
                    >
                      {lvl.labelTr.split(' ')[1]}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Theme Selector */}
          <div className="lg:col-span-6">
            <h2 className="font-display mb-2.5 text-sm font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
              2. Tema Filtresi
            </h2>
            <div className="flex flex-wrap gap-2">
              {THEMES.map((theme) => {
                const active = selectedTheme === theme.id;
                return (
                  <button
                    key={theme.id}
                    id={`theme-btn-${theme.id}`}
                    type="button"
                    onClick={() => setSelectedTheme(theme.id)}
                    className={`flex items-center gap-1.5 rounded-2xl border-2 px-3.5 py-2 text-xs font-extrabold transition active:scale-95 sm:text-sm ${
                      active
                        ? 'border-[#14A3A8] bg-[#14A3A8] text-white shadow-[0_3px_0_0_#0C7579]'
                        : 'border-[var(--border-warm)] bg-[var(--bg-subtle)] text-[var(--ink-primary)] hover:border-[#14A3A8]/60'
                    }`}
                  >
                    <span>{theme.emoji}</span>
                    <span>{theme.labelTr}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Five Core Mini-Games */}
      <section aria-label="Mini Oyunlar">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-[var(--ink-primary)]">
              5 Beceri · 5 Mini Oyun
            </h2>
            <p className="text-sm text-[var(--ink-secondary)]">
              Aktif mod:{' '}
              <strong className="text-[#E85D3F]">
                {levelMode === 'adaptive' && profile
                  ? '🎯 Kişisel Sınav Profili (Her beceri kendi seviyesinde)'
                  : `${selectedLevel} Seviyesi`}
              </strong>{' '}
              · <strong>{THEMES.find((t) => t.id === selectedTheme)?.labelTr}</strong>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {GAME_MODES.map((mode) => {
            const stats = progress.modeStats[mode.id];
            const effectiveLevel = getLevelForMode(mode.id);
            const examScore = profile?.scores[mode.id];
            const isAdaptiveForCard = levelMode === 'adaptive' && profile !== null;

            return (
              <article
                key={mode.id}
                className="arcade-card group flex flex-col justify-between rounded-3xl p-5 transition-transform duration-200 hover:-translate-y-1"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`flex h-14 w-14 items-center justify-center rounded-2xl ${mode.accentBg} text-3xl text-white shadow-[0_4px_0_0_rgba(0,0,0,0.2)] transition-transform group-hover:scale-105`}
                    >
                      {mode.emoji}
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span
                        className="rounded-xl px-2.5 py-1 text-[11px] font-extrabold text-white"
                        style={{ backgroundColor: mode.accentHex }}
                      >
                        {isAdaptiveForCard ? `🎯 ${effectiveLevel} Önerilen` : `${effectiveLevel} Seviye`}
                      </span>
                      <span className="rounded-lg bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-bold text-[var(--ink-secondary)]">
                        {mode.badgeText}
                      </span>
                    </div>
                  </div>

                  <p className="mt-4 text-[11px] font-extrabold uppercase tracking-wider text-[var(--ink-secondary)]">
                    {mode.skillLabelTr} · {mode.englishSubtitle}
                  </p>
                  <h3 className="font-display mt-0.5 text-xl font-bold text-[var(--ink-primary)]">
                    {mode.titleTr}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {mode.descriptionTr}
                  </p>

                  {/* Per-Skill Exam Score Mini-Bar */}
                  {examScore !== undefined && (
                    <div className="mt-3 rounded-xl bg-[var(--bg-subtle)] p-2.5">
                      <div className="mb-1 flex items-center justify-between text-[11px] font-extrabold">
                        <span className="text-[var(--ink-secondary)]">Sınav Puanın</span>
                        <span style={{ color: mode.accentHex }}>
                          {examScore}/100 ({profile?.levels[mode.id]})
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.max(6, examScore)}%`,
                            backgroundColor: mode.accentHex,
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-5 space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold text-[var(--ink-secondary)]">
                    <span>Oynanan: {stats.played} tur</span>
                    <span>Doğru: {stats.correct}</span>
                  </div>

                  <button
                    id={`play-mode-${mode.id}`}
                    type="button"
                    onClick={() => setActiveView(mode.id)}
                    style={{ ['--btn-shadow' as string]: mode.accentShadow }}
                    className={`arcade-btn flex w-full items-center justify-center gap-2 rounded-2xl ${mode.accentBg} px-4 py-3 text-sm font-extrabold text-white`}
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>{effectiveLevel} Alıştırmalarına Gir</span>
                  </button>
                </div>
              </article>
            );
          })}

          {/* Mistake Notebook 6th Grid Card */}
          <article className="arcade-card flex flex-col justify-between rounded-3xl p-5">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#251A14] text-2xl text-[#F5B700] shadow-[0_4px_0_0_rgba(0,0,0,0.28)] dark:bg-[#3A2E27]">
                  <BookOpenCheck className="h-7 w-7" />
                </div>
                <span
                  className={`rounded-xl px-2.5 py-1 text-[11px] font-extrabold ${
                    mistakeCount > 0
                      ? 'bg-[#DC3B4B]/15 text-[#DC3B4B]'
                      : 'bg-[#22A06B]/15 text-[#22A06B]'
                  }`}
                >
                  {mistakeCount > 0 ? `${mistakeCount} Kayıtlı Hata` : 'Tertemiz!'}
                </span>
              </div>

              <p className="mt-4 text-[11px] font-extrabold uppercase tracking-wider text-[var(--ink-secondary)]">
                Akıllı Tekrar · Hata Defteri
              </p>
              <h3 className="font-display mt-0.5 text-xl font-bold text-[var(--ink-primary)]">
                Hatalarımı Tekrar Et
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {mistakeCount > 0
                  ? 'Yanlış yaptığın sorular burada otomatik birikir. Tekrar çözüp defterden sil, her doğru cevapla +1 can kazan!'
                  : 'Şu an bekleyen hatan yok. Oyunlarda yanlış yaptığın sorular otomatik olarak burada toplanır.'}
              </p>
            </div>

            <div className="mt-5 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-[var(--ink-secondary)]">
                <span>Temizlenen: {progress.mistakesClearedCount}</span>
                <span>Ödül: +1 ❤️ / Soru</span>
              </div>

              <button
                id="open-mistake-notebook-btn"
                type="button"
                onClick={() => setActiveView('mistake_notebook')}
                style={{ ['--btn-shadow' as string]: '#0E0907' }}
                className="arcade-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-[#251A14] px-4 py-3 text-sm font-extrabold text-white dark:bg-[#3F3129]"
              >
                <BookOpenCheck className="h-4 w-4 text-[#F5B700]" />
                <span>{mistakeCount > 0 ? 'Hataları Çözmeye Başla' : 'Hata Defterini Aç'}</span>
              </button>
            </div>
          </article>
        </div>
      </section>
    </main>
  );
}
