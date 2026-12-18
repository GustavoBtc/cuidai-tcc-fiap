import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { DoseRow, TaskRow } from '@/components/domain';
import { Button, Card, Empty, Logo, Notice, P, Screen, SectionHead, B } from '@/components/ui';
import { current, dosesOn, lowStockMeds, orderedTasks, stockMessage, today } from '@/lib/logic';
import { useStore } from '@/store';
import { colors, radius } from '@/theme';

export default function Home() {
  const { state } = useStore();
  const tasks = orderedTasks(state);
  const upcoming = tasks.filter(t => t.status !== 'done').slice(0, 3);
  const open = tasks.filter(t => t.status === 'pending' || t.status === 'unassigned').length;
  const accepted = tasks.filter(t => t.status === 'accepted').length;
  const done = tasks.filter(t => t.status === 'done').length;
  const doses = dosesOn(state);
  const pending = doses.filter(d => !d.done);
  const lowMeds = lowStockMeds(state);
  const todayTasks = tasks.filter(t => t.date === today() && t.status !== 'done');

  return (
    <Screen careBar>
      <View style={s.hero}>
        <View style={s.heroCircle} />
        <View style={{ flex: 1 }}>
          <Text style={s.eyebrow}>CUIDADO COMPARTILHADO</Text>
          <Text style={s.heroTitle}>Olá, {current(state).name}.</Text>
          <Text style={s.heroText}>Veja os próximos compromissos, quem confirmou e o que ainda precisa de uma pessoa responsável.</Text>
        </View>
        <Logo size={84} />
      </View>

      <View style={s.stats}>
        <Stat value={open} label="aguardando responsável" />
        <Stat value={accepted} label="confirmados" />
        <Stat value={done} label="concluídos" />
      </View>

      {lowMeds.length ? (
        <Card>
          <SectionHead title="Medicamentos acabando" right={<Button small variant="ghost" title="Ver" onPress={() => router.navigate('/medicamentos')} />} />
          {lowMeds.map(m => <Notice key={m.id}>{stockMessage(m)}</Notice>)}
        </Card>
      ) : null}

      <Card>
        <SectionHead title="Próximos compromissos" right={<Button small variant="ghost" title="Ver todos" onPress={() => router.navigate('/compromissos')} />} />
        {upcoming.length ? upcoming.map(t => <TaskRow key={t.id} task={t} />) : <Empty>Nenhum compromisso próximo.</Empty>}
      </Card>

      <Card>
        <SectionHead title="Medicamentos hoje" right={<Button small variant="ghost" title="Ver rotina" onPress={() => router.navigate('/rotina')} />} />
        <P><B>{pending.length}</B> dose(s) pendente(s) · <B>{todayTasks.length}</B> compromisso(s) hoje.</P>
        {pending.length
          ? pending.slice(0, 3).map(d => <DoseRow key={d.key} dose={d} compact />)
          : <Notice kind="good">Todas as doses previstas para hoje foram registradas.</Notice>}
      </Card>

      <Card>
        <SectionHead title="Como a família se organiza" />
        <P>Registre compromissos, confirme quem vai cuidar e acompanhe a rotina de exemplo em um só lugar.</P>
      </Card>
    </Screen>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={s.stat}>
      <Text style={s.statValue}>{value}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  hero: { backgroundColor: colors.forest, borderRadius: radius.hero, padding: 22, flexDirection: 'row', alignItems: 'center', gap: 12, overflow: 'hidden' },
  heroCircle: { position: 'absolute', width: 230, height: 230, borderRadius: 115, borderWidth: 1, borderColor: 'rgba(255,255,255,0.13)', right: -80, top: -70, backgroundColor: colors.heroEnd, opacity: 0.55 },
  eyebrow: { color: colors.eyebrow, fontSize: 11, fontWeight: '800', letterSpacing: 1.3 },
  heroTitle: { color: '#fff', fontSize: 30, fontWeight: '800', letterSpacing: -1, marginTop: 8, marginBottom: 8 },
  heroText: { color: colors.heroText, fontSize: 14, lineHeight: 20 },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 15, padding: 14 },
  statValue: { fontSize: 27, fontWeight: '800', color: colors.green },
  statLabel: { fontSize: 12, color: colors.muted, marginTop: 2 },
});
