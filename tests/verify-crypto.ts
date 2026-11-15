/**
 * Sol Vanity Core Verification & Benchmark Suite
 */

import {
  base58Encode,
  base58Decode,
  validateBase58,
  generateRandomKeypair,
  keypairFromSeed,
  keypairFromJson,
  keypairFromBase58Secret,
  compileMultiPatternMatcher,
  calculatePatternDifficulty,
  calculateCombinedDifficulty,
  formatEta,
  type VanityPattern,
} from '../src/core/index.ts';

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ Assertion failed: ${message}`);
    process.exit(1);
  }
}

console.log('🚀 Running Sol Vanity Core Verification Suite...\n');

// 1. Base58 Tests
console.log('--- 1. Testing Base58 Encoding/Decoding/Validation ---');
const sampleBytes = new Uint8Array([0, 0, 1, 2, 3, 255, 128, 64]);
const encoded = base58Encode(sampleBytes);
const decoded = base58Decode(encoded);
assert(
  sampleBytes.length === decoded.length && sampleBytes.every((b, i) => b === decoded[i]),
  'Base58 roundtrip failed'
);
console.log('✓ Base58 roundtrip with leading zeroes passed.');

// Test invalid Base58 characters
const invalidCheck1 = validateBase58('Sol0');
assert(!invalidCheck1.valid && invalidCheck1.invalidChars.includes('0'), 'Failed to detect 0 in Base58');
const invalidCheck2 = validateBase58('SolO');
assert(!invalidCheck2.valid && invalidCheck2.invalidChars.includes('O'), 'Failed to detect O in Base58');
const invalidCheck3 = validateBase58('SolI');
assert(!invalidCheck3.valid && invalidCheck3.invalidChars.includes('I'), 'Failed to detect I in Base58');
const invalidCheck4 = validateBase58('Soll');
assert(!invalidCheck4.valid && invalidCheck4.invalidChars.includes('l'), 'Failed to detect l in Base58');
const solanaCheck = validateBase58('Solana');
assert(!solanaCheck.valid && solanaCheck.invalidChars.includes('l'), 'Failed to detect l in Solana');
const validCheck = validateBase58('SoL123abcXYZ');
assert(validCheck.valid && validCheck.invalidChars.length === 0, 'Failed to validate legitimate Base58 string');
console.log('✓ Base58 forbidden character detection (0, O, I, l) passed.');

// 2. Cryptographic Keypair & Solana Compatibility Tests
console.log('\n--- 2. Testing Ed25519 Keypair Generation & Solana Compatibility ---');
const kp = generateRandomKeypair();
assert(kp.publicKey.length >= 43 && kp.publicKey.length <= 44, `Invalid pubkey length: ${kp.publicKey.length}`);
assert(kp.secretKeyBytes.length === 64, `Invalid secretKeyBytes length: ${kp.secretKeyBytes.length}`);
assert(kp.seedBytes.length === 32, `Invalid seed length: ${kp.seedBytes.length}`);
console.log(`✓ Generated keypair successfully. Pubkey: ${kp.publicKey.slice(0, 8)}...`);

// Test deterministic derivation from seed
const knownSeed = new Uint8Array(32);
knownSeed.fill(7);
const derived1 = keypairFromSeed(knownSeed);
const derived2 = keypairFromSeed(knownSeed);
assert(derived1.publicKey === derived2.publicKey, 'Deterministic seed derivation failed');
assert(derived1.secretKeyBase58 === derived2.secretKeyBase58, 'Deterministic secretKeyBase58 failed');
console.log('✓ Deterministic Ed25519 derivation from 32-byte seed verified.');

// Test solana-keygen JSON compatibility
const restoredFromJson = keypairFromJson(derived1.secretKeyJson);
assert(restoredFromJson.publicKey === derived1.publicKey, 'Solana-keygen JSON roundtrip failed');
console.log('✓ Solana-keygen JSON array [64 numbers] export/import verified.');

// Test Phantom Base58 secret key import
const restoredFromB58 = keypairFromBase58Secret(derived1.secretKeyBase58);
assert(restoredFromB58.publicKey === derived1.publicKey, 'Base58 secret key roundtrip failed');
console.log('✓ Phantom / Solana CLI Base58 secret key export/import verified.');

// 3. Multi-Pattern Matcher Tests
console.log('\n--- 3. Testing Multi-Pattern Matcher ---');
const patterns: VanityPattern[] = [
  { id: '1', text: 'sol', position: 'prefix', caseSensitive: false, enabled: true },
  { id: '2', text: 'PUMP', position: 'suffix', caseSensitive: true, enabled: true },
  { id: '3', text: 'Moon', position: 'anywhere', caseSensitive: true, enabled: true },
  { id: '4', text: '^77.*88$', position: 'prefix', caseSensitive: true, isRegex: true, enabled: true },
];

const matcher = compileMultiPatternMatcher(patterns);

// Test prefix case-insensitive
const match1 = matcher('SoL1111111111111111111111111111111111111111');
assert(match1?.id === '1', 'Prefix case-insensitive match failed');

// Test suffix case-sensitive
const match2 = matcher('1111111111111111111111111111111111111111PUMP');
assert(match2?.id === '2', 'Suffix case-sensitive match failed');
const match2b = matcher('1111111111111111111111111111111111111111pump');
assert(match2b === null, 'Suffix case sensitivity violated');

// Test anywhere
const match3 = matcher('111111111111111111Moon11111111111111111111');
assert(match3?.id === '3', 'Anywhere match failed');

// Test regex
const match4 = matcher('77abcdef123456788');
assert(match4?.id === '4', 'Regex match failed');

console.log('✓ Multi-pattern matcher (prefix, suffix, anywhere, regex, case toggles) verified.');

// 4. Difficulty & ETA Estimator Tests
console.log('\n--- 4. Testing Difficulty & ETA Calculations ---');
const diffCaseSens = calculatePatternDifficulty({
  id: 'a',
  text: 'ABC',
  position: 'prefix',
  caseSensitive: true,
});
// 58^3 = 195,112
assert(Math.abs(diffCaseSens.expectedAttempts - 195112) < 5, `Expected ~195112 attempts, got ${diffCaseSens.expectedAttempts}`);
console.log(`✓ Case-sensitive 3-char prefix: ${diffCaseSens.expectedAttempts} expected attempts (Tier: ${diffCaseSens.difficultyTier})`);

const diffCaseInSens = calculatePatternDifficulty({
  id: 'b',
  text: 'ABC',
  position: 'prefix',
  caseSensitive: false,
});
// Each letter has 2 variants: (2/58)^3 = 8/195112 => ~24,389 attempts
assert(Math.abs(diffCaseInSens.expectedAttempts - 24389) < 5, `Expected ~24389 attempts, got ${diffCaseInSens.expectedAttempts}`);
console.log(`✓ Case-insensitive 3-char prefix: ${diffCaseInSens.expectedAttempts} expected attempts (Tier: ${diffCaseInSens.difficultyTier})`);

// Combined difficulty test
const combined = calculateCombinedDifficulty([
  { id: '1', text: 'A', position: 'prefix', caseSensitive: true },
  { id: '2', text: 'B', position: 'prefix', caseSensitive: true },
]);
// 1/58 + 1/58 - 1/(58*58) = 2/58 - 1/3364 = ~29 attempts
assert(combined.totalExpectedAttempts === 29, `Combined expected attempts should be 29, got ${combined.totalExpectedAttempts}`);
console.log(`✓ Multi-pattern union difficulty test passed (${combined.totalExpectedAttempts} attempts).`);

// ETA formatting test
assert(formatEta(0.5) === '< 1 sec', 'formatEta < 1 sec failed');
assert(formatEta(45) === '~45 sec', 'formatEta seconds failed');
assert(formatEta(300) === '~5 min', 'formatEta minutes failed');
assert(formatEta(7200) === '~2h 0m', 'formatEta hours failed');
console.log('✓ ETA duration formatting verified.');

// 5. Performance Micro-Benchmark
console.log('\n--- 5. Keypair Generation & Matching Throughput Micro-Benchmark ---');
import { derivePublicKeyForSearch, generateSecureSeed } from '../src/core/index.ts';

const BENCHMARK_COUNT = 500;
const testPattern: VanityPattern = {
  id: 'bench',
  text: 'UNLIKELY999',
  position: 'prefix',
  caseSensitive: true,
};
const benchMatcher = compileMultiPatternMatcher([testPattern]);

const seed = generateSecureSeed();
const startTime = performance.now();
for (let i = 0; i < BENCHMARK_COUNT; i++) {
  // In a hot loop, we increment or mutate seed bytes
  seed[0] = (seed[0] + 1) & 0xff;
  if (seed[0] === 0) seed[1] = (seed[1] + 1) & 0xff;
  
  const { publicKeyBase58 } = derivePublicKeyForSearch(seed);
  benchMatcher(publicKeyBase58);
}
const elapsedMs = performance.now() - startTime;
const rate = Math.round((BENCHMARK_COUNT / elapsedMs) * 1000);
console.log(`✓ Fast-path search matched ${BENCHMARK_COUNT} Ed25519 public keys in ${elapsedMs.toFixed(1)}ms (${rate.toLocaleString()} keys/sec on single thread).`);

console.log('\n🎉 ALL CORE CRYPTO & MULTI-PATTERN ENGINE TESTS PASSED!\n');
