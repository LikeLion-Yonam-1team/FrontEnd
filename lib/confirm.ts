import { Alert, Platform } from 'react-native';

// Alert.alert doesn't block / reliably show on react-native-web, so route web through
// window.confirm instead. Shared by every destructive-action confirm dialog in the app.
export function confirmAction(
  title: string,
  message: string,
  onConfirm: () => void,
  confirmLabel = '확인',
  cancelLabel = '취소'
) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${message}`)) {
      onConfirm();
    }
    return;
  }
  Alert.alert(title, message, [
    { text: cancelLabel, style: 'cancel' },
    { text: confirmLabel, style: 'destructive', onPress: onConfirm },
  ]);
}
