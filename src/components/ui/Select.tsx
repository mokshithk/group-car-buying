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
              'block text-xs mb-1.5',
              isStudio
                ? 'text-[11px] font-medium uppercase tracking-[0.06em] text-[#53565A]'
                : 'font-semibold uppercase tracking-wider text-slate-700'
            )}
          >
            {label}
            {props.required && <span className="text-[#F06E00] ml-1">*</span>}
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
              'w-full appearance-none border px-3.5 py-2.5 pr-10 text-sm transition-colors duration-150 focus:outline-none',
              isStudio
                ? 'rounded-none bg-white text-[#101820] focus:ring-1 focus:ring-[#101820] focus:border-[#101820] disabled:bg-[#F2F1F1] disabled:text-[#75787B] disabled:cursor-not-allowed'
                : 'rounded-xl bg-white text-slate-900 shadow-sm focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed',
              error
                ? isStudio
                  ? 'border-[#B91C1C] text-[#991B1B] focus:border-[#B91C1C] focus:ring-[#B91C1C]'
                  : 'border-rose-300 text-rose-900 focus:border-rose-500 focus:ring-rose-500/20'
                : isStudio
                ? 'border-[#D9D9D6] hover:border-[#53565A]'
                : 'border-slate-200 hover:border-slate-300',
              className
            )}
            {...props}
          >
            {options
              ? options.map((opt) => (
                  <option key={opt.value} value={opt.value} className={isStudio ? 'bg-white text-[#101820]' : undefined}>
                    {opt.label}
                  </option>
                ))
              : children}
          </select>
          <div className="absolute right-3.5 flex items-center pointer-events-none text-[#75787B]">
            {error ? (
              <AlertCircle className="w-4 h-4 text-[#B91C1C]" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </div>
        </div>
        {error ? (
          <p id={errorId} className={cn('mt-1.5 text-xs font-medium', isStudio ? 'text-[#B91C1C]' : 'text-rose-600')}>
            {error}
          </p>
        ) : helperText ? (
          <p id={helperId} className={cn('mt-1.5 text-xs', isStudio ? 'text-[#75787B]' : 'text-slate-500')}>
            {helperText}
          </p>
        ) : null}
      </div>
    );
  }
);

Select.displayName = 'Select';
