import { GpuDeviceManager } from './deviceManager';
import { ED25519_WGSL_SHADER } from './ed25519Shader';
import { keypairFromSeed } from '../../core/ed25519';
import { compileMultiPatternMatcher, type PatternMatcher } from '../../core/matcher';
import type { VanityPattern, GeneratedKeypair, EngineStats } from '../../core/types';

export interface GpuSearcherCallbacks {
  onMatch: (match: GeneratedKeypair) => void;
  onProgress: (stats: EngineStats) => void;
  onError?: (err: Error) => void;
}

export class GpuSearcher {
  private deviceManager = GpuDeviceManager.getInstance();
  private device: GPUDevice | null = null;
  private pipeline: GPUComputePipeline | null = null;

  // GPU Buffers
  private uniformBuffer: GPUBuffer | null = null;
  private patternsBuffer: GPUBuffer | null = null;
  private resultBuffer: GPUBuffer | null = null;
  private stagingBuffer: GPUBuffer | null = null;
  private bindGroup: GPUBindGroup | null = null;

  // Search state
  private isRunning = false;
  private isPaused = false;
  private patterns: VanityPattern[] = [];
  private matcher: PatternMatcher = () => null;
  private callbacks: GpuSearcherCallbacks | null = null;

  // Stats
  private totalAttempts = 0;
  private matchCount = 0;
  private startTime = 0;
  private pauseStartTime = 0;
  private pausedTimeAccumulated = 0;
  private progressHistory: { timestamp: number; attempts: number }[] = [];
  private lastProgressEmit = 0;

  // Chunking parameters (65,536 threads per dispatch prevents watchdog TDR)
  private readonly CHUNK_SIZE = 65536;
  private readonly WORKGROUP_SIZE = 64;
  private dispatchCounter = 0;

