import React, { useState } from 'react';
import {
  Copy,
  Check,
  RefreshCw,
  Eye,
  EyeOff,
  Download,
  ExternalLink,
  Layers,
} from 'lucide-react';
import { generateRandomKeypair } from '../core/ed25519';
import type { GeneratedKeypair } from '../core/types';

export const RandomGenerator: React.FC = () => {
  const [keypair, setKeypair] = useState<GeneratedKeypair | null>(null);
  const [history, setHistory] = useState<GeneratedKeypair[]>([]);
  const [showSecret, setShowSecret] = useState(false);
  const [activeSecretFormat, setActiveSecretFormat] = useState<'base58' | 'json'>('base58');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerateNew = () => {
    setIsGenerating(true);
    try {
      const prevKey = keypair;
      const newKey = generateRandomKeypair();
      setKeypair(newKey);
      if (prevKey) {
        setHistory((prev) => [prevKey, ...prev].slice(0, 5));
      }
      setShowSecret(false);
    } catch (err) {
      console.error('Failed to generate keypair:', err);
    } finally {
      setTimeout(() => setIsGenerating(false), 160);
    }
  };

  const handleGenerateBatch = () => {
    try {
      const batch: GeneratedKeypair[] = [];
      for (let i = 0; i < 5; i++) {
        batch.push(generateRandomKeypair());
      }
      setHistory((prev) => [...batch, ...prev].slice(0, 8));
    } catch (err) {
      console.error('Failed to generate batch:', err);
    }
  };

  const handleCopy = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => {
      setCopiedField((curr) => (curr === fieldName ? null : curr));
    }, 1800);
  };

  const handleDownloadJson = (kp: GeneratedKeypair) => {
    const blob = new Blob([kp.secretKeyJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `anvil-keypair-${kp.publicKey.slice(0, 8)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5" data-cat="wallet">
      {/* Output Hero Card — does not auto-generate until user clicks */}
      {!keypair ? (
        <section className="card-accent p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="text-[11.5px] font-bold uppercase tracking-[0.05em] text-[#111111]/75">
              Instant Solana Wallet
            </div>
            <h2 className="headline text-[21px] sm:text-[24px] text-[#111111]">
              Create a fresh Ed25519 keypair
            </h2>
            <p className="text-[13.5px] text-[#111111]/80 max-w-lg">
              Nothing is generated until you click below. Keys are created locally using your
              browser&apos;s cryptographic RNG and never leave this tab.
            </p>
          </div>

          <button
            type="button"
            onClick={handleGenerateNew}
            disabled={isGenerating}
            className="btn btn-lg bg-[#111111] text-[#fdfcf9] border-[#111111] shadow-[3px_3px_0_#ffffff80] hover:shadow-[4px_4px_0_#ffffffb0] shrink-0"
          >
            {isGenerating ? 'Creating...' : 'Create wallet'}
          </button>
        </section>
      ) : (
        <>
          <section className="card-accent p-5 sm:p-6 space-y-4 anim-pop">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="text-[11.5px] font-bold uppercase tracking-[0.05em] opacity-75">
                  Public Wallet Address
                </div>
                <div className="font-mono text-[17px] sm:text-[21px] font-extrabold tracking-[-0.02em] leading-snug break-all select-all text-[#111111]">
                  {keypair.publicKey}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopy(keypair.publicKey, 'pubkey')}
                  className="btn btn-secondary h-9 px-3 bg-[#fffdf8] text-[#111111]"
                  title="Copy public address"
                >
                  {copiedField === 'pubkey' ? (
                    <>
                      <Check className="w-4 h-4 text-[var(--success)]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleGenerateNew}
                  disabled={isGenerating}
                  className="btn btn-secondary h-9 px-3.5 bg-[#fffdf8] text-[#111111] font-extrabold"
                >
                  <RefreshCw className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
                  <span>New</span>
                </button>
              </div>
            </div>

            {/* 5-segment Cryptographic Strength Meter */}
            <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((seg) => (
                <div
                  key={seg}
                  className="h-2.5 rounded-[3px] border border-[#11111138] bg-[#b5e446]"
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-[12.5px]">
              <div className="flex items-center gap-1.5 text-[#111111]">
                <strong className="font-extrabold">256-bit Ed25519</strong>
                <span className="opacity-60">·</span>
                <span className="opacity-85">CSPRNG generated on-device</span>
              </div>

              <div className="flex items-center gap-3 font-mono text-[12px] font-semibold">
                <a
                  href={`https://solscan.io/account/${keypair.publicKey}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#111111] underline decoration-[#11111155] underline-offset-2 hover:opacity-70"
                >
                  <span>Solscan</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href={`https://solana.fm/address/${keypair.publicKey}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#111111] underline decoration-[#11111155] underline-offset-2 hover:opacity-70"
                >
                  <span>Solana.fm</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </section>

          {/* Private Key & Export Card */}
          <section className="card p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-[15px] font-extrabold tracking-[-0.02em] text-[var(--ink)]">
                  Private Key
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--edge)] bg-[var(--danger-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--danger)]">
                  Never share
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <div className="inline-flex rounded-[var(--r-sm)] border border-[var(--edge)] bg-[var(--paper-2)] p-[2px]">
                  <button
                    type="button"
                    onClick={() => setActiveSecretFormat('base58')}
                    className={`h-7 px-2.5 rounded-[4px] text-[12px] font-bold transition-colors cursor-pointer ${
                      activeSecretFormat === 'base58'
                        ? 'bg-[var(--ink)] text-[var(--paper)] shadow-[var(--sh-sm)]'
                        : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
                    }`}
                  >
                    Base58
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSecretFormat('json')}
                    className={`h-7 px-2.5 rounded-[4px] text-[12px] font-bold transition-colors cursor-pointer ${
                      activeSecretFormat === 'json'
                        ? 'bg-[var(--ink)] text-[var(--paper)] shadow-[var(--sh-sm)]'
                        : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
                    }`}
                  >
                    JSON Array
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowSecret(!showSecret)}
                  className="btn btn-secondary btn-sm"
                >
                  {showSecret ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Hide</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Reveal</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <div
                className={`flex-1 rounded-[var(--r)] border border-[var(--edge)] bg-[var(--paper)] px-3.5 py-3.5 font-mono text-[12px] sm:text-[12.5px] break-all leading-relaxed ${
                  showSecret ? 'select-all text-[var(--ink)]' : 'select-none text-[var(--ink-4)]'
                }`}
              >
                {showSecret
                  ? activeSecretFormat === 'base58'
                    ? keypair.secretKeyBase58
                    : keypair.secretKeyJson
                  : '••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••'}
              </div>

              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    activeSecretFormat === 'base58'
                      ? keypair.secretKeyBase58
                      : keypair.secretKeyJson,
                    'secret'
                  )
                }
                className="btn btn-secondary sm:h-auto sm:px-4 shrink-0"
              >
                {copiedField === 'secret' ? (
                  <>
                    <Check className="w-4 h-4 text-[var(--success)]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy key</span>
                  </>
                )}
              </button>
            </div>

            <div className="pt-3 border-t border-[var(--edge)] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => handleDownloadJson(keypair)}
                className="tactile-primary h-10 px-4 inline-flex items-center gap-2 text-[13px] cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download keypair.json</span>
              </button>

              <span className="text-[12px] font-medium text-[var(--ink-3)]">
                Compatible with Phantom, Solflare &amp; solana-keygen
              </span>
            </div>
          </section>
        </>
      )}

      {/* More / Session Batch Wallets Card */}
      <section className="card p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="label">More wallets</span>
            {history.length > 0 && (
              <span className="px-2 py-0.5 rounded-full border border-[var(--edge)] bg-[var(--paper-2)] font-mono text-[11px] font-bold text-[var(--ink-2)] tabular-nums">
                {history.length}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleGenerateBatch}
              className="btn btn-secondary btn-sm"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Roll 5 more</span>
            </button>
            {history.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    history.map((h) => h.publicKey).join('\n'),
                    'batch-all'
                  )
                }
                className="btn btn-secondary btn-sm"
              >
                {copiedField === 'batch-all' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[var(--success)]" />
                    <span>Copied all</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy all</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {history.length === 0 ? (
          <div className="rounded-[var(--r)] border border-dashed border-[var(--edge-strong)] bg-[var(--paper)] px-4 py-6 text-center text-[13px] text-[var(--ink-3)]">
            Click <strong className="text-[var(--ink)]">{keypair ? 'New' : 'Create wallet'}</strong>{' '}
            or <strong className="text-[var(--ink)]">Roll 5 more</strong> to collect wallets in
            memory during this session.
          </div>
        ) : (
          <div className="divide-y divide-[var(--edge)] rounded-[var(--r)] border border-[var(--edge)] bg-[var(--paper)] overflow-hidden">
            {history.map((item) => (
              <div
                key={item.publicKey}
                className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-[var(--surface)] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => {
                    setKeypair(item);
                    setShowSecret(false);
                  }}
                  className="font-mono text-[13px] text-[var(--ink)] truncate text-left hover:underline cursor-pointer flex-1 min-w-0"
                  title="Select this wallet"
                >
                  {item.publicKey}
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopy(item.publicKey, `hist-${item.publicKey}`)}
                    className="w-7 h-7 rounded-[var(--r-sm)] grid place-items-center text-[var(--ink-3)] hover:text-[var(--ink)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
                    title="Copy address"
                    aria-label="Copy address"
                  >
                    {copiedField === `hist-${item.publicKey}` ? (
                      <Check className="w-3.5 h-3.5 text-[var(--success)]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadJson(item)}
                    className="w-7 h-7 rounded-[var(--r-sm)] grid place-items-center text-[var(--ink-3)] hover:text-[var(--ink)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
                    title="Download keypair.json"
                    aria-label="Download keypair JSON"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
