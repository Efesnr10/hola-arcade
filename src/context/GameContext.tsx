import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { BADGES } from '../data/meta';
import type {
  ActiveView,
  GameModeId,
  Level,
  LevelMode,
  MistakeItem,
  SkillProfile,
  ThemeFilter,
  UserProgress,
} from '../types/game';
import { soundEngine } from '../utils/sound';
import { setTtsEnginePreference, stopSpeaking, type TtsEngineMode } from '../utils/speech';
import {
  buildSkillProfile,
  daysBetweenDateKeys,
  evaluateNewBadges,
  getLevelInfo,
  getLocalDateKey,
  loadProgress,
  saveProgress,
  type LevelInfo,
} from '../utils/storage';

export interface ToastNotice {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  variant: 'badge' | 'level' | 'streak' | 'info';
}

interface GameContextValue {
  progress: UserProgress;
  levelInfo: LevelInfo;
  activeView: ActiveView;
  setActiveView: (view: ActiveView) => void;
  selectedLevel: Level;
  levelMode: LevelMode;
  selectedTheme: ThemeFilter;
  setSelectedLevel: (level: Level) => void;
  setLevelMode: (mode: LevelMode) => void;
  getLevelForMode: (mode: GameModeId) => Level;
  setSelectedTheme: (theme: ThemeFilter) => void;
  setTtsEngine: (engine: TtsEngineMode) => void;
  toggleMute: () => void;
  toggleDarkMode: () => void;
  isCheckedInToday: boolean;
  claimDailyCheckIn: (openModalOnSuccess?: boolean) => boolean;
  saveSkillProfile: (scores: Record<GameModeId, number>) => SkillProfile;
  dismissPlacementPrompt: () => void;
  recordQuestionAttempt: (itemId: string, wasCorrect: boolean) => void;
  recordPresentedQuestions: (itemIds: string[]) => void;
  markConversationCompleted: (scenarioId: string, bonusXp?: number) => void;
  markReadingCompleted: (passageId: string, bonusXp?: number) => void;
  markCourseLessonCompleted: (lessonId: string, bonusXp?: number, isEndless?: boolean) => void;
  awardXp: (amount: number, mode?: GameModeId, isCorrectAnswer?: boolean) => void;
  loseHeart: () => number;
  restoreHeart: (amount?: number) => void;
  refillHearts: () => void;
  recordCombo: (combo: number) => void;
  recordMistake: (mistake: Omit<MistakeItem, 'timestamp' | 'wrongCount'>) => void;
  clearMistake: (mistakeId: string) => void;
  completeSession: (
    mode: GameModeId | 'daily_mix' | 'mistake_review',
    stats: { score: number; bonusXp?: number }
  ) => void;
  confettiTrigger: number;
  triggerConfetti: () => void;
  toasts: ToastNotice[];
  dismissToast: (id: string) => void;
  showBadgesModal: boolean;
  setShowBadgesModal: (open: boolean) => void;
  showNoHeartsModal: boolean;
  setShowNoHeartsModal: (open: boolean) => void;
  showStreakModal: boolean;
  setShowStreakModal: (open: boolean) => void;
  showInstallModal: boolean;
  setShowInstallModal: (open: boolean) => void;
}

const GameContext = createContext<GameContextValue | null>(null);

const DAILY_CHECKIN_BONUS_XP = 20;
const PLACEMENT_BONUS_XP = 40;

