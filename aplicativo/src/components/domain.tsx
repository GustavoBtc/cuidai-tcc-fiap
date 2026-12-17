import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { openFile, pickDocument, pickFromGallery, takePhoto, type PickedFile } from '@/lib/files';
import {
  displayDate, displayStamp, findMed, recipientName, responsibleText,
  type Dose, type LibraryDoc, type MedLog, type Task,
} from '@/lib/logic';
import { useStore } from '@/store';
import { colors, radius } from '@/theme';
import { Button, Label, RecipientChip, Row, StatusBadge } from './ui';

export function TaskRow({ task }: { task: Task }) {
  const { state } = useStore();
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/compromisso/[id]', params: { id: task.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${task.title}, ${displayDate(task.date)} às ${task.time}`}
      style={({ pressed }) => [s.taskRow, pressed && { backgroundColor: colors.rowActive, borderColor: '#83baa0' }]}
    >
      <View style={{ flex: 1, gap: 3 }}>
        <RecipientChip name={recipientName(state, task.recipientId)} />
        <Text style={s.taskTitle}>{task.title}</Text>
        <Text style={s.small}>{displayDate(task.date)} às {task.time} · {task.place}</Text>
        <Text style={s.small}>{responsibleText(state, task)}</Text>
      </View>
      <View style={{ alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <StatusBadge status={task.status} />
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </View>
    </Pressable>
  );
}

export function DoseRow({ dose, compact }: { dose: Dose; compact?: boolean }) {
  const { state, openSheet } = useStore();
  const m = dose.med;
  return (
    <View style={s.routineRow}>
      <View style={{ flex: 1 }}>
        <Text style={s.bold}>{compact ? m.name : `${dose.time} · ${m.name}`}</Text>
        <Text style={s.small}>{recipientName(state, m.recipientId)}{compact ? ` · ${dose.time}` : ''}</Text>
        <Text style={s.small}>{m.doseQuantity} {m.unit}{compact ? '' : ` · saldo ${m.stock}`}</Text>
      </View>
      {dose.done
        ? <StatusBadge status="done" label="Tomada registrada" />
        : <Button small variant={compact ? 'outline' : 'primary'} title={compact ? 'Confirmar' : 'Confirmar dose'}
            onPress={() => openSheet({ kind: 'medEvent', type: 'dose', medicationId: m.id, doseKey: dose.key })} />}
    </View>
  );
}

export function MedLogRow({ entry }: { entry: MedLog }) {
  const { state, toast } = useStore();
  const m = findMed(state, entry.medicationId);
  const doc = entry.documentId ? state.libraryDocs.find(d => d.id === entry.documentId) : undefined;
  return (
    <View style={s.routineRow}>
      <View style={{ flex: 1 }}>
        <Text style={s.bold}>{entry.type === 'purchase' ? 'Compra registrada' : 'Dose tomada'} · {m?.name || 'Medicamento removido'}</Text>
        <Text style={s.small}>{recipientName(state, entry.recipientId || m?.recipientId || '')}</Text>
        <Text style={s.small}>{displayStamp(entry.at)} · {entry.quantity} {m?.unit || 'unidade(s)'}{entry.note ? ' · ' + entry.note : ''}</Text>
      </View>
      {doc ? <Button small variant="outline" title="Comprovante" onPress={() => openDoc(doc, toast)} /> : null}
    </View>
  );
}

export async function openDoc(doc: { fileUri?: string; fileName?: string; mimeType?: string; name?: string }, toast: (m: string) => void) {
  if (!doc.fileUri) { toast('Este item não possui arquivo.'); return; }
  try { await openFile({ fileUri: doc.fileUri, fileName: doc.fileName || '', mimeType: doc.mimeType || '' }, doc.name); }
  catch (err) { toast(err instanceof Error ? err.message : 'Não foi possível abrir o arquivo.'); }
}

export function LibraryDocMeta({ doc }: { doc: LibraryDoc }) {
  const { state } = useStore();
  const task = doc.taskId ? state.tasks.find(t => t.id === doc.taskId) : undefined;
  const med = doc.medicationId ? findMed(state, doc.medicationId) : undefined;
  return (
    <Text style={s.small}>
      {doc.category} · {doc.fileName}{task ? ' · ' + task.title : ''}{med ? ' · ' + med.name : ''}
    </Text>
  );
}

/** Escolha de anexo: arquivo (PDF/imagem), câmera ou galeria. */
export function AttachmentPicker({ label, value, onChange, hint }: {
  label: string; value: PickedFile | null; onChange: (f: PickedFile | null) => void; hint?: string;
}) {
  const { toast } = useStore();
  const run = async (fn: () => Promise<PickedFile | null>) => {
    try { const f = await fn(); if (f) onChange(f); }
    catch (err) { toast(err instanceof Error ? err.message : 'Não foi possível anexar o arquivo.'); }
  };
  return (
    <View style={{ gap: 6 }}>
      <Label>{label}</Label>
      {value ? (
        <View style={s.attached}>
          <Ionicons name={value.mimeType === 'application/pdf' ? 'document-text-outline' : 'image-outline'} size={20} color={colors.green} />
          <Text style={{ flex: 1, color: colors.ink }} numberOfLines={1}>{value.name}</Text>
          <Button small variant="ghost" title="Remover" onPress={() => onChange(null)} />
        </View>
      ) : (
        <Row>
          <Button small variant="outline" icon="camera-outline" title="Tirar foto" onPress={() => run(takePhoto)} />
          <Button small variant="outline" icon="document-attach-outline" title="PDF ou arquivo" onPress={() => run(pickDocument)} />
          <Button small variant="outline" icon="images-outline" title="Galeria" onPress={() => run(pickFromGallery)} />
        </Row>
      )}
      {hint ? <Text style={s.small}>{hint}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  taskRow: { flexDirection: 'row', gap: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: '#fff', borderRadius: radius.lg, padding: 14 },
  taskTitle: { fontSize: 16, fontWeight: '800', color: colors.ink },
  small: { fontSize: 12, color: colors.muted, lineHeight: 17 },
  bold: { fontWeight: '800', color: colors.ink, fontSize: 15 },
  routineRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: colors.line, paddingVertical: 12 },
  attached: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.sage, borderRadius: radius.sm, paddingLeft: 10 },
});
