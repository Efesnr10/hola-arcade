export type Level = 'A1' | 'A2' | 'B1';

export type LevelMode = 'adaptive' | 'manual';

export type ThemeId = 'daily' | 'travel' | 'social' | 'verbs';

export type ThemeFilter = ThemeId | 'all';

export type GameModeId =
  | 'match_rush'
  | 'audio_detective'
  | 'pronunciation_arena'
  | 'grammar_lab'
  | 'accent_master';

export type ActiveView =
  | 'home'
  | GameModeId
  | 'daily_mix'
  | 'mistake_notebook'
  | 'placement_exam'
  | 'malaga_chat'
  | 'reading_lab'
  | 'course_path';

export interface SkillProfile {
  completedAt: number;
  overallLevel: Level;
  /** 0-100 diagnostic score for each of the 5 skills */
  scores: Record<GameModeId, number>;
  /** Assigned CEFR exercise level (A1/A2/B1) per skill */
  levels: Record<GameModeId, Level>;
}

export interface QuestionHistoryEntry {
  seenCount: number;
  lastSeenAt: number;
  lastSession: number;
  lastCorrect: boolean;
}

export interface VocabItem {
  id: string;
  level: Level;
  theme: ThemeId;
  es: string;
  tr: string;
  emoji: string;
  exampleEs: string;
  exampleTr: string;
}

export type ListeningQuestionType = 'translate' | 'fill_blank';

export interface ListeningItem {
  id: string;
  level: Level;
  theme: ThemeId;
  type: ListeningQuestionType;
  /** Full Spanish sentence or dialogue spoken aloud via TTS */
  audioText: string;
  /** Full Turkish translation shown after answering or as correct option */
  translationTr: string;
  /** Optional speaker context label (e.g. "Kafede Diyalog") */
  contextLabel?: string;
  /** For fill_blank: sentence with ___ placeholder */
  promptWithBlank?: string;
  /** Correct answer (Turkish translation for 'translate', missing Spanish word for 'fill_blank') */
  correctAnswer: string;
  /** Exactly 4 options including correctAnswer */
  options: string[];
  /** Helpful Turkish note shown after answering */
  tipTr: string;
}

export interface SpeakingItem {
  id: string;
  level: Level;
  theme: ThemeId;
  es: string;
  tr: string;
  /** Pronunciation hint for Turkish learners */
  pronunciationTip: string;
  contextLabel: string;
}

export type GrammarQuestionType = 'sentence_builder' | 'rule_duel';

export type GrammarCategory =
  | 'ser_estar'
  | 'por_para'
  | 'gender'
  | 'conjugation'
  | 'word_order';

export interface GrammarItem {
  id: string;
  level: Level;
  theme: ThemeId;
  type: GrammarQuestionType;
  category: GrammarCategory;
  categoryLabelTr: string;
  /** Instruction or prompt sentence */
  promptTr: string;
  /** For rule_duel: Spanish sentence with ___ blank */
  sentenceWithBlank?: string;
  /** For rule_duel: 4 choices */
  options?: string[];
  /** For sentence_builder: ordered words forming the exact target sentence */
  targetTokens?: string[];
  /** Optional extra distractor token(s) for sentence_builder */
  distractorTokens?: string[];
  /** Correct full Spanish sentence or missing word */
  correctAnswer: string;
  /** Full Spanish sentence for TTS playback after answer */
  fullSentenceEs: string;
  /** Clear 1-2 sentence Turkish grammar explanation shown after mistakes */
  grammarTipTr: string;
}

export type WritingQuestionType = 'translate_full' | 'dialogue_blank';

export interface WritingItem {
  id: string;
  level: Level;
  theme: ThemeId;
  type: WritingQuestionType;
  /** Turkish prompt sentence or meaning */
  promptTr: string;
  /** For dialogue_blank: previous speaker line or dialogue context */
  dialogueContextEs?: string;
  /** For dialogue_blank: sentence with ___ where user writes missing Spanish word/phrase */
  sentenceWithBlank?: string;
  /** Primary expected Spanish answer with proper accents */
  expectedEs: string;
  /** Additional valid Spanish phrasings */
  acceptedVariants?: string[];
  /** Helpful Turkish hint */
  hintTr: string;
}

export interface MistakeItem {
  id: string;
  mode: GameModeId;
  level: Level;
  theme: ThemeId;
  prompt: string;
  expectedAnswer: string;
  audioText?: string;
  explanation?: string;
  /** Reference ID to original dataset item for rich replay */
  sourceItemId: string;
  timestamp: number;
  wrongCount: number;
}

export interface BadgeDef {
  id: string;
  titleTr: string;
  descriptionTr: string;
  icon: string;
  accentColor: string;
}

export interface ModeStats {
  played: number;
  correct: number;
  bestScore: number;
}

export interface UserSettings {
  muted: boolean;
  darkMode: boolean;
  selectedLevel: Level;
  levelMode: LevelMode;
  selectedTheme: ThemeFilter;
  ttsEngine: 'auto' | 'hd' | 'browser';
}

export interface UserProgress {
  xp: number;
  hearts: number;
  maxHearts: number;
  /** Duolingo-style daily login streak */
  streak: number;
  longestStreak: number;
  lastActiveDate: string | null;
  lastCheckInDate: string | null;
  checkedInDates: string[];
  streakFreezes: number;
  streakProtectedDate: string | null;
  dailyXpToday: number;
  dailyGoalXp: number;
  dailyMixCompletedDate: string | null;
  /** Placement exam 5-skill profile */
  skillProfile: SkillProfile | null;
  hasSeenPlacementPrompt: boolean;
  /** Anti-repeat & spaced-reinforcement question history */
  sessionCounter: number;
  questionHistory: Record<string, QuestionHistoryEntry>;
  /** Progress for Málaga Conversations, Reading Lab, and Duolingo-style Course Path */
  completedConversationIds: string[];
  completedReadingIds: string[];
  completedCourseLessons: string[];
  endlessMasteryLevel: number;
  unlockedBadges: Record<string, number>;
  mistakes: MistakeItem[];
  bestCombo: number;
  totalCorrect: number;
  totalAnswered: number;
  mistakesClearedCount: number;
  modeStats: Record<GameModeId, ModeStats>;
  settings: UserSettings;
}

export interface SessionResult {
  mode:
    | GameModeId
    | 'daily_mix'
    | 'mistake_review'
    | 'malaga_chat'
    | 'reading_lab'
    | 'course_path';
  modeTitleTr: string;
  earnedXp: number;
  correctCount: number;
  totalCount: number;
  bestCombo: number;
  newMistakesCount: number;
  clearedMistakesCount?: number;
  bonusLabel?: string;
}

export interface WordEvaluation {
  target: string;
  matched: boolean;
  spoken?: string;
  similarity: number;
}

export interface PronunciationEvaluation {
  score: number;
  words: WordEvaluation[];
  passed: boolean;
  transcript: string;
}

export type WritingVerdict = 'exact' | 'accent_warning' | 'wrong';

export interface WritingEvaluation {
  verdict: WritingVerdict;
  matchedTarget: string;
  missingAccents: string[];
  feedbackTr: string;
}
