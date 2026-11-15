/**
 * Probabilistic Difficulty & ETA Estimator for Solana Vanity Addresses
 * Computes exact character-level entropy, case-insensitivity adjustments,
 * anywhere position multiplier, and multi-pattern union probabilities.
 */

import { validatePattern } from './matcher.ts';
import type { VanityPattern, DifficultyEstimate, CombinedDifficultyEstimate, DifficultyTier } from './types.ts';

// In Base58:
// Characters 'I', 'O', 'l', '0' do not exist.
// 'i' exists, but 'I' does not -> 1 match when case-insensitive.
// 'L' exists, but 'l' does not -> 1 match when case-insensitive.
// 'o' exists, but 'O' does not -> 1 match when case-insensitive.
// Digits '1'-'9' -> 1 match when case-insensitive.
// All other 23 letters have both upper and lower forms in Base58 -> 2 matches when case-insensitive.
const SINGLE_CASE_LETTERS = new Set(['i', 'I', 'l', 'L', 'o', 'O']);

/**
 * Calculates matching probability for a single character in Base58
 */
export function getCharMatchProbability(char: string, caseSensitive: boolean): number {
  if (caseSensitive) {
    return 1 / 58;
  }

  // Digits 1-9
  if (char >= '1' && char <= '9') {
    return 1 / 58;
  }

  // Letters with only one casing variant present in Base58
  if (SINGLE_CASE_LETTERS.has(char)) {
    return 1 / 58;
  }

  // Letters with both uppercase and lowercase in Base58
  return 2 / 58;
}

/**
 * Calculates difficulty tier based on expected attempts
 */
export function getDifficultyTier(expectedAttempts: number): DifficultyTier {
  if (expectedAttempts <= 5_000) return 'Instant';
  if (expectedAttempts <= 250_000) return 'Easy';
  if (expectedAttempts <= 15_000_000) return 'Medium';
  if (expectedAttempts <= 1_000_000_000) return 'Hard';
  if (expectedAttempts <= 100_000_000_000) return 'Extreme';
  return 'Legendary';
}

/**
 * Formats a duration in seconds into a human-readable string
 */
export function formatEta(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return 'Unknown';
  if (seconds < 1) return '< 1 sec';
  if (seconds < 60) return `~${Math.round(seconds)} sec`;
  if (seconds < 3600) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.round(seconds % 60);
    return secs > 0 ? `~${mins}m ${secs}s` : `~${mins} min`;
  }
  if (seconds < 86400) {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.round((seconds % 3600) / 60);
    return `~${hours}h ${mins}m`;
  }
  if (seconds < 31536000) {
    const days = Math.floor(seconds / 86400);
    const hours = Math.round((seconds % 86400) / 3600);
    return `~${days}d ${hours}h`;
  }
  const years = (seconds / 31536000).toFixed(1);
  if (Number(years) > 1000) return '> 1,000 years';
  return `~${years} years`;
}

/**
 * Default assumed baseline hash rate (50,000 hashes/sec on typical modern CPU)
 */
export const DEFAULT_BASELINE_HASHRATE = 50_000;

/**
 * Calculates the difficulty estimate for a single VanityPattern
 */
