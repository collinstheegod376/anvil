import React from 'react';
import { X, ShieldCheck, Lock, Cpu, CheckCircle2, AlertTriangle, BookOpen } from 'lucide-react';

interface SecurityModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SecurityModal: React.FC<SecurityModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#0f121a] border border-[#222a3d] rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-[#1c2333] bg-[#121622]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Security Architecture & Verification</h3>
              <p className="text-xs text-gray-400">Audited client-side cryptography • Sovereign key custody</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-[#1c2333] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-sm text-gray-300">
          {/* Section 1: Air-Gap & CSP */}
          <div className="space-y-3">
            <h4 className="text-white font-semibold flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-400" />
              1. 100% Client-Side Air-Gap Verification
            </h4>
            <p className="text-xs text-gray-400 leading-relaxed">
              Every keypair is generated directly inside your browser process using the cryptographically secure pseudorandom number generator (CSPRNG) standard <code className="text-[#14F195] bg-[#171d2b] px-1 py-0.5 rounded font-mono">crypto.getRandomValues</code>.
            </p>
            <div className="bg-[#0a0c13] p-3.5 rounded-xl border border-[#1b2234] text-xs space-y-1.5">
              <p className="font-semibold text-white flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> How to verify right now:
              </p>
              <ul className="list-disc list-inside space-y-1 text-gray-400 text-[11px] pl-1">
                <li>Load this page, then turn off your Wi-Fi, Ethernet, or mobile hotspot.</li>
                <li>Generate random keys or run the vanity search engine. Everything functions 100% offline.</li>
                <li>Open your browser Developer Tools (<kbd className="font-mono bg-[#161a26] px-1 rounded">F12</kbd> &rarr; <em>Network</em> tab). You will observe exactly 0 outbound network requests.</li>
              </ul>
            </div>
          </div>

          {/* Section 2: Cryptographic Standards */}
          <div className="space-y-3">
            <h4 className="text-white font-semibold flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#9945FF]" />
              2. Ed25519 & Solana Keypair Compatibility
            </h4>
            <p className="text-xs text-gray-400 leading-relaxed">
              Solana accounts utilize Ed25519 curve digital signatures. Standard Solana CLI keypairs (<code className="text-[#00C2FF] font-mono">solana-keygen</code>) are stored as a 64-byte JSON array of unsigned integers: the first 32 bytes represent the secret seed, and the final 32 bytes represent the Ed25519 public key.
            </p>
            <div className="bg-[#0a0c13] p-3.5 rounded-xl border border-[#1b2234] text-xs">
              <p className="font-mono text-[11px] text-[#00C2FF] mb-2 font-semibold">Solana CLI Import Guide:</p>
              <pre className="bg-[#050609] p-3 rounded-lg text-[11px] font-mono text-gray-300 overflow-x-auto border border-[#141a29]">
{`# 1. Save the downloaded JSON file (e.g. solana-keypair-SOL123.json)
# 2. Set it as your active CLI keypair:
solana config set --keypair ~/solana-keypair-SOL123.json

# 3. Verify public address match:
solana address`}
              </pre>
            </div>
          </div>

          {/* Section 3: Base58 Charset */}
          <div className="space-y-3">
            <h4 className="text-white font-semibold flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#00C2FF]" />
              3. The Base58 Character Set (Why '0', 'O', 'I', 'l' Are Excluded)
            </h4>
            <p className="text-xs text-gray-400 leading-relaxed">
              Solana addresses use Satoshi Nakamoto's Base58 encoding. To prevent human visual ambiguity between lookalike glyphs, the characters <code className="text-red-400 bg-red-950/30 px-1 py-0.5 rounded font-mono">0</code> (zero), <code className="text-red-400 bg-red-950/30 px-1 py-0.5 rounded font-mono">O</code> (uppercase o), <code className="text-red-400 bg-red-950/30 px-1 py-0.5 rounded font-mono">I</code> (uppercase i), and <code className="text-red-400 bg-red-950/30 px-1 py-0.5 rounded font-mono">l</code> (lowercase L) are completely excluded from the alphabet.
            </p>
          </div>

          {/* Section 4: Operational Best Practices */}
          <div className="bg-amber-950/20 border border-amber-500/30 rounded-xl p-4 text-xs text-amber-200 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-amber-300">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              Operational Security Recommendations
            </div>
            <ul className="list-disc list-inside space-y-1 text-[11px] text-amber-200/90 pl-1">
              <li>Never take screenshots or upload private keys to unencrypted cloud drives (Google Drive, iCloud, Dropbox).</li>
              <li>Clear your clipboard immediately after copying sensitive keys into your wallet software.</li>
              <li>For maximum security with large funds, use cold-storage hardware wallets (Ledger, Keystone, Trezor).</li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#1c2333] bg-[#121622] flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#9945FF] to-[#14F195] text-black font-semibold text-xs transition-opacity hover:opacity-90 cursor-pointer"
          >
            I Understand & Accept
          </button>
        </div>
      </div>
    </div>
  );
};
