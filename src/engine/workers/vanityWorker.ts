import nacl from 'tweetnacl';
import { base58Encode } from '../../core/base58';
import { compileMultiPatternMatcher, type PatternMatcher } from '../../core/matcher';
import type { VanityPattern, GeneratedKeypair } from '../../core/types';

export interface WorkerInitMessage {
  type: 'INIT';
  workerId: number;
  patterns: VanityPattern[];
  batchSize?: number;
}

export interface WorkerStartMessage {
  type: 'START';
  patterns?: VanityPattern[];
}

export interface WorkerPauseMessage {
  type: 'PAUSE';
}

export interface WorkerResumeMessage {
  type: 'RESUME';
}

export interface WorkerStopMessage {
  type: 'STOP';
}

export interface WorkerUpdatePatternsMessage {
  type: 'UPDATE_PATTERNS';
  patterns: VanityPattern[];
}

export type WorkerInMessage =
  | WorkerInitMessage
  | WorkerStartMessage
  | WorkerPauseMessage
  | WorkerResumeMessage
  | WorkerStopMessage
  | WorkerUpdatePatternsMessage;

export interface WorkerProgressMessage {
  type: 'PROGRESS';
  workerId: number;
  attempts: number;
}

export interface WorkerMatchMessage {
  type: 'MATCH';
  workerId: number;
  keypair: GeneratedKeypair;
}

export interface WorkerStatusMessage {
  type: 'STATUS';
  workerId: number;
  state: 'idle' | 'running' | 'paused' | 'stopped';
}

export type WorkerOutMessage =
  | WorkerProgressMessage
  | WorkerMatchMessage
  | WorkerStatusMessage;

let workerId = 0;
let isRunning = false;
let isPaused = false;
let batchSize = 1000;
let matcher: PatternMatcher = () => null;

// Reusable seed buffer for batch generation (e.g., 64 seeds = 2048 bytes at once for CSPRNG efficiency)
const CSPRNG_BUFFER_SIZE = 64;
const seedBuffer = new Uint8Array(CSPRNG_BUFFER_SIZE * 32);
let seedBufferIndex = CSPRNG_BUFFER_SIZE; // Force initial fill

function getNextSeed(): Uint8Array {
  if (seedBufferIndex >= CSPRNG_BUFFER_SIZE) {
    crypto.getRandomValues(seedBuffer);
    seedBufferIndex = 0;
  }
  const offset = seedBufferIndex * 32;
  seedBufferIndex++;
  return seedBuffer.subarray(offset, offset + 32);
}

function runBatch() {
  if (!isRunning || isPaused) {
    return;
  }

  let attemptsInBatch = 0;

  for (let i = 0; i < batchSize; i++) {
    // 1. Get 32-byte cryptographically secure seed
    const seed = getNextSeed();

    // 2. Derive Ed25519 public key
    const naclKeypair = nacl.sign.keyPair.fromSeed(seed);

    // 3. Encode to Base58 Solana address
    const pubkeyB58 = base58Encode(naclKeypair.publicKey);
    attemptsInBatch++;

    // 4. Match against patterns
    const matched = matcher(pubkeyB58);
    if (matched) {
      // Create independent copy of seed and secret key bytes
      const finalSeed = new Uint8Array(seed);
      const finalSecretKey = new Uint8Array(naclKeypair.secretKey);
      const secretKeyBase58 = base58Encode(finalSecretKey);
      const secretKeyJson = JSON.stringify(Array.from(finalSecretKey));

      const match: GeneratedKeypair = {
        publicKey: pubkeyB58,
        secretKeyBytes: finalSecretKey,
        secretKeyBase58,
        secretKeyJson,
        seedBytes: finalSeed,
        matchedPattern: matched.originalText,
        matchedPosition: matched.position,
        createdAt: Date.now(),
      };

      const matchMsg: WorkerMatchMessage = {
        type: 'MATCH',
        workerId,
        keypair: match,
      };
      self.postMessage(matchMsg);
    }
  }

  // Report progress
  const progressMsg: WorkerProgressMessage = {
    type: 'PROGRESS',
    workerId,
    attempts: attemptsInBatch,
  };
  self.postMessage(progressMsg);

  // Yield to allow message handling (e.g. pause/stop/patterns update)
  if (isRunning && !isPaused) {
    setTimeout(runBatch, 0);
  }
}

self.onmessage = (e: MessageEvent<WorkerInMessage>) => {
  const data = e.data;
  if (!data) return;

  switch (data.type) {
    case 'INIT':
      workerId = data.workerId;
      if (data.batchSize) batchSize = data.batchSize;
      if (data.patterns) matcher = compileMultiPatternMatcher(data.patterns);
      self.postMessage({ type: 'STATUS', workerId, state: 'idle' } as WorkerStatusMessage);
      break;

    case 'START':
      if (data.patterns) {
        matcher = compileMultiPatternMatcher(data.patterns);
      }
      isRunning = true;
      isPaused = false;
      self.postMessage({ type: 'STATUS', workerId, state: 'running' } as WorkerStatusMessage);
      runBatch();
      break;

    case 'PAUSE':
      isPaused = true;
      self.postMessage({ type: 'STATUS', workerId, state: 'paused' } as WorkerStatusMessage);
      break;

    case 'RESUME':
      if (isRunning && isPaused) {
        isPaused = false;
        self.postMessage({ type: 'STATUS', workerId, state: 'running' } as WorkerStatusMessage);
        runBatch();
      }
      break;

    case 'STOP':
      isRunning = false;
      isPaused = false;
      self.postMessage({ type: 'STATUS', workerId, state: 'stopped' } as WorkerStatusMessage);
      break;

    case 'UPDATE_PATTERNS':
      matcher = compileMultiPatternMatcher(data.patterns);
      break;
  }
};
