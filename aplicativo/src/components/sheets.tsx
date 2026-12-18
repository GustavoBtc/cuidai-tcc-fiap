import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { deleteFiles, storeFile, type PickedFile } from '@/lib/files';
import {
  addDays, addDocument, addMember, DOC_CATEGORIES, defaultRecipient, findMed, findTask, finishTask, MED_UNITS, PROOF_CATEGORIES,
  recipient, registerMedEvent, saveMedication, saveRecipient, saveTask, today, type Role, type StoredFile,
} from '@/lib/logic';
import { useStore, type Sheet } from '@/store';
import { colors } from '@/theme';
import { AttachmentPicker } from './domain';
import { Button, Choice, DateTimeField, Label, Notice, SelectField, TextField } from './ui';

export function SheetHost() {
  const { sheet, closeSheet } = useStore();
  return (
    <Modal
      visible={!!sheet}
      animationType="slide"
      presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : 'fullScreen'}
      onRequestClose={closeSheet}
    >
      {sheet ? <SheetBody sheet={sheet} /> : null}
    </Modal>
  );
}

function SheetBody({ sheet }: { sheet: Sheet }) {
  switch (sheet.kind) {
    case 'task': return <TaskForm id={sheet.id} />;
    case 'member': return <MemberForm />;
    case 'document': return <DocumentForm taskId={sheet.taskId} medicationId={sheet.medicationId} />;
    case 'outcome': return <OutcomeForm taskId={sheet.taskId} />;
    case 'med': return <MedicationForm id={sheet.id} />;
    case 'medEvent': return <MedEventForm type={sheet.type} medicationId={sheet.medicationId} doseKey={sheet.doseKey} />;
    case 'recipient': return <RecipientForm id={sheet.id} />;
  }
}

function Frame({ title, subtitle, children, onSave, saveLabel = 'Salvar', saving }: {
  title: string; subtitle: string; children: ReactNode; onSave: () => void; saveLabel?: string; saving?: boolean;
}) {
  const { closeSheet } = useStore();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[s.header, { paddingTop: Platform.OS === 'ios' ? 18 : insets.top + 12 }]}>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>{title}</Text>
          <Text style={s.subtitle}>{subtitle}</Text>
        </View>
        <Pressable onPress={closeSheet} accessibilityRole="button" accessibilityLabel="Fechar" hitSlop={12} style={s.close}>
          <Ionicons name="close" size={22} color={colors.ink} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        <Button variant="outline" title="Cancelar" onPress={closeSheet} />
        <Button title={saving ? 'Salvando…' : saveLabel} onPress={onSave} disabled={saving} />
      </View>
    </KeyboardAvoidingView>
  );
}

/** Copia o anexo para o app; mostra a mensagem de erro e devolve null se falhar. */
function useStoring() {
  const { toast } = useStore();
  const [saving, setSaving] = useState(false);
  const store = async (f: PickedFile | null): Promise<StoredFile | undefined | null> => {
    if (!f) return undefined;
    try { return await storeFile(f); }
    catch (err) { toast(err instanceof Error ? err.message : 'Não foi possível salvar o arquivo.'); return null; }
  };
  return { saving, setSaving, store };
}

const useRecipientOptions = () => {
  const { state } = useStore();
  return state.careRecipients.map(p => ({ value: p.id, label: `${p.name} · ${p.relation}` }));
};
const useMemberOptions = () => {
  const { state } = useStore();
  return [{ value: '', label: 'Ninguém por enquanto' }, ...state.people.map(p => ({ value: p.id, label: p.name }))];
};

