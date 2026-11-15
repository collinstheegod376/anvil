import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import nacl from 'tweetnacl';
import {
  generateRandomKeypair,
  keypairFromSeed,
  keypairFromJson,
} from '../src/core/ed25519';
import { base58Decode, validateBase58 } from '../src/core/base58';

const ROOT_DIR = path.resolve(__dirname, '..');

function walkFiles(dir: string, exts: string[]): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

describe('solana-keygen 64-byte JSON array format', () => {
  it('produces a valid 64-byte JSON array with [32-byte seed, 32-byte pubkey]', () => {
    const kp = generateRandomKeypair();
    const parsed = JSON.parse(kp.secretKeyJson) as unknown;

    expect(Array.isArray(parsed)).toBe(true);
    const arr = parsed as number[];
    expect(arr).toHaveLength(64);

    for (const byte of arr) {
      expect(Number.isInteger(byte)).toBe(true);
      expect(byte).toBeGreaterThanOrEqual(0);
      expect(byte).toBeLessThanOrEqual(255);
    }

    const decodedPubkey = base58Decode(kp.publicKey);
    expect(decodedPubkey).toHaveLength(32);

    // First 32 bytes = Ed25519 seed
    expect(arr.slice(0, 32)).toEqual(Array.from(kp.seedBytes));
    // Last 32 bytes = Ed25519 public key
    expect(arr.slice(32, 64)).toEqual(Array.from(decodedPubkey));
    // Matches secretKeyBytes
    expect(arr).toEqual(Array.from(kp.secretKeyBytes));
  });

  it('round-trips via keypairFromJson and signs/verifies with Ed25519', () => {
    const seed = new Uint8Array(32);
    for (let i = 0; i < 32; i++) seed[i] = (i * 7 + 13) & 0xff;

    const kp = keypairFromSeed(seed);
    const restored = keypairFromJson(kp.secretKeyJson);

    expect(restored.publicKey).toBe(kp.publicKey);
    expect(restored.secretKeyBase58).toBe(kp.secretKeyBase58);
    expect(Array.from(restored.secretKeyBytes)).toEqual(Array.from(kp.secretKeyBytes));

    const message = new TextEncoder().encode('sol-vanity-ed25519-verification');
    const sig = nacl.sign.detached(message, restored.secretKeyBytes);
    const pubkeyBytes = base58Decode(restored.publicKey);
    expect(nacl.sign.detached.verify(message, sig, pubkeyBytes)).toBe(true);
  });

  it('rejects ambiguous Base58 characters (0, O, I, l)', () => {
    for (const badChar of ['0', 'O', 'I', 'l']) {
      const res = validateBase58(`So${badChar}a`);
      expect(res.valid).toBe(false);
      expect(res.invalidChars).toContain(badChar);
      expect(() => base58Decode(`So${badChar}a`)).toThrow();
    }
  });
});

describe('Security hardening & zero external network requests', () => {
  it('enforces strict CSP in index.html without unsafe-eval or remote CDNs', () => {
    const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf-8');
    expect(html).toMatch(/http-equiv=["']Content-Security-Policy["']/i);
    expect(html).toContain("script-src 'self'");
    expect(html).toContain("object-src 'none'");
    expect(html).not.toContain("'unsafe-eval'");
    expect(html).not.toMatch(/https?:\/\/(cdn\.|unpkg\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com)/i);
  });

  it('provides strict static host security headers in vercel.json and public/_headers', () => {
    const vercelRaw = fs.readFileSync(path.join(ROOT_DIR, 'vercel.json'), 'utf-8');
    const vercel = JSON.parse(vercelRaw) as {
      headers: Array<{ headers: Array<{ key: string; value: string }> }>;
    };
    const headerMap = new Map(
      vercel.headers[0].headers.map((h) => [h.key.toLowerCase(), h.value])
    );

    const csp = headerMap.get('content-security-policy') ?? '';
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(headerMap.get('x-content-type-options')).toBe('nosniff');
    expect(headerMap.get('x-frame-options')).toBe('DENY');
    expect(headerMap.get('referrer-policy')).toBe('no-referrer');

    const cfHeaders = fs.readFileSync(path.join(ROOT_DIR, 'public', '_headers'), 'utf-8');
    expect(cfHeaders).toContain("script-src 'self'");
    expect(cfHeaders).toContain("frame-ancestors 'none'");
    expect(cfHeaders).not.toContain("'unsafe-eval'");
    expect(cfHeaders).toContain('X-Content-Type-Options: nosniff');
    expect(cfHeaders).toContain('X-Frame-Options: DENY');
  });

  it('contains zero network API calls or remote CDN references in src/', () => {
    const srcFiles = walkFiles(path.join(ROOT_DIR, 'src'), ['.ts', '.tsx', '.js', '.css', '.wgsl']);
    expect(srcFiles.length).toBeGreaterThan(0);

    for (const file of srcFiles) {
      const content = fs.readFileSync(file, 'utf-8');
      expect(content, `Unexpected fetch() in ${file}`).not.toMatch(/\bfetch\s*\(/);
      expect(content, `Unexpected XMLHttpRequest in ${file}`).not.toMatch(/\bXMLHttpRequest\b/);
      expect(content, `Unexpected WebSocket in ${file}`).not.toMatch(/\bnew\s+WebSocket\s*\(/);
      expect(content, `Unexpected sendBeacon in ${file}`).not.toMatch(/\bsendBeacon\s*\(/);
      expect(content, `Unexpected remote CDN URL in ${file}`).not.toMatch(
        /https?:\/\/(cdn\.|unpkg\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com)/i
      );
    }
  });

  it('built dist/ output (when present) contains zero remote scripts or CDN links', () => {
    const distDir = path.join(ROOT_DIR, 'dist');
    if (!fs.existsSync(distDir)) {
      // Build output is checked after `npm run build`
      return;
    }

    const distHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');
    expect(distHtml).not.toMatch(/<script[^>]+src=["']https?:\/\//i);
    expect(distHtml).not.toMatch(/<link[^>]+href=["']https?:\/\//i);
    expect(distHtml).toContain("script-src 'self'");

    const distJsFiles = walkFiles(path.join(distDir, 'assets'), ['.js']);
    expect(distJsFiles.length).toBeGreaterThan(0);
    for (const file of distJsFiles) {
      const content = fs.readFileSync(file, 'utf-8');
      expect(content, `Unexpected remote CDN in ${file}`).not.toMatch(
        /https?:\/\/(cdn\.|unpkg\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com)/i
      );
    }
  });
});
