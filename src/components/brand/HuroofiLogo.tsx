import React from 'react';

interface HuroofiLogoProps {
  size?: number;
  showText?: boolean;
  textColor?: string;
  className?: string;
}

export function HuroofiLogo({ size = 48, showText = false, className = '' }: HuroofiLogoProps) {
  return (
    <div className={`flex items-center gap-2 ${className}`} style={{ flexDirection: 'row' }}>
      <img
        src="/huroofi-logo.svg"
        alt="Huroofi"
        width={size}
        height={size}
        style={{ display: 'block', flexShrink: 0 }}
      />
      {showText && (
        <div>
          <p style={{
            fontFamily: '"Noto Naskh Arabic", serif',
            fontSize: size * 0.4 + 'px',
            fontWeight: 700,
            color: '#F0FDF4',
            lineHeight: 1.1,
            letterSpacing: '0.02em',
          }}>
            حروفي
          </p>
          <p style={{
            fontFamily: '"Inter", sans-serif',
            fontSize: size * 0.22 + 'px',
            color: '#10B981',
            letterSpacing: '0.12em',
            fontWeight: 500,
            textTransform: 'uppercase',
          }}>
            Huroofi
          </p>
        </div>
      )}
    </div>
  );
}