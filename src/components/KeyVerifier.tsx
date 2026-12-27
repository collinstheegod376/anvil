import React, { useState } from 'react';
import {
  ShieldCheck,
  Check,
  Copy,
  ExternalLink,
  AlertCircle,
  X,
  ArrowRight,
} from 'lucide-react';
import { keypairFromJson, keypairFromBase58Secret } from '../core/ed25519';
import type { GeneratedKeypair } from '../core/types';

export const KeyVerifier: React.FC = () => {
  const [verifyInput, setVerifyInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [verifyResult, setVerifyResult] = useState<{
    success: boolean;
    message: string;
    derivedPubkey?: string;
    format?: string;
  } | null>(null);

  const handleVerify = () => {
    const input = verifyInput.trim();
    if (!input) {
      setVerifyResult(null);
      return;
    }

    try {
      let derived: GeneratedKeypair;
      let format: string;
      if (input.startsWith('[') && input.endsWith(']')) {
        derived = keypairFromJson(input);
        format = '64-byte JSON Array';
      } else {
        derived = keypairFromBase58Secret(input);
        format = 'Base58 Private Key';
      }

      setVerifyResult({
        success: true,
        message: 'Valid Solana Ed25519 keypair',
        derivedPubkey: derived.publicKey,
        format,
      });
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      setVerifyResult({
        success: false,
        message: errorMsg,
      });
    }
  };

  const handleClear = () => {
    setVerifyInput('');
    setVerifyResult(null);
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-5" data-cat="verify">
      {/* Input Card */}
      <section className="card p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="label">Offline key derivation</span>
          </div>
          <h2 className="headline text-[20px] text-[var(--ink)]">
            Verify an existing private key
          </h2>
          <p className="text-[13.5px] text-[var(--ink-3)]">
            Paste a Base58 private key (Phantom / Solflare) or a 64-byte{' '}
            <code className="font-mono text-[12px] bg-[var(--surface-2)] rounded px-1.5 py-0.5 text-[var(--ink)]">
              [12, 34, ...]
            </code>{' '}
            JSON array to derive its public Solana address locally.
          </p>
        </div>

        <div className="space-y-3">
          <textarea
            rows={3}
            placeholder="Paste Base58 private key or [12, 34, 56, ...] JSON backup array"
            value={verifyInput}
            onChange={(e) => setVerifyInput(e.target.value)}
            aria-invalid={verifyResult ? !verifyResult.success : undefined}
            className="field w-full p-3.5 font-mono text-[13px] placeholder:text-[var(--ink-4)] resize-y"
          />

          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleVerify}
                disabled={!verifyInput.trim()}
                className="tactile-primary h-10 px-4 inline-flex items-center gap-2 text-[13px] cursor-pointer disabled:opacity-40"
              >
                <span>Derive public address</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {verifyInput && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="btn btn-secondary h-10"
                >
                  <X className="w-4 h-4" />
                  <span>Clear</span>
                </button>
              )}
            </div>

            <span className="local-note">Never leaves your browser</span>
          </div>
        </div>
      </section>

      {/* Result Card */}
      {verifyResult && verifyResult.success && verifyResult.derivedPubkey && (
        <section className="card-accent p-5 sm:p-6 space-y-4 anim-pop">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5 min-w-0 flex-1">
              <div className="flex items-center gap-2 text-[12px] font-bold text-[#111111]">
                <ShieldCheck className="w-4 h-4" />
                <span>{verifyResult.message}</span>
                {verifyResult.format && (
                  <span className="rounded-full bg-[#fffdf8] border border-[#11111129] px-2 py-0.5 text-[11px] font-mono">
                    {verifyResult.format}
                  </span>
                )}
              </div>
              <div className="font-mono text-[17px] sm:text-[20px] font-extrabold tracking-[-0.02em] break-all select-all text-[#111111]">
                {verifyResult.derivedPubkey}
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleCopy(verifyResult.derivedPubkey!)}
              className="btn btn-secondary bg-[#fffdf8] text-[#111111] shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-[var(--success)]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy address</span>
                </>
              )}
            </button>
          </div>

          <div className="pt-2 border-t border-[#11111124] flex items-center justify-between gap-3 flex-wrap text-[12px] font-mono font-semibold text-[#111111]">
            <span>Ed25519 public key verified</span>
            <div className="flex items-center gap-3">
              <a
                href={`https://solscan.io/account/${verifyResult.derivedPubkey}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline decoration-[#11111155] underline-offset-2 hover:opacity-70"
              >
                <span>Solscan</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href={`https://solana.fm/address/${verifyResult.derivedPubkey}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline decoration-[#11111155] underline-offset-2 hover:opacity-70"
              >
                <span>Solana.fm</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </section>
      )}

      {verifyResult && !verifyResult.success && (
        <section className="card-flat p-4 border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger)] flex items-start gap-3 anim-pop">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="font-bold text-[13.5px]">Invalid private key</div>
            <p className="font-mono text-[12.5px] opacity-90">{verifyResult.message}</p>
          </div>
        </section>
      )}
    </div>
  );
};
