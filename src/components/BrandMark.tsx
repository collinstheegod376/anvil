import React from 'react';

interface BrandMarkProps {
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ className = 'w-8 h-6' }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="44 136 424 256"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="anvilSolanaBar"
          x1="132"
          y1="261"
          x2="366"
          y2="261"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#14F195" />
          <stop offset="55%" stopColor="#0CE3C8" />
          <stop offset="100%" stopColor="#00D1FF" />
        </linearGradient>
      </defs>
      <path d="M56 164 H158 L126 206 H94 L56 164 Z" fill="#181715" />
      <path d="M182 146 H456 V186 L372 212 H144 L182 146 Z" fill="#181715" />
      <path d="M132 230 H322 L366 292 H176 L132 230 Z" fill="url(#anvilSolanaBar)" />
      <path
        d="M174 312 H332 L362 346 H382 V380 H298 L284 364 H222 L208 380 H124 V346 H144 L174 312 Z"
        fill="#181715"
      />
    </svg>
  );
};