// ---------- Compromisso ----------
function TaskForm({ id }: { id?: string }) {
  const { state, update, closeSheet } = useStore();
  const t = id ? findTask(state, id) : undefined;
  const [v, setV] = useState({
    title: t?.title || '', recipientId: t?.recipientId || defaultRecipient(state), date: t?.date || addDays(1), time: t?.time || '09:00',
    place: t?.place || '', inviteeId: t?.inviteeId || '', backupId: t?.backupId || '', note: t?.note || '',
  });
  const set = (k: keyof typeof v) => (x: string) => setV(o => ({ ...o, [k]: x }));
  const members = useMemberOptions();
  const save = () => {
    let savedId = '';
    const ok = update(s => { savedId = saveTask(s, { id, ...v }).id; return 'Compromisso salvo.'; });
    if (ok) { closeSheet(); if (!id) router.push({ pathname: '/compromisso/[id]', params: { id: savedId } }); }
  };
  return (
    <Frame title={t ? 'Editar compromisso' : 'Novo compromisso'} subtitle="Defina o combinado para que todos saibam quem fará o quê." onSave={save}>
      <Choice label="Pessoa cuidada" options={useRecipientOptions()} value={v.recipientId} onChange={set('recipientId')} />
      <TextField label="Compromisso *" value={v.title} onChangeText={set('title')} maxLength={90} placeholder="Ex.: Consulta de acompanhamento" />
      <View style={s.two}>
        <View style={{ flex: 1 }}><DateTimeField label="Data *" mode="date" value={v.date} onChange={set('date')} /></View>
        <View style={{ flex: 1 }}><DateTimeField label="Horário *" mode="time" value={v.time} onChange={set('time')} /></View>
      </View>
      <TextField label="Local *" value={v.place} onChangeText={set('place')} maxLength={100} placeholder="Ex.: Clínica do bairro" />
      <Choice label="Convidar responsável *" options={members} value={v.inviteeId} onChange={set('inviteeId')} />
      <Choice label="Substituto sugerido *" options={members} value={v.backupId} onChange={set('backupId')} />
      <TextField label="Observação logística" value={v.note} onChangeText={set('note')} multiline maxLength={280} placeholder="Ex.: confirmar transporte na véspera" />
    </Frame>
  );
}

// ---------- Familiar ----------
function MemberForm() {
  const { update, closeSheet } = useStore();
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role>('collaborator');
  const save = () => { if (update(s => addMember(s, { name, role }))) closeSheet(); };
  return (
    <Frame title="Adicionar familiar" subtitle="O novo integrante poderá ser escolhido para compromissos nesta demonstração." onSave={save}>
      <TextField label="Nome" value={name} onChangeText={setName} maxLength={50} placeholder="Nome do familiar" />
      <Choice<Role> label="Papel" value={role} onChange={setRole} options={[{ value: 'collaborator', label: 'Familiar' }, { value: 'caregiver', label: 'Cuidador autorizado' }]} />
    </Frame>
  );
}

// ---------- Documento ----------
function DocumentForm({ taskId, medicationId }: { taskId?: string; medicationId?: string }) {
  const { state, update, closeSheet, toast } = useStore();
  const linkedTask = taskId ? findTask(state, taskId) : undefined;
  const linkedMed = medicationId ? findMed(state, medicationId) : undefined;
  const [name, setName] = useState(linkedMed ? 'Receita médica · ' + linkedMed.name : '');
  const [category, setCategory] = useState(linkedMed ? 'Receita médica' : 'Outro');
  const [recipientId, setRecipientId] = useState(linkedTask?.recipientId || linkedMed?.recipientId || defaultRecipient(state));
  const [file, setFile] = useState<PickedFile | null>(null);
  const { saving, setSaving, store } = useStoring();
  const save = async () => {
    if (!file) { toast('Escolha um PDF ou imagem fictícia.'); return; }
    if (!name.trim()) { toast('Dê um nome ao documento.'); return; }
    setSaving(true);
    const stored = await store(file);
    setSaving(false);
    if (!stored) return;
    if (update(s => { addDocument(s, { name, category, recipientId, taskId, medicationId, file: stored }); return 'Documento salvo neste celular.'; })) closeSheet();
    else deleteFiles([stored.fileUri]);
  };
  return (
    <Frame title="Adicionar documento" subtitle="Use apenas arquivos fictícios nesta demonstração. PDF, JPG, PNG ou WebP, até 10 MB." onSave={save} saving={saving}>
      {linkedTask ? <Notice kind="good">Vinculado ao compromisso “{linkedTask.title}”.</Notice> : null}
      {linkedMed ? <Notice kind="good">Vinculado ao medicamento “{linkedMed.name}”.</Notice> : null}
      <Choice label="Pessoa cuidada" options={useRecipientOptions()} value={recipientId} onChange={setRecipientId} disabled={!!(linkedTask || linkedMed)} />
      <TextField label="Nome do documento" value={name} onChangeText={setName} maxLength={90} placeholder="Ex.: Pedido médico" />
      <Choice label="Categoria" options={DOC_CATEGORIES.map(c => ({ value: c, label: c }))} value={category} onChange={setCategory} />
      <AttachmentPicker label="Arquivo" value={file} onChange={setFile} />
    </Frame>
  );
}

