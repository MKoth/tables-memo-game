import { createContext } from 'react';

export type GateTracker = {
  register: (key: string) => void;
  report: (key: string) => void;
};

export const AssetGateContext = createContext<GateTracker | null>(null);
export const AssetGateVisibilityContext = createContext(false);
