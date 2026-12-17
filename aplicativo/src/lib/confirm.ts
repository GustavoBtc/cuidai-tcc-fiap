import { Alert, Platform } from 'react-native';

/** Pede confirmação. No celular usa o alerta nativo; no navegador, window.confirm (o Alert não aparece na web). */
export function confirmAction(title: string, message: string, okLabel: string, onOk: () => void) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(`${title}\n\n${message}`)) onOk();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancelar', style: 'cancel' },
    { text: okLabel, style: 'destructive', onPress: onOk },
  ]);
}
