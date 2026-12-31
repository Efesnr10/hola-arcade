import {
  GRAMMAR_DATA,
  LISTENING_DATA,
  SPEAKING_DATA,
  VOCAB_DATA,
  WRITING_DATA,
} from '../data';
import type {
  GameModeId,
  GrammarItem,
  Level,
  ListeningItem,
  QuestionHistoryEntry,
  SpeakingItem,
  ThemeFilter,
  ThemeId,
  VocabItem,
  WritingItem,
} from '../types/game';
import { shuffleArray } from './textCompare';

interface FilterableItem {
  id: string;
  level: Level;
  theme: ThemeId;
}

export interface SmartSelectionOptions {
  history?: Record<string, QuestionHistoryEntry>;
  sessionCounter?: number;
  /** Exclude IDs from the immediately previous run when pressing Replay */
  excludeIds?: readonly string[];
  /** Max number of spaced-reinforcement items to sprinkle into a round (default: 1-2) */
  maxReinforce?: number;
}

/**
 * Ranks and picks items with strong anti-repeat protection and light spaced reinforcement:
 * 1. Brand-new unseen items fill ~80-90% of every round.
 * 2. Up to 1-2 older/previously-missed items are sprinkled in as "Pekiştirme" (reinforcement).
 * 3. Once all items in a level have been seen, items rotate strictly by least-recently-seen first,
 *    avoiding anything from the immediately preceding round!
 */
function pickSmartFromPool<T extends { id: string }>(
  pool: readonly T[],
  count: number,
  opts: SmartSelectionOptions = {}
): T[] {
  const history = opts.history ?? {};
  const sessionCounter = opts.sessionCounter ?? 0;
  const excludeSet = new Set(opts.excludeIds ?? []);

  const unseen: T[] = [];
  const reinforceCandidates: T[] = [];
  const olderSeen: T[] = [];
  const veryRecent: T[] = [];

  for (const item of pool) {
    const entry = history[item.id];
    const inLastRound = excludeSet.has(item.id);

    if (!entry || entry.seenCount === 0) {
      unseen.push(item);
      continue;
    }

    if (inLastRound) {
      veryRecent.push(item);
      continue;
    }

    const sessionsAgo = Math.max(0, sessionCounter - entry.lastSession);
    if (!entry.lastCorrect || sessionsAgo >= 2) {
      reinforceCandidates.push(item);
    } else {
      olderSeen.push(item);
    }
  }

  const shuffledUnseen = shuffleArray(unseen);

  // Sort reinforcement candidates: wrong answers first, then oldest seen
  const sortedReinforce = [...reinforceCandidates].sort((a, b) => {
    const ha = history[a.id];
    const hb = history[b.id];
    if (ha.lastCorrect !== hb.lastCorrect) {
      return ha.lastCorrect ? 1 : -1;
    }
    return ha.lastSeenAt - hb.lastSeenAt;
  });

  // Sort olderSeen strictly least-recently-seen first (with tiny shuffle inside ties)
  const sortedOlder = shuffleArray(olderSeen).sort(
    (a, b) => (history[a.id]?.lastSeenAt ?? 0) - (history[b.id]?.lastSeenAt ?? 0)
  );

  const sortedVeryRecent = shuffleArray(veryRecent).sort(
    (a, b) => (history[a.id]?.lastSeenAt ?? 0) - (history[b.id]?.lastSeenAt ?? 0)
  );

  // Sprinkle at most 1-2 reinforcement questions when the player already has seen history
  const defaultReinforceCap = count >= 8 ? 2 : count >= 5 ? 1 : 0;
  const reinforceCap = opts.maxReinforce ?? defaultReinforceCap;
  const selected: T[] = [];
  const pickedIds = new Set<string>();

  const pushUnique = (item: T) => {
    if (!pickedIds.has(item.id) && selected.length < count) {
      pickedIds.add(item.id);
      selected.push(item);
    }
  };

  // Reserve up to reinforceCap items for spaced reinforcement ONLY if we still have plenty of fresh items
  const reinforceTarget =
    shuffledUnseen.length >= Math.max(2, count - reinforceCap)
      ? Math.min(reinforceCap, sortedReinforce.length)
      : 0;

  for (let i = 0; i < reinforceTarget; i++) {
    pushUnique(sortedReinforce[i]);
  }

  // Fill bulk of the round with brand-new unseen items
  for (const item of shuffledUnseen) {
    pushUnique(item);
  }

  // Next use remaining spaced-reinforcement items (oldest/missed first)
  for (const item of sortedReinforce) {
    pushUnique(item);
  }

  // Next use least-recently-seen older items
  for (const item of sortedOlder) {
    pushUnique(item);
  }

  // Last resort if pool itself <= count
  for (const item of sortedVeryRecent) {
    pushUnique(item);
  }

  return shuffleArray(selected);
}

