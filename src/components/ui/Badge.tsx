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
  const baseStyles = cn(
    'inline-flex items-center font-medium select-none transition-colors',
    isStudio ? 'rounded-none tracking-[0.03em] uppercase' : 'rounded-full'
  );

  const studioVariants = {
    default: 'bg-[#F2F1F1] text-[#53565A] border border-[#D9D9D6]',
    brand: 'bg-[#101820] text-white border border-[#101820]',
    success: 'bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]',
    warning: 'bg-[#FFF7ED] text-[#9A3412] border border-[#FDBA74]',
    danger: 'bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]',
    milestone: 'bg-[#FFF4EB] text-[#C2410C] border border-[#F06E00] font-semibold',
    outline: 'bg-transparent text-[#53565A] border border-[#D9D9D6]',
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
