import { colors, typography } from '@/theme';
import type { TransactionType } from '@/types';
import { formatNPR } from '@/utils/currency';
import { Text } from './Text';

type Variant = keyof typeof typography;

interface Props {
  /** Amount in paisa (always positive as stored). */
  amount: number;
  type?: TransactionType;
  variant?: Variant;
  /** Override the computed color. */
  color?: string;
  withSymbol?: boolean;
}

/** Positive (money-in) vs negative (money-out) presentation by type. */
function presentation(type?: TransactionType): { color: string; sign: '' | '+' | '-' } {
  switch (type) {
    case 'income':
    case 'payment':
      return { color: colors.positive, sign: '+' };
    case 'expense':
      return { color: colors.negative, sign: '-' };
    case 'credit':
      return { color: colors.warning, sign: '' };
    default:
      return { color: colors.text, sign: '' };
  }
}

export function AmountText({
  amount,
  type,
  variant = 'amountSmall',
  color,
  withSymbol = true,
}: Props) {
  const { color: autoColor, sign } = presentation(type);
  const text = `${sign}${formatNPR(amount, { withSymbol })}`;
  return (
    <Text variant={variant} color={color ?? autoColor}>
      {text}
    </Text>
  );
}
