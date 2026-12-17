import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { TaskRow } from '@/components/domain';
import { Button, Choice, Empty, Heading, Screen, styles } from '@/components/ui';
import { orderedTasks, type TaskStatus } from '@/lib/logic';
import { useStore } from '@/store';

type Filter = 'all' | TaskStatus;
const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'unassigned', label: 'Sem responsável' },
  { value: 'pending', label: 'Aguardando aceite' },
  { value: 'accepted', label: 'Confirmados' },
  { value: 'done', label: 'Concluídos' },
];

export default function Tasks() {
  const { state, openSheet } = useStore();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const q = query.toLocaleLowerCase('pt-BR');
  const list = orderedTasks(state)
    .filter(t => filter === 'all' || t.status === filter)
    .filter(t => (t.title + ' ' + t.place).toLocaleLowerCase('pt-BR').includes(q));

  return (
    <Screen careBar>
      <Heading title="Compromissos" subtitle="Cada tarefa mostra quem foi convidado, quem confirmou e o que levar."
        action={<Button icon="add" title="Novo compromisso" onPress={() => openSheet({ kind: 'task' })} />} />
      <TextInput value={query} onChangeText={setQuery} placeholder="Buscar compromisso" placeholderTextColor="#8a9c94"
        accessibilityLabel="Buscar compromisso" style={styles.input} clearButtonMode="while-editing" />
      <Choice options={FILTERS} value={filter} onChange={setFilter} />
      <View style={{ gap: 9 }}>
        {list.length ? list.map(t => <TaskRow key={t.id} task={t} />) : <Empty>Nenhum compromisso encontrado.</Empty>}
      </View>
    </Screen>
  );
}
