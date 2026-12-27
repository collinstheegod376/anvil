import React from 'react';

interface BrandMarkProps {
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ className = 'w-7 h-7' }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect x="16" y="16" width="480" height="480" rx="108" fill="#2A2723" />
      <rect
        x="28"
        y="28"
        width="456"
        height="456"
        rx="96"
        stroke="#FDFCF9"
        strokeOpacity="0.16"
        strokeWidth="6"
      />
      {/* Forge sparks (Cyan) */}
      <path
        d="M264 82 Q274 124 316 134 Q274 144 264 186 Q254 144 212 134 Q254 124 264 82 Z"
        fill="#A8DDE3"
      />
      <path
        d="M342 98 Q346 110 358 114 Q346 118 342 130 Q338 118 326 114 Q338 110 342 98 Z"
        fill="#A8DDE3"
      />
      {/* Anvil horn & striking body (Butter Yellow) */}
      <path
        d="M98 212 H388 Q404 212 404 228 V258 Q404 274 388 274 H356 Q340 274 338 290 L334 316 Q332 328 320 328 H204 Q192 328 190 316 L186 294 C182 268 156 266 112 254 C90 248 84 238 84 226 C84 217 90 212 98 212 Z"
        fill="#F6DC84"
      />
      {/* Anvil footed base slab (Mint) */}
      <path
        d="M176 342 H348 Q360 342 366 356 L380 388 Q384 404 368 404 H306 Q296 404 292 396 C284 384 240 384 232 396 Q228 404 218 404 H156 Q140 404 144 388 L158 356 Q164 342 176 342 Z"
        fill="#AEE3C6"
      />
    </svg>
  );
};
