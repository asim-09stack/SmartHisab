import { create } from 'zustand';

interface LockState {
  locked: boolean;
  backgroundedAt: number | null;
  lock: () => void;
  unlock: () => void;
  setBackgroundedAt: (ts: number | null) => void;
}

export const useLockStore = create<LockState>((set) => ({
  locked: false,
  backgroundedAt: null,
  lock: () => set({ locked: true }),
  unlock: () => set({ locked: false, backgroundedAt: null }),
  setBackgroundedAt: (ts) => set({ backgroundedAt: ts }),
}));
