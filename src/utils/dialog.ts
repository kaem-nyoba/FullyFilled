import { Alert, Platform } from 'react-native';

import { toTitleCase } from '@/utils/title-case';

/** `Alert` tidak berfungsi di web, jadi web memakai dialog bawaan browser. */
export function notify(rawTitle: string, rawMessage: string): void {
  const title = toTitleCase(rawTitle);
  const message = toTitleCase(rawMessage);
  if (Platform.OS === 'web') {
    globalThis.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
}

export function confirmAction(
  rawTitle: string,
  rawMessage: string,
  confirmLabel: string,
  onConfirm: () => void,
): void {
  const title = toTitleCase(rawTitle);
  const message = toTitleCase(rawMessage);
  if (Platform.OS === 'web') {
    if (globalThis.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Batal', style: 'cancel' },
    { text: toTitleCase(confirmLabel), style: 'destructive', onPress: onConfirm },
  ]);
}
