import type { AppSettings, Language } from '@/types';
import { getDatabase } from '../index';

interface SettingRow {
  key: string;
  value: string;
}

const DEFAULTS: AppSettings = {
  language: 'en',
  biometricEnabled: false,
  notificationEnabled: false,
  onboardingCompleted: false,
  pinEnabled: false,
  lockTimeoutMinutes: 0,
};

export async function getSettings(): Promise<AppSettings> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<SettingRow>('SELECT key, value FROM settings');
  const map = new Map(rows.map((r) => [r.key, r.value]));

  const lang = map.get('language');
  return {
    language: lang === 'ne' ? 'ne' : 'en',
    biometricEnabled: map.get('biometricEnabled') === 'true',
    notificationEnabled: map.get('notificationEnabled') === 'true',
    onboardingCompleted: map.get('onboardingCompleted') === 'true',
    pinEnabled: map.get('pinEnabled') === 'true',
    lockTimeoutMinutes: Number(map.get('lockTimeoutMinutes') ?? '0') || 0,
  };
}

async function setValue(key: string, value: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [key, value],
  );
}

export async function setLanguage(language: Language): Promise<void> {
  await setValue('language', language);
}

export async function setOnboardingCompleted(done: boolean): Promise<void> {
  await setValue('onboardingCompleted', done ? 'true' : 'false');
}

export async function updateSettings(
  partial: Partial<AppSettings>,
): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    for (const [key, value] of Object.entries(partial)) {
      const str =
        typeof value === 'boolean' ? (value ? 'true' : 'false') : String(value);
      await db.runAsync(
        `INSERT INTO settings (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
        [key, str],
      );
    }
  });
}

export { DEFAULTS as DEFAULT_SETTINGS_VALUES };
