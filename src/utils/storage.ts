import { LEVEL_TITLES } from '../data/meta';
import type { GameModeId, Level, SkillProfile, UserProgress } from '../types/game';

export const STORAGE_KEY = 'hola_arcade_progress_v1';
const PROFILE_COOKIE_KEY = 'hola_arcade_profile_v1';

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getOffsetDateKey(daysOffset: number, base = new Date()): string {
  const d = new Date(base);
  d.setDate(d.getDate() + daysOffset);
  return getLocalDateKey(d);
}

export function daysBetweenDateKeys(fromKey: string, toKey: string): number {
  const [fy, fm, fd] = fromKey.split('-').map(Number);
  const [ty, tm, td] = toKey.split('-').map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / (1000 * 60 * 60 * 24));
}

export interface WeekStreakDay {
  dateKey: string;
  labelTr: string;
  dayNumber: number;
  status: 'completed' | 'today_done' | 'today_pending' | 'missed' | 'upcoming';
}

const TR_WEEKDAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

/** Builds Monday-to-Sunday Duolingo-style weekly calendar strip */
export function getCurrentWeekStreakDays(checkedInDates: string[]): WeekStreakDay[] {
  const now = new Date();
  const todayKey = getLocalDateKey(now);
  const checkedSet = new Set(checkedInDates);

  const jsDay = now.getDay();
  const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;

  return TR_WEEKDAYS.map((labelTr, idx) => {
    const d = new Date(now);
    d.setDate(now.getDate() + mondayOffset + idx);
    const dateKey = getLocalDateKey(d);
    const isChecked = checkedSet.has(dateKey);

    let status: WeekStreakDay['status'];
    if (dateKey === todayKey) {
      status = isChecked ? 'today_done' : 'today_pending';
    } else if (dateKey < todayKey) {
      status = isChecked ? 'completed' : 'missed';
    } else {
      status = 'upcoming';
    }

    return {
      dateKey,
      labelTr,
      dayNumber: d.getDate(),
      status,
    };
  });
}

export function scoreToLevel(score: number): Level {
  if (score >= 75) return 'B1';
  if (score >= 45) return 'A2';
  return 'A1';
}

export function buildSkillProfile(scores: Record<GameModeId, number>): SkillProfile {
  const modes: GameModeId[] = [
    'match_rush',
    'audio_detective',
    'pronunciation_arena',
    'grammar_lab',
    'accent_master',
  ];

  const normalizedScores = {} as Record<GameModeId, number>;
  const levels = {} as Record<GameModeId, Level>;

  let sum = 0;
  for (const m of modes) {
    const clamped = Math.max(0, Math.min(100, Math.round(scores[m] ?? 0)));
    normalizedScores[m] = clamped;
    levels[m] = scoreToLevel(clamped);
    sum += clamped;
  }

  const avg = Math.round(sum / modes.length);

  return {
    completedAt: Date.now(),
    overallLevel: scoreToLevel(avg),
    scores: normalizedScores,
    levels,
  };
}

function saveProfileBackupCookie(profile: SkillProfile | null, seenPrompt: boolean) {
  if (typeof document === 'undefined') return;
  try {
    const payload = JSON.stringify({
      seen: seenPrompt || profile !== null,
      profile,
    });
    document.cookie = `${PROFILE_COOKIE_KEY}=${encodeURIComponent(payload)}; path=/; max-age=31536000; SameSite=Lax`;
  } catch {
    // ignore cookie errors in strict contexts
  }
}

function readProfileBackupCookie(): { seen: boolean; profile: SkillProfile | null } | null {
  if (typeof document === 'undefined') return null;
  try {
    const match = document.cookie
      .split('; ')
      .find((c) => c.startsWith(`${PROFILE_COOKIE_KEY}=`));
    if (!match) return null;
    const raw = decodeURIComponent(match.split('=').slice(1).join('='));
    return JSON.parse(raw) as { seen: boolean; profile: SkillProfile | null };
  } catch {
    return null;
  }
}

