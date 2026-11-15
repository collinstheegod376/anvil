import { detectHardware } from './detector';
import { GpuSearcher } from './webgpu/gpuSearcher';
import { WorkerPool } from './workers/workerPool';
import type {
  EngineMode,
  EngineState,
  ActiveBackend,
  HardwareCapabilities,
  HardwareStatus,
  EngineCallbacks,
  IVanityEngine,
} from './types';
import type { VanityPattern, GeneratedKeypair, EngineStats } from '../core/types';

export interface VanityEngineOptions {
  mode?: EngineMode;
  threads?: number;
}

export class VanityEngine implements IVanityEngine {
  private static instance: VanityEngine | null = null;

  private mode: EngineMode = 'auto';
  private activeBackend: ActiveBackend = 'cpu';
  private state: EngineState = 'idle';

  private capabilities: HardwareCapabilities | null = null;
  private gpuSearcher: GpuSearcher | null = null;
  private workerPool: WorkerPool | null = null;

  private currentPatterns: VanityPattern[] = [];
  private callbacks: EngineCallbacks | null = null;
  private cpuThreads: number;

  constructor() {
    this.cpuThreads = typeof navigator !== 'undefined' && navigator.hardwareConcurrency
      ? navigator.hardwareConcurrency
      : 4;
  }

  public static getInstance(): VanityEngine {
    if (!VanityEngine.instance) {
      VanityEngine.instance = new VanityEngine();
    }
    return VanityEngine.instance;
  }

  public async init(): Promise<HardwareCapabilities> {
    this.capabilities = await detectHardware();

    if (this.mode === 'auto') {
      // CPU Web Worker pool is the verified production engine for reliable matches across all CPU cores
      this.activeBackend = 'cpu';
    } else {
      this.activeBackend = this.mode === 'webgpu' && this.capabilities.webgpuSupported
        ? 'webgpu'
        : 'cpu';
    }

    return this.capabilities;
  }

  public async setMode(mode: EngineMode): Promise<void> {
    if (this.mode === mode) return;
    this.mode = mode;

    if (!this.capabilities) {
      await this.init();
    }

    let targetBackend: ActiveBackend = 'cpu';
    if (mode === 'webgpu') {
      if (!this.capabilities?.webgpuSupported) {
        throw new Error('WebGPU is not supported on this device. Unable to select WebGPU mode.');
      }
      targetBackend = 'webgpu';
    } else if (mode === 'auto') {
      targetBackend = 'cpu';
    } else {
      targetBackend = 'cpu';
    }

    if (this.state === 'running' && targetBackend !== this.activeBackend) {
      // Live switch backend while running
      const patterns = [...this.currentPatterns];
      const cbs = this.callbacks;
      this.stop();
      this.activeBackend = targetBackend;
      if (cbs) {
        await this.start(patterns, cbs.onMatch, cbs.onProgress, cbs.onStatus);
      }
    } else {
      this.activeBackend = targetBackend;
      this.notifyStatus();
    }
  }

  public setCpuThreads(count: number): void {
    this.cpuThreads = Math.max(1, Math.floor(count));
    if (this.workerPool) {
      this.workerPool.setWorkerCount(this.cpuThreads);
    }
    this.notifyStatus();
  }

