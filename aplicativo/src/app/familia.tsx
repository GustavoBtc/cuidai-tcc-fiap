import { Text, View } from 'react-native';
import { Avatar, Button, Card, Heading, P, Screen, SectionHead, Tag } from '@/components/ui';
import { roleText, sharedPeople } from '@/lib/logic';
import { useStore } from '@/store';
import { colors } from '@/theme';

export default function Family() {
  const { state, openSheet } = useStore();
  return (
    <Screen>
      <Heading title="Família" subtitle="Você vê só os familiares que cuidam das mesmas pessoas que você."
        action={<Button icon="person-add-outline" title="Adicionar familiar" onPress={() => openSheet({ kind: 'member' })} />} />
      {sharedPeople(state).map(p => {
        const confirmed = state.tasks.filter(t => t.ownerId === p.id && t.status === 'accepted').length;
        return (
          <Card key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 13 }}>
            <Avatar name={p.name} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: colors.ink }}>{p.name}</Text>
              <P muted small>{roleText(p.role)} · {confirmed} compromisso(s) confirmado(s)</P>
            </View>
            {p.id === state.activeUser ? <Tag>Você</Tag> : null}
          </Card>
        );
      })}
      <Card>
        <SectionHead title="Cuidado compartilhado" small />
        <P>Cada familiar enxerga apenas as pessoas cuidadas que lhe foram liberadas; compromissos, medicamentos e documentos delas são comuns a todos que têm acesso. Troque de pessoa em “Mais” para simular outro familiar. Esta versão ainda não tem login nem sincroniza celulares.</P>
      </Card>
    </Screen>
  );
}
