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
              HOW IT WORKS
            </p>
            <h3 className="text-[24px] font-bold text-black">
              Privacy and safety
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
              1. CREATED ONLY ON YOUR DEVICE
            </h4>
            <p className="leading-relaxed">
              Every wallet address and private key is created directly inside your browser using your device's built-in random number generator. Nothing is ever sent over the internet.
            </p>
            <div className="bg-[#F7F7F7] p-4 border border-[#E5E7EB] font-mono text-[12px] space-y-1">
              <p className="font-bold text-black uppercase tracking-[1.2px]">TEST IT OFFLINE</p>
              <ul className="list-disc list-inside space-y-1 text-[#222222]">
                <li>Load this page, then turn off your Wi-Fi or mobile data.</li>
                <li>Create a wallet or run a custom address search while offline.</li>
                <li>Everything keeps working normally with zero internet connection.</li>
              </ul>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-[12px] font-bold uppercase tracking-[1.2px] text-black">
              2. EASY TO IMPORT INTO ANY WALLET
            </h4>
            <p className="leading-relaxed">
              You can copy your private key text into wallets like Phantom or Solflare, or download the backup file to use with Solana desktop tools.
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="text-[12px] font-bold uppercase tracking-[1.2px] text-black">
              3. WHY SOME LETTERS ARE NOT ALLOWED
            </h4>
            <p className="leading-relaxed">
              Solana wallet addresses leave out the characters{' '}
              <code className="font-mono bg-[#F7F7F7] border border-[#E5E7EB] px-1">0</code> (zero),{' '}
              <code className="font-mono bg-[#F7F7F7] border border-[#E5E7EB] px-1">O</code> (capital O),{' '}
              <code className="font-mono bg-[#F7F7F7] border border-[#E5E7EB] px-1">I</code> (capital I), and{' '}
              <code className="font-mono bg-[#F7F7F7] border border-[#E5E7EB] px-1">l</code> (lowercase L) so people do not mix them up.
            </p>
          </div>

          <div className="border border-black bg-[#F7F7F7] p-4 space-y-2">
            <p className="text-[12px] font-bold uppercase tracking-[1.2px] text-black">
              SAFETY TIPS
            </p>
            <ul className="list-disc list-inside space-y-1 font-mono text-[12px] text-[#222222]">
              <li>Never share your private key or backup file with anyone.</li>
              <li>Do not upload screenshots or private keys to cloud drives.</li>
              <li>Save your wallet details before closing or refreshing this page.</li>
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
