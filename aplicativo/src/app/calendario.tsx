import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { TaskRow } from '@/components/domain';
import { Button, Card, Empty, Heading, Row, Screen, SectionHead } from '@/components/ui';
import { displayDate, isoDate, monthTitle, shown, today, type TaskStatus } from '@/lib/logic';
import { useStore } from '@/store';
import { colors } from '@/theme';

const WEEKDAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const dotColor = (st: TaskStatus) => (st === 'pending' || st === 'unassigned' ? colors.amber : st === 'done' ? '#9aaba3' : colors.green);

export default function Calendar() {
  const { state } = useStore();
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [selected, setSelected] = useState(today());
  const y = month.getFullYear(), m = month.getMonth();
  const offset = (new Date(y, m, 1).getDay() + 6) % 7;
  const count = new Date(y, m + 1, 0).getDate();
  const tasks = state.tasks.filter(t => shown(state, t.recipientId));
  const cells: (string | null)[] = [...Array(offset).fill(null), ...Array.from({ length: count }, (_, i) => isoDate(new Date(y, m, i + 1)))];
  while (cells.length % 7) cells.push(null);
  const dayTasks = tasks.filter(t => t.date === selected).sort((a, b) => a.time.localeCompare(b.time));
  const go = (delta: number) => setMonth(new Date(y, m + delta, 1));

  return (
    <Screen careBar>
      <Heading title="Calendário" subtitle="Veja quando cada compromisso acontece e toque no dia para ver os detalhes." />
      <Card>
        <View style={s.top}>
          <Text style={s.month}>{monthTitle(month)}</Text>
          <Row>
            <Button small variant="outline" icon="chevron-back" title="" label="Mês anterior" onPress={() => go(-1)} />
            <Button small variant="outline" title="Hoje" onPress={() => { const d = new Date(); setMonth(new Date(d.getFullYear(), d.getMonth(), 1)); setSelected(today()); }} />
            <Button small variant="outline" icon="chevron-forward" title="" label="Próximo mês" onPress={() => go(1)} />
          </Row>
        </View>
        <View style={s.grid}>
          {WEEKDAYS.map(w => <Text key={w} style={s.weekday}>{w}</Text>)}
          {cells.map((iso, i) => {
            if (!iso) return <View key={'b' + i} style={s.cell} />;
            const items = tasks.filter(t => t.date === iso);
            const isSel = iso === selected, isToday = iso === today();
            return (
              <Pressable key={iso} onPress={() => setSelected(iso)} style={s.cell}
                accessibilityRole="button" accessibilityLabel={`${displayDate(iso)}, ${items.length} compromisso(s)`} accessibilityState={{ selected: isSel }}>
                <View style={[s.day, isToday && s.today, isSel && s.selected]}>
                  <Text style={[s.num, isSel && { color: '#fff' }]}>{Number(iso.slice(8))}</Text>
                  <View style={s.dots}>
                    {items.slice(0, 3).map(t => <View key={t.id} style={[s.dot, { backgroundColor: isSel ? '#fff' : dotColor(t.status) }]} />)}
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
      </Card>
      <Card>
        <SectionHead title={displayDate(selected)} right={<Button small variant="ghost" title="Lista" onPress={() => router.navigate('/compromissos')} />} />
        {dayTasks.length ? dayTasks.map(t => <TaskRow key={t.id} task={t} />) : <Empty>Nenhum compromisso neste dia.</Empty>}
      </Card>
    </Screen>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  month: { fontSize: 20, fontWeight: '800', color: colors.ink, textTransform: 'capitalize', flexShrink: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: { width: `${100 / 7}%`, textAlign: 'center', color: colors.muted, fontSize: 11, fontWeight: '800', textTransform: 'uppercase', paddingVertical: 6 },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, padding: 2 },
  day: { flex: 1, borderRadius: 10, borderWidth: 1, borderColor: colors.line, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', gap: 3 },
  today: { borderColor: colors.green, borderWidth: 2 },
  selected: { backgroundColor: colors.green, borderColor: colors.green },
  num: { fontSize: 13, fontWeight: '800', color: colors.ink },
  dots: { flexDirection: 'row', gap: 2, height: 5 },
  dot: { width: 5, height: 5, borderRadius: 3 },
});