function applyDailyCheckInToDraft(
  prev: UserProgress,
  awardBonus: boolean
): { next: UserProgress; justCheckedIn: boolean; newStreak: number } {
  const today = getLocalDateKey();
  if (prev.lastCheckInDate === today) {
    return { next: prev, justCheckedIn: false, newStreak: prev.streak };
  }

  let nextStreak = 1;
  if (prev.lastCheckInDate) {
    const gap = daysBetweenDateKeys(prev.lastCheckInDate, today);
    if (gap === 1) {
      nextStreak = Math.max(1, prev.streak) + 1;
    } else if (gap === 0) {
      nextStreak = Math.max(1, prev.streak);
    } else {
      nextStreak = 1;
    }
  }

  const nextCheckedIn = prev.checkedInDates.includes(today)
    ? prev.checkedInDates
    : [...prev.checkedInDates, today].slice(-60);

  const bonus = awardBonus ? DAILY_CHECKIN_BONUS_XP : 0;
  const milestoneFreeze = nextStreak > 0 && nextStreak % 7 === 0 ? 1 : 0;

  return {
    justCheckedIn: true,
    newStreak: nextStreak,
    next: {
      ...prev,
      xp: prev.xp + bonus,
      dailyXpToday: prev.dailyXpToday + bonus,
      streak: nextStreak,
      longestStreak: Math.max(prev.longestStreak, nextStreak),
      lastCheckInDate: today,
      lastActiveDate: today,
      checkedInDates: nextCheckedIn,
      streakFreezes: Math.min(3, prev.streakFreezes + milestoneFreeze),
    },
  };
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [activeView, setActiveViewState] = useState<ActiveView>('home');
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [showBadgesModal, setShowBadgesModal] = useState(false);
  const [showNoHeartsModal, setShowNoHeartsModal] = useState(false);
  const [showStreakModal, setShowStreakModal] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);

  useEffect(() => {
    soundEngine.setMuted(progress.settings.muted);
  }, [progress.settings.muted]);

  useEffect(() => {
    setTtsEnginePreference(progress.settings.ttsEngine ?? 'auto');
  }, [progress.settings.ttsEngine]);

  useEffect(() => {
    const root = document.documentElement;
    if (progress.settings.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [progress.settings.darkMode]);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const levelInfo = useMemo(() => getLevelInfo(progress.xp), [progress.xp]);
  const isCheckedInToday = progress.lastCheckInDate === getLocalDateKey();

  const pushToast = useCallback((toast: Omit<ToastNotice, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => {
      if (prev.some((t) => t.title === toast.title)) return prev;
      return [...prev.slice(-2), { ...toast, id }];
    });
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const triggerConfetti = useCallback(() => {
    setConfettiTrigger((n) => n + 1);
  }, []);

  const setActiveView = useCallback((view: ActiveView) => {
    stopSpeaking();
    setActiveViewState(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const checkAndNotifyUpgrades = useCallback(
    (
      prevXp: number,
      next: UserProgress,
      completedMode?:
        | GameModeId
        | 'daily_mix'
        | 'mistake_review'
        | 'placement_exam'
        | 'malaga_chat'
        | 'reading_lab'
        | 'course_path'
    ) => {
      const prevLevel = getLevelInfo(prevXp).level;
      const newLevel = getLevelInfo(next.xp);

      if (newLevel.level > prevLevel) {
        soundEngine.playLevelUp();
        triggerConfetti();
        pushToast({
          title: `Seviye ${newLevel.level} Oldun!`,
          subtitle: `Yeni ünvanın: ${newLevel.titleTr}`,
          icon: '🎉',
          variant: 'level',
        });
      }

      const newlyUnlocked = evaluateNewBadges(next, completedMode);
      if (newlyUnlocked.length > 0) {
        const now = Date.now();
        const updatedBadges = { ...next.unlockedBadges };
        newlyUnlocked.forEach((badgeId) => {
          updatedBadges[badgeId] = now;
          const def = BADGES.find((b) => b.id === badgeId);
          if (def) {
            pushToast({
              title: `Rozet Açıldı: ${def.titleTr}`,
              subtitle: def.descriptionTr,
              icon: def.icon,
              variant: 'badge',
            });
          }
        });
        return { ...next, unlockedBadges: updatedBadges };
      }
      return next;
    },
    [pushToast, triggerConfetti]
  );

  const claimDailyCheckIn = useCallback(
    (openModalOnSuccess = false) => {
      let claimed = false;
      setProgress((prev) => {
        const { next, justCheckedIn, newStreak } = applyDailyCheckInToDraft(prev, true);
        if (!justCheckedIn) return prev;
        claimed = true;
        soundEngine.playLevelUp();
        triggerConfetti();
        pushToast({
          title: `🔥 ${newStreak} Günlük Seri! (+${DAILY_CHECKIN_BONUS_XP} XP)`,
          subtitle: 'Günlük girişin onaylandı, harika gidiyorsun!',
          icon: '🔥',
          variant: 'streak',
        });
        const finalized = checkAndNotifyUpgrades(prev.xp, next);
        saveProgress(finalized);
        return finalized;
      });
      if (claimed && openModalOnSuccess) {
        setShowStreakModal(true);
      }
      return claimed;
    },
    [checkAndNotifyUpgrades, pushToast, triggerConfetti]
  );

  const saveSkillProfile = useCallback(
    (scores: Record<GameModeId, number>) => {
      const profile = buildSkillProfile(scores);
      soundEngine.playLevelUp();
      triggerConfetti();
      setProgress((prev) => {
        const checked = applyDailyCheckInToDraft(prev, false).next;
        const draft: UserProgress = {
          ...checked,
          xp: checked.xp + PLACEMENT_BONUS_XP,
          dailyXpToday: checked.dailyXpToday + PLACEMENT_BONUS_XP,
          lastActiveDate: getLocalDateKey(),
          skillProfile: profile,
          hasSeenPlacementPrompt: true,
          settings: {
            ...checked.settings,
            selectedLevel: profile.overallLevel,
            levelMode: 'adaptive',
          },
        };
        const finalized = checkAndNotifyUpgrades(prev.xp, draft, 'placement_exam');
        // Synchronously persist right away so immediate reload never loses placement profile
        saveProgress(finalized);
        return finalized;
      });
      pushToast({
        title: `🎯 Seviye Profilin Kaydedildi! (+${PLACEMENT_BONUS_XP} XP)`,
        subtitle: `Genel seviyen ${profile.overallLevel}; artık tekrar sorulmayacak.`,
        icon: '🎯',
        variant: 'level',
      });
      return profile;
    },
    [checkAndNotifyUpgrades, pushToast, triggerConfetti]
  );

  const dismissPlacementPrompt = useCallback(() => {
    soundEngine.playClick();
    setProgress((prev) => {
      const next: UserProgress = {
        ...prev,
        hasSeenPlacementPrompt: true,
      };
      saveProgress(next);
      return next;
    });
  }, []);

  const recordQuestionAttempt = useCallback((itemId: string, wasCorrect: boolean) => {
    setProgress((prev) => {
      const existing = prev.questionHistory[itemId];
      const nextHistory = {
        ...prev.questionHistory,
        [itemId]: {
          seenCount: Math.max(1, (existing?.seenCount ?? 0) + (existing ? 0 : 1)),
          lastSeenAt: Date.now(),
          lastSession: prev.sessionCounter,
          lastCorrect: wasCorrect,
        },
      };
      return {
        ...prev,
        questionHistory: nextHistory,
      };
    });
  }, []);

  const recordPresentedQuestions = useCallback((itemIds: string[]) => {
    if (itemIds.length === 0) return;
    setProgress((prev) => {
      const nextSession = prev.sessionCounter + 1;
      const now = Date.now();
      const nextHistory = { ...prev.questionHistory };
      for (const id of itemIds) {
        const existing = nextHistory[id];
        nextHistory[id] = {
          seenCount: (existing?.seenCount ?? 0) + 1,
          lastSeenAt: now,
          lastSession: nextSession,
          lastCorrect: existing?.lastCorrect ?? true,
        };
      }
      return {
        ...prev,
        sessionCounter: nextSession,
        questionHistory: nextHistory,
      };
    });
  }, []);

  const markConversationCompleted = useCallback(
    (scenarioId: string, bonusXp = 35) => {
      soundEngine.playFinish();
      triggerConfetti();
      setProgress((prev) => {
        const base = applyDailyCheckInToDraft(prev, false).next;
        const alreadyDone = base.completedConversationIds.includes(scenarioId);
        const completedConversationIds = alreadyDone
          ? base.completedConversationIds
          : [...base.completedConversationIds, scenarioId];
        const draft: UserProgress = {
          ...base,
          xp: base.xp + bonusXp,
          dailyXpToday: base.dailyXpToday + bonusXp,
          lastActiveDate: getLocalDateKey(),
          completedConversationIds,
        };
        const finalized = checkAndNotifyUpgrades(prev.xp, draft, 'malaga_chat');
        saveProgress(finalized);
        return finalized;
      });
    },
    [checkAndNotifyUpgrades, triggerConfetti]
  );

  const markReadingCompleted = useCallback(
    (passageId: string, bonusXp = 35) => {
      soundEngine.playFinish();
      triggerConfetti();
      setProgress((prev) => {
        const base = applyDailyCheckInToDraft(prev, false).next;
        const alreadyDone = base.completedReadingIds.includes(passageId);
        const completedReadingIds = alreadyDone
          ? base.completedReadingIds
          : [...base.completedReadingIds, passageId];
        const draft: UserProgress = {
          ...base,
          xp: base.xp + bonusXp,
          dailyXpToday: base.dailyXpToday + bonusXp,
          lastActiveDate: getLocalDateKey(),
          completedReadingIds,
        };
        const finalized = checkAndNotifyUpgrades(prev.xp, draft, 'reading_lab');
        saveProgress(finalized);
        return finalized;
      });
    },
    [checkAndNotifyUpgrades, triggerConfetti]
  );

  const markCourseLessonCompleted = useCallback(
    (lessonId: string, bonusXp = 40, isEndless = false) => {
      soundEngine.playFinish();
      triggerConfetti();
      setProgress((prev) => {
        const base = applyDailyCheckInToDraft(prev, false).next;
        const completedCourseLessons =
          isEndless || base.completedCourseLessons.includes(lessonId)
            ? base.completedCourseLessons
            : [...base.completedCourseLessons, lessonId];
        const endlessMasteryLevel = isEndless
          ? base.endlessMasteryLevel + 1
          : base.endlessMasteryLevel;
        const draft: UserProgress = {
          ...base,
          xp: base.xp + bonusXp,
          dailyXpToday: base.dailyXpToday + bonusXp,
          sessionCounter: base.sessionCounter + 1,
          lastActiveDate: getLocalDateKey(),
          completedCourseLessons,
          endlessMasteryLevel,
        };
        const finalized = checkAndNotifyUpgrades(prev.xp, draft, 'course_path');
        saveProgress(finalized);
        return finalized;
      });
    },
    [checkAndNotifyUpgrades, triggerConfetti]
  );

  const setSelectedLevel = useCallback((level: Level) => {
    soundEngine.playClick();
    setProgress((prev) => ({
      ...prev,
      settings: { ...prev.settings, selectedLevel: level, levelMode: 'manual' },
    }));
  }, []);

  const setLevelMode = useCallback((mode: LevelMode) => {
    soundEngine.playClick();
    setProgress((prev) => ({
      ...prev,
      settings: { ...prev.settings, levelMode: mode },
    }));
  }, []);

  const getLevelForMode = useCallback(
    (mode: GameModeId): Level => {
      if (progress.settings.levelMode === 'adaptive' && progress.skillProfile) {
        return progress.skillProfile.levels[mode];
      }
      return progress.settings.selectedLevel;
    },
    [progress.settings.levelMode, progress.settings.selectedLevel, progress.skillProfile]
  );

  const setSelectedTheme = useCallback((theme: ThemeFilter) => {
    soundEngine.playClick();
    setProgress((prev) => ({
      ...prev,
      settings: { ...prev.settings, selectedTheme: theme },
    }));
  }, []);

  const setTtsEngine = useCallback((engine: TtsEngineMode) => {
    soundEngine.playClick();
    setTtsEnginePreference(engine);
    setProgress((prev) => ({
      ...prev,
      settings: { ...prev.settings, ttsEngine: engine },
    }));
  }, []);

  const toggleMute = useCallback(() => {
    setProgress((prev) => {
      const nextMuted = !prev.settings.muted;
      soundEngine.setMuted(nextMuted);
      if (!nextMuted) {
        soundEngine.playClick();
      }
      return {
        ...prev,
        settings: { ...prev.settings, muted: nextMuted },
      };
    });
  }, []);

  const toggleDarkMode = useCallback(() => {
    soundEngine.playClick();
    setProgress((prev) => ({
      ...prev,
      settings: { ...prev.settings, darkMode: !prev.settings.darkMode },
    }));
  }, []);

  const awardXp = useCallback(
    (amount: number, mode?: GameModeId, isCorrectAnswer = true) => {
      setProgress((prev) => {
        const checkInRes = applyDailyCheckInToDraft(prev, false);
        const base = checkInRes.next;

        if (checkInRes.justCheckedIn) {
          pushToast({
            title: `🔥 ${checkInRes.newStreak} Günlük Seri Aktif!`,
            subtitle: 'Bugünkü pratiğinle serini canlı tuttun!',
            icon: '🔥',
            variant: 'streak',
          });
        }

        const nextModeStats = { ...base.modeStats };
        if (mode && isCorrectAnswer) {
          nextModeStats[mode] = {
            ...nextModeStats[mode],
            correct: nextModeStats[mode].correct + 1,
          };
        }
        const draft: UserProgress = {
          ...base,
          xp: base.xp + Math.max(0, amount),
          dailyXpToday: base.dailyXpToday + Math.max(0, amount),
          lastActiveDate: getLocalDateKey(),
          totalCorrect: base.totalCorrect + (isCorrectAnswer ? 1 : 0),
          totalAnswered: base.totalAnswered + (isCorrectAnswer ? 1 : 0),
          modeStats: nextModeStats,
        };
        return checkAndNotifyUpgrades(prev.xp, draft);
      });
    },
    [checkAndNotifyUpgrades, pushToast]
  );

  const loseHeart = useCallback(() => {
    let remainingHearts = 0;
    setProgress((prev) => {
      const nextHearts = Math.max(0, prev.hearts - 1);
      remainingHearts = nextHearts;
      if (nextHearts === 0) {
        setShowNoHeartsModal(true);
      }
      return {
        ...prev,
        hearts: nextHearts,
        totalAnswered: prev.totalAnswered + 1,
      };
    });
    return remainingHearts;
  }, []);

  const restoreHeart = useCallback((amount = 1) => {
    setProgress((prev) => ({
      ...prev,
      hearts: Math.min(prev.maxHearts, prev.hearts + amount),
    }));
  }, []);

  const refillHearts = useCallback(() => {
    soundEngine.playCorrect();
    setProgress((prev) => ({
      ...prev,
      hearts: prev.maxHearts,
    }));
    setShowNoHeartsModal(false);
  }, []);

  const recordCombo = useCallback(
    (combo: number) => {
      setProgress((prev) => {
        if (combo <= prev.bestCombo) return prev;
        const draft: UserProgress = { ...prev, bestCombo: combo };
        return checkAndNotifyUpgrades(prev.xp, draft);
      });
    },
    [checkAndNotifyUpgrades]
  );

  const recordMistake = useCallback(
    (mistake: Omit<MistakeItem, 'timestamp' | 'wrongCount'>) => {
      setProgress((prev) => {
        const existingIdx = prev.mistakes.findIndex((m) => m.id === mistake.id);
        const now = Date.now();
        let updatedMistakes: MistakeItem[];
        if (existingIdx >= 0) {
          updatedMistakes = [...prev.mistakes];
          const existing = updatedMistakes[existingIdx];
          updatedMistakes[existingIdx] = {
            ...existing,
            ...mistake,
            timestamp: now,
            wrongCount: existing.wrongCount + 1,
          };
        } else {
          updatedMistakes = [
            { ...mistake, timestamp: now, wrongCount: 1 },
            ...prev.mistakes,
          ];
        }
        return { ...prev, mistakes: updatedMistakes };
      });
    },
    []
  );

  const clearMistake = useCallback(
    (mistakeId: string) => {
      setProgress((prev) => {
        const exists = prev.mistakes.some((m) => m.id === mistakeId);
        if (!exists) return prev;
        const draft: UserProgress = {
          ...prev,
          mistakes: prev.mistakes.filter((m) => m.id !== mistakeId),
          mistakesClearedCount: prev.mistakesClearedCount + 1,
          hearts: Math.min(prev.maxHearts, prev.hearts + 1),
        };
        return checkAndNotifyUpgrades(prev.xp, draft);
      });
    },
    [checkAndNotifyUpgrades]
  );

  const completeSession = useCallback(
    (
      mode: GameModeId | 'daily_mix' | 'mistake_review',
      stats: { score: number; bonusXp?: number }
    ) => {
      soundEngine.playFinish();
      triggerConfetti();
      setProgress((prev) => {
        const base = applyDailyCheckInToDraft(prev, false).next;
        const bonus = stats.bonusXp ?? 0;
        const nextModeStats = { ...base.modeStats };

        if (mode !== 'daily_mix' && mode !== 'mistake_review') {
          const current = nextModeStats[mode];
          nextModeStats[mode] = {
            ...current,
            played: current.played + 1,
            bestScore: Math.max(current.bestScore, stats.score),
          };
        }

        const draft: UserProgress = {
          ...base,
          xp: base.xp + bonus,
          dailyXpToday: base.dailyXpToday + bonus,
          sessionCounter: base.sessionCounter + 1,
          lastActiveDate: getLocalDateKey(),
          dailyMixCompletedDate:
            mode === 'daily_mix' ? getLocalDateKey() : base.dailyMixCompletedDate,
          modeStats: nextModeStats,
        };

        const finalized = checkAndNotifyUpgrades(prev.xp, draft, mode);
        saveProgress(finalized);
        return finalized;
      });
    },
    [checkAndNotifyUpgrades, triggerConfetti]
  );

  const value: GameContextValue = {
    progress,
    levelInfo,
    activeView,
    setActiveView,
    selectedLevel: progress.settings.selectedLevel,
    levelMode: progress.settings.levelMode,
    selectedTheme: progress.settings.selectedTheme,
    setSelectedLevel,
    setLevelMode,
    getLevelForMode,
    setSelectedTheme,
    setTtsEngine,
    toggleMute,
    toggleDarkMode,
    isCheckedInToday,
    claimDailyCheckIn,
    saveSkillProfile,
    dismissPlacementPrompt,
    recordQuestionAttempt,
    recordPresentedQuestions,
    markConversationCompleted,
    markReadingCompleted,
    markCourseLessonCompleted,
    awardXp,
    loseHeart,
    restoreHeart,
    refillHearts,
    recordCombo,
    recordMistake,
    clearMistake,
    completeSession,
    confettiTrigger,
    triggerConfetti,
    toasts,
    dismissToast,
    showBadgesModal,
    setShowBadgesModal,
    showNoHeartsModal,
    setShowNoHeartsModal,
    showStreakModal,
    setShowStreakModal,
    showInstallModal,
    setShowInstallModal,
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) {
    throw new Error('useGame must be used inside GameProvider');
  }
  return ctx;
}
