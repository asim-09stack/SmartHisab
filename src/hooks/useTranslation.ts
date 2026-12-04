import { useCallback } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { dictionaries, interpolate, type Translations } from '@/i18n';

/**
 * Returns the full typed translation dictionary for the active language plus a
 * small interpolation helper. Usage: `t.dashboard.greeting` or
 * `format(t.dashboard.customersOwe, { count })`.
 */
export function useTranslation(): {
  t: Translations;
  lang: 'en' | 'ne';
  format: (template: string, params: Record<string, string | number>) => string;
} {
  const lang = useAppStore((s) => s.settings.language);
  const format = useCallback(
    (template: string, params: Record<string, string | number>) =>
      interpolate(template, params),
    [],
  );
  return { t: dictionaries[lang], lang, format };
}