/**
 * Selects up to `count` items prioritizing exact (level + theme) matches
 * using persistent anti-repeat & spaced-reinforcement logic.
 */
export function selectFilteredItems<T extends FilterableItem>(
  dataset: readonly T[],
  level: Level,
  theme: ThemeFilter,
  count: number,
  opts: SmartSelectionOptions = {}
): T[] {
  const byLevel = dataset.filter((item) => item.level === level);
  if (theme === 'all') {
    return pickSmartFromPool(byLevel, count, opts);
  }

  const exactTheme = byLevel.filter((item) => item.theme === theme);
  const pickedFromTheme = pickSmartFromPool(
    exactTheme,
    Math.min(count, exactTheme.length),
    opts
  );

  if (pickedFromTheme.length >= count) {
    return pickedFromTheme;
  }

  const restOfLevel = byLevel.filter((item) => item.theme !== theme);
  const topUp = pickSmartFromPool(restOfLevel, count - pickedFromTheme.length, opts);
  return shuffleArray([...pickedFromTheme, ...topUp]);
}

/**
 * Ensures mixed question sub-types (e.g. translate + fill_blank, or sentence_builder + rule_duel)
 * are balanced inside a single round while preserving anti-repeat rotation!
 */
export function selectBalancedBySubtype<
  T extends FilterableItem & { type: string }
>(
  dataset: readonly T[],
  level: Level,
  theme: ThemeFilter,
  count: number,
  typeA: T['type'],
  typeB: T['type'],
  opts: SmartSelectionOptions = {}
): T[] {
  const byLevel = dataset.filter((item) => item.level === level);
  const exactPool =
    theme === 'all' ? byLevel : byLevel.filter((item) => item.theme === theme);
  const fallbackPool =
    theme === 'all' ? [] : byLevel.filter((item) => item.theme !== theme);

  const half = Math.ceil(count / 2);
  const targetB = count - half;

  const pickForType = (typeVal: T['type'], needed: number): T[] => {
    const primary = exactPool.filter((i) => i.type === typeVal);
    const chosen = pickSmartFromPool(primary, Math.min(needed, primary.length), {
      ...opts,
      maxReinforce: Math.min(1, opts.maxReinforce ?? 1),
    });
    if (chosen.length >= needed) return chosen;
    const secondary = fallbackPool.filter((i) => i.type === typeVal);
    const extra = pickSmartFromPool(secondary, needed - chosen.length, {
      ...opts,
      maxReinforce: 0,
    });
    return [...chosen, ...extra];
  };

  const pickedA = pickForType(typeA, half);
  const pickedB = pickForType(typeB, targetB);
  const combined = [...pickedA, ...pickedB];

  if (combined.length < count) {
    const usedIds = new Set(combined.map((i) => i.id));
    const remaining = pickSmartFromPool(
      byLevel.filter((i) => !usedIds.has(i.id)),
      count - combined.length,
      opts
    );
    combined.push(...remaining);
  }

  return shuffleArray(combined);
}