export function createDefaultProgress(): UserProgress {
  return {
    xp: 0,
    hearts: 5,
    maxHearts: 5,
    streak: 0,
    longestStreak: 0,
    lastActiveDate: null,
    lastCheckInDate: null,
    checkedInDates: [],
    streakFreezes: 2,
    streakProtectedDate: null,
    dailyXpToday: 0,
    dailyGoalXp: 50,
    dailyMixCompletedDate: null,
    skillProfile: null,
    hasSeenPlacementPrompt: false,
    sessionCounter: 0,
    questionHistory: {},
    completedConversationIds: [],
    completedReadingIds: [],
    completedCourseLessons: [],
    endlessMasteryLevel: 0,
    unlockedBadges: {},
    mistakes: [],
    bestCombo: 0,
    totalCorrect: 0,
    totalAnswered: 0,
    mistakesClearedCount: 0,
    modeStats: {
      match_rush: { played: 0, correct: 0, bestScore: 0 },
      audio_detective: { played: 0, correct: 0, bestScore: 0 },
      pronunciation_arena: { played: 0, correct: 0, bestScore: 0 },
      grammar_lab: { played: 0, correct: 0, bestScore: 0 },
      accent_master: { played: 0, correct: 0, bestScore: 0 },
    },
    settings: {
      muted: false,
      darkMode: false,
      selectedLevel: 'A1',
      levelMode: 'manual',
      selectedTheme: 'all',
      ttsEngine: 'auto',
    },
  };
}

export function loadProgress(): UserProgress {
  if (typeof window === 'undefined') return createDefaultProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const cookieBackup = readProfileBackupCookie();
    const defaults = createDefaultProgress();

    if (!raw) {
      if (cookieBackup) {
        return {
          ...defaults,
          skillProfile: cookieBackup.profile,
          hasSeenPlacementPrompt: cookieBackup.seen || cookieBackup.profile !== null,
          settings: {
            ...defaults.settings,
            selectedLevel: cookieBackup.profile?.overallLevel ?? defaults.settings.selectedLevel,
            levelMode: cookieBackup.profile ? 'adaptive' : 'manual',
          },
        };
      }
      return defaults;
    }

    const parsed = JSON.parse(raw) as Partial<UserProgress>;

    const merged: UserProgress = {
      ...defaults,
      ...parsed,
      modeStats: {
        ...defaults.modeStats,
        ...(parsed.modeStats ?? {}),
      },
      settings: {
        ...defaults.settings,
        ...(parsed.settings ?? {}),
      },
      questionHistory: parsed.questionHistory ?? {},
      completedConversationIds: Array.isArray(parsed.completedConversationIds)
        ? parsed.completedConversationIds
        : [],
      completedReadingIds: Array.isArray(parsed.completedReadingIds)
        ? parsed.completedReadingIds
        : [],
      completedCourseLessons: Array.isArray(parsed.completedCourseLessons)
        ? parsed.completedCourseLessons
        : [],
      endlessMasteryLevel:
        typeof parsed.endlessMasteryLevel === 'number' ? parsed.endlessMasteryLevel : 0,
      unlockedBadges: parsed.unlockedBadges ?? {},
      mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
      checkedInDates: Array.isArray(parsed.checkedInDates) ? parsed.checkedInDates : [],
    };

    // Recover skillProfile from cookie backup if localStorage lacked it
    if (!merged.skillProfile && cookieBackup?.profile) {
      merged.skillProfile = cookieBackup.profile;
      merged.settings.levelMode = 'adaptive';
    }

    // Never re-prompt once exam is completed, dismissed, or player already has activity
    if (
      merged.skillProfile !== null ||
      cookieBackup?.seen ||
      merged.xp > 0 ||
      merged.totalAnswered > 0
    ) {
      merged.hasSeenPlacementPrompt = true;
    }

    const today = getLocalDateKey();

    if (merged.lastActiveDate && merged.lastActiveDate !== today) {
      merged.dailyXpToday = 0;
      merged.hearts = merged.maxHearts;
    }

    // Reconcile Duolingo-style streak with Streak Freeze protection
    if (merged.lastCheckInDate && merged.lastCheckInDate !== today) {
      const gap = daysBetweenDateKeys(merged.lastCheckInDate, today);
      if (gap === 2 && merged.streak > 0 && merged.streakFreezes > 0) {
        const missedDay = getOffsetDateKey(-1);
        merged.streakFreezes = Math.max(0, merged.streakFreezes - 1);
        merged.streakProtectedDate = missedDay;
        if (!merged.checkedInDates.includes(missedDay)) {
          merged.checkedInDates = [...merged.checkedInDates, missedDay].slice(-60);
        }
        merged.lastCheckInDate = missedDay;
      } else if (gap > 2) {
        merged.streak = 0;
      }
    }

    merged.longestStreak = Math.max(merged.longestStreak, merged.streak);
    return merged;
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(progress: UserProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors cleanly
  }
  saveProfileBackupCookie(progress.skillProfile, progress.hasSeenPlacementPrompt);
}

