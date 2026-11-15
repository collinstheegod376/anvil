import React, { useState } from 'react';
import { 
  Key, 
  Copy, 
  Check, 
  Eye, 
  EyeOff, 
  Download, 
  RefreshCw, 
  ShieldCheck, 
  ExternalLink,
  FileCheck,
  AlertTriangle
} from 'lucide-react';
import { generateRandomKeypair, keypairFromJson, keypairFromBase58Secret } from '../core/ed25519';
import type { GeneratedKeypair } from '../core/types';

export const RandomGenerator: React.FC = () => {
  const [keypair, setKeypair] = useState<GeneratedKeypair | null>(null);
  const [showSecret, setShowSecret] = useState(false);
  const [activeSecretFormat, setActiveSecretFormat] = useState<'base58' | 'json'>('base58');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  // Keypair verifier state
  const [verifyInput, setVerifyInput] = useState('');
  const [verifyResult, setVerifyResult] = useState<{ success: boolean; message: string; derivedPubkey?: string } | null>(null);

  const handleGenerateNew = () => {
    setIsGenerating(true);
    try {
      const newKey = generateRandomKeypair();
      setKeypair(newKey);
      setShowSecret(false);
    } catch (err) {
      console.error('Failed to generate keypair:', err);
    } finally {
      setTimeout(() => setIsGenerating(false), 200);
    }
  };

  const handleCopy = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => {
      setCopiedField(null);
    }, 2000);
  };

  const handleDownloadJson = () => {
    if (!keypair) return;
    const blob = new Blob([keypair.secretKeyJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `solana-keypair-${keypair.publicKey.slice(0, 8)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleVerify = () => {
    const input = verifyInput.trim();
    if (!input) {
      setVerifyResult(null);
      return;
    }

    try {
      let derived: GeneratedKeypair;
      if (input.startsWith('[') && input.endsWith(']')) {
        derived = keypairFromJson(input);
      } else {
        derived = keypairFromBase58Secret(input);
      }

      setVerifyResult({
        success: true,
        message: 'Valid Solana Ed25519 Keypair',
        derivedPubkey: derived.publicKey,
      });
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      setVerifyResult({
        success: false,
        message: `Invalid key format: ${errorMsg}`,
      });
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Intro Header */}
      <div className="bg-[#11141e] border border-[#1e2436] rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-56 h-56 rounded-full bg-gradient-to-br from-[#9945FF]/10 to-[#14F195]/10 blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-gradient-to-br from-[#9945FF]/20 to-[#14F195]/20 border border-[#9945FF]/30 text-[#14F195]">
                <Key className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-bold text-white tracking-tight">Instant Solana Keypair</h2>
            </div>
            <p className="text-sm text-gray-400 mt-1">
              Cryptographically secure Ed25519 keypair generated using standard WebCrypto CSPRNG.
            </p>
          </div>

          <button
            onClick={handleGenerateNew}
            disabled={isGenerating}
            className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#9945FF] to-[#14F195] hover:opacity-90 active:scale-95 text-black font-semibold text-sm transition-all shadow-[0_0_20px_rgba(20,241,149,0.25)] cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
            Generate New Keypair
          </button>
        </div>
      </div>

      {/* Main Keypair Card */}
      {keypair && (
        <div className="bg-[#11141e] border border-[#1e2436] rounded-2xl p-6 shadow-xl space-y-6">
          {/* Public Key */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#14F195]"></span>
                Public Address (Wallet Address)
              </label>
              <div className="flex items-center gap-3">
                <a
                  href={`https://solscan.io/account/${keypair.publicKey}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-gray-400 hover:text-[#00C2FF] flex items-center gap-1 transition-colors"
                >
                  Solscan <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href={`https://solana.fm/address/${keypair.publicKey}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-gray-400 hover:text-[#00C2FF] flex items-center gap-1 transition-colors"
                >
                  Solana.fm <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            <div className="relative group">
              <div className="w-full bg-[#0a0c13] border border-[#1f2538] group-hover:border-[#2e3752] rounded-xl p-3.5 pr-24 font-mono text-sm sm:text-base text-[#14F195] break-all select-all transition-colors">
                {keypair.publicKey}
              </div>
              <button
                onClick={() => handleCopy(keypair.publicKey, 'pubkey')}
                className="absolute right-2 top-2.5 px-3 py-1.5 rounded-lg bg-[#161a26] hover:bg-[#20273a] border border-[#2e354b] text-xs font-medium text-gray-200 hover:text-white transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                {copiedField === 'pubkey' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400 font-semibold">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-gray-400" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Secret Key Section */}
          <div className="pt-2 border-t border-[#1b2030]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                  Secret Key (Never share or transmit)
                </label>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-300 font-mono">
                  Confidential
                </span>
              </div>

              {/* Format Switcher & Reveal Toggle */}
              <div className="flex items-center gap-2">
                <div className="bg-[#0a0c13] p-0.5 rounded-lg border border-[#1e2436] flex text-[11px]">
                  <button
                    onClick={() => setActiveSecretFormat('base58')}
                    className={`px-2.5 py-1 rounded font-medium transition-colors ${
                      activeSecretFormat === 'base58'
                        ? 'bg-[#1b2133] text-white shadow-sm'
                        : 'text-gray-400 hover:text-gray-300'
                    }`}
                  >
                    Base58 (Phantom)
                  </button>
                  <button
                    onClick={() => setActiveSecretFormat('json')}
                    className={`px-2.5 py-1 rounded font-medium transition-colors ${
                      activeSecretFormat === 'json'
                        ? 'bg-[#1b2133] text-white shadow-sm'
                        : 'text-gray-400 hover:text-gray-300'
                    }`}
                  >
                    JSON Array (CLI)
                  </button>
                </div>

                <button
                  onClick={() => setShowSecret(!showSecret)}
                  className="px-2.5 py-1 rounded-lg bg-[#161a26] hover:bg-[#20273a] border border-[#2e354b] text-xs font-medium text-gray-300 hover:text-white transition-colors flex items-center gap-1 cursor-pointer"
                >
                  {showSecret ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5 text-gray-400" />
                      <span>Hide</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5 text-amber-400" />
                      <span>Reveal</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Secret Key Display Box */}
            <div className="relative group">
              <div
                className={`w-full bg-[#0a0c13] border border-[#1f2538] group-hover:border-[#2e3752] rounded-xl p-3.5 pr-24 font-mono text-xs sm:text-sm text-amber-200/90 break-all transition-all ${
                  showSecret ? 'select-all' : 'select-none filter blur-sm'
                }`}
              >
                {showSecret
                  ? activeSecretFormat === 'base58'
                    ? keypair.secretKeyBase58
                    : keypair.secretKeyJson
                  : '8zK9nL2p4XyM7qR3wE1tY5uI6oP0sA8dF9gH4jK2lZ3xC5vB7nM1aS6dF8gH9jK2lZ4x'
                }
              </div>

              <button
                onClick={() =>
                  handleCopy(
                    activeSecretFormat === 'base58'
                      ? keypair.secretKeyBase58
                      : keypair.secretKeyJson,
                    'secret'
                  )
                }
                className="absolute right-2 top-2.5 px-3 py-1.5 rounded-lg bg-[#161a26] hover:bg-[#20273a] border border-[#2e354b] text-xs font-medium text-gray-200 hover:text-white transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                {copiedField === 'secret' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400 font-semibold">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-gray-400" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Action Row: Solana CLI Export & Details */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#1b2030]">
            <div className="flex items-center gap-2">
              <button
                onClick={handleDownloadJson}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#171c2b] hover:bg-[#20273c] border border-[#2e3752] text-white text-xs font-semibold transition-all hover:border-[#9945FF]/50 cursor-pointer shadow-sm"
              >
                <Download className="w-3.5 h-3.5 text-[#00C2FF]" />
                Download <code className="text-[#14F195] font-mono">keypair.json</code> (solana-keygen)
              </button>
            </div>

            <p className="text-[11px] text-gray-400 font-mono">
              Generated in memory • 64-byte Ed25519 keypair
            </p>
          </div>
        </div>
      )}

      {/* Verification / Keypair Inspector Tool */}
      <div className="bg-[#11141e] border border-[#1e2436] rounded-2xl p-6 shadow-xl">
        <div className="flex items-center gap-2 mb-3">
          <FileCheck className="w-4 h-4 text-[#00C2FF]" />
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">
            Keypair Derivation Verifier
          </h3>
        </div>
        <p className="text-xs text-gray-400 mb-4">
          Test and verify any Base58 secret key or 64-byte JSON array to derive and confirm its public address in pure client-side math.
        </p>

        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              placeholder="Paste Base58 secret key or [12,34,...] JSON array here"
              value={verifyInput}
              onChange={(e) => setVerifyInput(e.target.value)}
              className="flex-1 bg-[#090b10] border border-[#1e2436] focus:border-[#00C2FF] rounded-xl px-4 py-2.5 text-xs font-mono text-gray-200 placeholder-gray-500 outline-none transition-colors"
            />
            <button
              onClick={handleVerify}
              className="px-4 py-2.5 rounded-xl bg-[#1b2234] hover:bg-[#252f48] border border-[#2e3a5a] text-white font-medium text-xs transition-colors cursor-pointer shrink-0"
            >
              Verify Keypair
            </button>
          </div>

          {verifyResult && (
            <div
              className={`p-3.5 rounded-xl border text-xs font-mono ${
                verifyResult.success
                  ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300'
                  : 'bg-red-950/20 border-red-500/30 text-red-300'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold">
                {verifyResult.success ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                )}
                <span>{verifyResult.message}</span>
              </div>
              {verifyResult.derivedPubkey && (
                <div className="mt-2 text-gray-300 break-all select-all">
                  Derived Public Key:{' '}
                  <span className="text-[#14F195] font-bold">
                    {verifyResult.derivedPubkey}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
