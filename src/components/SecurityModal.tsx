import React, { useEffect } from 'react';
import { ShieldCheck, X, WifiOff, Wallet, AlertTriangle, Lock } from 'lucide-react';

interface SecurityModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SecurityModal: React.FC<SecurityModalProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-5 bg-black/50 backdrop-blur-[2px] anim-fade"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="security-modal-title"
    >
      <div className="glass-floating max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden anim-rise">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[var(--edge)] bg-[var(--paper-2)]">
          <div className="flex items-center gap-3">
            <div className="cat-icon w-9 h-9 bg-[var(--lavender)]">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <p className="label leading-none">How Anvil works</p>
              <h3
                id="security-modal-title"
                className="headline text-[19px] text-[var(--ink)] mt-0.5"
              >
                Privacy &amp; security guarantees
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="btn btn-secondary w-9 h-9 p-0"
            aria-label="Close safety modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-5 text-[14px] text-[var(--ink-2)]">
          <div className="card-flat p-4 space-y-2.5 bg-[var(--paper)]">
            <div className="flex items-center gap-2 text-[var(--ink)] font-bold">
              <Lock className="w-4 h-4 shrink-0" />
              <h4>1. Created strictly on your device</h4>
            </div>
            <p className="leading-relaxed">
              Every wallet address and private key is generated inside your browser using{' '}
              <code className="font-mono text-[12.5px] bg-[var(--surface)] border border-[var(--edge)] rounded px-1.5 py-0.5 text-[var(--ink)]">
                crypto.getRandomValues
              </code>{' '}
              and bundled Ed25519 cryptography. Zero network requests are ever made for your keys.
            </p>
            <div className="rounded-[var(--r)] bg-[var(--surface)] border border-[var(--edge)] p-3.5 space-y-1.5">
              <div className="flex items-center gap-2 text-[12px] font-bold text-[var(--ink)]">
                <WifiOff className="w-3.5 h-3.5" />
                <span>Verify offline mode</span>
              </div>
              <ul className="list-disc list-inside space-y-1 text-[12.5px] font-mono text-[var(--ink-3)]">
                <li>Load Anvil, then disconnect Wi-Fi or turn on Airplane Mode.</li>
                <li>Generate instant wallets or run a custom vanity address search.</li>
                <li>Everything continues running at full speed with zero network access.</li>
              </ul>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="card-flat p-4 space-y-2">
              <div className="flex items-center gap-2 text-[var(--ink)] font-bold">
                <Wallet className="w-4 h-4 shrink-0" />
                <h4>2. Wallet-ready format</h4>
              </div>
              <p className="text-[13px] leading-relaxed">
                Copy Base58 private keys directly into Phantom or Solflare, or download standard
                64-byte{' '}
                <code className="font-mono text-[12px] whitespace-nowrap bg-[var(--surface-2)] rounded px-1 py-0.5 text-[var(--ink)]">
                  keypair.json
                </code>{' '}
                files for{' '}
                <code className="font-mono text-[12px] whitespace-nowrap bg-[var(--surface-2)] rounded px-1 py-0.5 text-[var(--ink)]">
                  solana-keygen
                </code>
                .
              </p>
            </div>

            <div className="card-flat p-4 space-y-2">
              <div className="flex items-center gap-2 text-[var(--ink)] font-bold">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <h4>3. Base58 alphabet rules</h4>
              </div>
              <p className="text-[13px] leading-relaxed">
                Solana addresses omit{' '}
                <code className="font-mono text-[12px] bg-[var(--surface-2)] rounded px-1 py-0.5 text-[var(--ink)]">
                  0
                </code>
                ,{' '}
                <code className="font-mono text-[12px] bg-[var(--surface-2)] rounded px-1 py-0.5 text-[var(--ink)]">
                  O
                </code>
                ,{' '}
                <code className="font-mono text-[12px] bg-[var(--surface-2)] rounded px-1 py-0.5 text-[var(--ink)]">
                  I
                </code>
                , and{' '}
                <code className="font-mono text-[12px] bg-[var(--surface-2)] rounded px-1 py-0.5 text-[var(--ink)]">
                  l
                </code>{' '}
                to prevent visual ambiguity. Anvil validates patterns automatically.
              </p>
            </div>
          </div>

          <div
            data-cat="vanity"
            className="rounded-[var(--r)] border border-[var(--edge)] p-4 space-y-2"
            style={{ backgroundColor: 'var(--cat-tint)' }}
          >
            <div className="flex items-center gap-2 text-[13px] font-bold text-[var(--ink)]">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Essential safety checklist</span>
            </div>
            <ul className="list-disc list-inside space-y-1 text-[12.5px] font-mono text-[var(--ink-2)]">
              <li>Never share your private key or backup JSON file with anyone.</li>
              <li>Avoid uploading key screenshots or JSON exports to cloud drives.</li>
              <li>Keys live in memory only and vanish when you close or refresh this tab.</li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[var(--edge)] flex items-center justify-between gap-3 bg-[var(--paper-2)]">
          <span className="local-note">Strict CSP · Zero analytics</span>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-primary"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
