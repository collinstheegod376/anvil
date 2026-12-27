import React from 'react';
import {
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
  sidebarCollapsed: boolean;
  onExpandSidebar: () => void;
  onOpenMobileNav: () => void;
}

const TAB_META: Record<AnvilTab, { category: string; title: string }> = {
  random: {
    category: 'Solana Keys',
    title: 'Instant Wallet',
  },
  vanity: {
    category: 'Address Mining',
    title: 'Vanity Finder',
  },
  verify: {
    category: 'Security',
    title: 'Key Verifier',
  },
};

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  onOpenSecurityModal,
  isRunning = false,
  sidebarCollapsed,
  onExpandSidebar,
  onOpenMobileNav,
}) => {
  const { category, title } = TAB_META[activeTab];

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

      {/* Right: Safety Trigger */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenSecurityModal}
          className="btn btn-secondary h-8 px-3 text-[12px]"
        >
          Safety
        </button>
      </div>
    </header>
  );
};
