import React from 'react';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'danger' | 'secondary' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

const variantStyles: Record<string, React.CSSProperties> = {
  primary: { background: 'linear-gradient(135deg, #3b82f6, #2563eb)', color: '#fff', border: '1px solid rgba(59,130,246,0.4)', boxShadow: '0 4px 20px rgba(59,130,246,0.25)' },
  danger: { background: 'linear-gradient(135deg, #ef4444, #dc2626)', color: '#fff', border: '1px solid rgba(239,68,68,0.4)', boxShadow: '0 4px 20px rgba(239,68,68,0.3)' },
  secondary: { background: 'rgba(255,255,255,0.08)', color: '#e2e8f0', border: '1px solid rgba(255,255,255,0.12)' },
  ghost: { background: 'transparent', color: '#94a3b8', border: '1px solid transparent' },
  outline: { background: 'transparent', color: '#e2e8f0', border: '1px solid rgba(255,255,255,0.2)' },
};

const sizeStyles: Record<string, React.CSSProperties> = {
  sm: { padding: '0.375rem 0.875rem', fontSize: '0.8rem', borderRadius: '8px', gap: '0.375rem' },
  md: { padding: '0.625rem 1.25rem', fontSize: '0.875rem', borderRadius: '10px', gap: '0.5rem' },
  lg: { padding: '0.875rem 1.75rem', fontSize: '1rem', borderRadius: '12px', gap: '0.625rem' },
  xl: { padding: '1.125rem 2.25rem', fontSize: '1.125rem', borderRadius: '14px', gap: '0.75rem' },
};

export function Button({ variant = 'primary', size = 'md', isLoading, leftIcon, rightIcon, fullWidth, children, disabled, style, ...props }: ButtonProps) {
  const baseStyles: React.CSSProperties = {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    fontWeight: 600, cursor: disabled || isLoading ? 'not-allowed' : 'pointer',
    fontFamily: 'Inter, sans-serif', transition: 'all 0.2s ease',
    position: 'relative', overflow: 'hidden', whiteSpace: 'nowrap',
    opacity: disabled ? 0.5 : 1,
    width: fullWidth ? '100%' : undefined,
    ...variantStyles[variant],
    ...sizeStyles[size],
    ...style,
  };

  return (
    <motion.button
      whileHover={!disabled && !isLoading ? { scale: 1.02, y: -1 } : {}}
      whileTap={!disabled && !isLoading ? { scale: 0.97 } : {}}
      style={baseStyles}
      disabled={disabled || isLoading}
      {...(props as any)}
    >
      {isLoading ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : leftIcon}
      {children}
      {!isLoading && rightIcon}
    </motion.button>
  );
}

// Specialized Emergency Button with pulsing ring
export function EmergencyButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {/* Pulsing rings */}
      {!disabled && (
        <>
          <div style={{ position: 'absolute', width: 160, height: 160, borderRadius: '50%', background: 'rgba(239,68,68,0.15)', animation: 'pulse-ring 2s ease-out infinite' }} />
          <div style={{ position: 'absolute', width: 160, height: 160, borderRadius: '50%', background: 'rgba(239,68,68,0.1)', animation: 'pulse-ring 2s ease-out 0.6s infinite' }} />
          <div style={{ position: 'absolute', width: 160, height: 160, borderRadius: '50%', background: 'rgba(239,68,68,0.05)', animation: 'pulse-ring 2s ease-out 1.2s infinite' }} />
        </>
      )}
      <motion.button
        onClick={onClick}
        disabled={disabled}
        whileHover={!disabled ? { scale: 1.05 } : {}}
        whileTap={!disabled ? { scale: 0.95 } : {}}
        style={{
          width: 140, height: 140, borderRadius: '50%',
          background: disabled ? 'rgba(100,100,100,0.3)' : 'linear-gradient(135deg, #ef4444 0%, #dc2626 50%, #b91c1c 100%)',
          border: `3px solid ${disabled ? 'rgba(100,100,100,0.2)' : 'rgba(239,68,68,0.5)'}`,
          color: '#fff', cursor: disabled ? 'not-allowed' : 'pointer',
          boxShadow: disabled ? 'none' : '0 0 40px rgba(239,68,68,0.4), 0 0 80px rgba(239,68,68,0.2)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '6px',
          fontFamily: 'Outfit, sans-serif', fontWeight: 800, fontSize: '1rem',
          letterSpacing: '-0.02em', lineHeight: 1.2,
          animation: disabled ? 'none' : 'siren-glow 2s ease-in-out infinite',
          position: 'relative', zIndex: 1,
        }}
      >
        🚨
        <span>START</span>
        <span style={{ fontSize: '0.7rem', fontWeight: 600, opacity: 0.9 }}>EMERGENCY</span>
      </motion.button>
    </div>
  );
}
