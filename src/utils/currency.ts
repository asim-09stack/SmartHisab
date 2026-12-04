/**
 * Currency helpers. All monetary values are integer paisa (1 NPR = 100 paisa).
 * Nepali / Indian grouping: the last three digits are grouped together and the
 * remaining digits are grouped in pairs, e.g. 12500000 paisa -> "1,25,000.00".
 */

export const PAISA_PER_RUPEE = 100;

export function rupeesToPaisa(rupees: number): number {
  return Math.round(rupees * PAISA_PER_RUPEE);
}

export function paisaToRupees(paisa: number): number {
  return paisa / PAISA_PER_RUPEE;
}

/** Group an absolute integer string using the Nepali/Indian system. */
function groupIndian(intStr: string): string {
  if (intStr.length <= 3) return intStr;
  const last3 = intStr.slice(-3);
  const rest = intStr.slice(0, -3);
  const grouped = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${grouped},${last3}`;
}

interface FormatOptions {
  withSymbol?: boolean;
  /** Show paise decimals only when they are non-zero (default) or always. */
  decimals?: 'auto' | 'always' | 'never';
  /** Prefix a sign for positive values too. */
  signed?: boolean;
}

export function formatNPR(paisa: number, options: FormatOptions = {}): string {
  const { withSymbol = true, decimals = 'auto', signed = false } = options;
  const negative = paisa < 0;
  const abs = Math.abs(paisa);
  const rupees = Math.floor(abs / PAISA_PER_RUPEE);
  const paise = abs % PAISA_PER_RUPEE;

  let body = groupIndian(String(rupees));

  const showDecimals =
    decimals === 'always' || (decimals === 'auto' && paise !== 0);
  if (showDecimals) {
    body += `.${String(paise).padStart(2, '0')}`;
  }

  const symbol = withSymbol ? 'Rs. ' : '';
  let sign = '';
  if (negative) sign = '-';
  else if (signed) sign = '+';

  return `${sign}${symbol}${body}`;
}

/** Parse a user-typed amount string (rupees) into paisa, or null if invalid. */
export function parseAmountToPaisa(input: string): number | null {
  const cleaned = input.replace(/,/g, '').trim();
  if (cleaned === '') return null;
  if (!/^\d*\.?\d{0,2}$/.test(cleaned)) return null;
  const value = Number(cleaned);
  if (!Number.isFinite(value)) return null;
  return rupeesToPaisa(value);
}
