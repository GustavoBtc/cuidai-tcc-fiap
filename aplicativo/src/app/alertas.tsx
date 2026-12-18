import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking } from 'react-native';
import { Button, Card, Heading, Notice, P, Row, Screen, SectionHead, B } from '@/components/ui';
import { shareText } from '@/lib/files';
import { displayStamp, medicationIcs, upcomingReminders } from '@/lib/logic';
import { notificationsSupported, permissionStatus, requestPermission, rescheduleAll, scheduledCount, sendTest } from '@/lib/notifications';
import { useStore } from '@/store';

const PERMISSION_TEXT = { granted: 'permitidas', denied: 'bloqueadas', undetermined: 'ainda não solicitadas' };

export default function Alerts() {
  const { state, toast } = useStore();
  const [permission, setPermission] = useState<keyof typeof PERMISSION_TEXT>('undetermined');
  const [count, setCount] = useState(0);
  const next = upcomingReminders(state).slice(0, 5);

  const refresh = useCallback(async () => {
    setPermission(await permissionStatus());
    setCount(await scheduledCount());
  }, []);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const allow = async () => {
    if (permission === 'denied') { Linking.openSettings(); return; }
    const ok = await requestPermission();
    if (ok) await rescheduleAll(state);
    await refresh();
    toast(ok ? 'Notificações permitidas. Lembretes agendados.' : 'Permissão não concedida.');
  };
  const test = async () => {
    if (!(await requestPermission())) { toast('Permita as notificações primeiro.'); return; }
    await sendTest();
    toast('Teste agendado para daqui a 5 segundos. Pode fechar o app.');
  };
  const exportIcs = async () => {
    try { await shareText('rotina-medicamentos-cuidai.ics', medicationIcs(state), 'text/calendar'); }
    catch (err) { toast(err instanceof Error ? err.message : 'Não foi possível gerar o arquivo.'); }
  };

  return (
    <Screen>
      <Heading title="Alertas" subtitle="O app agenda lembretes no próprio celular, que chegam mesmo com o Cuidaí fechado." />
      {!notificationsSupported ? (
        <Notice>Você está na prévia do navegador. Os lembretes no celular só funcionam no app (Expo Go ou APK). A lista abaixo mostra o que seria agendado.</Notice>
      ) : null}
      <Card style={!notificationsSupported ? { display: 'none' } : undefined}>
        <SectionHead title="Notificações" />
        <P>Situação: <B>{PERMISSION_TEXT[permission]}</B> · <B>{count}</B> lembrete(s) agendado(s).</P>
        <Row>
          <Button small icon="notifications-outline" title={permission === 'denied' ? 'Abrir configurações' : 'Permitir notificações'} onPress={allow} />
          <Button small variant="outline" title="Enviar teste" onPress={test} />
        </Row>
        <P muted small>São agendadas as doses pendentes dos próximos 7 dias, avisos de compromissos (1 dia e 1 hora antes) e, às 9h de cada dia, um aviso quando o saldo de um medicamento cobre 3 dias ou menos. A lista é refeita a cada alteração.</P>
      </Card>
      <Card>
        <SectionHead title="Próximos lembretes" />
        {next.length ? next.map(r => (
          <P key={r.id}><B>{displayStamp(r.date.toISOString())}</B> · {r.title}{'\n'}<P muted small>{r.body}</P></P>
        )) : <P muted>Nenhum lembrete nos próximos 7 dias.</P>}
      </Card>
      <Card>
        <SectionHead title="Calendário do celular" />
        <P>Também é possível exportar as doses dos próximos 7 dias e importar no aplicativo de calendário.</P>
        <Button small variant="outline" icon="calendar-outline" title="Exportar doses (.ics)" onPress={exportIcs} />
      </Card>
      <Notice>Lembretes de demonstração: não substituem alarmes críticos nem orientação médica. Use apenas dados fictícios.</Notice>
    </Screen>
  );
}
