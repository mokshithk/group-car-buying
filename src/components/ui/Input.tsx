import React, { forwardRef, useId } from 'react';
import { cn } from '@/lib/utils';
import { useUISurface } from '@/context/SurfaceContext';
import { AlertCircle } from 'lucide-react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      label,
      helperText,
      error,
      id,
      leftIcon,
      rightIcon,
      disabled,
      ...props
    },
    ref
  ) => {
    const isStudio = useUISurface() === 'studio';
    const generatedId = useId();
    const inputId = id || generatedId;
    const errorId = `${inputId}-error`;
    const helperId = `${inputId}-helper`;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className={cn(
              'block text-xs font-semibold uppercase tracking-wider mb-1.5',
              isStudio ? 'text-slate-400' : 'text-slate-700'
            )}
          >
            {label}
            {props.required && <span className="text-rose-500 ml-1">*</span>}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <div
              className={cn(
                'absolute left-3.5 flex items-center pointer-events-none',
                isStudio ? 'text-slate-500' : 'text-slate-400'
              )}
            >
              {leftIcon}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            disabled={disabled}
            aria-invalid={!!error}
            aria-describedby={error ? errorId : helperText ? helperId : undefined}
            className={cn(
              'w-full rounded-xl border px-3.5 py-2.5 text-sm transition-all duration-150 focus:outline-none focus:ring-2',
              isStudio
                ? 'bg-[#070b11] text-slate-100 placeholder:text-slate-500 focus:ring-sky-400/25 focus:border-sky-400/60 disabled:bg-white/[0.03] disabled:text-slate-500 disabled:cursor-not-allowed [color-scheme:dark]'
                : 'bg-white text-slate-900 placeholder:text-slate-400 shadow-sm focus:ring-brand-500/30 focus:border-brand-500 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed',
              leftIcon ? 'pl-10' : 'pl-3.5',
              rightIcon || error ? 'pr-10' : 'pr-3.5',
              error
                ? isStudio
                  ? 'border-rose-500/50 text-rose-200 focus:border-rose-400 focus:ring-rose-500/25'
                  : 'border-rose-300 text-rose-900 focus:border-rose-500 focus:ring-rose-500/20'
                : isStudio
                ? 'border-white/[0.12] hover:border-white/[0.24]'
                : 'border-slate-200 hover:border-slate-300',
              className
            )}
            {...props}
          />
          {error ? (
            <div className="absolute right-3.5 flex items-center pointer-events-none text-rose-400">
              <AlertCircle className="w-4 h-4" aria-hidden="true" />
            </div>
          ) : (
            rightIcon && (
              <div
                className={cn(
                  'absolute right-3.5 flex items-center',
                  isStudio ? 'text-slate-400' : 'text-slate-400'
                )}
              >
                {rightIcon}
              </div>
            )
          )}
        </div>
        {error ? (
          <p
            id={errorId}
            className={cn(
              'mt-1.5 text-xs font-medium flex items-center gap-1',
              isStudio ? 'text-rose-300' : 'text-rose-600'
            )}
          >
            {error}
          </p>
        ) : helperText ? (
          <p
            id={helperId}
            className={cn('mt-1.5 text-xs', isStudio ? 'text-slate-400' : 'text-slate-500')}
          >
            {helperText}
          </p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';
