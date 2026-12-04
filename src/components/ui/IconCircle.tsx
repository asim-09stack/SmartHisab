import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { radius } from '@/theme';

interface Props {
  children: ReactNode;
  color: string;
  size?: number;
  /** Background opacity tint of the given color. */
  soft?: boolean;
}

/** Apply a 18% alpha tint to a hex color for soft icon backgrounds. */
function tint(hex: string): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, 0.14)`;
}

export function IconCircle({ children, color, size = 44, soft = true }: Props) {
  return (
    <View
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: radius.pill,
          backgroundColor: soft ? tint(color) : color,
        },
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