export type DailyMixQuestion =
  | {
      kind: 'vocab_quick';
      id: string;
      item: VocabItem;
      options: string[];
    }
  | {
      kind: 'listening';
      id: string;
      item: ListeningItem;
    }
  | {
      kind: 'speaking';
      id: string;
      item: SpeakingItem;
    }
  | {
      kind: 'grammar';
      id: string;
      item: GrammarItem;
    }
  | {
      kind: 'writing';
      id: string;
      item: WritingItem;
    };

/**
 * Builds a 10-question Daily Mix challenge with 2 fresh questions from each of the 5 skills.
 */
export function buildDailyMixQuestions(
  levelOrMap: Level | Record<GameModeId, Level>,
  theme: ThemeFilter = 'all',
  opts: SmartSelectionOptions = {}
): DailyMixQuestion[] {
  const resolveLevel = (mode: GameModeId): Level =>
    typeof levelOrMap === 'string' ? levelOrMap : levelOrMap[mode];

  const skillOpts: SmartSelectionOptions = { ...opts, maxReinforce: 0 };

  const vocabLevel = resolveLevel('match_rush');
  const levelVocab = VOCAB_DATA.filter((v) => v.level === vocabLevel);
  const pickedVocab = selectFilteredItems(VOCAB_DATA, vocabLevel, theme, 2, skillOpts);

  const vocabQs: DailyMixQuestion[] = pickedVocab.map((item) => {
    const distractors = shuffleArray(
      levelVocab.filter((v) => v.id !== item.id)
    )
      .slice(0, 3)
      .map((v) => v.tr);

    return {
      kind: 'vocab_quick',
      id: `dm-${item.id}`,
      item,
      options: shuffleArray([item.tr, ...distractors]),
    };
  });

  const listeningQs: DailyMixQuestion[] = selectBalancedBySubtype(
    LISTENING_DATA,
    resolveLevel('audio_detective'),
    theme,
    2,
    'translate',
    'fill_blank',
    skillOpts
  ).map((item) => ({
    kind: 'listening',
    id: `dm-${item.id}`,
    item,
  }));

  const speakingQs: DailyMixQuestion[] = selectFilteredItems(
    SPEAKING_DATA,
    resolveLevel('pronunciation_arena'),
    theme,
    2,
    skillOpts
  ).map((item) => ({
    kind: 'speaking',
    id: `dm-${item.id}`,
    item,
  }));

  const grammarQs: DailyMixQuestion[] = selectBalancedBySubtype(
    GRAMMAR_DATA,
    resolveLevel('grammar_lab'),
    theme,
    2,
    'sentence_builder',
    'rule_duel',
    skillOpts
  ).map((item) => ({
    kind: 'grammar',
    id: `dm-${item.id}`,
    item,
  }));

  const writingQs: DailyMixQuestion[] = selectBalancedBySubtype(
    WRITING_DATA,
    resolveLevel('accent_master'),
    theme,
    2,
    'translate_full',
    'dialogue_blank',
    skillOpts
  ).map((item) => ({
    kind: 'writing',
    id: `dm-${item.id}`,
    item,
  }));

  return shuffleArray([
    ...vocabQs,
    ...listeningQs,
    ...speakingQs,
    ...grammarQs,
    ...writingQs,
  ]);
}

export function findVocabById(id: string): VocabItem | undefined {
  return VOCAB_DATA.find((v) => v.id === id);
}

export function findListeningById(id: string): ListeningItem | undefined {
  return LISTENING_DATA.find((l) => l.id === id);
}

export function findSpeakingById(id: string): SpeakingItem | undefined {
  return SPEAKING_DATA.find((s) => s.id === id);
}

export function findGrammarById(id: string): GrammarItem | undefined {
  return GRAMMAR_DATA.find((g) => g.id === id);
}

export function findWritingById(id: string): WritingItem | undefined {
  return WRITING_DATA.find((w) => w.id === id);
}
