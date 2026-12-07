import React, { createContext, useContext } from 'react';

export type UISurface = 'studio' | 'light';

const SurfaceContext = createContext<UISurface>('studio');

export function SurfaceProvider({
  surface,
  children,
}: {
  surface: UISurface;
  children: React.ReactNode;
}) {
  return <SurfaceContext.Provider value={surface}>{children}</SurfaceContext.Provider>;
}

export function useUISurface(): UISurface {
  return useContext(SurfaceContext);
}
