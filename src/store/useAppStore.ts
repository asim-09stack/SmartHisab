import { create } from 'zustand';
import type { AppSettings, Business, Language } from '@/types';
import { businessRepo, settingsRepo } from '@/database/repositories';
import { getDatabase } from '@/database';

interface AppState {
  /** True once settings + business have been loaded from SQLite. */
  hydrated: boolean;
  settings: AppSettings;
  business: Business | null;
  /**
   * Monotonic counter bumped after every write to SQLite. Screens depend on it
   * to re-query the database (the single source of truth) reactively.
   */
  dataVersion: number;

  hydrate: () => Promise<void>;
  bumpData: () => void;
  setLanguage: (language: Language) => Promise<void>;
  updateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  saveBusiness: (input: businessRepo.BusinessInput) => Promise<void>;
  completeOnboarding: () => Promise<void>;
}

const DEFAULT_SETTINGS: AppSettings = {
  language: 'en',
  biometricEnabled: false,
  notificationEnabled: false,
  onboardingCompleted: false,
  pinEnabled: false,
  lockTimeoutMinutes: 0,
};

export const useAppStore = create<AppState>((set, get) => ({
  hydrated: false,
  settings: DEFAULT_SETTINGS,
  business: null,
  dataVersion: 0,

  hydrate: async () => {
    await getDatabase();
    const [settings, business] = await Promise.all([
      settingsRepo.getSettings(),
      businessRepo.getBusiness(),
    ]);
    set({ settings, business, hydrated: true });
  },

  bumpData: () => set((s) => ({ dataVersion: s.dataVersion + 1 })),

  setLanguage: async (language) => {
    await settingsRepo.setLanguage(language);
    set((s) => ({ settings: { ...s.settings, language } }));
  },

  updateSettings: async (partial) => {
    await settingsRepo.updateSettings(partial);
    set((s) => ({ settings: { ...s.settings, ...partial } }));
  },

  saveBusiness: async (input) => {
    await businessRepo.saveBusiness(input);
    const business = await businessRepo.getBusiness();
    set({ business });
  },

  completeOnboarding: async () => {
    await settingsRepo.setOnboardingCompleted(true);
    set((s) => ({ settings: { ...s.settings, onboardingCompleted: true } }));
  },
}));
