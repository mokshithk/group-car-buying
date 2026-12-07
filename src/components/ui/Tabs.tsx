import React from 'react';
import { cn } from '@/lib/utils';
import { useUISurface } from '@/context/SurfaceContext';

export interface TabItem {
  id: string;
  label: React.ReactNode;
  badge?: number | string;
  icon?: React.ReactNode;
}

export interface TabsProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (tabId: string) => void;
  variant?: 'pill' | 'underline';
  className?: string;
}

export function Tabs({
  tabs,
  activeTab,
  onChange,
  variant = 'pill',
  className,
}: TabsProps) {
  const isStudio = useUISurface() === 'studio';

  if (variant === 'underline') {
    return (
      <div
        className={cn(
          'flex border-b gap-6 overflow-x-auto',
          isStudio ? 'border-[#D9D9D6]' : 'border-slate-200',
          className
        )}
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              className={cn(
                'flex items-center gap-2 py-3 px-1 text-sm font-medium border-b-2 transition-colors whitespace-nowrap',
                isStudio
                  ? isActive
                    ? 'border-[#F06E00] text-[#101820]'
                    : 'border-transparent text-[#75787B] hover:text-[#101820] hover:border-[#D9D9D6]'
                  : isActive
                  ? 'border-brand-600 text-brand-700 font-semibold'
                  : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300 font-semibold'
              )}
            >
              {tab.icon && <span>{tab.icon}</span>}
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={cn(
                    'text-xs px-2 py-0.5 font-medium',
                    isStudio
                      ? isActive
                        ? 'rounded-none bg-[#101820] text-white'
                        : 'rounded-none bg-[#F2F1F1] text-[#53565A]'
                      : isActive
                      ? 'rounded-full bg-brand-100 text-brand-800 font-bold'
                      : 'rounded-full bg-slate-100 text-slate-600 font-bold'
                  )}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex flex-wrap sm:inline-flex max-w-full p-1 gap-1',
        isStudio ? 'rounded-none bg-[#F2F1F1] border border-[#D9D9D6]' : 'rounded-xl bg-slate-100',
        className
      )}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap',
              isStudio
                ? isActive
                  ? 'rounded-none bg-white text-[#101820] border border-[#101820]/20'
                  : 'rounded-none text-[#53565A] hover:text-[#101820] hover:bg-white/60'
                : isActive
                ? 'rounded-lg font-semibold bg-white text-slate-900 shadow-sm'
                : 'rounded-lg font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            )}
          >
            {tab.icon && <span>{tab.icon}</span>}
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span
                className={cn(
                  'text-[10px] px-1.5 py-0.5 font-medium',
                  isStudio
                    ? isActive
                      ? 'rounded-none bg-[#101820] text-white'
                      : 'rounded-none bg-[#ECECE7] text-[#53565A]'
                    : isActive
                    ? 'rounded-full font-bold bg-brand-50 text-brand-700'
                    : 'rounded-full font-bold bg-slate-200 text-slate-700'
                )}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
