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
      'inline-flex items-center justify-center font-medium transition-all duration-150 select-none rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45',
      isStudio && 'focus-visible:ring-offset-[#05070b]'
    );

    const studioVariants = {
      primary:
        'bg-white text-slate-950 font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.45),0_6px_20px_rgba(255,255,255,0.08)] hover:bg-slate-200 active:bg-slate-300 focus-visible:ring-white/60 border border-white/80',
      secondary:
        'bg-white/[0.06] text-slate-100 border border-white/[0.14] backdrop-blur-md hover:bg-white/[0.12] hover:border-white/25 hover:text-white active:bg-white/[0.16] focus-visible:ring-white/40',
      outline:
        'border border-white/20 bg-transparent text-slate-100 hover:bg-white/[0.08] hover:border-white/35 hover:text-white active:bg-white/[0.12] focus-visible:ring-white/40',
      ghost:
        'text-slate-300 hover:bg-white/[0.08] hover:text-white active:bg-white/[0.12] focus-visible:ring-white/30',
      danger:
        'bg-rose-500/15 text-rose-200 border border-rose-400/35 hover:bg-rose-500/25 hover:text-white active:bg-rose-500/30 focus-visible:ring-rose-400',
      success:
        'bg-emerald-500/15 text-emerald-200 border border-emerald-400/35 hover:bg-emerald-500/25 hover:text-white active:bg-emerald-500/30 focus-visible:ring-emerald-400',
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
