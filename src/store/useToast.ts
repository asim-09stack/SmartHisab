import { create } from 'zustand';

type ToastTone = 'success' | 'error' | 'info';

interface ToastState {
  message: string | null;
  tone: ToastTone;
  token: number;
  show: (message: string, tone?: ToastTone) => void;
  clear: () => void;
}

export const useToast = create<ToastState>((set) => ({
  message: null,
  tone: 'success',
  token: 0,
  show: (message, tone = 'success') =>
    set((s) => ({ message, tone, token: s.token + 1 })),
  clear: () => set({ message: null }),
}));
