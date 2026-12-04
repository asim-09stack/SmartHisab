import type { Language } from '@/types';
import { en, type Translations } from './en';
import { ne } from './ne';

export const dictionaries: Record<Language, Translations> = { en, ne };

/** Replace {placeholder} tokens in a template string. */
export function interpolate(
  template: string,
  params: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    params[key] !== undefined ? String(params[key]) : `{${key}}`,
  );
}

export type { Translations };
