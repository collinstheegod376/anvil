import { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { SecurityBanner } from './components/SecurityBanner';
import { RandomGenerator } from './components/RandomGenerator';
import { VanitySearch } from './components/VanitySearch';
import { SecurityModal } from './components/SecurityModal';
import { vanityEngine, detectHardware } from './engine';
import type { HardwareCapabilities } from './engine/types';

export function App() {
  const [activeTab, setActiveTab] = useState<'random' | 'vanity'>('random');
  const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);
  const [capabilities, setCapabilities] = useState<HardwareCapabilities | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    vanityEngine
      .init()
      .then((caps) => {
        setCapabilities(caps);
      })
      .catch((err) => {
        console.warn('Failed to detect engine hardware capabilities:', err);
        detectHardware().then(setCapabilities);
      });
  }, []);

  return (
    <div className="min-h-screen bg-white text-[#222222] flex flex-col selection:bg-black selection:text-white">
      <SecurityBanner />

      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenSecurityModal={() => setIsSecurityModalOpen(true)}
        isRunning={isRunning}
      />

      {/* Display Hero Band */}
      <section className="border-b border-black bg-white">
        <div className="max-w-[1152px] mx-auto px-5 py-10 md:py-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-[1.2px] text-[#555555] mb-3">
              CLIENT-SIDE ED25519 KEYGEN
            </p>
            <h2 className="text-[56px] md:text-[88px] lg:text-[112px] font-black leading-[0.92] tracking-[-0.04em] text-black">
              SOL VANITY.
            </h2>
          </div>

          <div className="max-w-sm space-y-2">
            <p className="text-base text-[#222222] leading-snug">
              Generate random Solana keypairs or search custom vanity prefixes and suffixes directly in your browser.
            </p>
            <p className="font-mono text-[12px] text-[#555555]">
              0 NETWORK CALLS · SOLANA-KEYGEN COMPATIBLE
            </p>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-[1152px] w-full mx-auto px-5 py-10">
        {activeTab === 'random' ? (
          <RandomGenerator />
        ) : (
          <VanitySearch
            engine={vanityEngine}
            capabilities={capabilities}
            isRunning={isRunning}
            setIsRunning={setIsRunning}
          />
        )}
      </main>

      <footer className="border-t border-black bg-white py-5 font-mono text-[12px] text-[#555555]">
        <div className="max-w-[1152px] mx-auto px-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="font-bold text-black uppercase tracking-[1.2px]">SOL VANITY</span>
            <span>LOCAL BROWSER EXECUTION</span>
          </div>

          <div className="flex items-center gap-6">
            <button
              onClick={() => setIsSecurityModalOpen(true)}
              className="text-black hover:opacity-70 transition-opacity cursor-pointer uppercase tracking-[1.2px] font-bold"
            >
              SECURITY AUDIT
            </button>
            <a
              href="https://docs.solana.com/cli/install-solana-cli-tools"
              target="_blank"
              rel="noopener noreferrer"
              className="text-black hover:opacity-70 transition-opacity uppercase tracking-[1.2px] font-bold"
            >
              SOLANA CLI DOCS
            </a>
            <span>MIT LICENSE</span>
          </div>
        </div>
      </footer>

      <SecurityModal
        isOpen={isSecurityModalOpen}
        onClose={() => setIsSecurityModalOpen(false)}
      />
    </div>
  );
}

export default App;
