import React, { useState } from 'react';
import { ChevronDown, ChevronUp, WifiOff, Wallet, ShieldAlert, X } from 'lucide-react';

export const SecurityBanner: React.FC = () => {
  const [expanded, setExpanded] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className="bg-[var(--paper-2)] border-b border-[var(--edge)] text-[12.5px] shrink-0">
      <div className="max-w-[920px] mx-auto px-4 sm:px-6 py-2">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--edge)] bg-[var(--mint)] px-2.5 py-0.5 text-[11px] font-bold text-[#111111]">
              100% Local
            </span>
            <span className="text-[var(--ink-2)] font-medium truncate sm:whitespace-normal">
              Keys are generated only in your browser — nothing is ever sent or saved online.
            </span>
            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              className="inline-flex items-center gap-1 font-semibold text-[var(--ink)] underline decoration-[var(--edge-strong)] underline-offset-2 hover:opacity-75 cursor-pointer"
            >
              <span>{expanded ? 'Hide details' : 'Learn more'}</span>
              {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="w-6 h-6 rounded-[var(--r-sm)] grid place-items-center text-[var(--ink-3)] hover:text-[var(--ink)] hover:bg-[var(--hover)] transition-colors cursor-pointer shrink-0"
            title="Dismiss notice"
            aria-label="Dismiss privacy notice"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {expanded && (
          <div className="mt-3 pt-3 border-t border-[var(--edge)] grid grid-cols-1 md:grid-cols-3 gap-3 pb-1.5 anim-fade">
            <div className="card-flat p-3.5 space-y-1">
              <div className="flex items-center gap-2 font-bold text-[var(--ink)] text-[12.5px]">
                <WifiOff className="w-3.5 h-3.5 text-[var(--ink-3)]" />
                <span>Works offline</span>
              </div>
              <p className="text-[12px] text-[var(--ink-3)] leading-relaxed">
                Disconnect Wi-Fi or mobile data after the page loads and every tool keeps working.
              </p>
            </div>

            <div className="card-flat p-3.5 space-y-1">
              <div className="flex items-center gap-2 font-bold text-[var(--ink)] text-[12.5px]">
                <Wallet className="w-3.5 h-3.5 text-[var(--ink-3)]" />
                <span>Wallet compatible</span>
              </div>
              <p className="text-[12px] text-[var(--ink-3)] leading-relaxed">
                Import Base58 keys into Phantom or Solflare, or export Solana CLI JSON backups.
              </p>
            </div>

            <div className="card-flat p-3.5 space-y-1">
              <div className="flex items-center gap-2 font-bold text-[var(--ink)] text-[12.5px]">
                <ShieldAlert className="w-3.5 h-3.5 text-[var(--ink-3)]" />
                <span>Memory only</span>
              </div>
              <p className="text-[12px] text-[var(--ink-3)] leading-relaxed">
                Keys disappear as soon as you close or refresh this tab. Save backups locally first.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
