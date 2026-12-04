import { StyleSheet, TextInput, View } from 'react-native';
import { colors, spacing } from '@/theme';
import { Text } from './Text';

interface Props {
  /** Raw rupee string, e.g. "1250.50". */
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  autoFocus?: boolean;
}

export function AmountInput({ value, onChangeText, error, autoFocus = true }: Props) {
  const sanitize = (text: string) => {
    // Allow digits and a single decimal point, max 2 decimals.
    let cleaned = text.replace(/[^0-9.]/g, '');
    const parts = cleaned.split('.');
    if (parts.length > 2) cleaned = `${parts[0]}.${parts[1]}`;
    if (parts[1]?.length > 2) cleaned = `${parts[0]}.${parts[1].slice(0, 2)}`;
    onChangeText(cleaned);
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.inline}>
        <Text style={styles.symbol} color={colors.textSecondary}>
          Rs.
        </Text>
        <TextInput
          value={value}
          onChangeText={sanitize}
          placeholder="0"
          placeholderTextColor={colors.textSecondary}
          keyboardType="decimal-pad"
          autoFocus={autoFocus}
          style={styles.input}
        />
      </View>
      {error ? (
        <Text variant="caption" color={colors.negative} center>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  inline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  symbol: {
    fontSize: 24,
    fontWeight: '600',
  },
  input: {
    fontSize: 48,
    fontWeight: '700',
    color: colors.text,
    minWidth: 80,
    textAlign: 'center',
    padding: 0,
  },
});
