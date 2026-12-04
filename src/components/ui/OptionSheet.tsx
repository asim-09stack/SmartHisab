import { type ReactNode, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { Check, Search } from 'lucide-react-native';
import { colors, radius, spacing } from '@/theme';
import { haptics } from '@/utils/haptics';
import { Text } from './Text';

export interface SheetOption<T extends string> {
  value: T;
  label: string;
  subtitle?: string;
  left?: ReactNode;
}

interface Props<T extends string> {
  visible: boolean;
  title: string;
  options: SheetOption<T>[];
  selectedValue?: T | null;
  onSelect: (value: T) => void;
  onClose: () => void;
  searchable?: boolean;
  footer?: ReactNode;
}

export function OptionSheet<T extends string>({
  visible,
  title,
  options,
  selectedValue,
  onSelect,
  onClose,
  searchable = false,
  footer,
}: Props<T>) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!searchable || search.trim() === '') return options;
    const q = search.trim().toLowerCase();
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        o.subtitle?.toLowerCase().includes(q),
    );
  }, [options, search, searchable]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <Text variant="heading" center style={styles.title}>
          {title}
        </Text>

        {searchable ? (
          <View style={styles.searchBox}>
            <Search size={18} color={colors.textSecondary} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search"
              placeholderTextColor={colors.textSecondary}
              style={styles.searchInput}
            />
          </View>
        ) : null}

        <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
          {filtered.map((opt) => {
            const active = opt.value === selectedValue;
            return (
              <Pressable
                key={opt.value}
                onPress={() => {
                  haptics.light();
                  onSelect(opt.value);
                  onClose();
                }}
                style={styles.optionRow}
              >
                {opt.left ? <View style={styles.optLeft}>{opt.left}</View> : null}
                <View style={styles.optText}>
                  <Text variant="body">{opt.label}</Text>
                  {opt.subtitle ? (
                    <Text variant="caption" color={colors.textSecondary}>
                      {opt.subtitle}
                    </Text>
                  ) : null}
                </View>
                {active ? <Check size={20} color={colors.primary} /> : null}
              </Pressable>
            );
          })}
          {filtered.length === 0 ? (
            <Text
              variant="bodyRegular"
              color={colors.textSecondary}
              center
              style={styles.empty}
            >
              No results
            </Text>
          ) : null}
        </ScrollView>
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
  },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    paddingBottom: spacing.xxxl,
    paddingTop: spacing.sm,
    maxHeight: '80%',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: spacing.sm,
  },
  title: {
    marginBottom: spacing.md,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    paddingVertical: spacing.md,
    color: colors.text,
    fontSize: 16,
  },
  list: {
    paddingHorizontal: spacing.lg,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  optLeft: {},
  optText: {
    flex: 1,
  },
  empty: {
    paddingVertical: spacing.xl,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
});
