import React from 'react';

interface SecurityModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SecurityModal: React.FC<SecurityModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-black/70">
      <div className="bg-white border border-black max-w-3xl w-full max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-black bg-white">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-[1.2px] text-[#555555]">
              CRYPTOGRAPHIC AUDIT
            </p>
            <h3 className="text-[24px] font-bold text-black">
              Security architecture
            </h3>
          </div>
          <button
            onClick={onClose}
            className="h-10 px-4 border border-black bg-white text-black hover:bg-black hover:text-white text-[12px] font-bold uppercase tracking-[1.2px] transition-colors cursor-pointer"
          >
            CLOSE
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-6 text-sm text-[#222222]">
          <div className="space-y-2">
            <h4 className="text-[12px] font-bold uppercase tracking-[1.2px] text-black">
              1. AIR-GAP VERIFICATION
            </h4>
            <p className="leading-relaxed">
              Every keypair is generated inside your browser tab using the WebCrypto CSPRNG{' '}
              <code className="font-mono bg-[#F7F7F7] border border-[#E5E7EB] px-1.5 py-0.5 text-[12px]">
                crypto.getRandomValues
              </code>
              .
            </p>
            <div className="bg-[#F7F7F7] p-4 border border-[#E5E7EB] font-mono text-[12px] space-y-1">
              <p className="font-bold text-black uppercase tracking-[1.2px]">VERIFY LOCALLY</p>
              <ul className="list-disc list-inside space-y-1 text-[#222222]">
                <li>Load this page, then disconnect Wi-Fi or Ethernet.</li>
                <li>Generate keys or run vanity search offline.</li>
                <li>Open DevTools (F12 → Network) to verify 0 outbound requests.</li>
              </ul>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-[12px] font-bold uppercase tracking-[1.2px] text-black">
              2. ED25519 & SOLANA CLI COMPATIBILITY
            </h4>
            <p className="leading-relaxed">
              Exported <code className="font-mono text-[12px]">solana-keygen</code> files are 64-byte JSON arrays: 32 bytes for the secret seed followed by 32 bytes for the public key.
            </p>
            <pre className="bg-black text-white p-4 font-mono text-[12px] overflow-x-auto leading-relaxed">
{`# 1. Save the downloaded JSON file
# 2. Set it as your active CLI keypair:
solana config set --keypair ~/solana-keypair-SOL123.json

# 3. Verify public address match:
solana address`}
            </pre>
          </div>

          <div className="space-y-2">
            <h4 className="text-[12px] font-bold uppercase tracking-[1.2px] text-black">
              3. BASE58 ALPHABET
            </h4>
            <p className="leading-relaxed">
              Solana addresses use Base58 encoding, excluding lookalike characters{' '}
              <code className="font-mono bg-[#F7F7F7] border border-[#E5E7EB] px-1">0</code>,{' '}
              <code className="font-mono bg-[#F7F7F7] border border-[#E5E7EB] px-1">O</code>,{' '}
              <code className="font-mono bg-[#F7F7F7] border border-[#E5E7EB] px-1">I</code>, and{' '}
              <code className="font-mono bg-[#F7F7F7] border border-[#E5E7EB] px-1">l</code>.
            </p>
          </div>

          <div className="border border-black bg-[#F7F7F7] p-4 space-y-2">
            <p className="text-[12px] font-bold uppercase tracking-[1.2px] text-black">
              OPERATIONAL SECURITY
            </p>
            <ul className="list-disc list-inside space-y-1 font-mono text-[12px] text-[#222222]">
              <li>Never upload or screenshot private keys to cloud storage.</li>
              <li>Clear your clipboard after importing a key into a wallet.</li>
              <li>Use hardware wallets for long-term or high-value custody.</li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-black flex justify-end bg-white">
          <button
            onClick={onClose}
            className="h-10 px-5 bg-black text-white border border-black hover:bg-white hover:text-black text-[12px] font-bold uppercase tracking-[1.2px] transition-colors cursor-pointer"
          >
            DONE
          </button>
        </div>
      </div>
    </div>
  );
};
