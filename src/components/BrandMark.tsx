import React from 'react';

interface BrandMarkProps {
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ className = 'h-[22px] w-auto' }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 662 156"
      fill="none"
      className={className}
      aria-label="Anvil"
    >
      <defs>
        <linearGradient
          id="anvilWordmarkSolana"
          x1="22"
          y1="88"
          x2="90"
          y2="68"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#14F195" />
          <stop offset="50%" stopColor="#1BC8D8" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>

      {/* A: Top cap */}
      <path d="M56 0 H102 L118 40 H40 L56 0 Z" fill="currentColor" />
      {/* A: Middle Solana gradient bar */}
      <path d="M33 58 H88 L72 98 H17 L33 58 Z" fill="url(#anvilWordmarkSolana)" />
      {/* A: Bottom-left bar */}
      <path d="M16 116 H95 L79 156 H0 L16 116 Z" fill="currentColor" />
      {/* A: Right diagonal leg */}
      <path d="M88 58 H125 L164 156 H124 L88 58 Z" fill="currentColor" />

      {/* N */}
      <path d="M180 0 H217 L276 92 V0 H312 V156 H275 L216 64 V156 H180 V0 Z" fill="currentColor" />
      {/* V */}
      <path d="M326 0 H367 L401 106 L435 0 H476 L422 156 H380 L326 0 Z" fill="currentColor" />
      {/* I */}
      <path d="M492 0 H530 V156 H492 V0 Z" fill="currentColor" />
      {/* L */}
      <path d="M554 0 H592 V120 H662 V156 H554 V0 Z" fill="currentColor" />
    </svg>
  );
};
