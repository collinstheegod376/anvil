/**
 * Pure cryptographically secure Solana keypair generator using Ed25519 & CSPRNG.
 * Zero network dependencies.
 * Fully compatible with Solana Web3.js, Solana CLI (solana-keygen), and Phantom wallet.
 */

import nacl from 'tweetnacl';
import { base58Encode, base58Decode } from './base58.ts';
import type { GeneratedKeypair, PatternPosition } from './types.ts';

/**
 * Generates 32 cryptographically secure random bytes using CSPRNG
 * (crypto.getRandomValues in browsers and Node.js)
 */
export function generateSecureSeed(): Uint8Array {
  const seed = new Uint8Array(32);
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(seed);
  } else {
    // Fallback if needed, though WebCrypto is standard in modern environments
    throw new Error('Cryptographically secure PRNG (crypto.getRandomValues) is not available in this environment.');
  }
  return seed;
}

/**
 * Lightweight public key derivation for hot vanity search loops.
 * Avoids unnecessary secret key Base58 encoding and JSON serialization
 * until an actual match is discovered.
 */
export function derivePublicKeyForSearch(seed: Uint8Array): {
  publicKeyBytes: Uint8Array;
  publicKeyBase58: string;
} {
  const naclKeypair = nacl.sign.keyPair.fromSeed(seed);
  return {
    publicKeyBytes: naclKeypair.publicKey,
    publicKeyBase58: base58Encode(naclKeypair.publicKey),
  };
}

/**
 * Materializes a full GeneratedKeypair once a vanity match has been verified.
 */
export function finalizeMatchedKeypair(
  seed: Uint8Array,
  matchedPattern?: string,
  matchedPosition?: PatternPosition
): GeneratedKeypair {
  return keypairFromSeed(seed, matchedPattern, matchedPosition);
}
export function keypairFromSeed(
  seed: Uint8Array,
  matchedPattern?: string,
  matchedPosition?: PatternPosition
): GeneratedKeypair {
  if (seed.length !== 32) {
    throw new Error(`Seed must be exactly 32 bytes, received ${seed.length} bytes.`);
  }

  // Derive Ed25519 keypair via tweetnacl
  const naclKeypair = nacl.sign.keyPair.fromSeed(seed);
  
  // In Solana:
  // - naclKeypair.publicKey is 32 bytes
  // - naclKeypair.secretKey is 64 bytes (32-byte secret seed + 32-byte public key)
  const publicKeyBase58 = base58Encode(naclKeypair.publicKey);
  const secretKeyBase58 = base58Encode(naclKeypair.secretKey);
  const secretKeyJson = JSON.stringify(Array.from(naclKeypair.secretKey));

  return {
    publicKey: publicKeyBase58,
    secretKeyBytes: naclKeypair.secretKey,
    secretKeyBase58,
    secretKeyJson,
    seedBytes: seed,
    matchedPattern,
    matchedPosition,
    createdAt: Date.now(),
  };
}

/**
 * Generates a completely new cryptographically secure random Solana keypair
 */
export function generateRandomKeypair(): GeneratedKeypair {
  const seed = generateSecureSeed();
  return keypairFromSeed(seed);
}

/**
 * Restores a Solana keypair from a 64-byte secret key (e.g. from solana-keygen or Uint8Array)
 */
export function keypairFromSecretKeyBytes(secretKey: Uint8Array): GeneratedKeypair {
  if (secretKey.length === 64) {
    const seed = secretKey.slice(0, 32);
    return keypairFromSeed(seed);
  } else if (secretKey.length === 32) {
    // Treated as seed
    return keypairFromSeed(secretKey);
  } else {
    throw new Error(`Invalid secret key length: expected 64 (or 32 seed) bytes, got ${secretKey.length}`);
  }
}

/**
 * Restores a Solana keypair from a solana-keygen JSON string (e.g., "[1,2,3...]")
 */
export function keypairFromJson(jsonStr: string): GeneratedKeypair {
  try {
    const parsed = JSON.parse(jsonStr.trim());
    if (!Array.isArray(parsed)) {
      throw new Error('Keypair JSON must be an array of byte integers.');
    }
    const bytes = new Uint8Array(parsed);
    return keypairFromSecretKeyBytes(bytes);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to parse solana-keygen JSON: ${msg}`);
  }
}

/**
 * Restores a Solana keypair from a Base58 secret key string (Phantom export)
 */
export function keypairFromBase58Secret(secretKeyBase58: string): GeneratedKeypair {
  const bytes = base58Decode(secretKeyBase58.trim());
  return keypairFromSecretKeyBytes(bytes);
}
