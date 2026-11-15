/**
 * High-performance Base58 encoder, decoder, and validator for Solana
 * Uses Bitcoin/Solana Base58 alphabet: 123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz
 * (Excludes 0, O, I, l to avoid visual ambiguity)
 */

export const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export const BASE58_CHARSET_SET = new Set(BASE58_ALPHABET);

// Precomputed map from ASCII char code to Base58 digit value (-1 if invalid)
const BASE58_MAP = new Int16Array(256);
BASE58_MAP.fill(-1);
for (let i = 0; i < BASE58_ALPHABET.length; i++) {
  BASE58_MAP[BASE58_ALPHABET.charCodeAt(i)] = i;
}

/**
 * Checks if a character is valid Base58
 */
export function isBase58Char(char: string): boolean {
  if (char.length !== 1) return false;
  const code = char.charCodeAt(0);
  return code < 256 && BASE58_MAP[code] !== -1;
}

export interface Base58ValidationResult {
  valid: boolean;
  invalidChars: string[];
  cleanPattern: string;
  errorMessage?: string;
}

/**
 * Validates a string against the Base58 alphabet
 * Identifies forbidden characters (0, O, I, l) and any symbols/non-Base58 chars.
 * If allowCaseInsensitiveVariants is true, permits 'l' (matches 'L'), 'O' (matches 'o'),
 * and 'I' (matches 'i') since their opposite casing is present in Base58.
 */
export function validateBase58(
  input: string,
  options?: { allowCaseInsensitiveVariants?: boolean }
): Base58ValidationResult {
  if (!input || input.trim().length === 0) {
    return {
      valid: false,
      invalidChars: [],
      cleanPattern: '',
      errorMessage: 'Pattern cannot be empty.',
    };
  }

  const allowCaseVariants = options?.allowCaseInsensitiveVariants ?? false;
  const invalidCharSet = new Set<string>();

  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    const code = char.charCodeAt(0);
    const inCharset = code < 256 && BASE58_MAP[code] !== -1;

    if (!inCharset) {
      if (allowCaseVariants && (char === 'l' || char === 'O' || char === 'I')) {
        // Allowed because in case-insensitive mode, 'l' matches 'L', 'O' matches 'o', 'I' matches 'i'
        continue;
      }
      invalidCharSet.add(char);
    }
  }

  const invalidChars = Array.from(invalidCharSet);

  if (invalidChars.length > 0) {
    let msg = `Invalid character(s): ${invalidChars.map((c) => `"${c}"`).join(', ')}.`;
    if (invalidChars.includes('0')) {
      msg += ` Note: '0' (zero) never exists in Solana Base58.`;
    }
    const strictForbidden = invalidChars.filter((c) => ['O', 'I', 'l'].includes(c));
    if (strictForbidden.length > 0 && !allowCaseVariants) {
      msg += ` Note: Solana Base58 excludes '0', 'O', 'I', and 'l' in case-sensitive mode (enable Case-Insensitive to match 'o', 'i', or 'L').`;
    }
    return {
      valid: false,
      invalidChars,
      cleanPattern: input,
      errorMessage: msg,
    };
  }

  return {
    valid: true,
    invalidChars: [],
    cleanPattern: input,
  };
}

/**
 * Encodes a Uint8Array into a Base58 string
 */
export function base58Encode(source: Uint8Array): string {
  if (source.length === 0) return '';

  // Count leading zeros
  let zeroes = 0;
  let length = 0;
  let pbegin = 0;
  const pend = source.length;

  while (pbegin !== pend && source[pbegin] === 0) {
    pbegin++;
    zeroes++;
  }

  // Allocate enough space in big-endian base58 representation
  const size = Math.floor((pend - pbegin) * (138 / 100) + 1);
  const b58 = new Uint8Array(size);

  while (pbegin !== pend) {
    let carry = source[pbegin];
    let i = 0;
    for (let it1 = size - 1; (carry !== 0 || i < length) && it1 >= 0; it1--, i++) {
      carry += 256 * b58[it1];
      b58[it1] = carry % 58;
      carry = Math.floor(carry / 58);
    }
    length = i;
    pbegin++;
  }

  // Skip leading zeroes in b58
  let it2 = size - length;
  while (it2 !== size && b58[it2] === 0) {
    it2++;
  }

  // Translate result into string
  let str = '1'.repeat(zeroes);
  for (; it2 < size; ++it2) {
    str += BASE58_ALPHABET[b58[it2]];
  }

  return str;
}

/**
 * Decodes a Base58 string into a Uint8Array
 */
export function base58Decode(source: string): Uint8Array {
  if (source.length === 0) return new Uint8Array(0);

  let psz = 0;
  let zeroes = 0;
  let length = 0;

  while (psz < source.length && source[psz] === '1') {
    zeroes++;
    psz++;
  }

  const size = Math.floor((source.length - psz) * (733 / 1000) + 1);
  const b256 = new Uint8Array(size);

  while (psz < source.length) {
    const code = source.charCodeAt(psz);
    if (code >= 256 || BASE58_MAP[code] === -1) {
      throw new Error(`Non-base58 character '${source[psz]}' encountered at index ${psz}`);
    }

    let carry = BASE58_MAP[code];
    let i = 0;
    for (let it3 = size - 1; (carry !== 0 || i < length) && it3 >= 0; it3--, i++) {
      carry += 58 * b256[it3];
      b256[it3] = carry % 256;
      carry = Math.floor(carry / 256);
    }
    length = i;
    psz++;
  }

  let it4 = size - length;
  while (it4 !== size && b256[it4] === 0) {
    it4++;
  }

  const vch = new Uint8Array(zeroes + (size - it4));
  vch.fill(0, 0, zeroes);

  let j = zeroes;
  while (it4 !== size) {
    vch[j++] = b256[it4++];
  }

  return vch;
}
