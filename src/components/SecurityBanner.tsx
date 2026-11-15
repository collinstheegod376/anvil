import React, { useState } from 'react';

export const SecurityBanner: React.FC = () => {
  const [expanded, setExpanded] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className="bg-black text-white border-b border-black text-[12px]">
      <div className="max-w-[1152px] mx-auto px-5 py-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="px-2 py-0.5 border border-white font-mono text-[12px] uppercase tracking-[1.2px]">
              OFFLINE SAFE
            </span>
            <span className="font-mono text-[12px] text-white">
              ALL KEYS GENERATED LOCALLY IN BROWSER MEMORY. ZERO TELEMETRY OR RPC CALLS.
            </span>
            <button
              onClick={() => setExpanded(!expanded)}
              className="underline font-bold uppercase tracking-[1.2px] text-[12px] hover:opacity-80 cursor-pointer"
            >
              {expanded ? 'HIDE DETAILS' : 'VERIFY OFFLINE'}
            </button>
          </div>

          <button
            onClick={() => setDismissed(true)}
            className="font-mono text-[12px] uppercase tracking-[1.2px] hover:opacity-80 cursor-pointer shrink-0"
            title="Dismiss notice"
          >
            [X]
          </button>
        </div>

        {expanded && (
          <div className="mt-4 pt-4 border-t border-white/30 grid grid-cols-1 md:grid-cols-3 gap-4 pb-1">
            <div className="border border-white/40 p-4 space-y-1">
              <p className="font-bold uppercase tracking-[1.2px]">AIRPLANE MODE</p>
              <p className="font-mono text-[12px] text-white/80 leading-relaxed">
                Disconnect Wi-Fi or Ethernet after page load. Generation and vanity search run 100% locally.
              </p>
            </div>

            <div className="border border-white/40 p-4 space-y-1">
              <p className="font-bold uppercase tracking-[1.2px]">SOLANA CLI FORMAT</p>
              <p className="font-mono text-[12px] text-white/80 leading-relaxed">
                Downloaded JSON files are 64-byte arrays usable directly with solana config set --keypair.
              </p>
            </div>

            <div className="border border-white/40 p-4 space-y-1">
              <p className="font-bold uppercase tracking-[1.2px]">ZERO PERSISTENCE</p>
              <p className="font-mono text-[12px] text-white/80 leading-relaxed">
                Keys live only in tab memory. Save or download any keypair before refreshing or closing.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
