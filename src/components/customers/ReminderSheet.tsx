import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Copy, MessageCircle, Share2 } from 'lucide-react-native';
import { Button, Card, Text } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';
import { formatNPR } from '@/utils/currency';
import { copyText, openWhatsApp, shareText } from '@/utils/share';
import { useTranslation } from '@/hooks/useTranslation';
import { useToast } from '@/store/useToast';
import { haptics } from '@/utils/haptics';

interface Props {
  visible: boolean;
  onClose: () => void;
  name: string;
  phone: string | null;
  outstanding: number;
}

export function ReminderSheet({ visible, onClose, name, phone, outstanding }: Props) {
  const { t, format } = useTranslation();
  const showToast = useToast((s) => s.show);

  const message = format(t.udhar.reminderMessage, {
    name,
    amount: formatNPR(outstanding),
  });

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <Text variant="heading" center style={styles.title}>
          {t.udhar.reminderTitle}
        </Text>
        <Card style={styles.messageCard} elevated={false}>
          <Text variant="bodyRegular">{message}</Text>
        </Card>
        <View style={styles.actions}>
          <Button
            label={t.common.copy}
            variant="neutral"
            leftIcon={<Copy size={18} color={colors.text} />}
            onPress={async () => {
              await copyText(message);
              haptics.success();
              showToast(t.common.copied);
            }}
          />
          <Button
            label={t.udhar.openWhatsapp}
            variant="secondary"
            leftIcon={<MessageCircle size={18} color={colors.primary} />}
            onPress={() => openWhatsApp(phone, message)}
          />
          <Button
            label={t.common.share}
            leftIcon={<Share2 size={18} color={colors.textInverse} />}
            onPress={() => shareText(message)}
          />
        </View>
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
  title: {},
  messageCard: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primarySoft,
  },
  actions: {
    gap: spacing.sm,
  },
});
