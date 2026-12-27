import React from 'react';
import {
  KeyRound,
  Sparkles,
  ShieldCheck,
  PanelLeftClose,
  Cpu,
  Zap,
  ExternalLink,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import type { AnvilTab } from './Header';
import type { HardwareCapabilities } from '../engine/types';
import { VANITY_PRESETS, type PresetDefinition } from './presets';

interface SidebarProps {
  activeTab: AnvilTab;
  onTabChange: (tab: AnvilTab) => void;
  onSelectPreset: (preset: PresetDefinition) => void;
  onOpenSecurityModal: () => void;
  capabilities: HardwareCapabilities | null;
  isRunning: boolean;
  matchCount: number;
  collapsed: boolean;
  onCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: {
  id: AnvilTab;
  label: string;
  shortcut: string;
  bgVar: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'random',
    label: 'Instant Wallet',
    shortcut: '1',
    bgVar: 'var(--cyan)',
    Icon: KeyRound,
  },
  {
    id: 'vanity',
    label: 'Vanity Finder',
    shortcut: '2',
    bgVar: 'var(--yellow)',
    Icon: Sparkles,
  },
  {
    id: 'verify',
    label: 'Key Verifier',
    shortcut: '3',
    bgVar: 'var(--mint)',
    Icon: ShieldCheck,
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  onSelectPreset,
  onOpenSecurityModal,
  capabilities,
  isRunning,
  matchCount,
  collapsed,
  onCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const cpuCores =
    capabilities?.cpuCores ||
    (typeof navigator !== 'undefined' && navigator.hardwareConcurrency
      ? navigator.hardwareConcurrency
      : 4);

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[var(--paper-2)] text-[var(--ink)] select-none">
      {/* Brand Row */}
      <div className="h-[var(--header-height)] px-4 flex items-center justify-between border-b border-[var(--edge)] shrink-0">
        <button
          type="button"
          onClick={() => {
            onTabChange('random');
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 cursor-pointer group"
        >
          <BrandMark className="w-7 h-7 transition-transform duration-150 group-hover:-rotate-6" />
          <span className="text-[16px] font-black tracking-[-0.03em] text-[var(--ink)]">
            ANVIL
          </span>
        </button>

        <button
          type="button"
          onClick={onCollapse}
          className="hidden md:grid w-7 h-7 rounded-[var(--r-sm)] place-items-center text-[var(--ink-3)] hover:text-[var(--ink)] hover:bg-[var(--surface)] border border-transparent hover:border-[var(--edge)] transition-colors cursor-pointer"
          title="Collapse sidebar"
          aria-label="Collapse sidebar"
        >
          <PanelLeftClose className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="md:hidden grid w-7 h-7 rounded-[var(--r-sm)] place-items-center text-[var(--ink-3)] hover:text-[var(--ink)] hover:bg-[var(--surface)] border border-transparent hover:border-[var(--edge)] transition-colors cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Nav */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {/* Tools */}
        <div className="space-y-1.5">
          <div className="px-2 text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--ink-3)]">
            Tools
          </div>
          <nav className="space-y-1" aria-label="Anvil tools">
            {NAV_ITEMS.map(({ id, label, shortcut, bgVar, Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    onTabChange(id);
                    onCloseMobile();
                  }}
                  className={`w-full h-10 px-2.5 rounded-[8px] border flex items-center justify-between gap-2 text-[13.5px] font-bold transition-all cursor-pointer group ${
                    isActive
                      ? 'border-[var(--edge)] bg-[var(--ink)] text-[var(--paper)] shadow-[var(--sh-sm)]'
                      : 'border-transparent text-[var(--ink)] hover:border-[var(--edge)] hover:bg-[var(--surface)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="cat-icon w-6 h-6 group-hover:-rotate-6"
                      style={{ backgroundColor: bgVar }}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <span className="truncate">{label}</span>
                  </span>

                  <span className="flex items-center gap-1.5 shrink-0">
                    {id === 'vanity' && isRunning && (
                      <span
                        className="w-2 h-2 rounded-full bg-[var(--success)] animate-pulse"
                        title="Search running"
                      />
                    )}
                    {id === 'vanity' && matchCount > 0 && (
                      <span
                        className={`px-1.5 py-0.5 rounded font-mono text-[10.5px] font-bold tabular-nums ${
                          isActive
                            ? 'bg-[var(--paper)]/15 text-[var(--paper)]'
                            : 'bg-[var(--surface-2)] text-[var(--ink-2)]'
                        }`}
                      >
                        {matchCount}
                      </span>
                    )}
                    <kbd
                      className={
                        isActive
                          ? 'min-w-[18px] rounded-[3px] border border-[var(--paper)]/25 px-1 text-center font-mono text-[10px] leading-[16px] text-[var(--paper)]/80'
                          : 'kbd-key'
                      }
                    >
                      {shortcut}
                    </kbd>
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Quick Vanity Presets */}
        <div className="space-y-1.5">
          <div className="px-2 text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--ink-3)]">
            Quick presets
          </div>
          <div className="grid grid-cols-2 gap-1.5 px-0.5">
            {VANITY_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                disabled={isRunning}
                onClick={() => {
                  onSelectPreset(preset);
                  onCloseMobile();
                }}
                className="h-8 px-2.5 rounded-[var(--r-sm)] border border-[var(--edge)] bg-[var(--surface)] hover:bg-[var(--yellow)] hover:text-[#111111] font-mono text-[11.5px] font-bold text-[var(--ink-2)] flex items-center justify-between transition-all press cursor-pointer disabled:opacity-40"
                title={`Mine ${preset.label} (${preset.position})`}
              >
                <span className="truncate">{preset.label}</span>
                <ArrowUpRight className="w-3 h-3 opacity-50 shrink-0" />
              </button>
            ))}
          </div>
        </div>

        {/* Hardware Readiness Box */}
        <div className="px-0.5">
          <div className="rounded-[var(--r)] border border-[var(--edge)] bg-[var(--surface)] p-3 space-y-2 shadow-[var(--sh-sm)]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="cat-icon w-6 h-6 bg-[var(--acid)]">
                  {capabilities?.webgpuSupported ? (
                    <Zap className="w-3.5 h-3.5" />
                  ) : (
                    <Cpu className="w-3.5 h-3.5" />
                  )}
                </span>
                <span className="text-[12px] font-bold text-[var(--ink)]">
                  {capabilities?.webgpuSupported ? 'WebGPU Ready' : 'CPU Workers'}
                </span>
              </div>
              <span className="font-mono text-[11px] font-semibold text-[var(--ink-3)] tabular-nums">
                {cpuCores} cores
              </span>
            </div>
            <p className="text-[11.5px] text-[var(--ink-3)] leading-snug">
              Ed25519 signing &amp; Base58 matching run 100% locally on your hardware.
            </p>
          </div>
        </div>
      </div>

      {/* Bottom CTA & Links (Jellykit yellow bottom button motif) */}
      <div className="p-3 border-t border-[var(--edge)] space-y-2.5 shrink-0">
        <button
          type="button"
          onClick={() => {
            onOpenSecurityModal();
            onCloseMobile();
          }}
          className="btn btn-yellow w-full h-10 text-[13px]"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Privacy &amp; Safety</span>
        </button>

        <div className="flex items-center justify-between px-1 text-[11.5px] font-medium text-[var(--ink-3)]">
          <a
            href="https://solana.com/docs/clients/official/cli"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-[var(--ink)] transition-colors"
          >
            <span>Solana Docs</span>
            <ExternalLink className="w-3 h-3" />
          </a>
          <span>MIT License</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      {!collapsed && (
        <aside className="hidden md:block w-[var(--sidebar-width)] shrink-0 border-r border-[var(--edge)] h-full">
          {sidebarContent}
        </aside>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex bg-black/45 backdrop-blur-[2px] anim-fade"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseMobile();
          }}
        >
          <aside className="w-[272px] max-w-[85vw] h-full border-r border-[var(--edge)] shadow-[var(--sh-xl)]">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
