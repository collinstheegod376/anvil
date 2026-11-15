import React, { useEffect, useState } from 'react';
import { ShieldCheck, Cpu, Zap, Lock } from 'lucide-react';

interface HeaderProps {
  activeTab: 'random' | 'vanity';
  onTabChange: (tab: 'random' | 'vanity') => void;
  onOpenSecurityModal: () => void;
  isRunning?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  onOpenSecurityModal,
  isRunning = false,
}) => {
  const [hasWebGPU, setHasWebGPU] = useState<boolean | null>(null);
  const [cpuCores, setCpuCores] = useState<number>(4);

  useEffect(() => {
    // WebGPU detection
    if (typeof navigator !== 'undefined') {
      if ('gpu' in navigator && (navigator as any).gpu) {
        setHasWebGPU(true);
      } else {
        setHasWebGPU(false);
      }

      if (navigator.hardwareConcurrency) {
        setCpuCores(navigator.hardwareConcurrency);
      }
    }
  }, []);

  return (
    <header className="border-b border-[#1e2230] bg-[#0c0e14]/90 backdrop-blur sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#9945FF] to-[#14F195] p-[2px] shadow-[0_0_20px_rgba(153,69,255,0.3)]">
            <div className="w-full h-full bg-[#090a0f] rounded-[10px] flex items-center justify-center">
              <Zap className="w-5 h-5 text-[#14F195]" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-1.5">
                SOL <span className="bg-gradient-to-r from-[#9945FF] via-[#00C2FF] to-[#14F195] bg-clip-text text-transparent">VANITY</span>
              </h1>
              <span className="text-[10px] uppercase font-mono font-semibold tracking-wider px-2 py-0.5 rounded-full bg-[#1e2230] text-[#00C2FF] border border-[#2e354b]">
                v3.0 Ultra
              </span>
            </div>
            <p className="text-xs text-gray-400 font-medium">Sovereign Client-Side Solana Keypair Generator</p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex bg-[#12151f] p-1 rounded-xl border border-[#1e2230]">
          <button
            onClick={() => onTabChange('random')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 ${
              activeTab === 'random'
                ? 'bg-[#1e2436] text-white shadow-sm border border-[#2e354b]'
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-[#14F195]" />
            Instant Random
          </button>
          <button
            onClick={() => onTabChange('vanity')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 ${
              activeTab === 'vanity'
                ? 'bg-gradient-to-r from-[#9945FF]/20 to-[#14F195]/20 text-white shadow-sm border border-[#9945FF]/50'
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <div className="relative">
              <Cpu className="w-3.5 h-3.5 text-[#9945FF]" />
              {isRunning && (
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[#14F195] animate-ping" />
              )}
            </div>
            Vanity Search Engine
          </button>
        </div>

        {/* Badges & Info */}
        <div className="flex items-center gap-2.5">
          {/* Security Pill */}
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/40 border border-emerald-500/30 text-[11px] text-emerald-400 font-mono">
            <Lock className="w-3 h-3 text-emerald-400" />
            <span>0 Network Calls</span>
          </div>

          {/* Hardware status badge */}
          <div className="hidden lg:flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#12151f] border border-[#1e2230] text-[11px] text-gray-300 font-mono">
            {hasWebGPU ? (
              <span className="flex items-center gap-1 text-[#14F195]">
                <Zap className="w-3 h-3" /> WebGPU Active
              </span>
            ) : (
              <span className="flex items-center gap-1 text-gray-400">
                <Cpu className="w-3 h-3" /> {cpuCores} CPU Threads
              </span>
            )}
          </div>

          {/* Security Audit Modal Trigger */}
          <button
            onClick={onOpenSecurityModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#161a26] hover:bg-[#1e2436] border border-[#2e354b] text-xs font-medium text-gray-300 hover:text-white transition-colors"
            title="View Security & Cryptography Verification"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#00C2FF]" />
            <span className="hidden sm:inline">Security & Audit</span>
          </button>
        </div>
      </div>
    </header>
  );
};
