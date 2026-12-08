import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Screen, ScreenHeader, TextField } from '@/components/ui';
import { spacing } from '@/theme';
import { customersRepo } from '@/database/repositories';
import { useQuery } from '@/hooks/useQuery';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { useToast } from '@/store/useToast';
import { haptics } from '@/utils/haptics';
import { logError } from '@/utils/errors';

export default function AddCustomer() {
  const router = useRouter();
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editingId = typeof id === 'string' ? id : undefined;
  const bumpData = useAppStore((s) => s.bumpData);
  const showToast = useToast((s) => s.show);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string>();
  const [seeded, setSeeded] = useState(!editingId);
  const [submitting, setSubmitting] = useState(false);

  const existing = useQuery(
    () => (editingId ? customersRepo.getCustomerById(editingId) : Promise.resolve(null)),
    [editingId],
  );

  useEffect(() => {
    if (seeded || !existing.data) return;
    const c = existing.data;
    setName(c.name);
    setPhone(c.phone ?? '');
    setAddress(c.address ?? '');
    setNotes(c.notes ?? '');
    setSeeded(true);
  }, [existing.data, seeded]);

  const handleSave = async () => {
    if (name.trim() === '') {
      setError(t.customers.nameError);
      haptics.error();
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        phone: phone.trim() || null,
        address: address.trim() || null,
        notes: notes.trim() || null,
      };
      if (editingId) {
        await customersRepo.updateCustomer(editingId, payload);
      } else {
        await customersRepo.createCustomer(payload);
      }
      bumpData();
      haptics.success();
      showToast(t.customers.saved);
      router.back();
    } catch (err) {
      logError('customer:save', err);
      haptics.error();
      showToast(t.common.saveFailed, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen padded={false} keyboardAvoiding edges={['top']}>
      <ScreenHeader title={editingId ? t.common.edit : t.customers.add} modal />
      <Screen scroll edges={[]} contentStyle={styles.content}>
        <TextField
          label={t.customers.name}
          value={name}
          onChangeText={(v) => {
            setName(v);
            setError(undefined);
          }}
          placeholder={t.customers.namePlaceholder}
          error={error}
          autoFocus={!editingId}
          autoCapitalize="words"
        />
        <TextField
          label={t.customers.phone}
          value={phone}
          onChangeText={setPhone}
          placeholder={t.customers.phonePlaceholder}
          keyboardType="phone-pad"
          optional
        />
        <TextField
          label={t.customers.address}
          value={address}
          onChangeText={setAddress}
          optional
        />
        <TextField
          label={t.customers.notes}
          value={notes}
          onChangeText={setNotes}
          multiline
          optional
        />
        <Button
          label={t.common.save}
          onPress={handleSave}
          loading={submitting}
          style={styles.saveBtn}
        />
      </Screen>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
    paddingTop: spacing.lg,
  },
  saveBtn: {
    marginTop: spacing.sm,
  },
});
