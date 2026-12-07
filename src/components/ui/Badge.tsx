import React from 'react';
import { cn } from '@/lib/utils';
import { useUISurface } from '@/context/SurfaceContext';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'brand' | 'success' | 'warning' | 'danger' | 'milestone' | 'outline';
  size?: 'sm' | 'md';
}

export function Badge({
  className,
  variant = 'default',
  size = 'md',
  children,
  ...props
}: BadgeProps) {
  const isStudio = useUISurface() === 'studio';
  const baseStyles =
    'inline-flex items-center font-medium rounded-full select-none transition-colors';

  const studioVariants = {
    default: 'bg-white/[0.07] text-slate-200 border border-white/[0.12]',
    brand: 'bg-sky-500/12 text-sky-300 border border-sky-400/25',
    success: 'bg-emerald-500/12 text-emerald-300 border border-emerald-400/25',
    warning: 'bg-amber-500/12 text-amber-300 border border-amber-400/25',
    danger: 'bg-rose-500/12 text-rose-300 border border-rose-400/25',
    milestone: 'bg-indigo-500/15 text-indigo-200 border border-indigo-400/30 font-semibold',
    outline: 'bg-transparent text-slate-300 border border-white/20',
  };

  const lightVariants = {
    default: 'bg-slate-100 text-slate-700 border border-slate-200/60',
    brand: 'bg-brand-50 text-brand-700 border border-brand-200/80',
    success: 'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
    warning: 'bg-amber-50 text-amber-800 border border-amber-200/80',
    danger: 'bg-rose-50 text-rose-700 border border-rose-200/80',
    milestone:
      'bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-brand-500/10 text-indigo-800 border border-indigo-200 font-semibold',
    outline: 'bg-transparent text-slate-700 border border-slate-300',
  };

  const variants = isStudio ? studioVariants : lightVariants;

  const sizes = {
    sm: 'text-[11px] px-2.5 py-0.5 gap-1',
    md: 'text-xs px-3 py-1 gap-1.5',
  };

  return (
    <span className={cn(baseStyles, variants[variant], sizes[size], className)} {...props}>
      {children}
    </span>
  );
}
