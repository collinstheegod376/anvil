import React, { useState } from 'react';
import { ShieldCheck, WifiOff, Terminal, X, ChevronDown, ChevronUp } from 'lucide-react';

export const SecurityBanner: React.FC = () => {
  const [expanded, setExpanded] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className="bg-[#10141f] border-b border-[#1e2538] text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              AIR-GAP SAFE
            </span>
            <span className="text-gray-300">
              100% In-Browser Cryptography. Zero telemetry, zero RPC calls, zero server logs.
            </span>
            <button
              onClick={() => setExpanded(!expanded)}
              className="text-[#00C2FF] hover:underline flex items-center gap-0.5 font-medium cursor-pointer"
            >
              {expanded ? 'Show less' : 'Verify offline instructions'}
              {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          </div>

          <button
            onClick={() => setDismissed(true)}
            className="text-gray-500 hover:text-gray-300 p-1"
            title="Dismiss advisory"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {expanded && (
          <div className="mt-3 pt-3 border-t border-[#1e2538] grid grid-cols-1 md:grid-cols-3 gap-3 text-gray-300 pb-1">
            <div className="flex items-start gap-2 bg-[#090b10] p-2.5 rounded-lg border border-[#1a1f2e]">
              <WifiOff className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold text-white mb-0.5">Airplane Mode Verified</p>
                <p className="text-[11px] text-gray-400">
                  You can turn off your Wi-Fi, Ethernet, or mobile data right now. The generator and vanity engine run entirely in your local browser sandbox.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2 bg-[#090b10] p-2.5 rounded-lg border border-[#1a1f2e]">
              <Terminal className="w-4 h-4 text-[#00C2FF] mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold text-white mb-0.5">Solana CLI Standard</p>
                <p className="text-[11px] text-gray-400 font-mono">
                  Exported JSON files are 64-byte keypairs. Use directly with: <code className="text-[#14F195] bg-[#121622] px-1 py-0.5 rounded">solana config set --keypair my-key.json</code>.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2 bg-[#090b10] p-2.5 rounded-lg border border-[#1a1f2e]">
              <ShieldCheck className="w-4 h-4 text-[#9945FF] mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold text-white mb-0.5">Zero Data Persistence</p>
                <p className="text-[11px] text-gray-400">
                  Keys exist solely in your temporary browser memory while the tab is open. If you reload or close without saving, they are permanently unrecoverable.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
