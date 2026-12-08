import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  CircleCheckBig,
  HandCoins,
  PartyPopper,
  TrendingUp,
  Wallet,
} from 'lucide-react-native';
import {
  Button,
  Screen,
  SelectField,
  Text,
  TextField,
} from '@/components/ui';
import { colors, radius, spacing } from '@/theme';
import type { BusinessType } from '@/types';
import { useAppStore } from '@/store/useAppStore';
import { useTranslation } from '@/hooks/useTranslation';
import { useToast } from '@/store/useToast';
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

export default function Onboarding() {
  const router = useRouter();
  const { t } = useTranslation();
  const setLanguage = useAppStore((s) => s.setLanguage);
  const saveBusiness = useAppStore((s) => s.saveBusiness);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const currentLang = useAppStore((s) => s.settings.language);
  const showToast = useToast((s) => s.show);

  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [type, setType] = useState<BusinessType>('kirana');
  const [submitting, setSubmitting] = useState(false);

  const businessTypeOptions = BUSINESS_TYPES.map((value) => ({
    value,
    label: t.businessType[value],
  }));

  const chooseLanguage = (lang: 'en' | 'ne'): void => {
    setLanguage(lang).catch((err: unknown) => {
      logError('onboarding:setLanguage', err);
      haptics.error();
      showToast(t.common.actionFailed, 'error');
    });
  };

  const finish = async () => {
    setSubmitting(true);
    try {
      await saveBusiness({
        name: name.trim() || 'My Shop',
        businessType: type,
        phone: null,
        address: null,
      });
      await completeOnboarding();
      haptics.success();
      router.replace('/(tabs)');
    } catch (err) {
      logError('onboarding:finish', err);
      haptics.error();
      showToast(t.common.saveFailed, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen scroll keyboardAvoiding contentStyle={styles.content}>
      <View style={styles.dots}>
        {[0, 1, 2, 3].map((i) => (
          <View
            key={i}
            style={[styles.dot, i === step && styles.dotActive]}
          />
        ))}
      </View>

      {step === 0 && (
        <View style={styles.stepWrap}>
          <View style={styles.hero}>
            <View style={styles.logoCircle}>
              <Wallet size={40} color={colors.primary} />
            </View>
            <Text variant="largeTitle" center>
              {t.onboarding.welcomeTitle}
            </Text>
            <Text variant="bodyRegular" color={colors.textSecondary} center>
              {t.onboarding.welcomeSubtitle}
            </Text>
          </View>
          <View style={styles.benefits}>
            <Benefit icon={<TrendingUp size={22} color={colors.primary} />} label={t.onboarding.benefitEarn} />
            <Benefit icon={<HandCoins size={22} color={colors.primary} />} label={t.onboarding.benefitOwe} />
            <Benefit icon={<CircleCheckBig size={22} color={colors.primary} />} label={t.onboarding.benefitExpenses} />
          </View>
          <Button label={t.common.getStarted} onPress={() => setStep(1)} />
        </View>
      )}

      {step === 1 && (
        <View style={styles.stepWrap}>
          <View style={styles.header}>
            <Text variant="title">{t.onboarding.businessTitle}</Text>
            <Text variant="bodyRegular" color={colors.textSecondary}>
              {t.onboarding.businessSubtitle}
            </Text>
          </View>
          <TextField
            label={t.onboarding.businessName}
            value={name}
            onChangeText={setName}
            placeholder={t.onboarding.businessNamePlaceholder}
            optional
          />
          <SelectField
            label={t.onboarding.businessType}
            placeholder={t.transaction.selectCategory}
            sheetTitle={t.onboarding.businessType}
            value={type}
            options={businessTypeOptions}
            onChange={setType}
          />
          <View style={styles.row}>
            <Button
              label={t.common.skip}
              variant="neutral"
              onPress={() => setStep(2)}
              style={styles.flex}
            />
            <Button label={t.common.next} onPress={() => setStep(2)} style={styles.flex} />
          </View>
        </View>
      )}

      {step === 2 && (
        <View style={styles.stepWrap}>
          <View style={styles.header}>
            <Text variant="title">{t.onboarding.languageTitle}</Text>
            <Text variant="bodyRegular" color={colors.textSecondary}>
              {t.onboarding.languageSubtitle}
            </Text>
          </View>
          <LanguageCard
            label="English"
            selected={currentLang === 'en'}
            onPress={() => chooseLanguage('en')}
          />
          <LanguageCard
            label="नेपाली"
            selected={currentLang === 'ne'}
            onPress={() => chooseLanguage('ne')}
          />
          <Button label={t.common.next} onPress={() => setStep(3)} />
        </View>
      )}

      {step === 3 && (
        <View style={styles.stepWrap}>
          <View style={styles.hero}>
            <View style={styles.logoCircle}>
              <PartyPopper size={40} color={colors.primary} />
            </View>
            <Text variant="largeTitle" center>
              {t.onboarding.allSet}
            </Text>
            <Text variant="bodyRegular" color={colors.textSecondary} center>
              {t.onboarding.allSetSubtitle}
            </Text>
          </View>
          <Button
            label={t.common.getStarted}
            onPress={finish}
            loading={submitting}
          />
        </View>
      )}
    </Screen>
  );
}

function Benefit({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <View style={styles.benefit}>
      <View style={styles.benefitIcon}>{icon}</View>
      <Text variant="body" style={styles.flex}>
        {label}
      </Text>
    </View>
  );
}

function LanguageCard({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={() => {
        haptics.light();
        onPress();
      }}
      style={[styles.langCard, selected && styles.langCardActive]}
    >
      <Text variant="heading" color={selected ? colors.primary : colors.text}>
        {label}
      </Text>
      {selected ? <CircleCheckBig size={22} color={colors.primary} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    paddingTop: spacing.xxxl,
  },
  dots: {
    flexDirection: 'row',
    gap: spacing.xs,
    justifyContent: 'center',
    marginBottom: spacing.xxxl,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
  dotActive: {
    width: 22,
    backgroundColor: colors.primary,
  },
  stepWrap: {
    flex: 1,
    gap: spacing.lg,
  },
  hero: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xxxl,
  },
  logoCircle: {
    width: 88,
    height: 88,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  header: {
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  benefits: {
    gap: spacing.md,
    flex: 1,
  },
  benefit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  benefitIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  langCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.xl,
  },
  langCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
});
