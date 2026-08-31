import React from 'react';

interface ActionButtonProps {
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md';
  children: React.ReactNode;
  style?: React.CSSProperties;
  disabled?: boolean;
}

const ActionButton: React.FC<ActionButtonProps> = ({
  onClick,
  variant = 'primary',
  size = 'sm',
  children,
  style,
  disabled,
}) => {
  const baseStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    padding: size === 'sm' ? '6px 14px' : '10px 20px',
    fontSize: size === 'sm' ? '12px' : '14px',
    fontWeight: 500,
    border: '1px solid transparent',
    borderRadius: 'var(--radius-sm)',
    cursor: disabled ? 'not-allowed' : 'pointer',
    transition: 'all var(--transition-fast)',
    opacity: disabled ? 0.5 : 1,
    whiteSpace: 'nowrap',
  };

  const variants: Record<string, React.CSSProperties> = {
    primary: {
      background: 'var(--color-primary)',
      color: 'var(--color-on-primary)',
      borderColor: 'var(--color-primary)',
    },
    secondary: {
      background: 'transparent',
      color: 'var(--color-secondary)',
      borderColor: 'var(--color-border)',
    },
    danger: {
      background: 'var(--color-destructive)',
      color: '#FFFFFF',
      borderColor: 'var(--color-destructive)',
    },
    ghost: {
      background: 'transparent',
      color: 'var(--color-accent)',
      borderColor: 'transparent',
    },
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{ ...baseStyle, ...variants[variant], ...style }}
      onMouseEnter={(e) => {
        if (variant === 'secondary') e.currentTarget.style.background = 'var(--color-muted)';
        if (variant === 'ghost') e.currentTarget.style.background = 'rgba(3,105,161,0.05)';
      }}
      onMouseLeave={(e) => {
        if (variant === 'secondary') e.currentTarget.style.background = 'transparent';
        if (variant === 'ghost') e.currentTarget.style.background = 'transparent';
      }}
    >
      {children}
    </button>
  );
};

export default ActionButton;
