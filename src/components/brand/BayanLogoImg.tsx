import React from 'react';

interface BayanLogoImgProps {
  /** Size in pixels (width) */
  size?: number;
  className?: string;
  /** For backwards compatibility */
  variant?: 'emblem' | 'full' | 'dark';
}

/**
 * BayanLogoImg renders ONLY the official golden emblem (crescent + open book + calligraphy swirl)
 * with 100% transparent background — no text, no borders, no boxes.
 */
export function BayanLogoImg({ size = 56, className = '' }: BayanLogoImgProps) {
  return (
    <img
      src="/bayan-emblem.png"
      alt="百言教育"
      draggable={false}
      className={className}
      style={{
        width: size,
        height: 'auto',
        maxHeight: size * 1.1,
        objectFit: 'contain',
        display: 'inline-block',
        filter: 'drop-shadow(0 2px 10px rgba(216,182,108,0.25))',
      }}
    />
  );
}
