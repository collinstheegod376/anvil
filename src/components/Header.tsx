import React, { useEffect, useState } from 'react';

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
  const [cpuCores, setCpuCores] = useState<number>(4);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) {
      setCpuCores(navigator.hardwareConcurrency);
    }
  }, []);

  return (
    <header className="border-b border-black bg-white sticky top-0 z-40">
      <div className="max-w-[1152px] mx-auto px-5 py-5 flex flex-wrap items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-black text-white flex items-center justify-center font-mono text-xs font-bold">
            SV
          </div>
          <span className="text-[12px] font-bold uppercase tracking-[1.2px] text-black">
            SOL VANITY
          </span>
        </div>

        {/* Tab Navigation */}
        <nav className="flex items-center">
          <button
            onClick={() => onTabChange('random')}
            className={`h-10 px-4 text-[12px] font-bold uppercase tracking-[1.2px] border border-black transition-colors cursor-pointer ${
              activeTab === 'random'
                ? 'bg-black text-white'
                : 'bg-white text-black hover:bg-black hover:text-white'
            }`}
          >
            RANDOM ADDRESS
          </button>
          <button
            onClick={() => onTabChange('vanity')}
            className={`h-10 px-4 text-[12px] font-bold uppercase tracking-[1.2px] border border-l-0 border-black transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === 'vanity'
                ? 'bg-black text-white'
                : 'bg-white text-black hover:bg-black hover:text-white'
            }`}
          >
            {isRunning && (
              <span className="inline-block w-2 h-2 bg-current" />
            )}
            <span>VANITY SEARCH</span>
          </button>
        </nav>

        {/* Meta & Security Trigger */}
        <div className="flex items-center gap-4">
          <span className="hidden lg:inline font-mono text-[12px] text-[#555555]">
            0 NETWORK · {cpuCores} THREADS
          </span>

          <button
            onClick={onOpenSecurityModal}
            className="h-10 px-4 border border-black bg-white text-black hover:bg-black hover:text-white text-[12px] font-bold uppercase tracking-[1.2px] transition-colors cursor-pointer"
          >
            SECURITY
          </button>
        </div>
      </div>
    </header>
  );
};
