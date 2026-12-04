import { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { CalendarDays } from 'lucide-react-native';
import { colors, radius, spacing } from '@/theme';
import { formatDate } from '@/utils/date';
import { Button } from './Button';
import { Text } from './Text';

interface Props {
  label?: string;
  value: number;
  onChange: (ts: number) => void;
}

export function DateField({ label, value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [temp, setTemp] = useState(new Date(value));

  const openPicker = () => {
    setTemp(new Date(value));
    setOpen(true);
  };

  const handleAndroidChange = (_: unknown, selected?: Date) => {
    setOpen(false);
    if (selected) onChange(selected.getTime());
  };

  return (
    <View style={styles.wrap}>
      {label ? (
        <Text variant="caption" color={colors.textSecondary}>
          {label}
        </Text>
      ) : null}
      <Pressable style={styles.field} onPress={openPicker}>
        <CalendarDays size={20} color={colors.textSecondary} />
        <Text variant="body" style={styles.value}>
          {formatDate(value)}
        </Text>
      </Pressable>

      {open && Platform.OS === 'android' ? (
        <DateTimePicker
          value={new Date(value)}
          mode="date"
          maximumDate={new Date()}
          onChange={handleAndroidChange}
        />
      ) : null}

      {Platform.OS === 'ios' ? (
        <Modal visible={open} transparent animationType="slide">
          <Pressable style={styles.backdrop} onPress={() => setOpen(false)} />
          <View style={styles.sheet}>
            <DateTimePicker
              value={temp}
              mode="date"
              display="inline"
              maximumDate={new Date()}
              onChange={(_, selected) => selected && setTemp(selected)}
              themeVariant="light"
            />
            <Button
              label="Done"
              onPress={() => {
                onChange(temp.getTime());
                setOpen(false);
              }}
            />
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    minHeight: 50,
  },
  value: { flex: 1 },
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
  },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    padding: spacing.lg,
    gap: spacing.md,
  },
});
