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
        'border p-6 transition-colors duration-150',
        isStudio
          ? 'rounded-none border-[#D9D9D6] bg-white text-[#101820]'
          : 'rounded-2xl border-slate-200/80 bg-white shadow-card',
        hoverable &&
          (isStudio
            ? 'hover:border-[#101820]'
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
        'text-lg tracking-tight',
        isStudio ? 'font-normal text-[#101820]' : 'font-bold text-slate-900',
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
    <p className={cn('text-sm', isStudio ? 'text-[#53565A]' : 'text-slate-500', className)} {...props}>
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
        isStudio ? 'border-[#D9D9D6]' : 'border-slate-100',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
