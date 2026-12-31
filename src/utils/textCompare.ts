import type {
  PronunciationEvaluation,
  WordEvaluation,
  WritingEvaluation,
} from '../types/game';

/** Strip Spanish punctuation while keeping letters and accents intact */
export function stripPunctuation(text: string): string {
  return text
    .replace(/[¿?¡!.,;:"""''()—–\-…]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Remove Spanish accent diacritics (á->a, é->e, í->i, ó->o, ú/ü->u, ñ->n) */
export function removeAccents(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC');
}

/** Preserve ñ as distinct from n? Wait: in writing evaluation, missing ñ (e.g. "ano" vs "año") should ALSO trigger accent/tilde warning! */
export function normalizeLoose(text: string): string {
  return removeAccents(stripPunctuation(text)).toLowerCase();
}

/** Keep Spanish accents/tilde intact, only strip punctuation & case */
export function normalizeStrictAccents(text: string): string {
  return stripPunctuation(text).toLowerCase();
}

export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);

  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

export function wordSimilarity(a: string, b: string): number {
  const na = normalizeLoose(a);
  const nb = normalizeLoose(b);
  if (!na && !nb) return 1;
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  const maxLen = Math.max(na.length, nb.length);
  return Math.max(0, 1 - levenshtein(na, nb) / maxLen);
}

/**
 * Evaluates spoken (or typed fallback) Spanish against a target Spanish phrase.
 * Punctuation and accent tolerant with word-level alignment + Levenshtein similarity.
 */
export function evaluatePronunciation(
  targetPhrase: string,
  spokenTranscript: string
): PronunciationEvaluation {
  const rawTargetTokens = targetPhrase
    .trim()
    .split(/\s+/)
    .filter((t) => stripPunctuation(t).length > 0);

  const spokenTokens = stripPunctuation(spokenTranscript)
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  if (rawTargetTokens.length === 0) {
    return { score: 100, words: [], passed: true, transcript: spokenTranscript };
  }

  // Greedy monotonic + window matching so skipped or extra words don't shift all subsequent words
  const usedSpoken = new Set<number>();
  const evaluations: WordEvaluation[] = rawTargetTokens.map((targetWord, tIdx) => {
    let bestSim = 0;
    let bestSpokenIdx = -1;

    // First look in a close positional window, then expand slightly
    for (let sIdx = 0; sIdx < spokenTokens.length; sIdx++) {
      if (usedSpoken.has(sIdx)) continue;
      const distPenalty = Math.abs(sIdx - tIdx) > 3 ? 0.08 : 0;
      const sim = Math.max(0, wordSimilarity(targetWord, spokenTokens[sIdx]) - distPenalty);
      if (sim > bestSim) {
        bestSim = sim;
        bestSpokenIdx = sIdx;
      }
    }

    const cleanTarget = normalizeLoose(targetWord);
    // Allow 1-character ASR fuzz on longer words (>=5 chars)
    const matchThreshold = cleanTarget.length >= 5 ? 0.75 : cleanTarget.length >= 3 ? 0.8 : 0.99;
    const matched = bestSim >= matchThreshold;

    if (matched && bestSpokenIdx >= 0) {
      usedSpoken.add(bestSpokenIdx);
    }

    return {
      target: targetWord,
      matched,
      spoken: bestSpokenIdx >= 0 ? spokenTokens[bestSpokenIdx] : undefined,
      similarity: matched ? 1 : bestSim,
    };
  });

  // Blend word match ratio (70%) and whole-string Levenshtein similarity (30%) for smooth % scoring
  const wordRatio =
    evaluations.reduce((acc, w) => acc + (w.matched ? 1 : w.similarity * 0.45), 0) /
    evaluations.length;

  const fullTarget = normalizeLoose(targetPhrase);
  const fullSpoken = normalizeLoose(spokenTranscript);
  const fullSim =
    fullTarget.length === 0
      ? 1
      : Math.max(0, 1 - levenshtein(fullTarget, fullSpoken) / Math.max(fullTarget.length, fullSpoken.length, 1));

  const rawScore = Math.round((wordRatio * 0.72 + fullSim * 0.28) * 100);
  const score = Math.max(0, Math.min(100, rawScore));

  return {
    score,
    words: evaluations,
    passed: score >= 75,
    transcript: spokenTranscript.trim(),
  };
}

/**
 * Evaluates written Spanish against primary target + accepted variants.
 * Distinguishes:
 * - 'exact': all letters & accents match (punctuation & capitalization tolerant)
 * - 'accent_warning': letters match completely, ONLY accents/ñ tilde differ!
 * - 'wrong': spelling/word error
 */
export function evaluateWriting(
  userInput: string,
  expectedEs: string,
  acceptedVariants: string[] = []
): WritingEvaluation {
  const candidates = [expectedEs, ...acceptedVariants];
  const userStrict = normalizeStrictAccents(userInput);
  const userLoose = normalizeLoose(userInput);

  if (!userLoose) {
    return {
      verdict: 'wrong',
      matchedTarget: expectedEs,
      missingAccents: [],
      feedbackTr: 'Önce İspanyolca cevabını yazmalısın.',
    };
  }

  // 1. Check exact match (with accents)
  for (const candidate of candidates) {
    if (normalizeStrictAccents(candidate) === userStrict) {
      return {
        verdict: 'exact',
        matchedTarget: candidate,
        missingAccents: [],
        feedbackTr: 'Mükemmel! Yazım ve aksanlar tamamen doğru.',
      };
    }
  }

  // 2. Check accent-only match (ignoring diacritics á é í ó ú ü ñ)
  for (const candidate of candidates) {
    if (normalizeLoose(candidate) === userLoose) {
      const targetWords = stripPunctuation(candidate).split(/\s+/);
      const userWords = stripPunctuation(userInput).split(/\s+/);
      const missingAccents: string[] = [];

      targetWords.forEach((tw, i) => {
        const uw = userWords[i] ?? '';
        if (tw.toLowerCase() !== uw.toLowerCase()) {
          missingAccents.push(`${uw} → ${tw}`);
        }
      });

      return {
        verdict: 'accent_warning',
        matchedTarget: candidate,
        missingAccents,
        feedbackTr: 'Çok yaklaştın, aksana dikkat!',
      };
    }
  }

  // 3. Otherwise wrong
  return {
    verdict: 'wrong',
    matchedTarget: expectedEs,
    missingAccents: [],
    feedbackTr: 'Tam olmadı, doğru İspanyolca ifadeyi incele ve tekrar dene.',
  };
}

/** Fisher-Yates shuffle returning a new array */
export function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
