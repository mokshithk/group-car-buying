/**
 * Global accessible Toast notification system.
 */
import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUISurface } from '@/context/SurfaceContext';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

interface ToastContextType {
  toast: (toast: Omit<ToastMessage, 'id'>) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const isStudio = useUISurface() === 'studio';

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    ({ type = 'info', title, message, duration = 4000 }: Omit<ToastMessage, 'id'>) => {
      const id = Math.random().toString(36).substring(2, 9);
      const newToast: ToastMessage = { id, type, title, message, duration };
      setToasts((prev) => [...prev, newToast]);

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
    },
    [removeToast]
  );

  const icons = {
    success: <CheckCircle2 className={cn('w-5 h-5 shrink-0', isStudio ? 'text-[#065F46]' : 'text-emerald-600')} />,
    error: <AlertCircle className={cn('w-5 h-5 shrink-0', isStudio ? 'text-[#B91C1C]' : 'text-rose-600')} />,
    warning: <AlertTriangle className={cn('w-5 h-5 shrink-0', isStudio ? 'text-[#F06E00]' : 'text-amber-600')} />,
    info: <Info className={cn('w-5 h-5 shrink-0', isStudio ? 'text-[#101820]' : 'text-brand-600')} />,
  };

  const borders = isStudio
    ? {
        success: 'border-[#D9D9D6] border-l-2 border-l-[#065F46] bg-white text-[#101820]',
        error: 'border-[#D9D9D6] border-l-2 border-l-[#B91C1C] bg-white text-[#101820]',
        warning: 'border-[#D9D9D6] border-l-2 border-l-[#F06E00] bg-white text-[#101820]',
        info: 'border-[#D9D9D6] border-l-2 border-l-[#101820] bg-white text-[#101820]',
      }
    : {
        success: 'border-emerald-200 bg-emerald-50/50 bg-white',
        error: 'border-rose-200 bg-rose-50/50 bg-white',
        warning: 'border-amber-200 bg-amber-50/50 bg-white',
        info: 'border-brand-200 bg-brand-50/50 bg-white',
      };

  return (
    <ToastContext.Provider value={{ toast, removeToast }}>
      {children}
      {/* Toast container floating at bottom-right */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none p-2"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              'pointer-events-auto flex items-start gap-3 p-4 border transition-all duration-200',
              isStudio ? 'rounded-none shadow-[0_12px_32px_rgba(16,24,32,0.12)]' : 'rounded-xl shadow-elevated backdrop-blur-xl',
              borders[t.type]
            )}
          >
            {icons[t.type]}
            <div className="flex-1 min-w-0">
              <h4 className={cn('text-sm font-medium', isStudio ? 'text-[#101820]' : 'text-slate-900 font-semibold')}>
                {t.title}
              </h4>
              {t.message && (
                <p className={cn('mt-0.5 text-xs', isStudio ? 'text-[#53565A]' : 'text-slate-600')}>
                  {t.message}
                </p>
              )}
            </div>
            <button
              onClick={() => removeToast(t.id)}
              className={cn(
                'p-0.5 transition-colors',
                isStudio ? 'text-[#75787B] hover:text-[#101820]' : 'rounded text-slate-400 hover:text-slate-600'
              )}
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
