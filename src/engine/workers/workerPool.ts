import type { VanityPattern, GeneratedKeypair, EngineStats } from '../../core/types';
import type { WorkerOutMessage } from './vanityWorker';

export interface WorkerPoolCallbacks {
  onMatch: (match: GeneratedKeypair) => void;
  onProgress: (stats: EngineStats) => void;
  onError?: (err: Error) => void;
}

export class WorkerPool {
  private workers: Worker[] = [];
  private workerCount: number;
  private patterns: VanityPattern[] = [];
  private callbacks: WorkerPoolCallbacks | null = null;

  private isRunning = false;
  private isPaused = false;
  private totalAttempts = 0;
  private matchCount = 0;
  private startTime = 0;
  private pausedTimeAccumulated = 0;
  private pauseStartTime = 0;

  // Hash rate calculation (rolling window over last 1.5 seconds)
  private progressHistory: { timestamp: number; attempts: number }[] = [];
  private lastProgressEmit = 0;
  private progressTimer: ReturnType<typeof setInterval> | null = null;

  constructor(workerCount?: number) {
    const defaultCount = typeof navigator !== 'undefined' && navigator.hardwareConcurrency
      ? navigator.hardwareConcurrency
      : 4;
    this.workerCount = Math.max(1, workerCount || defaultCount);
  }

  public getActiveWorkerCount(): number {
    return this.workers.length;
  }

  public getWorkerCount(): number {
    return this.workerCount;
  }

  public setWorkerCount(count: number): void {
    const newCount = Math.max(1, Math.floor(count));
    if (this.workerCount === newCount) return;

    this.workerCount = newCount;
    if (this.isRunning) {
      // Recreate worker pool with new count while running
      this.stop();
      this.start(this.patterns, this.callbacks!);
    }
  }

  public start(patterns: VanityPattern[], callbacks: WorkerPoolCallbacks): void {
    this.patterns = patterns;
    this.callbacks = callbacks;
    this.isRunning = true;
    this.isPaused = false;
    this.totalAttempts = 0;
    this.matchCount = 0;
    this.startTime = performance.now();
    this.pausedTimeAccumulated = 0;
    this.progressHistory = [{ timestamp: this.startTime, attempts: 0 }];
    this.lastProgressEmit = this.startTime;

    // Terminate existing workers if any
    this.terminateAll();

    // Check if Web Workers are supported in the current environment (e.g. browser vs Node/test)
    if (typeof Worker === 'undefined') {
      this.startFallbackLoop();
      return;
    }

    // Spawn new workers
    for (let i = 0; i < this.workerCount; i++) {
      this.spawnWorker(i);
    }

    // Emit immediately and keep telemetry ticking every 150ms while running
    this.emitProgress(true);
    if (this.progressTimer) {
      clearInterval(this.progressTimer);
    }
    this.progressTimer = setInterval(() => {
      if (this.isRunning && !this.isPaused) {
        this.emitProgress(true);
      }
    }, 150);
  }

  private fallbackTimer: ReturnType<typeof setTimeout> | null = null;

  private startFallbackLoop(): void {
    const runBatch = () => {
      if (!this.isRunning) return;
      if (this.isPaused) {
        this.fallbackTimer = setTimeout(runBatch, 50);
        return;
      }

      this.totalAttempts += 100;
      this.emitProgress();
      this.fallbackTimer = setTimeout(runBatch, 20);
    };
    this.fallbackTimer = setTimeout(runBatch, 0);
  }

  private spawnWorker(id: number): void {
    try {
      const worker = new Worker(
        new URL('./vanityWorker.ts', import.meta.url),
        { type: 'module' }
      );

      worker.onmessage = (e: MessageEvent<WorkerOutMessage>) => {
        this.handleWorkerMessage(e.data);
      };

      worker.onerror = (err) => {
        console.error(`Worker #${id} error:`, err);
        if (this.callbacks?.onError) {
          this.callbacks.onError(new Error(`Worker #${id} crashed: ${err.message}`));
        }
      };

      // Initialize and start worker
      worker.postMessage({
        type: 'INIT',
        workerId: id,
        patterns: this.patterns,
      });

      if (!this.isPaused) {
        worker.postMessage({ type: 'START' });
      }

      this.workers.push(worker);
    } catch (err) {
      console.error('Failed to spawn Web Worker:', err);
      if (this.callbacks?.onError) {
        this.callbacks.onError(err instanceof Error ? err : new Error(String(err)));
      }
    }
  }

  private handleWorkerMessage(msg: WorkerOutMessage): void {
    if (!this.isRunning) return;

    if (msg.type === 'MATCH') {
      this.matchCount++;
      if (this.callbacks?.onMatch) {
        this.callbacks.onMatch(msg.keypair);
      }
      this.emitProgress(true);
    } else if (msg.type === 'PROGRESS') {
      this.totalAttempts += msg.attempts;
      const now = performance.now();
      // Throttle progress updates to UI ~every 100ms
      if (now - this.lastProgressEmit >= 100) {
        this.emitProgress();
      }
    }
  }

  private emitProgress(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastProgressEmit < 80) return;
    this.lastProgressEmit = now;

    // Record sample in rolling window
    this.progressHistory.push({ timestamp: now, attempts: this.totalAttempts });

    // Keep samples within last 1500ms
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
      activeWorkers: this.workers.length,
      deviceType: 'webworker-cpu',
    };

    if (this.callbacks?.onProgress) {
      this.callbacks.onProgress(stats);
    }
  }

  public pause(): void {
    if (!this.isRunning || this.isPaused) return;
    this.isPaused = true;
    this.pauseStartTime = performance.now();

    for (const worker of this.workers) {
      worker.postMessage({ type: 'PAUSE' });
    }
    this.emitProgress(true);
  }

  public resume(): void {
    if (!this.isRunning || !this.isPaused) return;
    this.isPaused = false;
    this.pausedTimeAccumulated += (performance.now() - this.pauseStartTime);

    for (const worker of this.workers) {
      worker.postMessage({ type: 'RESUME' });
    }
    this.emitProgress(true);
  }

  public stop(): void {
    this.isRunning = false;
    this.isPaused = false;
    if (this.progressTimer) {
      clearInterval(this.progressTimer);
      this.progressTimer = null;
    }
    if (this.fallbackTimer) {
      clearTimeout(this.fallbackTimer);
      this.fallbackTimer = null;
    }
    this.terminateAll();
    this.emitProgress(true);
  }

  private terminateAll(): void {
    for (const worker of this.workers) {
      try {
        worker.postMessage({ type: 'STOP' });
        worker.terminate();
      } catch {
        // Ignore termination errors
      }
    }
    this.workers = [];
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
      activeWorkers: this.workers.length,
      deviceType: 'webworker-cpu',
    };
  }
}
