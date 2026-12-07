import React, { forwardRef, useId } from 'react';
import { cn } from '@/lib/utils';
import { useUISurface } from '@/context/SurfaceContext';
import { ChevronDown, AlertCircle } from 'lucide-react';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helperText?: string;
  error?: string;
  options?: { value: string | number; label: string }[];
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      className,
      label,
      helperText,
      error,
      id,
      options,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const isStudio = useUISurface() === 'studio';
    const generatedId = useId();
    const selectId = id || generatedId;
    const errorId = `${selectId}-error`;
    const helperId = `${selectId}-helper`;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={selectId}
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
          <select
            ref={ref}
            id={selectId}
            disabled={disabled}
            aria-invalid={!!error}
            aria-describedby={error ? errorId : helperText ? helperId : undefined}
            className={cn(
              'w-full appearance-none rounded-xl border px-3.5 py-2.5 pr-10 text-sm transition-all duration-150 focus:outline-none focus:ring-2',
              isStudio
                ? 'bg-[#070b11] text-slate-100 focus:ring-sky-400/25 focus:border-sky-400/60 disabled:bg-white/[0.03] disabled:text-slate-500 disabled:cursor-not-allowed [color-scheme:dark]'
                : 'bg-white text-slate-900 shadow-sm focus:ring-brand-500/30 focus:border-brand-500 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed',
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
          >
            {options
              ? options.map((opt) => (
                  <option key={opt.value} value={opt.value} className={isStudio ? 'bg-[#0b1018] text-slate-100' : undefined}>
                    {opt.label}
                  </option>
                ))
              : children}
          </select>
          <div className="absolute right-3.5 flex items-center pointer-events-none text-slate-400">
            {error ? (
              <AlertCircle className="w-4 h-4 text-rose-400" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </div>
        </div>
        {error ? (
          <p id={errorId} className={cn('mt-1.5 text-xs font-medium', isStudio ? 'text-rose-300' : 'text-rose-600')}>
            {error}
          </p>
        ) : helperText ? (
          <p id={helperId} className={cn('mt-1.5 text-xs', isStudio ? 'text-slate-400' : 'text-slate-500')}>
            {helperText}
          </p>
        ) : null}
      </div>
    );
  }
);

Select.displayName = 'Select';
