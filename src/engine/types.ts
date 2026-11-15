import type { GeneratedKeypair, VanityPattern, EngineStats } from '../core/types';

export type EngineMode = 'auto' | 'webgpu' | 'cpu';
export type EngineState = 'idle' | 'running' | 'paused' | 'stopped' | 'error';
export type ActiveBackend = 'webgpu' | 'cpu';

export interface HardwareCapabilities {
  webgpuSupported: boolean;
  gpuName?: string;
  gpuVendor?: string;
  gpuArchitecture?: string;
  cpuCores: number;
  recommendedMode: ActiveBackend;
  webgpuError?: string;
}

export interface HardwareStatus {
  mode: EngineMode;
  activeBackend: ActiveBackend;
  activeWorkers: number;
  gpuDeviceName?: string;
  cpuCores: number;
  state: EngineState;
}

export interface EngineCallbacks {
  onMatch: (match: GeneratedKeypair) => void;
  onProgress: (stats: EngineStats) => void;
  onStatus?: (status: HardwareStatus) => void;
  onError?: (error: Error) => void;
}

export interface IVanityEngine {
  init(): Promise<HardwareCapabilities>;
  start(
    patterns: VanityPattern[],
    onMatch: (match: GeneratedKeypair) => void,
    onProgress: (stats: EngineStats) => void,
    onStatus?: (status: HardwareStatus) => void
  ): Promise<void>;
  pause(): void;
  resume(): void;
  stop(): void;
  setMode(mode: EngineMode): Promise<void>;
  setCpuThreads(count: number): void;
  getStatus(): HardwareStatus;
  getStats(): EngineStats;
}
