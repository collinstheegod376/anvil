/**
 * High-performance Multi-Pattern Matcher
 * Optimized for hot loops in Web Worker / CPU vanity generation.
 */

import { validateBase58 } from './base58.ts';
import type { VanityPattern } from './types.ts';

export interface CompiledPattern {
  id: string;
  originalText: string;
  position: 'prefix' | 'suffix' | 'anywhere';
  caseSensitive: boolean;
  isRegex: boolean;
  matchFn: (address: string, addressLower: string) => boolean;
}

/**
 * Validates a single pattern configuration
 */
export function validatePattern(pattern: VanityPattern): { valid: boolean; error?: string } {
  if (!pattern.text || pattern.text.trim().length === 0) {
    return { valid: false, error: 'Pattern text is empty.' };
  }

  if (pattern.isRegex) {
    try {
      new RegExp(pattern.text);
      return { valid: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return { valid: false, error: `Invalid Regular Expression: ${msg}` };
    }
  }

  // Base58 validation for standard patterns
  const validation = validateBase58(pattern.text, {
    allowCaseInsensitiveVariants: !pattern.caseSensitive,
  });
  if (!validation.valid) {
    return { valid: false, error: validation.errorMessage };
  }

  if (pattern.text.length > 44) {
    return { valid: false, error: 'Pattern length exceeds maximum Solana address length (44).' };
  }

  return { valid: true };
}

/**
 * Compiles a VanityPattern into an optimized fast evaluation function
 */
export function compileSinglePattern(pattern: VanityPattern): CompiledPattern {
  const isRegex = !!pattern.isRegex;
  const caseSensitive = !!pattern.caseSensitive;
  const position = pattern.position || 'prefix';
  const text = pattern.text;
  const textLower = text.toLowerCase();

  let matchFn: (address: string, addressLower: string) => boolean;

  if (isRegex) {
    const flags = caseSensitive ? '' : 'i';
    let regex: RegExp;
    try {
      regex = new RegExp(text, flags);
    } catch {
      regex = /(?!)/; // Never matches on invalid regex
    }
    matchFn = (address: string) => regex.test(address);
  } else {
    if (caseSensitive) {
      if (position === 'prefix') {
        matchFn = (addr: string) => addr.startsWith(text);
      } else if (position === 'suffix') {
        matchFn = (addr: string) => addr.endsWith(text);
      } else {
        matchFn = (addr: string) => addr.includes(text);
      }
    } else {
      if (position === 'prefix') {
        matchFn = (_addr: string, addrLower: string) => addrLower.startsWith(textLower);
      } else if (position === 'suffix') {
        matchFn = (_addr: string, addrLower: string) => addrLower.endsWith(textLower);
      } else {
        matchFn = (_addr: string, addrLower: string) => addrLower.includes(textLower);
      }
    }
  }

  return {
    id: pattern.id,
    originalText: text,
    position,
    caseSensitive,
    isRegex,
    matchFn,
  };
}

export type PatternMatcher = (address: string) => CompiledPattern | null;

/**
 * Compiles an array of VanityPatterns into a single high-speed matcher function
 * Skips disabled patterns or patterns failing validation
 */
export function compileMultiPatternMatcher(patterns: VanityPattern[]): PatternMatcher {
  const activePatterns = patterns.filter((p) => p.enabled !== false);
  const compiledList: CompiledPattern[] = [];

  for (const p of activePatterns) {
    const validation = validatePattern(p);
    if (validation.valid) {
      compiledList.push(compileSinglePattern(p));
    }
  }

  if (compiledList.length === 0) {
    return () => null;
  }

  // Optimize: Check if any compiled pattern requires case-insensitive matching
  const hasCaseInsensitive = compiledList.some((cp) => !cp.caseSensitive && !cp.isRegex);

  return (address: string): CompiledPattern | null => {
    // Lazily create lowercase string only if needed
    const addressLower = hasCaseInsensitive ? address.toLowerCase() : '';

    for (let i = 0; i < compiledList.length; i++) {
      const p = compiledList[i];
      if (p.matchFn(address, addressLower)) {
        return p;
      }
    }
    return null;
  };
}

/**
 * Checks if an address matches a specific pattern directly
 */
export function matchesPattern(address: string, pattern: VanityPattern): boolean {
  const compiled = compileSinglePattern(pattern);
  return compiled.matchFn(address, address.toLowerCase());
}
