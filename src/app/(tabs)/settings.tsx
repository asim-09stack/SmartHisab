import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Switch, View } from 'react-native';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import {
  Building2,
  Download,
  Fingerprint,
  Info,
  Languages,
  Lock,
  Shield,
  ShieldCheck,
  Tag,
  Upload,
} from 'lucide-react-native';
import {
  Button,
  Card,
  Divider,
  IconCircle,
  Row,
  Screen,
  SelectField,
  Text,
  TextField,
} from '@/components/ui';
import { PinSetupModal } from '@/components/security/PinSetupModal';
import {
  BackupPasswordModal,
  type BackupPasswordMode,
} from '@/components/backup/BackupPasswordModal';
import { colors, spacing } from '@/theme';
import type { BusinessType, Language } from '@/types';
import { getRange } from '@/utils/date';
import {
  clearPin,
  isBiometricAvailable,
} from '@/services/security';
import {
  exportCustomers,
  exportReport,
  exportTransactions,
} from '@/services/export';
import {
  applyBackup,
  BackupError,
  createBackup,
  decryptBackup,
  pickBackupFile,
  type BackupErrorCode,
} from '@/services/backup';
import type { DatabaseDump } from '@/database/repositories/backup';
import { useAppStore } from '@/store/useAppStore';
import { useLockStore } from '@/store/useLockStore';
import { useToast } from '@/store/useToast';
import { useTranslation } from '@/hooks/useTranslation';
import { haptics } from '@/utils/haptics';
import { logError } from '@/utils/errors';

const BUSINESS_TYPES: BusinessType[] = [
  'kirana',
  'retail',
  'clothing',
  'electronics',
  'hardware',
  'restaurant',
  'other',
];

const LOCK_TIMEOUTS = [
  { value: '0', labelKey: 0 },
  { value: '1', labelKey: 1 },
  { value: '5', labelKey: 5 },
  { value: '15', labelKey: 15 },
];