  public async start(
    patterns: VanityPattern[],
    onMatchOrCallbacks: ((match: GeneratedKeypair) => void) | EngineCallbacks,
    onProgressOrOptions?: ((stats: EngineStats) => void) | VanityEngineOptions,
    onStatus?: (status: HardwareStatus) => void
  ): Promise<void> {
    // Ensure hardware capabilities are probed
    if (!this.capabilities) {
      await this.init();
    }

    // Support both functional parameters and options object
    let matchCb: (match: GeneratedKeypair) => void;
    let progressCb: (stats: EngineStats) => void;
    let statusCb: ((status: HardwareStatus) => void) | undefined = onStatus;

    if (typeof onMatchOrCallbacks === 'function') {
      matchCb = onMatchOrCallbacks;
      progressCb = typeof onProgressOrOptions === 'function' ? onProgressOrOptions : () => {};
    } else {
      matchCb = onMatchOrCallbacks.onMatch;
      progressCb = onMatchOrCallbacks.onProgress;
      statusCb = onMatchOrCallbacks.onStatus;
    }

    if (onProgressOrOptions && typeof onProgressOrOptions === 'object') {
      if (onProgressOrOptions.mode) {
        this.mode = onProgressOrOptions.mode;
      }
      if (onProgressOrOptions.threads) {
        this.cpuThreads = onProgressOrOptions.threads;
      }
    }

    this.callbacks = {
      onMatch: matchCb,
      onProgress: progressCb,
      onStatus: statusCb,
    };

    this.currentPatterns = patterns;

    // Determine target backend
    if (this.mode === 'webgpu') {
      if (this.capabilities?.webgpuSupported) {
        this.activeBackend = 'webgpu';
      } else {
        console.warn('WebGPU requested but not supported; falling back to CPU Web Workers.');
        this.activeBackend = 'cpu';
      }
    } else if (this.mode === 'auto') {
      // Default auto to CPU multi-threading for guaranteed accurate derivation
      this.activeBackend = 'cpu';
    } else {
      this.activeBackend = 'cpu';
    }

    this.state = 'running';
    this.notifyStatus();

    if (this.activeBackend === 'webgpu') {
      try {
        if (!this.gpuSearcher) {
          this.gpuSearcher = new GpuSearcher();
        }
        await this.gpuSearcher.start(patterns, {
          onMatch: (match) => this.callbacks?.onMatch(match),
          onProgress: (stats) => this.callbacks?.onProgress(stats),
          onError: (err) => this.handleWebGpuError(err),
        });
        return;
      } catch (err) {
        console.warn('WebGPU startup failed, falling back to CPU Web Workers:', err);
        this.activeBackend = 'cpu';
        this.notifyStatus();
      }
    }

    // CPU Web Worker Backend
    this.startCpuWorkers();
  }

  private startCpuWorkers(): void {
    if (!this.workerPool) {
      this.workerPool = new WorkerPool(this.cpuThreads);
    } else {
      this.workerPool.setWorkerCount(this.cpuThreads);
    }

    this.workerPool.start(this.currentPatterns, {
      onMatch: (match) => this.callbacks?.onMatch(match),
      onProgress: (stats) => this.callbacks?.onProgress(stats),
      onError: (err) => {
        console.error('CPU Worker Pool error:', err);
        if (this.callbacks?.onError) this.callbacks.onError(err);
      },
    });
  }

  private handleWebGpuError(err: Error): void {
    console.warn('[VanityEngine] WebGPU encountered an error during search. Seamlessly falling back to CPU workers.', err);
    if (this.gpuSearcher) {
      this.gpuSearcher.stop();
    }
    this.activeBackend = 'cpu';
    this.notifyStatus();

    if (this.state === 'running') {
      this.startCpuWorkers();
    }
  }

  public pause(): void {
    if (this.state !== 'running') return;
    this.state = 'paused';

    if (this.activeBackend === 'webgpu' && this.gpuSearcher) {
      this.gpuSearcher.pause();
    } else if (this.workerPool) {
      this.workerPool.pause();
    }
    this.notifyStatus();
  }

  public resume(): void {
    if (this.state !== 'paused') return;
    this.state = 'running';

    if (this.activeBackend === 'webgpu' && this.gpuSearcher) {
      this.gpuSearcher.resume();
    } else if (this.workerPool) {
      this.workerPool.resume();
    }
    this.notifyStatus();
  }

  public stop(): void {
    this.state = 'stopped';

    if (this.gpuSearcher) {
      this.gpuSearcher.stop();
    }
    if (this.workerPool) {
      this.workerPool.stop();
    }
    this.notifyStatus();
  }

  public getStatus(): HardwareStatus {
    const activeWorkers = this.activeBackend === 'webgpu'
      ? 1
      : (this.workerPool?.getActiveWorkerCount() || this.cpuThreads);

    return {
      mode: this.mode,
      activeBackend: this.activeBackend,
      activeWorkers: this.state === 'running' || this.state === 'paused' ? activeWorkers : 0,
      gpuDeviceName: this.capabilities?.gpuName,
      cpuCores: this.capabilities?.cpuCores || this.cpuThreads,
      state: this.state,
    };
  }

  public getStats(): EngineStats {
    if (this.activeBackend === 'webgpu' && this.gpuSearcher) {
      return this.gpuSearcher.getStats();
    }
    if (this.workerPool) {
      return this.workerPool.getStats();
    }
    return {
      totalAttempts: 0,
      hashRate: 0,
      elapsedMs: 0,
      matchCount: 0,
      activeWorkers: 0,
      deviceType: 'idle',
    };
  }

  private notifyStatus(): void {
    if (this.callbacks?.onStatus) {
      this.callbacks.onStatus(this.getStatus());
    }
  }
}

export const vanityEngine = VanityEngine.getInstance();
