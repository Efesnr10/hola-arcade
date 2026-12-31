import {
  EXTRA_GRAMMAR_DATA,
  EXTRA_LISTENING_DATA,
  EXTRA_SPEAKING_DATA,
  EXTRA_VOCAB_DATA,
  EXTRA_WRITING_DATA,
} from './extraData';
import {
  EXTRA2_GRAMMAR_DATA,
  EXTRA2_LISTENING_DATA,
  EXTRA2_SPEAKING_DATA,
  EXTRA2_VOCAB_DATA,
  EXTRA2_WRITING_DATA,
} from './extraData2';
import { GRAMMAR_DATA as BASE_GRAMMAR } from './grammarData';
import { LISTENING_DATA as BASE_LISTENING } from './listeningData';
import { SPEAKING_DATA as BASE_SPEAKING } from './speakingData';
import { VOCAB_DATA as BASE_VOCAB } from './vocabData';
import { WRITING_DATA as BASE_WRITING } from './writingData';

export const VOCAB_DATA = [...BASE_VOCAB, ...EXTRA_VOCAB_DATA, ...EXTRA2_VOCAB_DATA];
export const LISTENING_DATA = [
  ...BASE_LISTENING,
  ...EXTRA_LISTENING_DATA,
  ...EXTRA2_LISTENING_DATA,
];
export const SPEAKING_DATA = [
  ...BASE_SPEAKING,
  ...EXTRA_SPEAKING_DATA,
  ...EXTRA2_SPEAKING_DATA,
];
export const GRAMMAR_DATA = [...BASE_GRAMMAR, ...EXTRA_GRAMMAR_DATA, ...EXTRA2_GRAMMAR_DATA];
export const WRITING_DATA = [...BASE_WRITING, ...EXTRA_WRITING_DATA, ...EXTRA2_WRITING_DATA];

export {
  CONVERSATION_SCENARIOS,
  MALAGA_CHARACTERS,
  type ConversationOption,
  type ConversationScenario,
  type ConversationTurn,
  type MalagaCharacter,
  type MalagaCharacterId,
} from './conversationData';

export {
  READING_PASSAGES,
  type ReadingGlossaryEntry,
  type ReadingPassage,
  type ReadingQuestion,
} from './readingData';

export {
  buildEndlessMasteryLesson,
  COURSE_LESSONS,
  COURSE_UNITS,
  type CourseExercise,
  type CourseExerciseType,
  type CourseGrammarRow,
  type CourseLesson,
  type CourseUnit,
  type CourseVocabCard,
  type EndlessBankInput,
} from './coursePathData';

export {
  BADGES,
  GAME_MODES,
  LEVEL_TITLES,
  LEVELS,
  MODE_TITLES,
  SKILL_SHORT_LABELS,
  SPANISH_SPECIAL_CHARS,
  STREAK_MILESTONES,
  THEME_LABELS,
  THEMES,
} from './meta';