// ---------- Concluir compromisso ----------
function OutcomeForm({ taskId }: { taskId: string }) {
  const { update, closeSheet } = useStore();
  const [outcome, setOutcome] = useState('');
  const [category, setCategory] = useState('Laudo');
  const [file, setFile] = useState<PickedFile | null>(null);
  const { saving, setSaving, store } = useStoring();
  const save = async () => {
    setSaving(true);
    const stored = await store(file);
    setSaving(false);
    if (stored === null) return;
    const ok = update(s => { finishTask(s, taskId, outcome, stored ? { file: stored, category } : undefined); return 'Compromisso concluído.'; });
    if (ok) closeSheet(); else if (stored) deleteFiles([stored.fileUri]);
  };
  return (
    <Frame title="Concluir compromisso" subtitle="Registre uma atualização breve e, se quiser, anexe um comprovante fictício." onSave={save} saveLabel="Concluir" saving={saving}>
      <TextField label="Resumo opcional" value={outcome} onChangeText={setOutcome} multiline maxLength={400} placeholder="Ex.: exame realizado; resultado a retirar" />
      <Choice label="Tipo de comprovante" options={PROOF_CATEGORIES.map(c => ({ value: c, label: c }))} value={category} onChange={setCategory} />
      <AttachmentPicker label="Comprovante (opcional)" value={file} onChange={setFile} />
    </Frame>
  );
}

// ---------- Medicamento ----------
function MedicationForm({ id }: { id?: string }) {
  const { state, update, closeSheet } = useStore();
  const m = id ? findMed(state, id) : undefined;
  const currentDoc = m?.prescriptionDocumentId ? state.libraryDocs.find(d => d.id === m.prescriptionDocumentId) : undefined;
  const [v, setV] = useState({
    name: m?.name || '', recipientId: m?.recipientId || defaultRecipient(state), prescribedOn: m?.prescribedOn || today(), endsOn: m?.endsOn || '',
    stock: String(m?.stock ?? 0), unit: m?.unit || 'comprimido(s)', doseQuantity: String(m?.doseQuantity ?? 1), note: m?.note || '',
  });
  const [times, setTimes] = useState<string[]>(m?.times || ['08:00']);
  const [newTime, setNewTime] = useState('');
  const [file, setFile] = useState<PickedFile | null>(null);
  const { saving, setSaving, store } = useStoring();
  const set = (k: keyof typeof v) => (x: string) => setV(o => ({ ...o, [k]: x }));
  const unitOptions = [...MED_UNITS, ...(v.unit && !MED_UNITS.includes(v.unit) ? [v.unit] : [])];
  const save = async () => {
    setSaving(true);
    const stored = await store(file);
    setSaving(false);
    if (stored === null) return;
    const ok = update(s => { saveMedication(s, { id, ...v, times }, stored); return stored ? 'Medicamento e receita salvos.' : 'Medicamento salvo.'; });
    if (ok) closeSheet(); else if (stored) deleteFiles([stored.fileUri]);
  };
  return (
    <Frame title={m ? 'Editar medicamento' : 'Novo medicamento'} subtitle="Cadastre apenas o que está escrito na prescrição. Esta tela não sugere doses." onSave={save} saving={saving}>
      <Choice label="Pessoa cuidada" options={useRecipientOptions()} value={v.recipientId} onChange={set('recipientId')} />
      <TextField label="Nome do medicamento" value={v.name} onChangeText={set('name')} maxLength={90} placeholder="Ex.: Medicamento de exemplo" />
      <AttachmentPicker label="Receita médica" value={file} onChange={setFile}
        hint={currentDoc ? `Receita atual: ${currentDoc.fileName} · escolha outra para atualizar.` : 'Nenhuma receita anexada ainda.'} />
      <View style={s.two}>
        <View style={{ flex: 1 }}><DateTimeField label="Data da prescrição" mode="date" value={v.prescribedOn} onChange={set('prescribedOn')} /></View>
        <View style={{ flex: 1 }}><DateTimeField label="Fim (se houver)" mode="date" value={v.endsOn} onChange={set('endsOn')} optional /></View>
      </View>
      <SelectField label="Unidade" options={unitOptions.map(u => ({ value: u, label: u }))} value={v.unit} onChange={set('unit')} />
      <TextField label="Quantidade disponível" value={v.stock} onChangeText={set('stock')} keyboardType="decimal-pad" />
      <TextField label="Quantidade por dose" value={v.doseQuantity} onChangeText={set('doseQuantity')} keyboardType="decimal-pad" />
      <View style={{ gap: 6 }}>
        <Label>Horários diários</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
          {times.map(t => (
            <Pressable key={t} onPress={() => setTimes(ts => ts.filter(x => x !== t))} style={s.timeChip} accessibilityLabel={`Remover horário ${t}`}>
              <Text style={s.timeChipText}>{t}</Text>
              <Ionicons name="close" size={14} color={colors.green} />
            </Pressable>
          ))}
          {!times.length ? <Text style={{ color: colors.muted }}>Nenhum horário.</Text> : null}
        </View>
        <DateTimeField label="Adicionar horário" mode="time" value={newTime}
          onChange={t => { if (t) setTimes(ts => [...new Set([...ts, t])].sort()); setNewTime(''); }} />
      </View>
      <TextField label="Observação da prescrição" value={v.note} onChangeText={set('note')} multiline maxLength={280} />
    </Frame>
  );
}

