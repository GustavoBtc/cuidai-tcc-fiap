import Ionicons from '@expo/vector-icons/Ionicons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { createContext, createElement, useContext, type ComponentRef, useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import {
  Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputProps, type ViewStyle,
} from 'react-native';
import { displayDate, isoDate, parseDate, visibleRecipients, type TaskStatus } from '@/lib/logic';
import { useStore } from '@/store';
import { colors, radius, shadow } from '@/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

// ---------- Estrutura de tela ----------
export function Screen({ children, careBar = false }: { children: ReactNode; careBar?: boolean }) {
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.cream }}
      contentContainerStyle={styles.screen}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
    >
      {careBar && <CareBar />}
      {children}
    </ScrollView>
  );
}

export function Heading({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <View style={styles.heading}>
      <Text style={styles.h1}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      {action ? <View style={{ marginTop: 12 }}>{action}</View> : null}
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionHead({ title, right, small }: { title: string; right?: ReactNode; small?: boolean }) {
  return (
    <View style={styles.sectionHead}>
      <Text style={[small ? styles.h3 : styles.h2, { flex: 1 }]}>{title}</Text>
      {right}
    </View>
  );
}

export function P({ children, muted, small, style }: { children: ReactNode; muted?: boolean; small?: boolean; style?: object }) {
  return <Text style={[styles.p, muted && { color: colors.muted }, small && { fontSize: 12 }, style]}>{children}</Text>;
}

export function B({ children, color }: { children: ReactNode; color?: string }) {
  return <Text style={{ fontWeight: '800', color: color || colors.ink }}>{children}</Text>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <View style={styles.empty}><Text style={{ color: colors.muted }}>{children}</Text></View>;
}

export function Notice({ kind = 'warn', children }: { kind?: 'warn' | 'good'; children: ReactNode }) {
  const good = kind === 'good';
  return (
    <View style={[styles.notice, { backgroundColor: good ? colors.sage : colors.amberBg }]}>
      <Text style={{ color: good ? colors.green : colors.amberText, fontSize: 13, lineHeight: 19 }}>{children}</Text>
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }, style]}>{children}</View>;
}

export function Divider() {
  return <View style={{ height: 1, backgroundColor: colors.line }} />;
}

export function Logo({ size = 52 }: { size?: number }) {
  return <Image source={require('../../assets/logo.png')} style={{ width: size, height: size }} accessibilityLabel="Símbolo do Cuidaí: duas pessoas cuidando uma da outra" />;
}

// ---------- Botões ----------
type Variant = 'primary' | 'outline' | 'ghost' | 'warn' | 'light';
export function Button({ title, onPress, variant = 'primary', small, icon, disabled, full, label }: {
  title: string; onPress: () => void; variant?: Variant; small?: boolean; icon?: IconName; disabled?: boolean; full?: boolean; label?: string;
}) {
  const v = buttonVariants[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label || title}
      accessibilityState={{ disabled: !!disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button, small && styles.buttonSmall, v.box, full && { alignSelf: 'stretch' },
        pressed && { backgroundColor: v.pressed }, disabled && { opacity: 0.55 },
      ]}
    >
      {icon ? <Ionicons name={icon} size={small ? 14 : 17} color={v.text} /> : null}
      {title ? <Text style={[styles.buttonText, small && { fontSize: 12 }, { color: v.text }]}>{title}</Text> : null}
    </Pressable>
  );
}

const buttonVariants: Record<Variant, { box: ViewStyle; text: string; pressed: string }> = {
  primary: { box: { backgroundColor: colors.green }, text: '#fff', pressed: colors.greenDark },
  outline: { box: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#a9cbb9' }, text: colors.green, pressed: colors.sage },
  ghost: { box: { backgroundColor: 'transparent', paddingHorizontal: 6 }, text: colors.green, pressed: colors.sage },
  warn: { box: { backgroundColor: colors.amberBg }, text: colors.amber, pressed: '#fde3c6' },
  light: { box: { backgroundColor: 'rgba(255,255,255,0.14)' }, text: '#fff', pressed: 'rgba(255,255,255,0.24)' },
};

// ---------- Etiquetas ----------
const statusLabels: Record<TaskStatus, string> = { pending: 'Aguardando aceite', unassigned: 'Sem responsável', accepted: 'Confirmado', done: 'Concluído' };
export function StatusBadge({ status, label }: { status: TaskStatus; label?: string }) {
  const amber = status === 'pending' || status === 'unassigned';
  const bg = amber ? colors.amberBg : status === 'accepted' ? colors.sage : colors.doneBg;
  const fg = amber ? colors.amber : status === 'accepted' ? colors.green : colors.doneText;
  return <View style={[styles.pill, { backgroundColor: bg }]}><Text style={[styles.pillText, { color: fg }]}>{label || statusLabels[status]}</Text></View>;
}

export function RecipientChip({ name }: { name: string }) {
  return <View style={styles.recipientChip}><Text style={styles.recipientChipText}>{name}</Text></View>;
}

export function Tag({ children }: { children: ReactNode }) {
  return <View style={styles.tag}><Text style={styles.tagText}>{children}</Text></View>;
}

export function Avatar({ name, size = 43 }: { name: string; size?: number }) {
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 3 }]}>
      <Text style={{ color: colors.green, fontWeight: '800', fontSize: size * 0.4 }}>{name.slice(0, 1).toUpperCase()}</Text>
    </View>
  );
}

