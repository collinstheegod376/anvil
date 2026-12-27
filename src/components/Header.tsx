import React from 'react';
import {
  KeyRound,
  Sparkles,
  ShieldCheck,
  Sun,
  Moon,
  PanelLeftOpen,
  Menu,
  Activity,
} from 'lucide-react';

export type AnvilTab = 'random' | 'vanity' | 'verify';

interface HeaderProps {
  activeTab: AnvilTab;
  onTabChange: (tab: AnvilTab) => void;
  onOpenSecurityModal: () => void;
  isRunning?: boolean;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  sidebarCollapsed: boolean;
  onExpandSidebar: () => void;
  onOpenMobileNav: () => void;
}

const TAB_META: Record<
  AnvilTab,
  { category: string; title: string; bgVar: string; Icon: React.FC<{ className?: string }> }
> = {
  random: {
    category: 'Solana Keys',
    title: 'Instant Wallet',
    bgVar: 'var(--cyan)',
    Icon: KeyRound,
  },
  vanity: {
    category: 'Address Mining',
    title: 'Vanity Finder',
    bgVar: 'var(--yellow)',
    Icon: Sparkles,
  },
  verify: {
    category: 'Security',
    title: 'Key Verifier',
    bgVar: 'var(--mint)',
    Icon: ShieldCheck,
  },
};

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  onOpenSecurityModal,
  isRunning = false,
  theme,
  onToggleTheme,
  sidebarCollapsed,
  onExpandSidebar,
  onOpenMobileNav,
}) => {
  const { category, title, bgVar, Icon } = TAB_META[activeTab];

  return (
    <header className="h-[var(--header-height)] border-b border-[var(--edge)] bg-[var(--paper)] px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0 z-30">
      {/* Left: Mobile / Collapsed Sidebar trigger + Active Tool Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileNav}
          className="md:hidden btn btn-secondary w-8 h-8 p-0 shrink-0"
          aria-label="Open navigation menu"
        >
          <Menu className="w-4 h-4" />
        </button>

        {sidebarCollapsed && (
          <button
            type="button"
            onClick={onExpandSidebar}
            className="hidden md:inline-flex btn btn-secondary w-8 h-8 p-0 shrink-0"
            title="Show sidebar"
            aria-label="Show sidebar"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        )}

        <div
          className="cat-icon w-8 h-8"
          style={{ backgroundColor: bgVar }}
        >
          <Icon className="w-4 h-4" />
        </div>

        <div className="min-w-0">
          <div className="text-[11px] font-semibold text-[var(--ink-3)] leading-none">
            {category}
          </div>
          <div className="text-[15px] font-extrabold tracking-[-0.02em] text-[var(--ink)] leading-tight truncate">
            {title}
          </div>
        </div>

        {isRunning && activeTab !== 'vanity' && (
          <button
            type="button"
            onClick={() => onTabChange('vanity')}
            className="hidden sm:inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full border border-[var(--edge)] bg-[var(--yellow)] text-[#111111] text-[11.5px] font-bold shadow-[var(--sh-sm)] press cursor-pointer"
          >
            <Activity className="w-3.5 h-3.5 animate-pulse" />
            <span>Mining active</span>
          </button>
        )}
      </div>

      {/* Right: Local Pill, Theme Switch, Safety Trigger */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenSecurityModal}
          className="local-pill press cursor-pointer"
          title="100% client-side — view privacy guarantees"
        >
          <span className="w-2 h-2 rounded-full border-[1.5px] border-[#111111] bg-white inline-block" />
          <span>Local</span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          className="btn btn-secondary w-8 h-8 p-0"
          title={theme === 'dark' ? 'Switch to light paper theme' : 'Switch to dark theme'}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onOpenSecurityModal}
          className="hidden sm:inline-flex btn btn-secondary h-8 px-3 text-[12px]"
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Safety</span>
        </button>
      </div>
    </header>
  );
};
