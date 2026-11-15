import type { HardwareCapabilities } from './types';

let cachedCapabilities: HardwareCapabilities | null = null;

/**
 * Detects system hardware capabilities: WebGPU availability, GPU adapter name,
 * and CPU core count (navigator.hardwareConcurrency).
 */
export async function detectHardware(forceRefresh = false): Promise<HardwareCapabilities> {
  if (cachedCapabilities && !forceRefresh) {
    return cachedCapabilities;
  }

  const cpuCores = typeof navigator !== 'undefined' && navigator.hardwareConcurrency
    ? navigator.hardwareConcurrency
    : 4;

  // Check WebGPU availability
  if (typeof navigator === 'undefined' || !navigator.gpu) {
    cachedCapabilities = {
      webgpuSupported: false,
      cpuCores,
      recommendedMode: 'cpu',
      webgpuError: 'WebGPU is not supported in this browser or environment.',
    };
    return cachedCapabilities;
  }

  try {
    const adapter = await navigator.gpu.requestAdapter({
      powerPreference: 'high-performance',
    });

    if (!adapter) {
      cachedCapabilities = {
        webgpuSupported: false,
        cpuCores,
        recommendedMode: 'cpu',
        webgpuError: 'No suitable GPU adapter found.',
      };
      return cachedCapabilities;
    }

    // Retrieve adapter info if available
    let gpuName = 'WebGPU Generic Adapter';
    let gpuVendor = 'Unknown Vendor';
    let gpuArchitecture = 'Unknown Architecture';

    // Modern Chrome/Edge/Firefox exposed adapter.info directly
    const info = adapter.info;
    if (info) {
      if (info.device || info.description) {
        gpuName = info.description || info.device || gpuName;
      }
      if (info.vendor) gpuVendor = info.vendor;
      if (info.architecture) gpuArchitecture = info.architecture;
    }

    // Test device initialization
    let device: GPUDevice | null = null;
    try {
      device = await adapter.requestDevice();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      cachedCapabilities = {
        webgpuSupported: false,
        cpuCores,
        recommendedMode: 'cpu',
        webgpuError: `Failed to acquire GPUDevice: ${msg}`,
      };
      return cachedCapabilities;
    }

    if (device) {
      // Device successfully initialized; clean up test instance
      device.destroy();

      cachedCapabilities = {
        webgpuSupported: true,
        gpuName,
        gpuVendor,
        gpuArchitecture,
        cpuCores,
        recommendedMode: 'cpu',
      };
      return cachedCapabilities;
    }

    cachedCapabilities = {
      webgpuSupported: false,
      cpuCores,
      recommendedMode: 'cpu',
      webgpuError: 'GPUDevice could not be initialized.',
    };
    return cachedCapabilities;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    cachedCapabilities = {
      webgpuSupported: false,
      cpuCores,
      recommendedMode: 'cpu',
      webgpuError: `WebGPU detection error: ${msg}`,
    };
    return cachedCapabilities;
  }
}
