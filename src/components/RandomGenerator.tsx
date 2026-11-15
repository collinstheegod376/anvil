import React, { useState } from 'react';
import { generateRandomKeypair, keypairFromJson, keypairFromBase58Secret } from '../core/ed25519';
import type { GeneratedKeypair } from '../core/types';

export const RandomGenerator: React.FC = () => {
  const [keypair, setKeypair] = useState<GeneratedKeypair | null>(null);
  const [showSecret, setShowSecret] = useState(false);
  const [activeSecretFormat, setActiveSecretFormat] = useState<'base58' | 'json'>('base58');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const [verifyInput, setVerifyInput] = useState('');
  const [verifyResult, setVerifyResult] = useState<{
    success: boolean;
    message: string;
    derivedPubkey?: string;
  } | null>(null);

  const handleGenerateNew = () => {
    setIsGenerating(true);
    try {
      const newKey = generateRandomKeypair();
      setKeypair(newKey);
      setShowSecret(false);
    } catch (err) {
      console.error('Failed to generate keypair:', err);
    } finally {
      setTimeout(() => setIsGenerating(false), 150);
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
        message: 'VALID SOLANA ED25519 KEYPAIR',
        derivedPubkey: derived.publicKey,
      });
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      setVerifyResult({
        success: false,
        message: `INVALID KEY FORMAT: ${errorMsg}`,
      });
    }
  };

  return (
    <div className="space-y-8">
      {/* Header Card */}
      <div className="bg-white border border-black p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-1">
          <p className="text-[12px] font-bold uppercase tracking-[1.2px] text-[#555555]">
            INSTANT GENERATION
          </p>
          <h3 className="text-[24px] font-bold leading-[1.33] tracking-[-0.24px] text-black">
            Random Solana keypair
          </h3>
          <p className="text-sm text-[#222222]">
            Generate an Ed25519 keypair using WebCrypto CSPRNG in local browser memory.
          </p>
        </div>

        <button
          onClick={handleGenerateNew}
          disabled={isGenerating}
          className="h-12 px-5 bg-black text-white border border-black hover:bg-white hover:text-black text-[12px] font-bold uppercase tracking-[1.2px] transition-colors cursor-pointer shrink-0 disabled:opacity-30"
        >
          {isGenerating ? 'GENERATING...' : 'GENERATE KEYPAIR'}
        </button>
      </div>

      {/* Main Keypair Card */}
      {keypair && (
        <div className="bg-white border border-black p-5 space-y-6">
          {/* Public Key */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <label className="text-[12px] font-bold uppercase tracking-[1.2px] text-black">
                PUBLIC ADDRESS
              </label>
              <div className="flex items-center gap-4 font-mono text-[12px]">
                <a
                  href={`https://solscan.io/account/${keypair.publicKey}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-black underline hover:opacity-70"
                >
                  SOLSCAN
                </a>
                <a
                  href={`https://solana.fm/address/${keypair.publicKey}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-black underline hover:opacity-70"
                >
                  SOLANA.FM
                </a>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1 bg-[#F7F7F7] border border-[#E5E7EB] p-4 font-mono text-[14px] text-black break-all select-all">
                {keypair.publicKey}
              </div>
              <button
                onClick={() => handleCopy(keypair.publicKey, 'pubkey')}
                className="h-10 sm:h-auto px-4 border border-black bg-white text-black hover:bg-black hover:text-white text-[12px] font-bold uppercase tracking-[1.2px] transition-colors cursor-pointer shrink-0"
              >
                {copiedField === 'pubkey' ? 'COPIED' : 'COPY'}
              </button>
            </div>
          </div>

          {/* Secret Key Section */}
          <div className="pt-6 border-t border-[#E5E7EB] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <label className="text-[12px] font-bold uppercase tracking-[1.2px] text-black">
                SECRET KEY — STORE OFFLINE AND NEVER SHARE
              </label>

              <div className="flex items-center gap-2">
                <div className="flex border border-black">
                  <button
                    onClick={() => setActiveSecretFormat('base58')}
                    className={`h-8 px-3 text-[12px] font-bold uppercase tracking-[1.2px] transition-colors cursor-pointer ${
                      activeSecretFormat === 'base58'
                        ? 'bg-black text-white'
                        : 'bg-white text-black hover:bg-[#F7F7F7]'
                    }`}
                  >
                    BASE58
                  </button>
                  <button
                    onClick={() => setActiveSecretFormat('json')}
                    className={`h-8 px-3 border-l border-black text-[12px] font-bold uppercase tracking-[1.2px] transition-colors cursor-pointer ${
                      activeSecretFormat === 'json'
                        ? 'bg-black text-white'
                        : 'bg-white text-black hover:bg-[#F7F7F7]'
                    }`}
                  >
                    JSON ARRAY
                  </button>
                </div>

                <button
                  onClick={() => setShowSecret(!showSecret)}
                  className="h-8 px-3 border border-black bg-white text-black hover:bg-black hover:text-white text-[12px] font-bold uppercase tracking-[1.2px] transition-colors cursor-pointer"
                >
                  {showSecret ? 'HIDE' : 'REVEAL'}
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div
                className={`flex-1 bg-[#F7F7F7] border border-[#E5E7EB] p-4 font-mono text-[14px] text-[#222222] break-all ${
                  showSecret ? 'select-all' : 'select-none text-[#555555]'
                }`}
              >
                {showSecret
                  ? activeSecretFormat === 'base58'
                    ? keypair.secretKeyBase58
                    : keypair.secretKeyJson
                  : '••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••'}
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
                className="h-10 sm:h-auto px-4 border border-black bg-white text-black hover:bg-black hover:text-white text-[12px] font-bold uppercase tracking-[1.2px] transition-colors cursor-pointer shrink-0"
              >
                {copiedField === 'secret' ? 'COPIED' : 'COPY'}
              </button>
            </div>
          </div>

          {/* Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#E5E7EB]">
            <button
              onClick={handleDownloadJson}
              className="h-10 px-4 bg-black text-white border border-black hover:bg-white hover:text-black text-[12px] font-bold uppercase tracking-[1.2px] transition-colors cursor-pointer"
            >
              DOWNLOAD KEYPAIR.JSON
            </button>

            <p className="font-mono text-[12px] text-[#555555]">
              64-BYTE ED25519 · SOLANA-KEYGEN COMPATIBLE
            </p>
          </div>
        </div>
      )}

      {/* Keypair Derivation Verifier */}
      <div className="bg-white border border-black p-5 space-y-4">
        <div className="space-y-1">
          <p className="text-[12px] font-bold uppercase tracking-[1.2px] text-[#555555]">
            LOCAL VERIFICATION
          </p>
          <h3 className="text-[18px] font-bold text-black">
            Keypair derivation verifier
          </h3>
          <p className="text-sm text-[#222222]">
            Paste a Base58 secret key or 64-byte JSON array to derive and confirm its public address locally.
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              placeholder="Base58 secret key or [12, 34, ...]"
              value={verifyInput}
              onChange={(e) => setVerifyInput(e.target.value)}
              className="flex-1 h-12 bg-white border border-[#E5E7EB] focus:border-black px-4 text-[14px] font-mono text-[#222222] placeholder-[#555555]/40 outline-none"
            />
            <button
              onClick={handleVerify}
              className="h-12 px-5 bg-black text-white border border-black hover:bg-white hover:text-black text-[12px] font-bold uppercase tracking-[1.2px] transition-colors cursor-pointer shrink-0"
            >
              VERIFY KEYPAIR
            </button>
          </div>

          {verifyResult && (
            <div
              className={`p-4 border font-mono text-[12px] space-y-1 ${
                verifyResult.success
                  ? 'bg-[#F7F7F7] border-black text-black'
                  : 'bg-black border-black text-white'
              }`}
            >
              <div className="font-bold uppercase tracking-[1.2px]">
                {verifyResult.message}
              </div>
              {verifyResult.derivedPubkey && (
                <div className="break-all select-all text-[#222222]">
                  PUBLIC ADDRESS: <span className="font-bold text-black">{verifyResult.derivedPubkey}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
