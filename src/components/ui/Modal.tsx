import React, { useEffect } from 'react';
import { cn } from '@/lib/utils';
import { useUISurface } from '@/context/SurfaceContext';
import { X } from 'lucide-react';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
}

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  maxWidth = 'md',
}: ModalProps) {
  const isStudio = useUISurface() === 'studio';

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const maxWidths = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      {/* Backdrop */}
      <div
        className={cn(
          'fixed inset-0 transition-opacity',
          isStudio ? 'bg-[#101820]/50 backdrop-blur-[2px]' : 'bg-slate-900/40 backdrop-blur-sm'
        )}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Dialog */}
      <div
        className={cn(
          'relative w-full border p-6 z-10 my-8 transform transition-all',
          isStudio
            ? 'rounded-none bg-white border-[#101820]/20 text-[#101820] shadow-[0_24px_60px_rgba(16,24,32,0.18)]'
            : 'rounded-2xl bg-white border-slate-200/80 shadow-elevated',
          maxWidths[maxWidth]
        )}
      >
        <div className="flex items-start justify-between pb-3">
          <div>
            {title && (
              <h3 className={cn('text-lg', isStudio ? 'font-normal tracking-tight text-[#101820]' : 'font-bold text-slate-900')}>
                {title}
              </h3>
            )}
            {description && (
              <p className={cn('mt-1 text-sm', isStudio ? 'text-[#53565A]' : 'text-slate-500')}>
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className={cn(
              'p-1 transition-colors focus-visible:outline-none focus-visible:ring-2',
              isStudio
                ? 'rounded-none text-[#53565A] hover:text-[#101820] hover:bg-[#F2F1F1] focus-visible:ring-[#101820]'
                : 'rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 focus-visible:ring-brand-500'
            )}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="py-2">{children}</div>

        {footer && (
          <div
            className={cn(
              'mt-6 pt-4 border-t flex items-center justify-end gap-3',
              isStudio ? 'border-[#D9D9D6]' : 'border-slate-100'
            )}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
