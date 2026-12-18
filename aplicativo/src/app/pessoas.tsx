import { router } from 'expo-router';
import { Button, Card, Heading, P, Screen, SectionHead, Tag } from '@/components/ui';
import { visibleRecipients } from '@/lib/logic';
import { useStore } from '@/store';
import { colors } from '@/theme';

export default function Recipients() {
  const { state, update, openSheet } = useStore();
  return (
    <Screen>
      <Heading title="Pessoas cuidadas" subtitle="Mantenha os registros de cada pessoa separados e escolha uma delas no filtro das telas."
        action={<Button icon="add" title="Adicionar pessoa cuidada" onPress={() => openSheet({ kind: 'recipient' })} />} />
      {visibleRecipients(state).map(p => (
        <Card key={p.id} style={{ borderLeftWidth: 4, borderLeftColor: colors.green }}>
          <SectionHead title={p.name} right={<Button small variant="ghost" title="Editar" onPress={() => openSheet({ kind: 'recipient', id: p.id })} />} />
          <P muted small>{p.relation}</P>
          {p.note ? <P>{p.note}</P> : null}
          <P muted small>
            {state.tasks.filter(t => t.recipientId === p.id).length} compromisso(s) · {state.medications.filter(m => m.recipientId === p.id).length} medicamento(s) · {state.libraryDocs.filter(d => d.recipientId === p.id).length} documento(s)
          </P>
          {state.activeRecipient === p.id
            ? <Tag>Filtro ativo</Tag>
            : <Button small variant="outline" title="Ver cuidados" onPress={() => { update(s => { s.activeRecipient = p.id; }); router.navigate('/'); }} />}
        </Card>
      ))}
    </Screen>
  );
}