export interface LevelInfo {
  level: number;
  titleTr: string;
  currentLevelXp: number;
  neededForNext: number;
  progressPercent: number;
}

export function getLevelInfo(totalXp: number): LevelInfo {
  let level = 1;
  let remaining = Math.max(0, totalXp);
  let threshold = 120;

  while (remaining >= threshold) {
    remaining -= threshold;
    level += 1;
    threshold = 120 + (level - 1) * 45;
  }

  const titleTr =
    LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)] ?? 'İspanyolca Ustası';

  return {
    level,
    titleTr,
    currentLevelXp: remaining,
    neededForNext: threshold,
    progressPercent: Math.min(100, Math.round((remaining / threshold) * 100)),
  };
}

export function evaluateNewBadges(
  progress: UserProgress,
  completedMode?:
    | GameModeId
    | 'daily_mix'
    | 'mistake_review'
    | 'placement_exam'
    | 'malaga_chat'
    | 'reading_lab'
    | 'course_path'
): string[] {
  const newlyUnlocked: string[] = [];
  const has = (id: string) => Boolean(progress.unlockedBadges[id]);

  const check = (id: string, condition: boolean) => {
    if (!has(id) && condition) {
      newlyUnlocked.push(id);
    }
  };

  const totalSessions = Object.values(progress.modeStats).reduce(
    (sum, s) => sum + s.played,
    0
  );

  check('placement_explorer', progress.skillProfile !== null || completedMode === 'placement_exam');
  check('first_step', totalSessions >= 1 || completedMode !== undefined);
  check('streak_3', progress.streak >= 3 || progress.longestStreak >= 3);
  check('streak_7', progress.streak >= 7 || progress.longestStreak >= 7);
  check('combo_fire', progress.bestCombo >= 4);
  check('match_pro', progress.modeStats.match_rush.played >= 1);
  check('audio_pro', progress.modeStats.audio_detective.correct >= 5);
  check('speaking_star', progress.modeStats.pronunciation_arena.played >= 1);
  check('grammar_architect', progress.modeStats.grammar_lab.correct >= 5);
  check('accent_hunter', progress.modeStats.accent_master.correct >= 5);
  check('daily_champion', progress.dailyMixCompletedDate !== null || completedMode === 'daily_mix');
  check(
    'malaga_talker',
    progress.completedConversationIds.length >= 1 || completedMode === 'malaga_chat'
  );
  check(
    'avid_reader',
    progress.completedReadingIds.length >= 1 || completedMode === 'reading_lab'
  );
  check(
    'academy_grad',
    progress.completedCourseLessons.length + progress.endlessMasteryLevel >= 3
  );
  check('mistake_cleaner', progress.mistakesClearedCount >= 3);
  check('xp_500', progress.xp >= 500);

  return newlyUnlocked;
}
