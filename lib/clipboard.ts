import { Platform } from 'react-native';

// expo-clipboard isn't installed, so on native there's no reliable clipboard API - we only
// support the web Clipboard API here (matches the existing invite-code copy pattern).
// Returns true if the text was actually copied to the OS clipboard.
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through
  }
  return false;
}
