import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { clearAllFiles } from './lib/files';
import { FieldError, initial, migrate, type State } from './lib/logic';
import { rescheduleAll } from './lib/notifications';

const KEY = 'cuidai-app-v1';

export type Sheet =
  | { kind: 'task'; id?: string }
  | { kind: 'member' }
  | { kind: 'document'; taskId?: string; medicationId?: string }
  | { kind: 'outcome'; taskId: string }
  | { kind: 'med'; id?: string }
  | { kind: 'medEvent'; type: 'dose' | 'purchase'; medicationId: string; doseKey?: string }
  | { kind: 'recipient'; id?: string }
  | { kind: 'user' };

type Ctx = {
  state: State;
  ready: boolean;
  /** Aplica uma mudança. A função recebe uma cópia do estado; se lançar Error, a mensagem vira aviso e nada muda. */
  update: (fn: (draft: State) => string | void) => boolean;
  toast: (message: string) => void;
  /** Campos (separados por vírgula) do último erro de validação, para destacar em vermelho. */
  errorField: string;
  /** Mensagem do último erro de validação, mostrada abaixo do campo. */
  errorMessage: string;
  flagField: (name: string, message?: string) => void;
  toastMessage: string;
  sheet: Sheet | null;
  openSheet: (s: Sheet) => void;
  closeSheet: () => void;
  reset: () => Promise<void>;
};

const StoreContext = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initial);
  const [ready, setReady] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [errorField, setErrorField] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const flagField = (name: string, message?: string) => { setErrorField(name); if (message !== undefined) setErrorMessage(message); };
  const ref = useRef(state);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scheduleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function toast(message: string) {
    setToastMessage(message);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToastMessage(''), 3500);
  }

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then(raw => { const s = raw ? migrate(JSON.parse(raw)) : initial(); ref.current = s; setState(s); })
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  // Salva e reagenda os lembretes sempre que o estado muda.
  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {
      setToastMessage('Não foi possível salvar os dados neste celular.');
    });
    if (scheduleTimer.current) clearTimeout(scheduleTimer.current);
    scheduleTimer.current = setTimeout(() => { rescheduleAll(state); }, 800);
  }, [state, ready]);

  function update(fn: (draft: State) => string | void) {
    const draft: State = JSON.parse(JSON.stringify(ref.current));
    try {
      const message = fn(draft);
      ref.current = draft;
      setState(draft);
      if (message) toast(message);
      setErrorField(''); setErrorMessage('');
      return true;
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Não foi possível concluir a ação.');
      setErrorField(err instanceof FieldError ? err.field : ''); setErrorMessage(err instanceof FieldError ? err.message : '');
      return false;
    }
  }

  async function reset() {
    clearAllFiles();
    const s = initial();
    ref.current = s;
    setState(s);
    toast('Demonstração reiniciada.');
  }

  const value: Ctx = {
    state, ready, update, toast, errorField, errorMessage, flagField, toastMessage, sheet,
    openSheet: s => { setErrorField(''); setSheet(s); }, closeSheet: () => { setErrorField(''); setSheet(null); }, reset,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw Error('useStore fora do StoreProvider');
  return ctx;
}
