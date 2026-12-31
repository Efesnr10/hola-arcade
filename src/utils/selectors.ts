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
  /**
   * Max number of previously-missed reinforcement items (`lastCorrect === false`)
   * to sprinkle into a round while unseen questions still exist (default: 1 for >= 8 Qs).
   * Previously-correct items NEVER repeat while unseen items remain in the pool!
   */
  maxReinforce?: number;
}

/**
 * Strict unseen-first anti-repeat selector:
 * 1. Exhausts ALL brand-new unseen items first before any previously-correct question ever repeats.
 * 2. Sprinkles at most 1 previously-missed (`lastCorrect === false`) item from >= 2 sessions ago
 *    for gentle spaced reinforcement — never repeating recent or already-mastered items early.
 * 3. Only after the full pool (52 unique items/level) has been seen does it rotate strictly
 *    least-recently-seen first with a >= 3-session cooldown and zero back-to-back repeats.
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
  const missedReinforce: T[] = [];
  const cooledDownSeen: T[] = [];
  const recentSeen: T[] = [];
  const immediatelyPrevious: T[] = [];

  for (const item of pool) {
    const entry = history[item.id];
    const inLastRound = excludeSet.has(item.id);

    if (!entry || entry.seenCount === 0) {
      unseen.push(item);
      continue;
    }

    if (inLastRound) {
      immediatelyPrevious.push(item);
      continue;
    }

    const sessionsAgo = Math.max(0, sessionCounter - entry.lastSession);
    if (!entry.lastCorrect && sessionsAgo >= 2) {
      missedReinforce.push(item);
    } else if (sessionsAgo >= 3) {
      cooledDownSeen.push(item);
    } else {
      recentSeen.push(item);
    }
  }

  const shuffledUnseen = shuffleArray(unseen);

  // Missed reinforcement items: oldest missed first
  const sortedMissed = [...missedReinforce].sort(
    (a, b) => (history[a.id]?.lastSeenAt ?? 0) - (history[b.id]?.lastSeenAt ?? 0)
  );

  // Cooled-down seen items: least-recently-seen first (shuffle breaks exact timestamp ties)
  const sortedCooledDown = shuffleArray(cooledDownSeen).sort((a, b) => {
    const ha = history[a.id];
    const hb = history[b.id];
    if (ha.seenCount !== hb.seenCount) return ha.seenCount - hb.seenCount;
    return ha.lastSeenAt - hb.lastSeenAt;
  });

  const sortedRecent = shuffleArray(recentSeen).sort(
    (a, b) => (history[a.id]?.lastSeenAt ?? 0) - (history[b.id]?.lastSeenAt ?? 0)
  );

  const sortedPrev = shuffleArray(immediatelyPrevious).sort(
    (a, b) => (history[a.id]?.lastSeenAt ?? 0) - (history[b.id]?.lastSeenAt ?? 0)
  );

  const defaultReinforceCap = count >= 8 ? 1 : 0;
  const reinforceCap = opts.maxReinforce ?? defaultReinforceCap;

  const selected: T[] = [];
  const pickedIds = new Set<string>();

  const pushUnique = (item: T) => {
    if (!pickedIds.has(item.id) && selected.length < count) {
      pickedIds.add(item.id);
      selected.push(item);
    }
  };

  // Sprinkle at most 1 previously-missed item ONLY if we have enough fresh items
  const reinforceTarget =
    shuffledUnseen.length >= Math.max(3, count - reinforceCap)
      ? Math.min(reinforceCap, sortedMissed.length)
      : 0;

  for (let i = 0; i < reinforceTarget; i++) {
    pushUnique(sortedMissed[i]);
  }

  // 1. Strictly exhaust brand-new unseen items first
  for (const item of shuffledUnseen) {
    pushUnique(item);
  }

  // 2. Remaining previously-missed items
  for (const item of sortedMissed) {
    pushUnique(item);
  }

  // 3. Cooled-down (>= 3 sessions ago), least-seen items
  for (const item of sortedCooledDown) {
    pushUnique(item);
  }

  // 4. More recent seen items (still avoiding immediately previous round)
  for (const item of sortedRecent) {
    pushUnique(item);
  }

  // 5. Absolute last resort if pool itself <= count
  for (const item of sortedPrev) {
    pushUnique(item);
  }

  return shuffleArray(selected);
}

/**
 * Selects up to `count` items prioritizing exact (level + theme) matches
 * using strict unseen-first anti-repeat logic.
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
  const topUp = pickSmartFromPool(restOfLevel, count - pickedFromTheme.length, {
    ...opts,
    maxReinforce: 0,
  });
  return shuffleArray([...pickedFromTheme, ...topUp]);
}

/**
 * Ensures mixed question sub-types (e.g. translate + fill_blank, or sentence_builder + rule_duel)
 * are balanced inside a single round while preserving strict unseen-first anti-repeat rotation!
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

  const pickForType = (typeVal: T['type'], needed: number, allowReinforce: boolean): T[] => {
    const primary = exactPool.filter((i) => i.type === typeVal);
    const chosen = pickSmartFromPool(primary, Math.min(needed, primary.length), {
      ...opts,
      maxReinforce: allowReinforce ? Math.min(1, opts.maxReinforce ?? 1) : 0,
    });
    if (chosen.length >= needed) return chosen;
    const secondary = fallbackPool.filter((i) => i.type === typeVal);
    const extra = pickSmartFromPool(secondary, needed - chosen.length, {
      ...opts,
      maxReinforce: 0,
    });
    return [...chosen, ...extra];
  };

  const pickedA = pickForType(typeA, half, true);
  const pickedB = pickForType(typeB, targetB, false);
  const combined = [...pickedA, ...pickedB];

  if (combined.length < count) {
    const usedIds = new Set(combined.map((i) => i.id));
    const remaining = pickSmartFromPool(
      byLevel.filter((i) => !usedIds.has(i.id)),
      count - combined.length,
      { ...opts, maxReinforce: 0 }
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
 * Builds a 12-question Daily Mix challenge across all 5 skills (3 vocab, 2 listening, 2 speaking, 3 grammar, 2 writing).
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
  const pickedVocab = selectFilteredItems(VOCAB_DATA, vocabLevel, theme, 3, skillOpts);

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
    3,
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
