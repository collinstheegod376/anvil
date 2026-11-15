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
              100% PRIVATE
            </span>
            <span className="font-mono text-[12px] text-white">
              YOUR WALLET IS CREATED ONLY ON YOUR DEVICE. NOTHING IS EVER SENT OR SAVED.
            </span>
            <button
              onClick={() => setExpanded(!expanded)}
              className="underline font-bold uppercase tracking-[1.2px] text-[12px] hover:opacity-80 cursor-pointer"
            >
              {expanded ? 'HIDE DETAILS' : 'LEARN MORE'}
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
              <p className="font-bold uppercase tracking-[1.2px]">WORKS OFFLINE</p>
              <p className="font-mono text-[12px] text-white/80 leading-relaxed">
                You can turn off Wi-Fi or mobile data after the page loads and everything still works.
              </p>
            </div>

            <div className="border border-white/40 p-4 space-y-1">
              <p className="font-bold uppercase tracking-[1.2px]">READY FOR WALLETS</p>
              <p className="font-mono text-[12px] text-white/80 leading-relaxed">
                Copy your private key into Phantom or Solflare, or download a backup file.
              </p>
            </div>

            <div className="border border-white/40 p-4 space-y-1">
              <p className="font-bold uppercase tracking-[1.2px]">NOT SAVED ONLINE</p>
              <p className="font-mono text-[12px] text-white/80 leading-relaxed">
                Your keys disappear when you close or refresh this tab. Save them somewhere safe first.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
