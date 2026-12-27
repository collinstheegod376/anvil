import { useState, useEffect, useCallback } from 'react';
import { KeyRound, Sparkles, ShieldCheck } from 'lucide-react';
import { Header, type AnvilTab } from './components/Header';
import { Sidebar } from './components/Sidebar';
import type { PresetDefinition } from './components/presets';
import { SecurityBanner } from './components/SecurityBanner';
import { RandomGenerator } from './components/RandomGenerator';
import { VanitySearch } from './components/VanitySearch';
import { KeyVerifier } from './components/KeyVerifier';
import { SecurityModal } from './components/SecurityModal';
import { vanityEngine, detectHardware } from './engine';
import type { HardwareCapabilities } from './engine/types';
import type { VanityPattern } from './core/types';

const THEME_STORAGE_KEY = 'anvil-theme';

function getInitialTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return 'light';
}

export function App() {
  const [activeTab, setActiveTab] = useState<AnvilTab>('random');
  const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);
  const [capabilities, setCapabilities] = useState<HardwareCapabilities | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [matchCount, setMatchCount] = useState(0);
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [patterns, setPatterns] = useState<VanityPattern[]>([
    { id: '1', text: 'SOL', position: 'prefix', caseSensitive: false, enabled: true },
  ]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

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

  // Keyboard shortcuts: 1, 2, 3 to switch tools when not typing in an input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === '1') setActiveTab('random');
      else if (e.key === '2') setActiveTab('vanity');
      else if (e.key === '3') setActiveTab('verify');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectPreset = useCallback(
    (preset: PresetDefinition) => {
      setActiveTab('vanity');
      if (isRunning) return;
      setPatterns((prev) => {
        const exists = prev.some(
          (p) =>
            p.text.toLowerCase() === preset.text.toLowerCase() &&
            p.position === preset.position
        );
        if (exists) return prev;
        return [
          ...prev,
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            text: preset.text,
            position: preset.position,
            caseSensitive: preset.caseSensitive,
            enabled: true,
          },
        ];
      });
    },
    [isRunning]
  );

  const activeCategory =
    activeTab === 'random' ? 'wallet' : activeTab === 'vanity' ? 'vanity' : 'verify';

  return (
    <div className="h-screen w-full overflow-hidden flex bg-[var(--paper)] text-[var(--ink)]">
      <Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onSelectPreset={handleSelectPreset}
        onOpenSecurityModal={() => setIsSecurityModalOpen(true)}
        capabilities={capabilities}
        isRunning={isRunning}
        matchCount={matchCount}
        collapsed={sidebarCollapsed}
        onCollapse={() => setSidebarCollapsed(true)}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <Header
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onOpenSecurityModal={() => setIsSecurityModalOpen(true)}
          isRunning={isRunning}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
          sidebarCollapsed={sidebarCollapsed}
          onExpandSidebar={() => setSidebarCollapsed(false)}
          onOpenMobileNav={() => setMobileNavOpen(true)}
        />

        <SecurityBanner />

        <main className="flex-1 overflow-y-auto" data-cat={activeCategory}>
          <div className="max-w-[920px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
            {/* Editorial Jellykit Hero Header */}
            <section className="space-y-3" data-cat="vanity">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="display text-[32px] sm:text-[42px] text-[var(--ink)]">
                  Anvil.
                </h1>
                <span className="inline-flex items-center rounded-full border border-[var(--edge)] bg-[var(--yellow)] px-2.5 py-1 text-[12px] leading-none font-bold text-[#111111] shadow-[var(--sh-sm)]">
                  Zero-network
                </span>
              </div>
              <p className="text-[18px] sm:text-[22px] font-extrabold tracking-[-0.03em] leading-[1.15] text-[var(--ink)]">
                Where custom keys get{' '}
                <span className="mark">hammered out.</span>
              </p>
              <p className="text-[13.5px] text-[var(--ink-3)] max-w-2xl">
                Create instant Solana Ed25519 wallets, mine custom Base58 prefixes or suffixes with
                WebGPU and multi-core workers, or verify existing private keys — right in your
                browser.
              </p>
            </section>

            {/* Segmented Mode Switcher (Jellykit workspace tabs) */}
            <div className="segmented" role="tablist" aria-label="Anvil workspace modes">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'random'}
                onClick={() => setActiveTab('random')}
                className={`segmented-item ${
                  activeTab === 'random' ? 'segmented-item-active' : ''
                }`}
              >
                <KeyRound className="w-3.5 h-3.5 shrink-0" />
                <span>Instant Wallet</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'vanity'}
                onClick={() => setActiveTab('vanity')}
                className={`segmented-item ${
                  activeTab === 'vanity' ? 'segmented-item-active' : ''
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Vanity Finder</span>
                {isRunning && (
                  <span className="w-2 h-2 rounded-full bg-[var(--success)] animate-pulse" />
                )}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'verify'}
                onClick={() => setActiveTab('verify')}
                className={`segmented-item ${
                  activeTab === 'verify' ? 'segmented-item-active' : ''
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Key Verifier</span>
              </button>
            </div>

            {/* Active Tool Workspace */}
            <div className={activeTab === 'random' ? 'block anim-workspace' : 'hidden'}>
              <RandomGenerator />
            </div>

            <div className={activeTab === 'vanity' ? 'block anim-workspace' : 'hidden'}>
              <VanitySearch
                engine={vanityEngine}
                capabilities={capabilities}
                isRunning={isRunning}
                setIsRunning={setIsRunning}
                onMatchCountChange={setMatchCount}
                patterns={patterns}
                setPatterns={setPatterns}
              />
            </div>

            <div className={activeTab === 'verify' ? 'block anim-workspace' : 'hidden'}>
              <KeyVerifier />
            </div>
          </div>
        </main>

        {/* Signature Jellykit Bottom Status Bar */}
        <footer className="h-9 px-4 sm:px-6 border-t border-[var(--edge)] bg-[var(--paper)] flex items-center justify-between gap-4 text-[12px] text-[var(--ink-3)] shrink-0">
          <span className="local-note truncate">
            Generated with crypto.getRandomValues · Ed25519
          </span>
          <span className="hidden sm:inline font-medium shrink-0">
            Runs in this browser · nothing uploaded
          </span>
        </footer>
      </div>

      <SecurityModal
        isOpen={isSecurityModalOpen}
        onClose={() => setIsSecurityModalOpen(false)}
      />
    </div>
  );
}

export default App;
