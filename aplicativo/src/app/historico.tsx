import { StyleSheet, Text, View } from 'react-native';
import { Card, Empty, Heading, P, RecipientChip, Screen } from '@/components/ui';
import { displayStamp, personName, recipientName, shown } from '@/lib/logic';
import { useStore } from '@/store';
import { colors } from '@/theme';

export default function Activity() {
  const { state } = useStore();
  const rows = state.activity.filter(a => a.recipientId ? shown(state, a.recipientId) : a.actorId === state.activeUser);
  return (
    <Screen careBar>
      <Heading title="Histórico" subtitle="Veja os registros e quem fez cada atualização nesta demonstração." />
      <Card>
        {rows.length ? rows.map((a, i) => (
          <View key={a.id} style={[s.row, i > 0 && s.border]}>
            <View style={s.dot} />
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={s.title}>{a.title}</Text>
              {a.recipientId ? <RecipientChip name={recipientName(state, a.recipientId)} /> : null}
              <P>{a.detail}</P>
              <P muted small>{displayStamp(a.at)}{a.actorId ? ' · registrado por ' + personName(state, a.actorId) : ''}</P>
            </View>
          </View>
        )) : <Empty>Nenhuma atividade registrada.</Empty>}
      </Card>
    </Screen>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, paddingVertical: 12 },
  border: { borderTopWidth: 1, borderTopColor: colors.line },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.green2, marginTop: 6 },
  title: { fontWeight: '800', color: colors.ink, fontSize: 15 },
});
