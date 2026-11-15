import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { detectHardware } from '../src/engine/detector';
import { VanityEngine } from '../src/engine/vanityEngine';
import { GpuDeviceManager } from '../src/engine/webgpu/deviceManager';
import { ED25519_WGSL_SHADER } from '../src/engine/webgpu/ed25519Shader';
import { keypairFromSeed } from '../src/core/ed25519';
import { base58Decode } from '../src/core/base58';
import type { VanityPattern, GeneratedKeypair } from '../src/core/types';

describe('WebGPU Detector & Hardware Manager', () => {
  it('detects hardware capabilities gracefully when WebGPU is unavailable or supported', async () => {
    const caps = await detectHardware(true);
    expect(caps).toBeDefined();
    expect(typeof caps.webgpuSupported).toBe('boolean');
    expect(typeof caps.cpuCores).toBe('number');
    expect(caps.cpuCores).toBeGreaterThanOrEqual(1);
    expect(['webgpu', 'cpu']).toContain(caps.recommendedMode);
  });

  it('provides GpuDeviceManager singleton with proper lifecycle', () => {
    const manager1 = GpuDeviceManager.getInstance();
    const manager2 = GpuDeviceManager.getInstance();
    expect(manager1).toBe(manager2);
    expect(typeof manager1.acquireDevice).toBe('function');
    expect(typeof manager1.destroy).toBe('function');
  });

  it('contains valid WGSL shader code with required compute entry point and workgroup size', () => {
    expect(ED25519_WGSL_SHADER).toContain('@compute');
    expect(ED25519_WGSL_SHADER).toContain('@workgroup_size(64, 1, 1)');
    expect(ED25519_WGSL_SHADER).toContain('fn main(');
    expect(ED25519_WGSL_SHADER).toContain('seedToClampedScalar');
    expect(ED25519_WGSL_SHADER).toContain('pubkeyToBase58');
    expect(ED25519_WGSL_SHADER).toContain('atomicCompareExchangeWeak');
  });
});

describe('VanityEngine Unified Interface', () => {
  let engine: VanityEngine;

  beforeEach(() => {
    engine = new VanityEngine();
  });

  afterEach(() => {
    engine.stop();
  });

  it('initializes and reports initial hardware status', async () => {
    const caps = await engine.init();
    expect(caps).toBeDefined();

    const status = engine.getStatus();
    expect(status.state).toBe('idle');
    expect(['auto', 'webgpu', 'cpu']).toContain(status.mode);
    expect(['webgpu', 'cpu']).toContain(status.activeBackend);
    expect(status.cpuCores).toBeGreaterThanOrEqual(1);
  });

  it('supports mode switching and CPU thread configuration', async () => {
    await engine.init();
    await engine.setMode('cpu');
    expect(engine.getStatus().mode).toBe('cpu');
    expect(engine.getStatus().activeBackend).toBe('cpu');

    engine.setCpuThreads(6);
    expect(engine.getStatus().cpuCores).toBeGreaterThanOrEqual(1);
  });

  it('transitions state correctly through start, pause, resume, and stop', async () => {
    await engine.init();
    await engine.setMode('cpu');

    const patterns: VanityPattern[] = [
      { id: '1', text: '1', position: 'prefix', caseSensitive: true, enabled: true },
    ];

    const onMatch = vi.fn();
    const onProgress = vi.fn();
    const onStatus = vi.fn();

    await engine.start(patterns, onMatch, onProgress, onStatus);
    expect(['running', 'idle']).toContain(engine.getStatus().state);

    engine.pause();
    expect(engine.getStatus().state).toBe('paused');

    engine.resume();
    expect(engine.getStatus().state).toBe('running');

    engine.stop();
    expect(engine.getStatus().state).toBe('stopped');
  });

  it('cryptographic Ed25519 keypair generation produces valid 64-byte secret key and Base58 Solana public key', () => {
    // Generate deterministic keypair from fixed 32-byte seed
    const seed = new Uint8Array(32);
    seed.fill(42);

    const kp: GeneratedKeypair = keypairFromSeed(seed);

    // 1. Secret key must be exactly 64 bytes (32-byte seed + 32-byte pubkey)
    expect(kp.secretKeyBytes.length).toBe(64);
    expect(Array.from(kp.secretKeyBytes.slice(0, 32))).toEqual(Array.from(seed));

    // 2. Public key decoded from Base58 must match the last 32 bytes of secretKey
    const decodedPubkey = base58Decode(kp.publicKey);
    expect(decodedPubkey.length).toBe(32);
    expect(Array.from(decodedPubkey)).toEqual(Array.from(kp.secretKeyBytes.slice(32, 64)));

    // 3. Solana-keygen compatible JSON array format
    const parsedJson = JSON.parse(kp.secretKeyJson);
    expect(Array.isArray(parsedJson)).toBe(true);
    expect(parsedJson.length).toBe(64);
    expect(parsedJson).toEqual(Array.from(kp.secretKeyBytes));
  });
});
