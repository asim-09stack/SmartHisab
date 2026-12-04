import { StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '@/theme';
import { Text } from './Text';

type Tone = 'positive' | 'negative' | 'warning' | 'neutral' | 'primary';

const TONE: Record<Tone, { bg: string; fg: string }> = {
  positive: { bg: colors.positiveSoft, fg: colors.positive },
  negative: { bg: colors.negativeSoft, fg: colors.negative },
  warning: { bg: colors.warningSoft, fg: colors.warning },
  neutral: { bg: colors.background, fg: colors.textSecondary },
  primary: { bg: colors.primarySoft, fg: colors.primary },
};

interface Props {
  label: string;
  tone?: Tone;
}

export function Badge({ label, tone = 'neutral' }: Props) {
  const { bg, fg } = TONE[tone];
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text variant="small" color={fg}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.sm,
    alignSelf: 'flex-start',
  },
});