export function calculatePatternDifficulty(
  pattern: VanityPattern,
  currentHashRate: number = DEFAULT_BASELINE_HASHRATE
): DifficultyEstimate {
  const validation = validatePattern(pattern);
  if (!validation.valid) {
    return {
      patternId: pattern.id,
      pattern: pattern.text,
      position: pattern.position,
      caseSensitive: pattern.caseSensitive,
      valid: false,
      validationError: validation.error,
      expectedAttempts: Infinity,
      probabilityPerAttempt: 0,
      difficultyTier: 'Legendary',
      estimatedSeconds: Infinity,
      formattedEta: 'Invalid pattern',
    };
  }

  const text = pattern.text;
  const isRegex = !!pattern.isRegex;
  const caseSensitive = !!pattern.caseSensitive;
  const position = pattern.position || 'prefix';

  let probabilityPerAttempt = 1;

  if (isRegex) {
    // For regex, approximate based on pattern length if possible, or rough estimate
    const effectiveLength = Math.max(1, Math.min(44, text.replace(/[^a-zA-Z0-9]/g, '').length || 3));
    probabilityPerAttempt = Math.pow(1 / 58, effectiveLength);
  } else {
    // Compute exact character-level probability
    for (let i = 0; i < text.length; i++) {
      probabilityPerAttempt *= getCharMatchProbability(text[i], caseSensitive);
    }

    // Adjust for 'anywhere' position
    // Typical Solana Base58 pubkey length is 44 characters
    if (position === 'anywhere') {
      const windowCount = Math.max(1, 44 - text.length + 1);
      // P(at least one match) = 1 - (1 - P)^windowCount
      probabilityPerAttempt = 1 - Math.pow(1 - probabilityPerAttempt, windowCount);
    }
  }

  // Prevent division by zero
  probabilityPerAttempt = Math.max(1e-18, Math.min(1, probabilityPerAttempt));
  const expectedAttempts = Math.round(1 / probabilityPerAttempt);
  const difficultyTier = getDifficultyTier(expectedAttempts);
  
  const effectiveHashRate = currentHashRate > 0 ? currentHashRate : DEFAULT_BASELINE_HASHRATE;
  const estimatedSeconds = expectedAttempts / effectiveHashRate;
  const formattedEta = formatEta(estimatedSeconds);

  return {
    patternId: pattern.id,
    pattern: text,
    position,
    caseSensitive,
    valid: true,
    expectedAttempts,
    probabilityPerAttempt,
    difficultyTier,
    estimatedSeconds,
    formattedEta,
  };
}

/**
 * Calculates combined difficulty when searching for ANY pattern in the set (Union probability)
 */
export function calculateCombinedDifficulty(
  patterns: VanityPattern[],
  currentHashRate: number = DEFAULT_BASELINE_HASHRATE
): CombinedDifficultyEstimate {
  const activePatterns = patterns.filter((p) => p.enabled !== false);
  const individualEstimates = activePatterns.map((p) => calculatePatternDifficulty(p, currentHashRate));
  const validEstimates = individualEstimates.filter((e) => e.valid && e.probabilityPerAttempt > 0);

  if (validEstimates.length === 0) {
    return {
      patterns: individualEstimates,
      totalExpectedAttempts: Infinity,
      totalProbabilityPerAttempt: 0,
      overallDifficultyTier: 'Legendary',
      getEstimatedSecondsAtRate: () => Infinity,
      getFormattedEtaAtRate: () => 'No valid patterns',
    };
  }

  // Union probability: P(A or B or ...) = 1 - ∏(1 - P_i)
  let probNoneMatch = 1;
  for (const est of validEstimates) {
    probNoneMatch *= Math.max(0, 1 - est.probabilityPerAttempt);
  }
  const totalProbability = Math.max(1e-18, Math.min(1, 1 - probNoneMatch));
  const totalExpectedAttempts = Math.round(1 / totalProbability);
  const overallDifficultyTier = getDifficultyTier(totalExpectedAttempts);

  const getEstimatedSecondsAtRate = (rate: number): number => {
    const effectiveRate = rate > 0 ? rate : DEFAULT_BASELINE_HASHRATE;
    return totalExpectedAttempts / effectiveRate;
  };

  const getFormattedEtaAtRate = (rate: number): string => {
    return formatEta(getEstimatedSecondsAtRate(rate));
  };

  return {
    patterns: individualEstimates,
    totalExpectedAttempts,
    totalProbabilityPerAttempt: totalProbability,
    overallDifficultyTier,
    getEstimatedSecondsAtRate,
    getFormattedEtaAtRate,
  };
}
