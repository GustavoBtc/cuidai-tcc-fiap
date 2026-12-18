import { StyleSheet, Text, View } from 'react-native';
import { MedLogRow, openDoc } from '@/components/domain';
import { Button, Card, Empty, Heading, P, RecipientChip, Row, Screen, SectionHead, Tag } from '@/components/ui';
import { displayDate, frequencyLabel, isLowStock, medDays, WEEK_DAYS, medicationIcs, recipientName, shown, stockDaysLeft, stockStatus } from '@/lib/logic';
import { shareText } from '@/lib/files';
import { useStore } from '@/store';
import { colors } from '@/theme';

export default function Medications() {
  const { state, openSheet, toast } = useStore();
  const meds = state.medications.filter(m => shown(state, m.recipientId));
  const logs = state.medLog.filter(x => shown(state, x.recipientId)).slice().reverse();

  const exportIcs = async () => {
    try { await shareText('rotina-medicamentos-cuidai.ics', medicationIcs(state), 'text/calendar'); }
    catch (err) { toast(err instanceof Error ? err.message : 'Não foi possível gerar o arquivo.'); }
  };

  return (
    <Screen careBar>
      <Heading title="Medicamentos" subtitle="Cadastre a prescrição de exemplo, acompanhe horários e saldo." />
      <Row>
        <Button icon="add" title="Cadastrar medicamento" onPress={() => openSheet({ kind: 'med' })} />
        <Button variant="outline" small icon="calendar-outline" title="Exportar para calendário" onPress={exportIcs} />
      </Row>

      {meds.length ? meds.map(m => {
        const prescription = m.prescriptionDocumentId ? state.libraryDocs.find(d => d.id === m.prescriptionDocumentId) : undefined;
        const low = isLowStock(m);
        return (
          <Card key={m.id}>
            <SectionHead title={m.name} right={<Button small variant="ghost" title="Editar" onPress={() => openSheet({ kind: 'med', id: m.id })} />} />
            <RecipientChip name={recipientName(state, m.recipientId)} />
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
              <Text style={[s.stock, low && { color: colors.amber }]}>{m.stock}</Text>
              <Text style={{ color: colors.muted }}>{m.unit}</Text>
              {low ? <Text style={s.lowText}>{stockStatus(m) === 'out' ? '· acabou' : `· acabando (cerca de ${stockDaysLeft(m)} dia(s))`}</Text> : null}
            </View>
            <P muted small>Disponíveis · {m.doseQuantity} por dose</P>
            <P muted small>{frequencyLabel(medDays(m))}{medDays(m).length < 7 ? ' · ' + WEEK_DAYS.filter(d => medDays(m).includes(d.value)).map(d => d.short).join(', ') : ''}</P>
            <Row>{m.times.map(t => <Tag key={t}>{t}</Tag>)}</Row>
            <P muted small>Prescrição: {displayDate(m.prescribedOn)}{m.endsOn ? ' até ' + displayDate(m.endsOn) : ''}</P>
            {m.note ? <P muted small>{m.note}</P> : null}
            <Row>
              <Button small title="Registrar compra" onPress={() => openSheet({ kind: 'medEvent', type: 'purchase', medicationId: m.id })} />
              {prescription ? <Button small variant="outline" icon="document-text-outline" title="Abrir receita" onPress={() => openDoc(prescription, toast)} /> : null}
              <Button small variant="outline" title={prescription ? 'Trocar receita' : 'Anexar receita'} onPress={() => openSheet({ kind: 'document', medicationId: m.id })} />
            </Row>
          </Card>
        );
      }) : <Empty>Nenhum medicamento cadastrado.</Empty>}

      <Card>
        <SectionHead title="Histórico de doses e compras" />
        {logs.length ? logs.map(x => <MedLogRow key={x.id} entry={x} />) : <Empty>Nenhum registro ainda.</Empty>}
      </Card>
    </Screen>
  );
}

const s = StyleSheet.create({
  stock: { fontSize: 28, fontWeight: '800', color: colors.green },
  lowText: { color: colors.amber, fontWeight: '800', fontSize: 12 },
});