// ---------- Dose ou compra ----------
function MedEventForm({ type, medicationId, doseKey }: { type: 'dose' | 'purchase'; medicationId: string; doseKey?: string }) {
  const { state, update, closeSheet } = useStore();
  const m = findMed(state, medicationId);
  const [quantity, setQuantity] = useState('');
  const [note, setNote] = useState('');
  const [file, setFile] = useState<PickedFile | null>(null);
  const { saving, setSaving, store } = useStoring();
  const save = async () => {
    setSaving(true);
    const stored = await store(file);
    setSaving(false);
    if (stored === null) return;
    const ok = update(s => registerMedEvent(s, { type, medicationId, doseKey, quantity, note, proof: stored }));
    if (ok) closeSheet(); else if (stored) deleteFiles([stored.fileUri]);
  };
  const purchase = type === 'purchase';
  return (
    <Frame title={purchase ? 'Registrar compra' : 'Confirmar dose'}
      subtitle={purchase ? `Informe a quantidade em ${m?.unit ?? 'unidades'}. Ela será somada ao saldo atual.` : 'A dose confirmada será descontada do saldo.'}
      onSave={save} saveLabel={purchase ? 'Registrar' : 'Confirmar'} saving={saving}>
      {m ? <Notice kind="good">{m.name} · saldo atual {m.stock} {m.unit}{purchase ? '' : ` · dose de ${m.doseQuantity} ${m.unit}`}</Notice> : null}
      {purchase ? <TextField label={`Quantidade comprada${m ? ' (em ' + m.unit + ')' : ''}`} value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" placeholder="Ex.: 30" /> : null}
      <TextField label="Observação opcional" value={note} onChangeText={setNote} multiline maxLength={250} />
      <AttachmentPicker label="Comprovante (opcional)" value={file} onChange={setFile} />
    </Frame>
  );
}

// ---------- Pessoa cuidada ----------
function RecipientForm({ id }: { id?: string }) {
  const { state, update, closeSheet } = useStore();
  const p = id ? recipient(state, id) : undefined;
  const [v, setV] = useState({ name: p?.name || '', relation: p?.relation || '', note: p?.note || '' });
  const set = (k: keyof typeof v) => (x: string) => setV(o => ({ ...o, [k]: x }));
  const save = () => { if (update(s => { saveRecipient(s, { id, ...v }); return 'Pessoa cuidada salva.'; })) closeSheet(); };
  return (
    <Frame title={p ? 'Editar pessoa cuidada' : 'Adicionar pessoa cuidada'} subtitle="Separe compromissos, medicamentos e documentos de cada pessoa." onSave={save}>
      <TextField label="Nome de exemplo" value={v.name} onChangeText={set('name')} maxLength={70} placeholder="Ex.: Dona Lúcia" />
      <TextField label="Relação com a família" value={v.relation} onChangeText={set('relation')} maxLength={35} placeholder="Ex.: mãe, pai, avó" />
      <TextField label="Observação opcional" value={v.note} onChangeText={set('note')} multiline maxLength={200} placeholder="Somente contexto fictício" />
    </Frame>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', gap: 12, paddingHorizontal: 20, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: colors.line },
  title: { fontSize: 24, fontWeight: '800', color: colors.ink, letterSpacing: -0.5 },
  subtitle: { color: colors.muted, marginTop: 4, lineHeight: 20 },
  close: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center' },
  body: { padding: 20, gap: 16, paddingBottom: 40 },
  footer: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.paper },
  two: { flexDirection: 'row', gap: 12 },
  timeChip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.sage, borderRadius: 7, paddingVertical: 6, paddingHorizontal: 9 },
  timeChipText: { color: colors.green, fontWeight: '800', fontSize: 13 },
});
