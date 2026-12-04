import { type ReactNode, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ChevronDown } from 'lucide-react-native';
import { colors, radius, spacing } from '@/theme';
import { OptionSheet, type SheetOption } from './OptionSheet';
import { Text } from './Text';

interface Props<T extends string> {
  label?: string;
  placeholder: string;
  sheetTitle: string;
  value: T | null;
  options: SheetOption<T>[];
  onChange: (value: T) => void;
  error?: string;
  searchable?: boolean;
  optional?: boolean;
  footer?: ReactNode;
  left?: ReactNode;
}

export function SelectField<T extends string>({
  label,
  placeholder,
  sheetTitle,
  value,
  options,
  onChange,
  error,
  searchable,
  optional,
  footer,
  left,
}: Props<T>) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value) ?? null;

  return (
    <View style={styles.wrap}>
      {label ? (
        <View style={styles.labelRow}>
          <Text variant="caption" color={colors.textSecondary}>
            {label}
          </Text>
          {optional ? (
            <Text variant="small" color={colors.textSecondary}>
              OPTIONAL
            </Text>
          ) : null}
        </View>
      ) : null}
      <Pressable
        onPress={() => setOpen(true)}
        style={[
          styles.field,
          { borderColor: error ? colors.negative : colors.border },
        ]}
      >
        {left ? <View style={styles.left}>{left}</View> : null}
        <Text
          variant="body"
          color={selected ? colors.text : colors.textSecondary}
          style={styles.value}
          numberOfLines={1}
        >
          {selected ? selected.label : placeholder}
        </Text>
        <ChevronDown size={20} color={colors.textSecondary} />
      </Pressable>
      {error ? (
        <Text variant="caption" color={colors.negative}>
          {error}
        </Text>
      ) : null}

      <OptionSheet
        visible={open}
        title={sheetTitle}
        options={options}
        selectedValue={value}
        onSelect={onChange}
        onClose={() => setOpen(false)}
        searchable={searchable}
        footer={footer}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    minHeight: 50,
  },
  left: {},
  value: {
    flex: 1,
  },
});