export default function SettingsScreen() {
  const router = useRouter();
  const { t, format } = useTranslation();
  const business = useAppStore((s) => s.business);
  const settings = useAppStore((s) => s.settings);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const reloadFromDatabase = useAppStore((s) => s.reloadFromDatabase);
  const saveBusiness = useAppStore((s) => s.saveBusiness);
  const showToast = useToast((s) => s.show);
  const lock = useLockStore((s) => s.lock);

  const [editingProfile, setEditingProfile] = useState(false);
  const [name, setName] = useState(business?.name ?? '');
  const [type, setType] = useState<BusinessType>(business?.businessType ?? 'kirana');
  const [phone, setPhone] = useState(business?.phone ?? '');
  const [address, setAddress] = useState(business?.address ?? '');
  const [pinModal, setPinModal] = useState(false);
  const [bioAvailable, setBioAvailable] = useState(false);
  const [passwordMode, setPasswordMode] = useState<BackupPasswordMode | null>(null);
  const [backupBusy, setBackupBusy] = useState(false);
  const [passwordError, setPasswordError] = useState<string>();
  const [pendingRestoreUri, setPendingRestoreUri] = useState<string | null>(null);

  useEffect(() => {
    isBiometricAvailable().then(setBioAvailable).catch(() => setBioAvailable(false));
  }, []);

  useEffect(() => {
    if (!business) return;
    setName(business.name);
    setType(business.businessType);
    setPhone(business.phone ?? '');
    setAddress(business.address ?? '');
  }, [business]);

  const version =
    Constants.expoConfig?.version ?? Constants.nativeAppVersion ?? '1.0.0';

  const saveProfile = async () => {
    try {
      await saveBusiness({
        name: name.trim() || 'My Shop',
        businessType: type,
        phone: phone.trim() || null,
        address: address.trim() || null,
      });
      haptics.success();
      showToast(t.customers.saved);
      setEditingProfile(false);
    } catch (err) {
      logError('settings:saveProfile', err);
      haptics.error();
      showToast(t.common.saveFailed, 'error');
    }
  };

  const togglePin = async (enabled: boolean) => {
    if (enabled) {
      setPinModal(true);
      return;
    }
    try {
      // Clear the flag before the secret. If this order were reversed and the
      // settings write failed, `pinEnabled` would stay true with no PIN stored
      // and the app could never be unlocked again.
      await updateSettings({ pinEnabled: false, biometricEnabled: false });
      await clearPin();
      haptics.success();
    } catch (err) {
      logError('settings:togglePin', err);
      haptics.error();
      showToast(t.common.actionFailed, 'error');
    }
  };

  const onPinSet = async () => {
    setPinModal(false);
    try {
      await updateSettings({ pinEnabled: true });
      haptics.success();
    } catch (err) {
      // The PIN is already in the keychain but the flag did not persist, so the
      // lock would stay off. Roll back rather than leave them inconsistent.
      logError('settings:onPinSet', err);
      await clearPin().catch(() => {});
      haptics.error();
      showToast(t.common.actionFailed, 'error');
    }
  };

  /**
   * Shared wrapper for the toggles and pickers that fire a settings write
   * without awaiting it, so a failed write cannot become an unhandled
   * rejection that the user never hears about.
   */
  const applySetting = (
    context: string,
    run: () => Promise<void>,
  ): void => {
    run().catch((err: unknown) => {
      logError(context, err);
      haptics.error();
      showToast(t.common.actionFailed, 'error');
    });
  };

  const toggleBiometric = async (enabled: boolean) => {
    if (enabled && !settings.pinEnabled) {
      showToast(t.settings.enablePinFirst, 'info');
      return;
    }
    try {
      await updateSettings({ biometricEnabled: enabled });
      haptics.light();
    } catch (err) {
      logError('settings:toggleBiometric', err);
      haptics.error();
      showToast(t.common.actionFailed, 'error');
    }
  };

  const runExport = async (fn: () => Promise<boolean>) => {
    try {
      const ok = await fn();
      if (!ok) {
        showToast(t.settings.noDataExport, 'info');
        return;
      }
      showToast(t.settings.exported);
    } catch (err) {
      logError('settings:export', err);
      haptics.error();
      showToast(t.common.actionFailed, 'error');
    }
  };

  const backupErrorMessage = (code: BackupErrorCode): string => {
    switch (code) {
      case 'badPassword':
        return t.settings.restoreBadPassword;
      case 'badFile':
        return t.settings.restoreBadFile;
      case 'newerVersion':
        return t.settings.restoreNewerFile;
      case 'empty':
        return t.settings.noDataExport;
      default:
        return t.settings.restoreFailed;
    }
  };

  const handleCreateBackup = async (password: string) => {
    setBackupBusy(true);
    try {
      const ok = await createBackup(password);
      setPasswordMode(null);
      if (!ok) {
        showToast(t.settings.noDataExport, 'info');
        return;
      }
      haptics.success();
      showToast(t.settings.backupCreated);
    } catch (err) {
      logError('settings:createBackup', err);
      haptics.error();
      setPasswordMode(null);
      showToast(
        err instanceof BackupError
          ? backupErrorMessage(err.code)
          : t.settings.backupFailed,
        'error',
      );
    } finally {
      setBackupBusy(false);
    }
  };

  const startRestore = async () => {
    try {
      const picked = await pickBackupFile();
      if (!picked) return;
      setPendingRestoreUri(picked.uri);
      setPasswordError(undefined);
      setPasswordMode('restore');
    } catch (err) {
      logError('settings:pickBackup', err);
      haptics.error();
      showToast(
        err instanceof BackupError
          ? backupErrorMessage(err.code)
          : t.settings.restoreFailed,
        'error',
      );
    }
  };

  const commitRestore = async (dump: DatabaseDump) => {
    try {
      const counts = await applyBackup(dump);
      await reloadFromDatabase();
      haptics.success();
      showToast(
        format(t.settings.restoreDone, {
          txns: counts.transactions,
          customers: counts.customers,
        }),
      );
    } catch (err) {
      logError('settings:applyBackup', err);
      haptics.error();
      showToast(t.settings.restoreFailed, 'error');
    }
  };

  const handleRestore = async (password: string) => {
    if (!pendingRestoreUri) return;
    setBackupBusy(true);
    try {
      // Decrypt first so a wrong password is caught before anything is
      // destroyed, and so the confirmation can quote real numbers.
      const dump = await decryptBackup(pendingRestoreUri, password);
      setPasswordMode(null);
      setPendingRestoreUri(null);
      Alert.alert(
        t.settings.restoreConfirmTitle,
        t.settings.restoreConfirmMsg,
        [
          { text: t.common.cancel, style: 'cancel' },
          {
            text: t.settings.restoreBackup,
            style: 'destructive',
            onPress: () => {
              void commitRestore(dump);
            },
          },
        ],
      );
    } catch (err) {
      logError('settings:decryptBackup', err);
      haptics.error();
      if (err instanceof BackupError && err.code === 'badPassword') {
        // Keep the sheet open so the password can be retyped.
        setPasswordError(backupErrorMessage(err.code));
      } else {
        setPasswordMode(null);
        setPendingRestoreUri(null);
        showToast(
          err instanceof BackupError
            ? backupErrorMessage(err.code)
            : t.settings.restoreFailed,
          'error',
        );
      }
    } finally {
      setBackupBusy(false);
    }
  };

  return (
    <Screen padded={false} edges={['top']}>
      <View style={styles.header}>
        <Text variant="title">{t.settings.title}</Text>
      </View>
      <Screen scroll edges={[]} contentStyle={styles.content}>
        {/* Business profile */}
        <SectionLabel title={t.settings.businessProfile} />
        <Card padded>
          {editingProfile ? (
            <View style={styles.form}>
              <TextField
                label={t.onboarding.businessName}
                value={name}
                onChangeText={setName}
              />
              <SelectField
                label={t.onboarding.businessType}
                placeholder={t.onboarding.businessType}
                sheetTitle={t.onboarding.businessType}
                value={type}
                options={BUSINESS_TYPES.map((v) => ({
                  value: v,
                  label: t.businessType[v],
                }))}
                onChange={setType}
              />
              <TextField
                label={t.customers.phone}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                optional
              />
              <TextField
                label={t.customers.address}
                value={address}
                onChangeText={setAddress}
                optional
              />
              <View style={styles.rowBtns}>
                <Button
                  label={t.common.cancel}
                  variant="neutral"
                  onPress={() => setEditingProfile(false)}
                  style={styles.flex}
                />
                <Button
                  label={t.common.save}
                  onPress={saveProfile}
                  style={styles.flex}
                />
              </View>
            </View>
          ) : (
            <>
              <Row
                title={business?.name ?? 'My Shop'}
                subtitle={
                  business
                    ? t.businessType[business.businessType]
                    : undefined
                }
                left={
                  <IconCircle color={colors.primary}>
                    <Building2 size={20} color={colors.primary} />
                  </IconCircle>
                }
                showChevron
                onPress={() => setEditingProfile(true)}
              />
              {(business?.phone || business?.address) && (
                <>
                  <Divider />
                  <Text variant="caption" color={colors.textSecondary}>
                    {[business.phone, business.address].filter(Boolean).join(' · ')}
                  </Text>
                </>
              )}
            </>
          )}
        </Card>

        {/* Preferences */}
        <SectionLabel title={t.settings.preferences} />
        <Card padded>
          <Row
            title={t.settings.language}
            left={
              <IconCircle color={colors.primary}>
                <Languages size={20} color={colors.primary} />
              </IconCircle>
            }
            right={
              <LanguageToggle
                value={settings.language}
                onChange={(lang) =>
                  applySetting('settings:setLanguage', () => setLanguage(lang))
                }
              />
            }
          />
          <Divider />
          <Row
            title={t.settings.currency}
            value="NPR (Rs.)"
            left={
              <IconCircle color={colors.primary}>
                <Tag size={20} color={colors.primary} />
              </IconCircle>
            }
          />
          <Divider />
          <Row
            title={t.expenses.manageCategories}
            left={
              <IconCircle color={colors.primary}>
                <Tag size={20} color={colors.primary} />
              </IconCircle>
            }
            showChevron
            onPress={() => router.push('/categories')}
          />
        </Card>

        {/* Security */}
        <SectionLabel title={t.settings.security} />
        <Card padded>
          <Row
            title={t.settings.appPin}
            left={
              <IconCircle color={colors.primary}>
                <Lock size={20} color={colors.primary} />
              </IconCircle>
            }
            right={
              <Switch
                value={settings.pinEnabled}
                onValueChange={togglePin}
                trackColor={{ true: colors.primary, false: colors.border }}
              />
            }
          />
          <Divider />
          <Row
            title={t.settings.biometric}
            left={
              <IconCircle color={colors.primary}>
                <Fingerprint size={20} color={colors.primary} />
              </IconCircle>
            }
            right={
              <Switch
                value={settings.biometricEnabled}
                onValueChange={toggleBiometric}
                disabled={!bioAvailable || !settings.pinEnabled}
                trackColor={{ true: colors.primary, false: colors.border }}
              />
            }
          />
          {settings.pinEnabled ? (
            <>
              <Divider />
              <SelectField
                label={t.settings.lockTimeout}
                placeholder={format(t.settings.minutes, { count: 0 })}
                sheetTitle={t.settings.lockTimeout}
                value={String(settings.lockTimeoutMinutes)}
                options={LOCK_TIMEOUTS.map((opt) => ({
                  value: opt.value,
                  label: format(t.settings.minutes, { count: opt.labelKey }),
                }))}
                onChange={(v) =>
                  applySetting('settings:lockTimeout', () =>
                    updateSettings({ lockTimeoutMinutes: Number(v) || 0 }),
                  )
                }
              />
              <Button
                label="Lock now"
                variant="neutral"
                onPress={() => lock()}
                size="sm"
              />
            </>
          ) : null}
        </Card>

        {/* Backup & restore */}
        <SectionLabel title={t.settings.backup} />
        <Card padded>
          <Row
            title={t.settings.createBackup}
            subtitle={t.settings.createBackupHint}
            left={
              <IconCircle color={colors.primary}>
                <ShieldCheck size={20} color={colors.primary} />
              </IconCircle>
            }
            showChevron
            onPress={() => {
              setPasswordError(undefined);
              setPasswordMode('create');
            }}
          />
          <Divider />
          <Row
            title={t.settings.restoreBackup}
            subtitle={t.settings.restoreBackupHint}
            left={
              <IconCircle color={colors.primary}>
                <Upload size={20} color={colors.primary} />
              </IconCircle>
            }
            showChevron
            onPress={startRestore}
          />
        </Card>

        {/* Data */}
        <SectionLabel title={t.settings.data} />
        <Card padded>
          <Row
            title={t.settings.exportTransactions}
            left={
              <IconCircle color={colors.primary}>
                <Download size={20} color={colors.primary} />
              </IconCircle>
            }
            showChevron
            onPress={() => runExport(exportTransactions)}
          />
          <Divider />
          <Row
            title={t.settings.exportCustomers}
            left={
              <IconCircle color={colors.primary}>
                <Download size={20} color={colors.primary} />
              </IconCircle>
            }
            showChevron
            onPress={() => runExport(exportCustomers)}
          />
          <Divider />
          <Row
            title={t.settings.exportReports}
            left={
              <IconCircle color={colors.primary}>
                <Download size={20} color={colors.primary} />
              </IconCircle>
            }
            showChevron
            onPress={() => runExport(() => exportReport(getRange('month')))}
          />
        </Card>

        {/* About */}
        <SectionLabel title={t.settings.about} />
        <Card padded>
          <Row
            title={t.settings.aboutApp}
            subtitle={t.settings.aboutText}
            left={
              <IconCircle color={colors.primary}>
                <Info size={20} color={colors.primary} />
              </IconCircle>
            }
            onPress={() =>
              Alert.alert(t.settings.aboutApp, t.settings.aboutText)
            }
          />
          <Divider />
          <Row
            title={t.settings.privacy}
            subtitle={t.settings.privacyText}
            left={
              <IconCircle color={colors.primary}>
                <Shield size={20} color={colors.primary} />
              </IconCircle>
            }
            onPress={() =>
              Alert.alert(t.settings.privacy, t.settings.privacyText)
            }
          />
          <Divider />
          <Row title={t.settings.version} value={version} />
        </Card>
      </Screen>

      <PinSetupModal
        visible={pinModal}
        onComplete={onPinSet}
        onCancel={() => setPinModal(false)}
      />

      <BackupPasswordModal
        key={passwordMode ?? 'closed'}
        visible={passwordMode !== null}
        mode={passwordMode ?? 'create'}
        busy={backupBusy}
        serverError={passwordError}
        onSubmit={passwordMode === 'create' ? handleCreateBackup : handleRestore}
        onCancel={() => {
          setPasswordMode(null);
          setPendingRestoreUri(null);
          setPasswordError(undefined);
        }}
      />
    </Screen>
  );
}

function SectionLabel({ title }: { title: string }) {
  return (
    <Text variant="caption" color={colors.textSecondary} style={styles.sectionLabel}>
      {title.toUpperCase()}
    </Text>
  );
}

function LanguageToggle({
  value,
  onChange,
}: {
  value: Language;
  onChange: (lang: Language) => void;
}) {
  return (
    <View style={styles.langToggle}>
      {(['en', 'ne'] as Language[]).map((lang) => {
        const active = value === lang;
        return (
          <Button
            key={lang}
            label={lang === 'en' ? 'EN' : 'ने'}
            size="sm"
            variant={active ? 'primary' : 'neutral'}
            fullWidth={false}
            onPress={() => onChange(lang)}
            style={styles.langBtn}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  content: {
    gap: spacing.md,
    paddingTop: spacing.sm,
  },
  sectionLabel: {
    marginTop: spacing.sm,
    letterSpacing: 0.6,
  },
  form: {
    gap: spacing.md,
  },
  rowBtns: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  flex: { flex: 1 },
  langToggle: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  langBtn: {
    minWidth: 48,
  },
});
