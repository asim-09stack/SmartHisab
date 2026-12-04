import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { haptics } from '@/utils/haptics';
import { Text } from './Text';

type Variant = 'primary' | 'secondary' | 'neutral' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface Props {
  label: string;
  onPress: () => void;
  variant?: Variant;
  size?: Size;
  leftIcon?: ReactNode;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle;
}

const BG: Record<Variant, string> = {
  primary: colors.primary,
  secondary: colors.primarySoft,
  neutral: colors.card,
  ghost: 'transparent',
  danger: colors.negativeSoft,
};

const FG: Record<Variant, string> = {
  primary: colors.textInverse,
  secondary: colors.primary,
  neutral: colors.text,
  ghost: colors.primary,
  danger: colors.negative,
};

const HEIGHT: Record<Size, number> = { sm: 38, md: 48, lg: 56 };

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  leftIcon,
  loading = false,
  disabled = false,
  fullWidth = true,
  style,
}: Props) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      onPress={() => {
        haptics.light();
        onPress();
      }}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: BG[variant],
          height: HEIGHT[size],
          borderColor: variant === 'neutral' ? colors.border : 'transparent',
          borderWidth: variant === 'neutral' ? StyleSheet.hairlineWidth : 0,
        },
        fullWidth && { alignSelf: 'stretch' },
        pressed && !isDisabled && styles.pressed,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={FG[variant]} />
      ) : (
        <View style={styles.content}>
          {leftIcon}
          <Text
            style={[
              size === 'sm' ? typography.caption : typography.body,
              { color: FG[variant], fontWeight: '600' },
            ]}
          >
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.5,
  },
});
