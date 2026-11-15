/**
 * Sol Vanity Core Types & Interfaces
 */

export type PatternPosition = 'prefix' | 'suffix' | 'anywhere';

export interface VanityPattern {
  id: string;
  text: string;
  position: PatternPosition;
  caseSensitive: boolean;
  isRegex?: boolean;
  enabled?: boolean;
}

export interface GeneratedKeypair {
  publicKey: string;              // Base58 encoded 32-byte public key (43-44 characters)
  secretKeyBytes: Uint8Array;     // 64-byte secret key (32-byte seed + 32-byte public key)
  secretKeyBase58: string;        // Base58 encoded secret key (Phantom / Solana CLI compatible)
  secretKeyJson: string;          // Solana-keygen compatible JSON array string, e.g. "[1,2,...]"
  seedBytes: Uint8Array;          // 32-byte Ed25519 seed
  matchedPattern?: string;        // The pattern string that matched, if vanity
  matchedPosition?: PatternPosition;
  createdAt: number;              // Timestamp (epoch ms)
}

export type DifficultyTier = 'Instant' | 'Easy' | 'Medium' | 'Hard' | 'Extreme' | 'Legendary';

export interface DifficultyEstimate {
  patternId: string;
  pattern: string;
  position: PatternPosition;
  caseSensitive: boolean;
  valid: boolean;
  validationError?: string;
  expectedAttempts: number;       // Mathematical expected attempts (1 / probability)
  probabilityPerAttempt: number;  // Probability of a single random keypair matching
  difficultyTier: DifficultyTier;
  estimatedSeconds: number;       // At default benchmark rate (e.g. 50,000 h/s)
  formattedEta: string;           // Pre-formatted human readable string at current rate
}

export interface CombinedDifficultyEstimate {
  patterns: DifficultyEstimate[];
  totalExpectedAttempts: number;
  totalProbabilityPerAttempt: number;
  overallDifficultyTier: DifficultyTier;
  getEstimatedSecondsAtRate: (hashRate: number) => number;
  getFormattedEtaAtRate: (hashRate: number) => string;
}

export interface EngineStats {
  totalAttempts: number;
  hashRate: number;              // hashes per second
  elapsedMs: number;             // time elapsed in ms
  matchCount: number;
  activeWorkers: number;
  deviceType: 'webgpu' | 'webworker-cpu' | 'idle';
}
