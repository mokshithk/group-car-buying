import React from 'react';
import { cn } from '@/lib/utils';
import { useUISurface } from '@/context/SurfaceContext';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean;
}

export function Card({ className, hoverable = false, children, ...props }: CardProps) {
  const isStudio = useUISurface() === 'studio';
  return (
    <div
      className={cn(
        'rounded-2xl border p-6 transition-all duration-200',
        isStudio
          ? 'border-white/[0.08] bg-[#0b1018]/90 backdrop-blur-xl text-slate-100 shadow-[0_8px_32px_rgba(0,0,0,0.45)]'
          : 'border-slate-200/80 bg-white shadow-card',
        hoverable &&
          (isStudio
            ? 'hover:border-white/[0.18] hover:bg-[#0e1520]/95 hover:shadow-[0_16px_42px_rgba(0,0,0,0.6)]'
            : 'hover:shadow-card-hover hover:border-slate-300'),
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('flex flex-col space-y-1.5 pb-4', className)} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({ className, children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  const isStudio = useUISurface() === 'studio';
  return (
    <h3
      className={cn(
        'text-lg font-bold tracking-tight',
        isStudio ? 'text-white' : 'text-slate-900',
        className
      )}
      {...props}
    >
      {children}
    </h3>
  );
}

export function CardDescription({ className, children, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  const isStudio = useUISurface() === 'studio';
  return (
    <p className={cn('text-sm', isStudio ? 'text-slate-400' : 'text-slate-500', className)} {...props}>
      {children}
    </p>
  );
}

export function CardContent({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('pt-0', className)} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  const isStudio = useUISurface() === 'studio';
  return (
    <div
      className={cn(
        'flex items-center pt-4 border-t',
        isStudio ? 'border-white/[0.08]' : 'border-slate-100',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
