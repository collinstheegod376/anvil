import { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { SecurityBanner } from './components/SecurityBanner';
import { RandomGenerator } from './components/RandomGenerator';
import { VanitySearch } from './components/VanitySearch';
import { SecurityModal } from './components/SecurityModal';
import { vanityEngine, detectHardware } from './engine';
import type { HardwareCapabilities } from './engine/types';
import { Shield, Terminal } from 'lucide-react';

export function App() {
  const [activeTab, setActiveTab] = useState<'random' | 'vanity'>('random');
  const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);
  const [capabilities, setCapabilities] = useState<HardwareCapabilities | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    // Detect hardware capabilities on app mount
    vanityEngine.init().then((caps) => {
      setCapabilities(caps);
    }).catch((err) => {
      console.warn('Failed to detect engine hardware capabilities:', err);
      // Fallback
      detectHardware().then(setCapabilities);
    });
  }, []);

  return (
    <div className="min-h-screen bg-[#08090d] text-gray-100 flex flex-col selection:bg-[#9945FF] selection:text-white">
      {/* Top Persistent Security Notification */}
      <SecurityBanner />

      {/* Main App Header with Tabs & Hardware Pills */}
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenSecurityModal={() => setIsSecurityModalOpen(true)}
        isRunning={isRunning}
      />

      {/* Main App Content View */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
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

      {/* App Footer */}
      <footer className="border-t border-[#1a1f2e] bg-[#0b0d13] py-8 text-xs text-gray-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-2">
              <span className="font-bold text-white tracking-wide">SOL VANITY</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950/60 border border-emerald-500/30 text-emerald-400 font-mono">
                100% Client-Side
              </span>
            </div>
            <p className="text-gray-400 text-[11px]">
              Cryptographically secure in-browser Solana keypair generator. Zero telemetry, zero external network requests.
            </p>
          </div>

          <div className="flex items-center gap-6 text-gray-400">
            <button
              onClick={() => setIsSecurityModalOpen(true)}
              className="hover:text-white transition-colors cursor-pointer flex items-center gap-1"
            >
              <Shield className="w-3.5 h-3.5 text-[#00C2FF]" />
              Security Audit
            </button>
            <a
              href="https://docs.solana.com/cli/install-solana-cli-tools"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors flex items-center gap-1"
            >
              <Terminal className="w-3.5 h-3.5 text-[#14F195]" />
              Solana CLI Docs
            </a>
            <span className="text-gray-400 font-mono text-[11px]">
              MIT License
            </span>
          </div>
        </div>
      </footer>

      {/* Security Details Modal */}
      <SecurityModal
        isOpen={isSecurityModalOpen}
        onClose={() => setIsSecurityModalOpen(false)}
      />
    </div>
  );
}

export default App;
