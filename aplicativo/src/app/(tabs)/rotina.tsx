import { DoseRow, MedLogRow, TaskRow } from '@/components/domain';
import { Card, Empty, Heading, P, Screen, SectionHead } from '@/components/ui';
import { dosesOn, orderedTasks, shown, today } from '@/lib/logic';
import { useStore } from '@/store';

export default function Daily() {
  const { state } = useStore();
  const doses = dosesOn(state);
  const tasksToday = orderedTasks(state).filter(t => t.date === today());
  const logs = state.medLog.filter(x => shown(state, x.recipientId) && x.date === today()).slice().reverse();

  return (
    <Screen careBar>
      <Heading title="Rotina diária" subtitle="Doses e compromissos de hoje, com baixa e histórico de exemplo." />
      <Card>
        <SectionHead title="Doses de hoje" right={<P muted small>{doses.filter(d => d.done).length}/{doses.length} registradas</P>} />
        {doses.length ? doses.map(d => <DoseRow key={d.key} dose={d} />) : <Empty>Nenhuma dose prevista para hoje.</Empty>}
      </Card>
      <Card>
        <SectionHead title="Compromissos de hoje" />
        {tasksToday.length ? tasksToday.map(t => <TaskRow key={t.id} task={t} />) : <Empty>Nenhum compromisso hoje.</Empty>}
      </Card>
      <Card>
        <SectionHead title="Doses e compras de hoje" />
        {logs.length ? logs.map(x => <MedLogRow key={x.id} entry={x} />) : <Empty>Nenhum registro hoje.</Empty>}
      </Card>
    </Screen>
  );
}
