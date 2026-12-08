import { useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Plus, Trash2 } from 'lucide-react-native';
import {
  Button,
  Card,
  CategoryIcon,
  CUSTOM_ICON_CHOICES,
  Divider,
  IconCircle,
  Screen,
  ScreenHeader,
  SegmentedControl,
  Text,
  TextField,
} from '@/components/ui';
import { colors, radius, spacing } from '@/theme';
import type { CategoryType } from '@/types';
import { categoriesRepo } from '@/database/repositories';
import { useQuery } from '@/hooks/useQuery';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { useToast } from '@/store/useToast';
import { haptics } from '@/utils/haptics';
import { logError } from '@/utils/errors';

const COLOR_CHOICES = [
  '#087F5B',
  '#16A34A',
  '#0891B2',
  '#0EA5E9',
  '#7C3AED',
  '#F59E0B',
  '#EA580C',
  '#DC5A5A',
  '#B45309',
  '#64748B',
];

export default function Categories() {
  const { t } = useTranslation();
  const bumpData = useAppStore((s) => s.bumpData);
  const showToast = useToast((s) => s.show);

  const DEFAULT_ICON = CUSTOM_ICON_CHOICES[0] ?? 'tag';
  const DEFAULT_COLOR = COLOR_CHOICES[0] ?? '#087F5B';

  const [type, setType] = useState<CategoryType>('expense');
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<string>(DEFAULT_ICON);
  const [color, setColor] = useState<string>(DEFAULT_COLOR);
  const [error, setError] = useState<string>();

  const categories = useQuery(() => categoriesRepo.listCategories(type), [type]);

  const resetForm = () => {
    setName('');
    setIcon(DEFAULT_ICON);
    setColor(DEFAULT_COLOR);
    setError(undefined);
  };

  const handleAdd = async () => {
    if (name.trim() === '') {
      setError(t.common.required);
      return;
    }
    try {
      if (await categoriesRepo.categoryExists(name, type)) {
        setError(t.expenses.categoryExists);
        return;
      }
      await categoriesRepo.createCategory({ name: name.trim(), type, icon, color });
      bumpData();
      haptics.success();
      setModalOpen(false);
      resetForm();
    } catch (err) {
      logError('category:create', err);
      haptics.error();
      showToast(t.common.saveFailed, 'error');
    }
  };

  const confirmDelete = (id: string, isDefault: boolean) => {
    if (isDefault) return;
    Alert.alert(t.common.delete, '', [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.common.delete,
        style: 'destructive',
        onPress: async () => {
          try {
            await categoriesRepo.deleteCategory(id);
            bumpData();
            haptics.success();
          } catch (err) {
            logError('category:delete', err);
            haptics.error();
            showToast(t.common.deleteFailed, 'error');
          }
        },
      },
    ]);
  };

  return (
    <Screen padded={false} edges={['top']}>
      <ScreenHeader
        title={t.expenses.manageCategories}
        right={
          <Pressable onPress={() => setModalOpen(true)} hitSlop={8}>
            <Plus size={22} color={colors.primary} />
          </Pressable>
        }
      />
      <Screen scroll edges={[]} contentStyle={styles.content}>
        <SegmentedControl<CategoryType>
          options={[
            { value: 'expense', label: t.transaction.expense },
            { value: 'income', label: t.transaction.income },
          ]}
          value={type}
          onChange={setType}
        />

        <Card padded>
          {(categories.data ?? []).map((cat, index) => (
            <View key={cat.id}>
              {index > 0 ? <Divider /> : null}
              <View style={styles.catRow}>
                <IconCircle color={cat.color}>
                  <CategoryIcon name={cat.icon} color={cat.color} size={20} />
                </IconCircle>
                <View style={styles.flex}>
                  <Text variant="body">{cat.name}</Text>
                  {cat.isDefault ? (
                    <Text variant="small" color={colors.textSecondary}>
                      {t.expenses.defaultCategory.toUpperCase()}
                    </Text>
                  ) : null}
                </View>
                {!cat.isDefault ? (
                  <Pressable
                    onPress={() => confirmDelete(cat.id, cat.isDefault)}
                    hitSlop={8}
                  >
                    <Trash2 size={18} color={colors.negative} />
                  </Pressable>
                ) : null}
              </View>
            </View>
          ))}
        </Card>

        <Button
          label={t.expenses.addCategory}
          variant="neutral"
          leftIcon={<Plus size={18} color={colors.text} />}
          onPress={() => setModalOpen(true)}
        />
      </Screen>

      {/* Add category modal */}
      <Modal visible={modalOpen} transparent animationType="slide">
        <Pressable style={styles.backdrop} onPress={() => setModalOpen(false)} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text variant="heading" center style={styles.modalTitle}>
            {t.expenses.addCategory}
          </Text>
          <TextField
            label={t.expenses.categoryName}
            value={name}
            onChangeText={(v) => {
              setName(v);
              setError(undefined);
            }}
            error={error}
            autoCapitalize="words"
          />
          <Text variant="caption" color={colors.textSecondary}>
            Icon
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.choiceRow}>
              {CUSTOM_ICON_CHOICES.map((ic) => (
                <Pressable
                  key={ic}
                  onPress={() => setIcon(ic)}
                  style={[styles.iconChoice, icon === ic && styles.iconChoiceActive]}
                >
                  <CategoryIcon name={ic} color={icon === ic ? colors.primary : colors.textSecondary} size={22} />
                </Pressable>
              ))}
            </View>
          </ScrollView>
          <Text variant="caption" color={colors.textSecondary}>
            Color
          </Text>
          <View style={styles.colorRow}>
            {COLOR_CHOICES.map((col) => (
              <Pressable
                key={col}
                onPress={() => setColor(col)}
                style={[
                  styles.colorSwatch,
                  { backgroundColor: col },
                  color === col && styles.colorActive,
                ]}
              />
            ))}
          </View>
          <Button label={t.common.save} onPress={handleAdd} style={styles.modalSave} />
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
    paddingTop: spacing.lg,
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  flex: { flex: 1 },
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
  },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
    gap: spacing.md,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
  },
  modalTitle: {
    marginBottom: spacing.sm,
  },
  choiceRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  iconChoice: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconChoiceActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  colorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  colorSwatch: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
  },
  colorActive: {
    borderWidth: 3,
    borderColor: colors.text,
  },
  modalSave: {
    marginTop: spacing.sm,
  },
});
