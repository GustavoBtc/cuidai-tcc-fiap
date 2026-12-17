import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { confirmAction } from '@/lib/confirm';
import { openDoc } from '@/components/domain';
import { Button, Card, DetailField, Empty, P, RecipientChip, Row, Screen, SectionHead, StatusBadge } from '@/components/ui';
import { shareText, deleteFiles } from '@/lib/files';
import {
  acceptTask, declineTask, displayDate, findTask, personName, recipientName, removeTaskDoc, replaceTask,
  statusText, taskIcs, taskPermissions, taskSummary, toggleTaskDoc,
} from '@/lib/logic';
import { useStore } from '@/store';
import { colors } from '@/theme';

export default function TaskDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, update, openSheet, toast } = useStore();
  const t = findTask(state, id);

  if (!t) return <Screen><Empty>Compromisso não encontrado. Ele pode ter sido removido ao reiniciar a demonstração.</Empty></Screen>;

  const can = taskPermissions(state, t);
  const editable = t.status !== 'done';
  const proof = t.proofDocumentId ? state.libraryDocs.find(d => d.id === t.proofDocumentId) : undefined;

  const copy = async () => { await Clipboard.setStringAsync(taskSummary(state, t)); toast('Resumo copiado.'); };
  const whatsapp = async () => {
    try { await Linking.openURL('https://wa.me/?text=' + encodeURIComponent(taskSummary(state, t))); toast('O WhatsApp abriu com o resumo. O envio depende de você.'); }
    catch { toast('Não foi possível abrir o WhatsApp.'); }
  };
  const ics = async () => {
    try { await shareText('compromisso-cuidai.ics', taskIcs(state, t), 'text/calendar'); }
    catch (err) { toast(err instanceof Error ? err.message : 'Não foi possível gerar o lembrete.'); }
  };
  const removeDoc = (docId: string, name: string) =>
    confirmAction('Remover item', `Remover “${name}” deste compromisso?`, 'Remover',
      () => { let uris: string[] = []; if (update(s => { uris = removeTaskDoc(s, t.id, docId); })) deleteFiles(uris); });

  return (
    <Screen>
      <Stack.Screen options={{ title: t.title }} />
      <Card>
        <Row>
          <RecipientChip name={recipientName(state, t.recipientId)} />
          <StatusBadge status={t.status} />
          <View style={{ flex: 1 }} />
          {editable ? <Button small variant="ghost" icon="create-outline" title="Editar" onPress={() => openSheet({ kind: 'task', id: t.id })} /> : null}
        </Row>
        <Text style={s.title}>{t.title}</Text>
        <P muted>{displayDate(t.date)} às {t.time} · {t.place}</P>
        <View>
          <DetailField label="Responsável" value={t.ownerId ? personName(state, t.ownerId) : t.inviteeId ? 'Aguardando ' + personName(state, t.inviteeId) : 'Ainda sem pessoa responsável'} />
          <DetailField label="Substituto" value={personName(state, t.backupId)} />
          <DetailField label="Observação logística" value={t.note || 'Nenhuma observação'} />
          <DetailField label="Estado" value={statusText(t)} />
        </View>

        {(can.accept || can.decline || can.replace || can.finish) ? (
          <Row>
            {can.accept ? <Button icon="hand-right-outline" title="Assumir compromisso" onPress={() => update(s => acceptTask(s, t.id))} /> : null}
            {can.finish ? <Button icon="checkmark-done" title="Concluir" onPress={() => openSheet({ kind: 'outcome', taskId: t.id })} /> : null}
            {can.decline ? <Button variant="warn" title="Não posso ir" onPress={() => update(s => declineTask(s, t.id))} /> : null}
            {can.replace ? <Button variant="outline" title="Pedir substituição" onPress={() => update(s => replaceTask(s, t.id))} /> : null}
          </Row>
        ) : editable ? (
          <P muted small>Você está vendo como {personName(state, state.activeUser)}. Para assumir ou concluir, troque de pessoa em “Mais”.</P>
        ) : null}

        <Row>
          <Button small variant="outline" icon="copy-outline" title="Copiar resumo" onPress={copy} />
          <Button small variant="outline" icon="logo-whatsapp" title="WhatsApp" onPress={whatsapp} />
          <Button small variant="outline" icon="calendar-outline" title="Lembrete" onPress={ics} />
        </Row>
      </Card>

      <Card>
        <SectionHead title="Documentos necessários" small
          right={editable ? <Button small variant="ghost" icon="add" title="Adicionar" onPress={() => openSheet({ kind: 'document', taskId: t.id })} /> : null} />
        {t.documents.length ? t.documents.map(d => {
          const lib = d.libraryDocId ? state.libraryDocs.find(x => x.id === d.libraryDocId) : undefined;
          const file = lib || (d.fileUri ? d : undefined);
          return (
            <View key={d.id} style={s.docItem}>
              <Pressable style={s.check} disabled={!editable} onPress={() => update(s2 => toggleTaskDoc(s2, t.id, d.id))}
                accessibilityRole="checkbox" accessibilityState={{ checked: d.checked, disabled: !editable }} accessibilityLabel={d.name}>
                <Ionicons name={d.checked ? 'checkbox' : 'square-outline'} size={22} color={colors.green} />
                <Text style={[s.docName, d.checked && s.docDone]}>{d.name}</Text>
              </Pressable>
              {file ? <Button small variant="ghost" title="Abrir" onPress={() => openDoc({ ...file, name: d.name }, toast)} /> : null}
              {editable ? (
                <Pressable onPress={() => removeDoc(d.id, d.name)} hitSlop={10} accessibilityLabel={`Remover ${d.name}`}>
                  <Ionicons name="close" size={20} color={colors.muted} />
                </Pressable>
              ) : null}
            </View>
          );
        }) : <P muted small>Nenhum documento indicado nesta tarefa.</P>}
        {t.outcome || proof ? (
          <View style={s.noteBox}>
            <Text style={{ fontWeight: '800', color: colors.ink }}>Atualização após o compromisso</Text>
            {t.outcome ? <P>{t.outcome}</P> : null}
            {proof ? <Button small variant="outline" icon="document-text-outline" title="Ver comprovante" onPress={() => openDoc(proof, toast)} /> : null}
          </View>
        ) : null}
      </Card>
    </Screen>
  );
}

const s = StyleSheet.create({
  title: { fontSize: 24, fontWeight: '800', color: colors.ink, letterSpacing: -0.5, lineHeight: 28 },
  docItem: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, borderTopColor: colors.line, paddingVertical: 10 },
  check: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9 },
  docName: { fontSize: 15, color: colors.ink, flex: 1 },
  docDone: { textDecorationLine: 'line-through', color: colors.muted },
  noteBox: { backgroundColor: '#f3f7f2', borderRadius: 10, padding: 12, gap: 6 },
});
