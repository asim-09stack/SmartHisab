import { create } from 'zustand';
import type { AppSettings, Business, Language } from '@/types';
import { businessRepo, settingsRepo } from '@/database/repositories';
import { getDatabase } from '@/database';
import { logError, toError } from '@/utils/errors';

interface AppState {
  /** True once settings + business have been loaded from SQLite. */
  hydrated: boolean;
  /**
   * Set when startup failed (unreadable or un-migratable database). The root
   * layout shows a retry screen instead of a blank one when this is non-null.
   */
  hydrationError: Error | null;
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
  reloadFromDatabase: () => Promise<void>;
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
  hydrationError: null,
  settings: DEFAULT_SETTINGS,
  business: null,
  dataVersion: 0,

  hydrate: async () => {
    try {
      set({ hydrationError: null });
      await getDatabase();
      const [settings, business] = await Promise.all([
        settingsRepo.getSettings(),
        businessRepo.getBusiness(),
      ]);
      set({ settings, business, hydrated: true, hydrationError: null });
    } catch (err) {
      // Never leave the app on a blank screen: surface the failure so the root
      // layout can offer a retry.
      logError('hydrate', err);
      set({ hydrated: false, hydrationError: toError(err) });
    }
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

  /** Re-read settings + business after a restore has replaced the database. */
  reloadFromDatabase: async () => {
    const [settings, business] = await Promise.all([
      settingsRepo.getSettings(),
      businessRepo.getBusiness(),
    ]);
    set((s) => ({ settings, business, dataVersion: s.dataVersion + 1 }));
  },

  completeOnboarding: async () => {
    await settingsRepo.setOnboardingCompleted(true);
    set((s) => ({ settings: { ...s.settings, onboardingCompleted: true } }));
  },
}));
