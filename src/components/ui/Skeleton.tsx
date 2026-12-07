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
        isStudio ? 'bg-[#ECECE7]' : 'bg-slate-200/80',
        variant === 'text' && (isStudio ? 'h-4 w-full rounded-none' : 'h-4 w-full rounded'),
        variant === 'circular' && 'rounded-full',
        variant === 'rectangular' && (isStudio ? 'rounded-none' : 'rounded-xl'),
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
        'border p-6 space-y-4',
        isStudio
          ? 'rounded-none border-[#D9D9D6] bg-white'
          : 'rounded-2xl border-slate-200 bg-white shadow-card'
      )}
    >
      <Skeleton className="h-44 w-full" />
      <Skeleton variant="text" className="w-3/4 h-6" />
      <Skeleton variant="text" className="w-1/2 h-4" />
      <div
        className={cn(
          'pt-4 border-t flex items-center justify-between',
          isStudio ? 'border-[#D9D9D6]' : 'border-slate-100'
        )}
      >
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-8 w-28" />
      </div>
    </div>
  );
}
