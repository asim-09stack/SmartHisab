import { Linking, Platform, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';

export async function copyText(text: string): Promise<void> {
  await Clipboard.setStringAsync(text);
}

export async function shareText(message: string): Promise<void> {
  try {
    await Share.share({ message });
  } catch {
    // User cancelled — ignore.
  }
}

export async function openPhone(phone: string): Promise<void> {
  const url = `tel:${phone.replace(/\s/g, '')}`;
  await Linking.openURL(url).catch(() => {});
}

export async function openSms(phone: string, body?: string): Promise<void> {
  const number = phone.replace(/\s/g, '');
  const separator = Platform.OS === 'ios' ? '&' : '?';
  const url = body
    ? `sms:${number}${separator}body=${encodeURIComponent(body)}`
    : `sms:${number}`;
  await Linking.openURL(url).catch(() => {});
}

/** Open WhatsApp chat if installed, otherwise fall back to wa.me in browser. */
export async function openWhatsApp(phone: string | null, text: string): Promise<void> {
  const encoded = encodeURIComponent(text);
  if (phone) {
    const number = phone.replace(/[^0-9]/g, '');
    const appUrl = `whatsapp://send?phone=${number}&text=${encoded}`;
    const canOpen = await Linking.canOpenURL(appUrl).catch(() => false);
    if (canOpen) {
      await Linking.openURL(appUrl);
      return;
    }
    await Linking.openURL(`https://wa.me/${number}?text=${encoded}`).catch(() => {});
    return;
  }
  const appUrl = `whatsapp://send?text=${encoded}`;
  const canOpen = await Linking.canOpenURL(appUrl).catch(() => false);
  if (canOpen) await Linking.openURL(appUrl);
  else await Linking.openURL(`https://wa.me/?text=${encoded}`).catch(() => {});
}
