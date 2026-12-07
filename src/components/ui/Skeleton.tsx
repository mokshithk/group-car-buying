import React from 'react';
import { cn } from '@/lib/utils';
import { useUISurface } from '@/context/SurfaceContext';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'text' | 'circular' | 'rectangular';
}

export function Skeleton({
  className,
  variant = 'rectangular',
  ...props
}: SkeletonProps) {
  const isStudio = useUISurface() === 'studio';
  return (
    <div
      className={cn(
        'animate-pulse',
        isStudio ? 'bg-white/[0.08]' : 'bg-slate-200/80',
        variant === 'text' && 'h-4 w-full rounded',
        variant === 'circular' && 'rounded-full',
        variant === 'rectangular' && 'rounded-xl',
        className
      )}
      {...props}
    />
  );
}

export function CardSkeleton() {
  const isStudio = useUISurface() === 'studio';
  return (
    <div
      className={cn(
        'rounded-2xl border p-6 space-y-4',
        isStudio
          ? 'border-white/[0.08] bg-[#0b1018]/90'
          : 'border-slate-200 bg-white shadow-card'
      )}
    >
      <Skeleton className="h-44 w-full rounded-xl" />
      <Skeleton variant="text" className="w-3/4 h-6" />
      <Skeleton variant="text" className="w-1/2 h-4" />
      <div
        className={cn(
          'pt-4 border-t flex items-center justify-between',
          isStudio ? 'border-white/[0.08]' : 'border-slate-100'
        )}
      >
        <Skeleton className="h-8 w-24 rounded-lg" />
        <Skeleton className="h-8 w-28 rounded-lg" />
      </div>
    </div>
  );
}
