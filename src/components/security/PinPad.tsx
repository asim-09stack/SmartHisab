import { Pressable, StyleSheet, View } from 'react-native';
import { Delete } from 'lucide-react-native';
import { Text } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';
import { haptics } from '@/utils/haptics';

interface Props {
  value: string;
  onChange: (value: string) => void;
  length?: number;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

export function PinPad({ value, onChange, length = 4 }: Props) {
  const press = (key: string) => {
    haptics.light();
    if (key === 'del') {
      onChange(value.slice(0, -1));
    } else if (key !== '' && value.length < length) {
      onChange(value + key);
    }
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.dots}>
        {Array.from({ length }).map((_, i) => (
          <View
            key={i}
            style={[styles.dot, i < value.length && styles.dotFilled]}
          />
        ))}
      </View>
      <View style={styles.pad}>
        {KEYS.map((key, index) => (
          <Pressable
            key={index}
            style={({ pressed }) => [
              styles.key,
              key === '' && styles.keyEmpty,
              pressed && key !== '' && styles.keyPressed,
            ]}
            onPress={() => press(key)}
            disabled={key === ''}
          >
            {key === 'del' ? (
              <Delete size={24} color={colors.text} />
            ) : (
              <Text variant="title">{key}</Text>
            )}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: spacing.xxxl,
  },
  dots: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  dotFilled: {
    backgroundColor: colors.primary,
  },
  pad: {
    width: 280,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  key: {
    width: 72,
    height: 72,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  keyEmpty: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },
  keyPressed: {
    backgroundColor: colors.primarySoft,
  },
});
