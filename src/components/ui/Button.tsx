import React from 'react';
import { cn } from '../../utils';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline' | 'gold';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:   'text-white shadow-lg border border-red-900/40',
  secondary: 'bg-[#1a0a0a] hover:bg-[#220e0e] text-gray-100 border border-[#3a1a1a]',
  ghost:     'hover:bg-[#1a0808]/60 text-gray-300 hover:text-white',
  danger:    'bg-red-700 hover:bg-red-600 text-white shadow-lg shadow-red-700/20 border border-red-600/30',
  outline:   'border text-[#D4A017] hover:bg-[#D4A017]/10 border-[#D4A017]/50',
  gold:      'text-[#0a0404] font-bold shadow-lg border border-[#c9920a]/40',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs gap-1.5',
  md: 'px-4 py-2 text-sm gap-2',
  lg: 'px-6 py-3 text-base gap-2.5',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  rightIcon,
  children,
  className,
  disabled,
  style,
  ...props
}: ButtonProps) {

  const getInlineStyle = (): React.CSSProperties => {
    if (variant === 'primary') {
      return { background: 'linear-gradient(135deg, #8b0000, #C0392B)', ...style };
    }
    if (variant === 'gold') {
      return { background: 'linear-gradient(135deg, #D4A017, #f0c040)', ...style };
    }
    return style || {};
  };

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C0392B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0404]',
        'disabled:opacity-50 disabled:cursor-not-allowed active:scale-95',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      disabled={disabled || loading}
      style={getInlineStyle()}
      {...props}
    >
      {loading ? (
        <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      ) : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  );
}
