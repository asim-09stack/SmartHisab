import { Text as RNText, type TextProps } from 'react-native';
import { colors, typography } from '@/theme';

type Variant = keyof typeof typography;

interface Props extends TextProps {
  variant?: Variant;
  color?: string;
  center?: boolean;
}

export function Text({
  variant = 'bodyRegular',
  color = colors.text,
  center,
  style,
  ...rest
}: Props) {
  return (
    <RNText
      {...rest}
      style={[typography[variant], { color }, center && { textAlign: 'center' }, style]}
    />
  );
}