export function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldValue}>{value}</Text>
    </View>
  );
}

// ---------- Filtro de pessoa cuidada ----------
export function CareBar() {
  const { state, update } = useStore();
  const options = [{ value: 'all', label: 'Todas' }, ...visibleRecipients(state).map(p => ({ value: p.id, label: p.name }))];
  return (
    <View style={styles.careBar}>
      <Text style={styles.careLabel}>Pessoa cuidada</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
        {options.map(o => {
          const selected = state.activeRecipient === o.value;
          return (
            <Pressable key={o.value} onPress={() => update(s => { s.activeRecipient = o.value; })}
              accessibilityRole="button" accessibilityState={{ selected }}
              style={[styles.choice, selected && styles.choiceSelected]}>
              <Text style={[styles.choiceText, selected && { color: '#fff' }]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

// ---------- Campos de formulário ----------
export function Label({ children }: { children: ReactNode }) {
  return <Text style={styles.label}>{children}</Text>;
}

/** Folha com rolagem que sabe levar o usuário ao primeiro campo com erro. */
export const FormScrollContext = createContext<{ reveal: (node: unknown) => void } | null>(null);

/** Apaga do aviso o campo que o usuário acabou de corrigir. */
export function useFieldClear(name?: string) {
  const { errorField, flagField } = useStore();
  return () => { if (name && errorField.split(',').includes(name)) flagField(errorField.split(',').filter(x => x !== name).join(',')); };
}

/** Texto de erro abaixo do campo: a mensagem do erro, ou um aviso genérico quando vários campos estão em branco. */
export function useFieldMessage(names: string[]) {
  const { errorField, errorMessage } = useStore();
  const flagged = errorField.split(',').filter(Boolean);
  if (!flagged.some(x => names.includes(x))) return '';
  return flagged.length > 1 ? 'Preencha este campo.' : errorMessage || 'Preencha este campo.';
}

/** Mensagem de erro em vermelho, logo abaixo do campo. */
export function FieldMessage({ names }: { names: string[] }) {
  const msg = useFieldMessage(names);
  return msg ? <Text style={styles.fieldError} accessibilityLiveRegion="polite">{msg}</Text> : null;
}

/** O campo está com erro de validação? Quem chama circula em vermelho só a parte do input. */
export function useFieldBad(name?: string) {
  const { errorField } = useStore();
  return !!name && errorField.split(',').includes(name);
}

/** Envolve um campo (ou grupo): leva a tela até o primeiro com erro. `outline` circula o conteúdo (usado em grupos de botões). */
export function FieldBox({ names, children, base = styles.formItem, outline }: { names: string[]; children: ReactNode; base?: object; outline?: boolean }) {
  const { errorField } = useStore();
  const scroll = useContext(FormScrollContext);
  const node = useRef<ComponentRef<typeof View> | null>(null);
  const bad = errorField.split(',').some(x => names.includes(x));
  useEffect(() => { if (bad) scroll?.reveal(node.current); }, [bad, errorField]); // eslint-disable-line react-hooks/exhaustive-deps
  return <View ref={n => { node.current = n; }} collapsable={false} style={[base, outline && bad && styles.fieldBad]}>{children}</View>;
}

export function TextField({ label, name, ...props }: { label: string; name?: string } & TextInputProps) {
  const clear = useFieldClear(name);
  const bad = useFieldBad(name);
  return (
    <FieldBox names={name ? [name] : []}>
      <Label>{label}</Label>
      <TextInput
        placeholderTextColor="#8a9c94"
        {...props}
        onChangeText={x => { clear(); props.onChangeText?.(x); }}
        style={[styles.input, props.multiline && { minHeight: 70, textAlignVertical: 'top' }, bad && styles.inputBad]}
      />
      <FieldMessage names={name ? [name] : []} />
    </FieldBox>
  );
}

export function Choice<T extends string>({ label, options, value, onChange, disabled, name }: {
  label?: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; disabled?: boolean; name?: string;
}) {
  const clear = useFieldClear(name);
  const bad = useFieldBad(name);
  return (
    <FieldBox names={name ? [name] : []}>
      {label ? <Label>{label}</Label> : null}
      <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 6 }, bad && styles.fieldBad]}>
        {options.map(o => {
          const selected = o.value === value;
          return (
            <Pressable key={o.value || '_'} disabled={disabled} onPress={() => { clear(); onChange(o.value); }}
              accessibilityRole="radio" accessibilityState={{ selected, disabled }}
              style={[styles.choice, selected && styles.choiceSelected, disabled && !selected && { opacity: 0.45 }]}>
              <Text style={[styles.choiceText, selected && { color: '#fff' }]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <FieldMessage names={name ? [name] : []} />
    </FieldBox>
  );
}

/** Lista suspensa: toca no campo, a lista abre logo abaixo e o usuário escolhe uma opção. */
export function SelectField<T extends string>({ label, options, value, onChange, placeholder = 'Selecione', name, quiet }: {
  label: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; placeholder?: string; name?: string; quiet?: boolean;
}) {
  const clear = useFieldClear(name);
  const bad = useFieldBad(name) && !value;
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const shown = q.trim() ? options.filter(o => norm(o.label).includes(norm(q.trim()))) : options;
  const current = options.find(o => o.value === value);
  return (
    <FieldBox names={name ? [name] : []}>
      <Label>{label}</Label>
      <Pressable onPress={() => { setOpen(o => !o); setQ(''); }} accessibilityRole="combobox" accessibilityState={{ expanded: open }}
        accessibilityLabel={label} style={[styles.input, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, bad && styles.inputBad]}>
        <Text style={{ flex: 1, fontSize: 15, color: current ? colors.ink : '#8a9c94' }}>{current ? current.label : placeholder}</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.muted} />
      </Pressable>
      {open ? (
        <TextInput value={q} onChangeText={setQ} autoFocus autoCorrect={false} autoCapitalize="none" placeholder="Digite para buscar"
          placeholderTextColor="#8a9c94" accessibilityLabel={`Buscar em ${label}`} style={[styles.input, { marginTop: 4 }]} />
      ) : null}
      {open ? (
        <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" style={{ maxHeight: 260, borderWidth: 1, borderColor: colors.inputLine, borderRadius: radius.sm, backgroundColor: '#fff', marginTop: 4 }}>
          {!shown.length ? <Text style={{ padding: 12, color: colors.muted }}>Nenhuma opção encontrada.</Text> : null}
          {shown.map(o => {
            const selected = o.value === value;
            return (
              <Pressable key={o.value || '_'} onPress={() => { clear(); onChange(o.value); setOpen(false); setQ(''); }}
                accessibilityRole="menuitem" accessibilityState={{ selected }}
                style={{ paddingVertical: 11, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: selected ? colors.sage : '#fff', borderBottomWidth: 1, borderBottomColor: colors.line }}>
                <Text style={{ flex: 1, fontSize: 15, color: colors.ink, fontWeight: selected ? '700' : '400' }}>{o.label}</Text>
                {selected ? <Ionicons name="checkmark" size={18} color={colors.green} /> : null}
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
      {quiet ? null : <FieldMessage names={name ? [name] : []} />}
    </FieldBox>
  );
}

/** Campo de data (AAAA-MM-DD) ou horário (HH:MM) com o seletor nativo. */
export function DateTimeField({ label, value, onChange: change, mode, optional, name }: {
  label: string; value: string; onChange: (v: string) => void; mode: 'date' | 'time'; optional?: boolean; name?: string;
}) {
  const clearErr = useFieldClear(name);
  const bad = useFieldBad(name);
  const onChange = (x: string) => { clearErr(); change(x); };
  const [open, setOpen] = useState(false);
  const asDate = () => {
    if (mode === 'date') return value ? parseDate(value) : new Date();
    const d = new Date(); const [h, m] = (value || '09:00').split(':').map(Number); d.setHours(h, m, 0, 0); return d;
  };
  const format = (d: Date) => mode === 'date' ? isoDate(d) : `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const shown = value ? (mode === 'date' ? displayDate(value) : value) : 'Não definido';
  if (Platform.OS === 'web') {
    // O seletor nativo não existe no navegador: usa o <input type="date|time"> do próprio navegador.
    return (
      <FieldBox names={name ? [name] : []}>
        <Label>{label}</Label>
        {createElement('input', {
          type: mode, value, 'aria-label': label,
          onChange: (e: { target: { value: string } }) => { if (e.target.value || optional) onChange(e.target.value); },
          style: { border: `${bad ? 2 : 1}px solid ${bad ? colors.danger : colors.inputLine}`, borderRadius: 9, padding: 10, fontSize: 15, color: colors.ink, fontFamily: 'inherit', background: '#fff' },
        })}
        <FieldMessage names={name ? [name] : []} />
      </FieldBox>
    );
  }
  return (
    <FieldBox names={name ? [name] : []}>
      <Label>{label}</Label>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <Pressable onPress={() => setOpen(o => !o)} style={[styles.input, styles.pickerBox, bad && styles.inputBad]} accessibilityRole="button" accessibilityLabel={`${label}: ${shown}`}>
          <Ionicons name={mode === 'date' ? 'calendar-outline' : 'time-outline'} size={17} color={colors.green} />
          <Text style={{ color: value ? colors.ink : colors.muted }}>{shown}</Text>
        </Pressable>
        {optional && value ? <Button small variant="ghost" title="Limpar" onPress={() => onChange('')} /> : null}
      </View>
      {open && (
        <View>
          <DateTimePicker
            value={asDate()}
            mode={mode}
            is24Hour
            locale="pt-BR"
            display={Platform.OS === 'ios' ? (mode === 'date' ? 'inline' : 'spinner') : 'default'}
            accentColor={colors.green}
            onChange={(e, d) => {
              if (Platform.OS === 'android') setOpen(false);
              if (e.type === 'set' && d) onChange(format(d));
              if (e.type === 'dismissed') setOpen(false);
            }}
          />
          {Platform.OS === 'ios' && <Button small variant="outline" title="OK" onPress={() => { if (!value) onChange(format(asDate())); setOpen(false); }} />}
        </View>
      )}
      <FieldMessage names={name ? [name] : []} />
    </FieldBox>
  );
}

export const styles = StyleSheet.create({
  screen: { padding: 16, paddingBottom: 48, gap: 14 },
  heading: { marginBottom: 2 },
  h1: { fontSize: 29, fontWeight: '800', letterSpacing: -1, color: colors.ink, lineHeight: 33 },
  subtitle: { color: colors.muted, marginTop: 6, fontSize: 15, lineHeight: 21 },
  h2: { fontSize: 20, fontWeight: '800', color: colors.ink, letterSpacing: -0.4 },
  h3: { fontSize: 17, fontWeight: '800', color: colors.ink },
  p: { color: colors.ink, fontSize: 15, lineHeight: 22 },
  card: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, borderRadius: radius.card, padding: 18, gap: 10, ...shadow },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  empty: { padding: 20, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.dashed, borderRadius: radius.lg, backgroundColor: '#fbfdfb' },
  notice: { borderRadius: radius.md, padding: 12 },
  button: { flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, paddingVertical: 12, paddingHorizontal: 16, alignSelf: 'flex-start', borderWidth: 1, borderColor: 'transparent' },
  buttonSmall: { paddingVertical: 8, paddingHorizontal: 11 },
  buttonText: { fontWeight: '800', fontSize: 15 },
  pill: { borderRadius: radius.pill, paddingVertical: 5, paddingHorizontal: 9, alignSelf: 'flex-start' },
  pillText: { fontSize: 11, fontWeight: '800' },
  recipientChip: { backgroundColor: colors.sage, borderRadius: radius.pill, paddingVertical: 5, paddingHorizontal: 9, alignSelf: 'flex-start' },
  recipientChipText: { color: colors.green, fontSize: 11, fontWeight: '800' },
  tag: { backgroundColor: colors.sage, borderRadius: 7, paddingVertical: 5, paddingHorizontal: 8 },
  tagText: { color: colors.green, fontWeight: '800', fontSize: 12 },
  avatar: { backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center' },
  field: { borderTopWidth: 1, borderTopColor: colors.line, paddingVertical: 11 },
  fieldLabel: { color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.8, fontSize: 10, fontWeight: '800' },
  fieldValue: { fontSize: 15, fontWeight: '700', color: colors.ink, marginTop: 3 },
  careBar: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: 11, gap: 8 },
  careLabel: { fontWeight: '800', color: colors.forest, fontSize: 13 },
  choice: { borderWidth: 1, borderColor: colors.line, backgroundColor: '#fff', borderRadius: 9, paddingVertical: 8, paddingHorizontal: 12 },
  choiceSelected: { backgroundColor: colors.green, borderColor: colors.green },
  choiceText: { color: colors.green, fontWeight: '800', fontSize: 13 },
  formItem: { gap: 5 },
  fieldError: { color: colors.danger, fontSize: 12.5, fontWeight: '700', marginTop: 2 },
  inputBad: { borderWidth: 2, borderColor: colors.danger },
  fieldBad: { borderWidth: 2, borderColor: colors.danger, borderRadius: radius.md, padding: 4 },
  label: { fontSize: 12, fontWeight: '800', color: colors.ink },
  input: { borderWidth: 1, borderColor: colors.inputLine, borderRadius: radius.sm, paddingHorizontal: 11, paddingVertical: 10, color: colors.ink, backgroundColor: '#fff', fontSize: 15 },
  pickerBox: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
});
