import Ionicons from '@expo/vector-icons/Ionicons';
import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { confirmAction } from '@/lib/confirm';
import { Button, Card, Choice, Logo, P, Screen, SectionHead, type IconName } from '@/components/ui';
import { current, roleText, switchUser } from '@/lib/logic';
import { useStore } from '@/store';
import { colors, radius } from '@/theme';

const LINKS: { href: Href; label: string; hint: string; icon: IconName }[] = [
  { href: '/calendario', label: 'Calendário', hint: 'Compromissos do mês', icon: 'calendar-outline' },
  { href: '/familia', label: 'Família', hint: 'Quem divide o cuidado', icon: 'people-outline' },
  { href: '/pessoas', label: 'Pessoas cuidadas', hint: 'Registros separados por pessoa', icon: 'heart-outline' },
  { href: '/documentos', label: 'Documentos', hint: 'Receitas, laudos e comprovantes', icon: 'folder-open-outline' },
  { href: '/alertas', label: 'Alertas', hint: 'Lembretes no celular', icon: 'notifications-outline' },
  { href: '/historico', label: 'Histórico', hint: 'Quem fez cada atualização', icon: 'time-outline' },
  { href: '/projeto', label: 'O projeto', hint: 'Sobre o protótipo do TCC', icon: 'information-circle-outline' },
];

export default function More() {
  const { state, update, toast, reset } = useStore();
  const me = current(state);

  const confirmReset = () =>
    confirmAction('Reiniciar demonstração', 'Apagar alterações locais e reiniciar os dados fictícios?', 'Reiniciar',
      () => { reset(); router.navigate('/'); });

  return (
    <Screen>
      <View style={s.brand}>
        <Logo size={56} />
        <View style={{ flex: 1 }}>
          <Text style={s.brandName}>Cuidaí</Text>
          <Text style={s.brandSub}>{me.name} · {roleText(me.role).toLowerCase()}</Text>
        </View>
      </View>

      <Card>
        <SectionHead title="Visualizar como" small />
        <P muted small>Troque de pessoa para simular o aceite de uma tarefa por outro familiar.</P>
        <Choice
          options={state.people.map(p => ({ value: p.id, label: p.name }))}
          value={state.activeUser}
          onChange={id => { update(s => switchUser(s, id)); toast('Você está visualizando como ' + (state.people.find(p => p.id === id)?.name || '') + '.'); }}
        />
      </Card>

      <View style={s.menu}>
        {LINKS.map((l, i) => (
          <Pressable key={l.label} onPress={() => router.push(l.href)} accessibilityRole="button"
            style={({ pressed }) => [s.item, i > 0 && s.itemBorder, pressed && { backgroundColor: colors.rowActive }]}>
            <View style={s.icon}><Ionicons name={l.icon} size={20} color={colors.green} /></View>
            <View style={{ flex: 1 }}>
              <Text style={s.itemLabel}>{l.label}</Text>
              <Text style={s.itemHint}>{l.hint}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
        ))}
      </View>

      <Button variant="warn" icon="refresh" title="Reiniciar demonstração" onPress={confirmReset} />
      <P muted small>Protótipo acadêmico. Use apenas dados fictícios: os registros ficam somente neste celular.</P>
    </Screen>
  );
}

const s = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.forest, borderRadius: radius.card, padding: 16 },
  brandName: { color: '#fff', fontSize: 22, fontWeight: '800', letterSpacing: -0.5 },
  brandSub: { color: colors.sideText, fontSize: 13, marginTop: 2 },
  menu: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: radius.card, overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, paddingHorizontal: 14 },
  itemBorder: { borderTopWidth: 1, borderTopColor: colors.line },
  icon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center' },
  itemLabel: { fontWeight: '800', fontSize: 15, color: colors.ink },
  itemHint: { fontSize: 12, color: colors.muted, marginTop: 1 },
});