  public async init(): Promise<void> {
    const { device } = await this.deviceManager.acquireDevice();
    this.device = device;

    // Create shader module
    const shaderModule = device.createShaderModule({
      label: 'SolVanity_Compute_Module',
      code: ED25519_WGSL_SHADER,
    });

    // Create compute pipeline
    this.pipeline = await device.createComputePipelineAsync({
      label: 'SolVanity_Compute_Pipeline',
      layout: 'auto',
      compute: {
        module: shaderModule,
        entryPoint: 'main',
      },
    });

    // Result buffer (192 bytes)
    this.resultBuffer = device.createBuffer({
      label: 'SolVanity_ResultBuffer',
      size: 192,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST,
    });

    // Staging buffer for CPU readback
    this.stagingBuffer = device.createBuffer({
      label: 'SolVanity_StagingBuffer',
      size: 192,
      usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
    });

    // Uniform buffer (64 bytes aligned)
    this.uniformBuffer = device.createBuffer({
      label: 'SolVanity_UniformBuffer',
      size: 64,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
  }

  public async start(patterns: VanityPattern[], callbacks: GpuSearcherCallbacks): Promise<void> {
    if (!this.pipeline || !this.device) {
      await this.init();
    }

    this.patterns = patterns.filter((p) => p.enabled !== false);
    this.matcher = compileMultiPatternMatcher(this.patterns);
    this.callbacks = callbacks;

    this.isRunning = true;
    this.isPaused = false;
    this.totalAttempts = 0;
    this.matchCount = 0;
    this.dispatchCounter = 0;
    this.startTime = performance.now();
    this.pausedTimeAccumulated = 0;
    this.progressHistory = [{ timestamp: this.startTime, attempts: 0 }];
    this.lastProgressEmit = this.startTime;

    this.setupPatternsBuffer();
    this.setupBindGroup();
    this.resetResultBuffer();

    // Start chunk loop
    this.runChunkLoop();
  }

  private setupPatternsBuffer(): void {
    if (!this.device) return;

    // Destroy previous patterns buffer if present
    if (this.patternsBuffer) {
      this.patternsBuffer.destroy();
      this.patternsBuffer = null;
    }

    // Each pattern has: length(u32), position(u32), caseSensitive(u32), padding(u32), chars(44 * u32) = 48 * 4 = 192 bytes
    const patternCount = Math.max(1, this.patterns.length);
    const bufferSize = Math.max(192, patternCount * 192);
    const patternData = new Uint32Array(bufferSize / 4);

    for (let p = 0; p < this.patterns.length; p++) {
      const pat = this.patterns[p];
      const baseIdx = p * 48;
      const text = pat.text || '';

      patternData[baseIdx + 0] = Math.min(44, text.length);
      patternData[baseIdx + 1] = pat.position === 'suffix' ? 1 : pat.position === 'anywhere' ? 2 : 0;
      patternData[baseIdx + 2] = pat.caseSensitive ? 1 : 0;
      patternData[baseIdx + 3] = 0; // padding

      for (let c = 0; c < 44; c++) {
        patternData[baseIdx + 4 + c] = c < text.length ? text.charCodeAt(c) : 0;
      }
    }

    this.patternsBuffer = this.device.createBuffer({
      label: 'SolVanity_PatternsBuffer',
      size: bufferSize,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    });

    this.device.queue.writeBuffer(this.patternsBuffer, 0, patternData);
  }

  private setupBindGroup(): void {
    if (!this.device || !this.pipeline || !this.uniformBuffer || !this.patternsBuffer || !this.resultBuffer) {
      return;
    }

    this.bindGroup = this.device.createBindGroup({
      label: 'SolVanity_BindGroup',
      layout: this.pipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: this.uniformBuffer } },
        { binding: 1, resource: { buffer: this.patternsBuffer } },
        { binding: 2, resource: { buffer: this.resultBuffer } },
      ],
    });
  }

  private resetResultBuffer(): void {
    if (!this.device || !this.resultBuffer) return;
    const zeros = new Uint32Array(48); // 192 bytes
    this.device.queue.writeBuffer(this.resultBuffer, 0, zeros);
  }

  private async runChunkLoop(): Promise<void> {
    if (!this.isRunning) return;

    if (this.isPaused) {
      setTimeout(() => this.runChunkLoop(), 50);
      return;
    }

    try {
      await this.dispatchChunk();
    } catch (err) {
      console.error('[WebGPU] Chunk dispatch error:', err);
      if (this.callbacks?.onError) {
        this.callbacks.onError(err instanceof Error ? err : new Error(String(err)));
      }
      return;
    }

    // Yield control to prevent TDR watchdog timeouts and maintain smooth UI
    setTimeout(() => this.runChunkLoop(), 0);
  }

  private async dispatchChunk(): Promise<void> {
    if (!this.device || !this.pipeline || !this.bindGroup || !this.uniformBuffer || !this.resultBuffer || !this.stagingBuffer) {
      return;
    }

    // 1. Prepare uniform data with cryptographically secure random base seed
    const uniformData = new Uint32Array(16); // 64 bytes
    const baseSeedBytes = new Uint8Array(32);
    crypto.getRandomValues(baseSeedBytes);
    const baseSeedU32 = new Uint32Array(baseSeedBytes.buffer);

    for (let i = 0; i < 8; i++) {
      uniformData[i] = baseSeedU32[i];
    }
    uniformData[8] = this.dispatchCounter;
    uniformData[9] = this.CHUNK_SIZE;
    uniformData[10] = this.patterns.length;
    uniformData[11] = 0; // padding

    this.device.queue.writeBuffer(this.uniformBuffer, 0, uniformData);

    // 2. Encode compute commands
    const commandEncoder = this.device.createCommandEncoder({ label: 'SolVanity_CommandEncoder' });
    const passEncoder = commandEncoder.beginComputePass({ label: 'SolVanity_ComputePass' });
    passEncoder.setPipeline(this.pipeline);
    passEncoder.setBindGroup(0, this.bindGroup);
    passEncoder.dispatchWorkgroups(Math.ceil(this.CHUNK_SIZE / this.WORKGROUP_SIZE));
    passEncoder.end();

    // 3. Copy result buffer to staging buffer for readback
    commandEncoder.copyBufferToBuffer(this.resultBuffer, 0, this.stagingBuffer, 0, 192);
    this.device.queue.submit([commandEncoder.finish()]);

    // 4. Map staging buffer and check for matches
    await this.stagingBuffer.mapAsync(GPUMapMode.READ);
    const mapped = new Uint32Array(this.stagingBuffer.getMappedRange());
    const matchFound = mapped[0];

    if (matchFound === 1) {
      // Extract winning seed (8 x u32 words at offset 4)
      const winningSeedWords = new Uint32Array(8);
      for (let k = 0; k < 8; k++) {
        winningSeedWords[k] = mapped[4 + k];
      }
      const winningSeedBytes = new Uint8Array(winningSeedWords.buffer.slice(0, 32));

      this.stagingBuffer.unmap();

      // Reset GPU result buffer for next match
      this.resetResultBuffer();

      // Cryptographically verify seed on CPU using TweetNaCl Ed25519
      const keypair = keypairFromSeed(winningSeedBytes);
      const matched = this.matcher(keypair.publicKey);

      if (matched) {
        keypair.matchedPattern = matched.originalText;
        keypair.matchedPosition = matched.position;
        this.matchCount++;
        if (this.callbacks?.onMatch) {
          this.callbacks.onMatch(keypair);
        }
      }
    } else {
      this.stagingBuffer.unmap();
    }

    // 5. Update stats and progress
    this.totalAttempts += this.CHUNK_SIZE;
    this.dispatchCounter += this.CHUNK_SIZE;

    const now = performance.now();
    if (now - this.lastProgressEmit >= 100) {
      this.emitProgress();
    }
  }

  private emitProgress(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastProgressEmit < 80) return;
    this.lastProgressEmit = now;

    this.progressHistory.push({ timestamp: now, attempts: this.totalAttempts });
    const windowCutoff = now - 1500;
    while (this.progressHistory.length > 2 && this.progressHistory[0].timestamp < windowCutoff) {
      this.progressHistory.shift();
    }

    let hashRate = 0;
    if (this.progressHistory.length >= 2 && !this.isPaused) {
      const oldest = this.progressHistory[0];
      const newest = this.progressHistory[this.progressHistory.length - 1];
      const deltaSec = (newest.timestamp - oldest.timestamp) / 1000;
      if (deltaSec > 0.05) {
        hashRate = Math.round((newest.attempts - oldest.attempts) / deltaSec);
      }
    }

    const elapsedMs = Math.max(0, now - this.startTime - this.pausedTimeAccumulated);

    const stats: EngineStats = {
      totalAttempts: this.totalAttempts,
      hashRate,
      elapsedMs,
      matchCount: this.matchCount,
      activeWorkers: 1,
      deviceType: 'webgpu',
    };

    if (this.callbacks?.onProgress) {
      this.callbacks.onProgress(stats);
    }
  }

  public pause(): void {
    if (!this.isRunning || this.isPaused) return;
    this.isPaused = true;
    this.pauseStartTime = performance.now();
    this.emitProgress(true);
  }

  public resume(): void {
    if (!this.isRunning || !this.isPaused) return;
    this.isPaused = false;
    this.pausedTimeAccumulated += (performance.now() - this.pauseStartTime);
    this.emitProgress(true);
  }

  public stop(): void {
    this.isRunning = false;
    this.isPaused = false;
    this.emitProgress(true);
  }

  public destroy(): void {
    this.stop();
    if (this.uniformBuffer) { this.uniformBuffer.destroy(); this.uniformBuffer = null; }
    if (this.patternsBuffer) { this.patternsBuffer.destroy(); this.patternsBuffer = null; }
    if (this.resultBuffer) { this.resultBuffer.destroy(); this.resultBuffer = null; }
    if (this.stagingBuffer) { this.stagingBuffer.destroy(); this.stagingBuffer = null; }
    this.pipeline = null;
  }

  public getStats(): EngineStats {
    const now = performance.now();
    const elapsedMs = this.startTime > 0
      ? Math.max(0, now - this.startTime - this.pausedTimeAccumulated)
      : 0;

    return {
      totalAttempts: this.totalAttempts,
      hashRate: 0,
      elapsedMs,
      matchCount: this.matchCount,
      activeWorkers: 1,
      deviceType: 'webgpu',
    };
  }
}
