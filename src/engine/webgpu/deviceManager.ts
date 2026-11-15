export interface GpuDeviceInfo {
  adapter: GPUAdapter;
  device: GPUDevice;
  name: string;
  vendor: string;
  architecture: string;
}

export class GpuDeviceManager {
  private static instance: GpuDeviceManager | null = null;
  private currentDevice: GPUDevice | null = null;
  private currentAdapter: GPUAdapter | null = null;
  private deviceInfo: GpuDeviceInfo | null = null;
  private onDeviceLostCallback?: (reason: string) => void;

  public static getInstance(): GpuDeviceManager {
    if (!GpuDeviceManager.instance) {
      GpuDeviceManager.instance = new GpuDeviceManager();
    }
    return GpuDeviceManager.instance;
  }

  public setOnDeviceLost(callback: (reason: string) => void): void {
    this.onDeviceLostCallback = callback;
  }

  public async acquireDevice(): Promise<GpuDeviceInfo> {
    if (this.currentDevice && !this.isDeviceDestroyed(this.currentDevice)) {
      return this.deviceInfo!;
    }

    if (typeof navigator === 'undefined' || !navigator.gpu) {
      throw new Error('WebGPU is not supported in this browser or environment.');
    }

    const adapter = await navigator.gpu.requestAdapter({
      powerPreference: 'high-performance',
    });

    if (!adapter) {
      throw new Error('Failed to request a high-performance WebGPU adapter.');
    }

    const device = await adapter.requestDevice();

    // Setup device loss listener (e.g. driver crash, watchdog timeout, system sleep)
    device.lost.then((info) => {
      console.warn(`[WebGPU] GPUDevice lost: ${info.reason} - ${info.message}`);
      this.currentDevice = null;
      this.deviceInfo = null;
      if (this.onDeviceLostCallback) {
        this.onDeviceLostCallback(`${info.reason}: ${info.message}`);
      }
    });

    // Uncaptured errors
    device.onuncapturederror = (event) => {
      console.error('[WebGPU] Uncaptured error:', event.error);
    };

    let name = 'WebGPU Generic Adapter';
    let vendor = 'Unknown';
    let architecture = 'Unknown';

    if (adapter.info) {
      name = adapter.info.description || adapter.info.device || name;
      vendor = adapter.info.vendor || vendor;
      architecture = adapter.info.architecture || architecture;
    }

    this.currentAdapter = adapter;
    this.currentDevice = device;
    this.deviceInfo = {
      adapter,
      device,
      name,
      vendor,
      architecture,
    };

    return this.deviceInfo;
  }

  private isDeviceDestroyed(device: GPUDevice): boolean {
    // If device was lost or destroyed, return true
    return (device as unknown as { _destroyed?: boolean })._destroyed === true;
  }

  public getDevice(): GPUDevice | null {
    return this.currentDevice;
  }

  public getAdapter(): GPUAdapter | null {
    return this.currentAdapter;
  }

  public destroy(): void {
    if (this.currentDevice) {
      try {
        this.currentDevice.destroy();
      } catch {
        // Ignore destroy error
      }
      this.currentDevice = null;
      this.currentAdapter = null;
      this.deviceInfo = null;
    }
  }
}
