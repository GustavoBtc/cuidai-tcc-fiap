import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { current, roleText } from '@/lib/logic';
import { useStore } from '@/store';
import { colors, radius } from '@/theme';
import { Avatar, Logo } from './ui';

/** Botão do topo à esquerda: mostra a inicial de quem está logado e abre o menu da conta. */
export function UserButton() {
  const { state, openSheet } = useStore();
  const me = current(state);
  return (
    <Pressable onPress={() => openSheet({ kind: 'user' })} hitSlop={8} style={{ marginRight: 16 }}
      accessibilityRole="button" accessibilityLabel={`Conta de ${me.name}`}>
      <View style={s.badge}><Text style={s.badgeText}>{me.name.slice(0, 1).toUpperCase()}</Text></View>
    </Pressable>
  );
}

/** Tela mostrada depois de "Sair da conta": escolher quem está usando o app. */
export function LoginScreen() {
  const { state, update, toast } = useStore();
  const insets = useSafeAreaInsets();
  const enter = (id: string) => {
    const name = state.people.find(p => p.id === id)?.name || '';
    update(d => { d.activeUser = id; d.signedOut = false; });
    toast(`Bem-vindo(a), ${name}.`);
  };
  return (
    <View style={[s.login, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 24 }]}>
      <Logo size={72} />
      <Text style={s.loginTitle}>Quem está usando o Cuidaí?</Text>
      <Text style={s.loginSub}>Você saiu da conta. Escolha seu nome para entrar de novo.</Text>
      <View style={{ alignSelf: 'stretch', gap: 10, marginTop: 8 }}>
        {state.people.map(p => (
          <Pressable key={p.id} onPress={() => enter(p.id)} accessibilityRole="button" accessibilityLabel={`Entrar como ${p.name}`}
            style={({ pressed }) => [s.person, pressed && { backgroundColor: colors.sage }]}>
            <Avatar name={p.name} size={44} />
            <View style={{ flex: 1 }}>
              <Text style={s.personName}>{p.name}</Text>
              <Text style={s.personRole}>{roleText(p.role)}</Text>
            </View>
          </Pressable>
        ))}
      </View>
      <Text style={s.note}>Protótipo acadêmico: não há senha. Os dados são fictícios e ficam só neste aparelho.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  badge: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: colors.green, fontWeight: '800', fontSize: 16 },
  login: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.cream, paddingHorizontal: 24, alignItems: 'center', gap: 10, zIndex: 50 },
  loginTitle: { fontSize: 24, fontWeight: '800', color: colors.ink, letterSpacing: -0.5, textAlign: 'center', marginTop: 8 },
  loginSub: { color: colors.muted, textAlign: 'center', lineHeight: 20 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: radius.card, padding: 12 },
  personName: { fontWeight: '800', fontSize: 16, color: colors.ink },
  personRole: { color: colors.muted, fontSize: 12, marginTop: 1 },
  note: { color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 10 },
});
