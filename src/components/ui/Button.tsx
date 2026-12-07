import React, { forwardRef } from 'react';
import { cn } from '@/lib/utils';
import { useUISurface } from '@/context/SurfaceContext';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      children,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      disabled,
      leftIcon,
      rightIcon,
      ...props
    },
    ref
  ) => {
    const surface = useUISurface();
    const isStudio = surface === 'studio';

    const baseStyles = cn(
      'inline-flex items-center justify-center font-medium transition-all duration-150 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-45',
      isStudio
        ? 'rounded-none tracking-[-0.01em] focus-visible:ring-offset-white'
        : 'rounded-xl active:scale-[0.98]'
    );

    const studioVariants = {
      primary:
        'bg-[#101820] text-white border border-[#101820] hover:bg-[#1f2933] active:bg-black focus-visible:ring-[#101820]',
      secondary:
        'bg-white text-[#101820] border border-[#101820]/30 hover:border-[#101820] hover:bg-[#F2F1F1] active:bg-[#ECECE7] focus-visible:ring-[#101820]',
      outline:
        'border border-[#D9D9D6] bg-transparent text-[#101820] hover:border-[#101820] hover:bg-[#F2F1F1] active:bg-[#ECECE7] focus-visible:ring-[#101820]',
      ghost:
        'text-[#53565A] hover:bg-[#F2F1F1] hover:text-[#101820] active:bg-[#ECECE7] focus-visible:ring-[#101820]',
      danger:
        'bg-[#B91C1C] text-white border border-[#B91C1C] hover:bg-[#991B1B] active:bg-[#7F1D1D] focus-visible:ring-[#B91C1C]',
      success:
        'bg-[#101820] text-white border border-[#101820] hover:bg-[#1f2933] active:bg-black focus-visible:ring-[#101820]',
    };

    const lightVariants = {
      primary:
        'bg-brand-600 text-white shadow-sm hover:bg-brand-700 active:bg-brand-800 focus-visible:ring-brand-500 border border-brand-500/30',
      secondary:
        'bg-white text-slate-800 border border-slate-200 shadow-sm hover:bg-slate-50 hover:text-slate-900 active:bg-slate-100 focus-visible:ring-slate-400',
      outline:
        'border border-brand-600 text-brand-600 hover:bg-brand-50 active:bg-brand-100 focus-visible:ring-brand-500',
      ghost:
        'text-slate-600 hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200 focus-visible:ring-slate-400',
      danger:
        'bg-rose-600 text-white shadow-sm hover:bg-rose-700 active:bg-rose-800 focus-visible:ring-rose-500 border border-rose-500/30',
      success:
        'bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 active:bg-emerald-800 focus-visible:ring-emerald-500 border border-emerald-500/30',
    };

    const variants = isStudio ? studioVariants : lightVariants;

    const sizes = {
      sm: 'text-xs px-3 py-1.5 gap-1.5 min-h-[34px]',
      md: 'text-sm px-4 py-2 gap-2 min-h-[40px]',
      lg: 'text-base px-5 py-2.5 gap-2.5 min-h-[46px]',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
        ) : (
          leftIcon && <span className="shrink-0">{leftIcon}</span>
        )}
        <span>{children}</span>
        {!isLoading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </button>
    );
  }
);

Button.displayName = 'Button';
