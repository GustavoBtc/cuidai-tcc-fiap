import Ionicons from '@expo/vector-icons/Ionicons';
import { router, type Href } from 'expo-router';
import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { confirmAction } from '@/lib/confirm';
import { deleteFiles, storeFile, type PickedFile } from '@/lib/files';
import {
  addDays, addDocument, addMember, DOC_CATEGORIES, defaultRecipient, findMed, current, buildTimes, DOSES_PER_DAY, findTask, finishTask, frequencyLabel, HOURS, inferSchedule, perDayLabel, isCompleteTime, medDays, MED_UNITS, MINUTES, PROOF_CATEGORIES, WEEK_DAYS,
  recipient, registerMedEvent, roleText, saveMedication, saveRecipient, saveTask, today, type Role, type StoredFile,
  visibleRecipients,
} from '@/lib/logic';
import { useStore, type Sheet } from '@/store';
import { colors } from '@/theme';
import { AttachmentPicker } from './domain';
import { Avatar, Button, Choice, DateTimeField, FieldBox, FieldMessage, FormScrollContext, Label, Notice, SelectField, TextField } from './ui';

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
    case 'user': return <UserSheet />;
  }
}

function Frame({ title, subtitle, children, onSave, saveLabel = 'Salvar', saving }: {
  title: string; subtitle: string; children: ReactNode; onSave: () => void; saveLabel?: string; saving?: boolean;
}) {
  const { closeSheet } = useStore();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const pending = useRef<unknown[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Junta os campos com erro e rola até o que está mais acima. */
  const reveal = (node: unknown) => {
    if (!node) return;
    pending.current.push(node);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const nodes = pending.current; pending.current = [];
      const sv = scrollRef.current as unknown as { scrollTo: (o: { y: number; animated: boolean }) => void; getInnerViewNode?: () => unknown } | null;
      if (Platform.OS === 'web') {
        const els = (nodes as { getBoundingClientRect?: () => { top: number }; scrollIntoView?: (o: object) => void }[]).filter(n => n.getBoundingClientRect);
        els.sort((a, b) => a.getBoundingClientRect!().top - b.getBoundingClientRect!().top);
        els[0]?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
        return;
      }
      const inner = sv?.getInnerViewNode?.();
      if (!inner) return;
      let best = Infinity, left = nodes.length;
      for (const n of nodes as { measureLayout: (r: unknown, ok: (x: number, y: number) => void, fail: () => void) => void }[]) {
        n.measureLayout(inner, (_x, y) => { best = Math.min(best, y); if (--left === 0) sv?.scrollTo({ y: Math.max(best - 16, 0), animated: true }); }, () => { left--; });
      }
    }, 60);
  };
  return (
    <FormScrollContext.Provider value={{ reveal }}>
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
      <ScrollView ref={scrollRef} contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        <Button variant="outline" title="Cancelar" onPress={closeSheet} />
        <Button title={saving ? 'Salvando…' : saveLabel} onPress={onSave} disabled={saving} />
      </View>
    </KeyboardAvoidingView>
    </FormScrollContext.Provider>
  );
}

// ---------- Conta de quem está logado ----------
function UserSheet() {
  const { state, update, closeSheet } = useStore();
  const insets = useSafeAreaInsets();
  const me = current(state);
  const stats = [
    { label: 'Compromissos que assumi', value: state.tasks.filter(t => t.ownerId === me.id && t.status === 'accepted').length },
    { label: 'Convites aguardando meu aceite', value: state.tasks.filter(t => t.inviteeId === me.id && t.status === 'pending').length },
    { label: 'Doses que confirmei', value: state.medLog.filter(x => x.type === 'dose' && x.actorId === me.id).length },
    { label: 'Atualizações que fiz', value: state.activity.filter(a => a.actorId === me.id).length },
  ];
  const open = (href: Href) => { closeSheet(); router.push(href); };
  const logout = () => confirmAction('Sair da conta', 'Você vai precisar escolher quem está usando o Cuidaí para entrar de novo.', 'Sair',
    () => { update(d => { d.signedOut = true; }); closeSheet(); });
  const link = (icon: 'notifications-outline' | 'people-outline' | 'time-outline', label: string, hint: string, href: Href) => (
    <Pressable key={label} onPress={() => open(href)} accessibilityRole="button" style={s.linkRow}>
      <View style={s.linkIcon}><Ionicons name={icon} size={20} color={colors.green} /></View>
      <View style={{ flex: 1 }}><Text style={s.linkLabel}>{label}</Text><Text style={s.linkHint}>{hint}</Text></View>
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <View style={[s.header, { paddingTop: Platform.OS === 'ios' ? 18 : insets.top + 12, alignItems: 'center' }]}>
        <Avatar name={me.name} size={52} />
        <View style={{ flex: 1 }}>
          <Text style={s.title}>{me.name}</Text>
          <Text style={s.subtitle}>{roleText(me.role)} · conectado(a)</Text>
        </View>
        <Pressable onPress={closeSheet} accessibilityRole="button" accessibilityLabel="Fechar" hitSlop={12} style={s.close}>
          <Ionicons name="close" size={22} color={colors.ink} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={[s.body, { paddingBottom: Math.max(insets.bottom, 14) + 24 }]}>
        <View style={{ gap: 6 }}>
          <Label>Meus dados</Label>
          {stats.map(x => (
            <View key={x.label} style={s.statRow}><Text style={s.statLabel}>{x.label}</Text><Text style={s.statValue}>{x.value}</Text></View>
          ))}
        </View>
        <View style={{ gap: 2 }}>
          <Label>Configurações</Label>
          {link('notifications-outline', 'Notificações e lembretes', 'Permissão, teste e próximos avisos', '/alertas')}
          {link('time-outline', 'Meu histórico', 'Quem fez cada atualização', '/historico')}
          {link('people-outline', 'Família', 'Quem divide o cuidado', '/familia')}
        </View>
        <Button variant="warn" icon="log-out-outline" title="Sair da conta" onPress={logout} full />
      </ScrollView>
    </View>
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
  return visibleRecipients(state).map(p => ({ value: p.id, label: `${p.name} · ${p.relation}` }));
};
/** Só quem tem acesso à pessoa cuidada do compromisso pode ser convidado. */
const useMemberOptions = (recipientId: string) => {
  const { state } = useStore();
  return [{ value: '', label: 'Ninguém por enquanto' }, ...state.people.filter(p => p.recipientIds.includes(recipientId)).map(p => ({ value: p.id, label: p.name }))];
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
  const members = useMemberOptions(v.recipientId);
  const save = () => {
    let savedId = '';
    const ok = update(s => { savedId = saveTask(s, { id, ...v }).id; return 'Compromisso salvo.'; });
    if (ok) { closeSheet(); if (!id) router.push({ pathname: '/compromisso/[id]', params: { id: savedId } }); }
  };
  return (
    <Frame title={t ? 'Editar compromisso' : 'Novo compromisso'} subtitle="Defina o combinado para que todos saibam quem fará o quê." onSave={save}>
      <Choice name="recipientId" label="Pessoa cuidada *" options={useRecipientOptions()} value={v.recipientId} onChange={x => setV(o => ({ ...o, recipientId: x, inviteeId: '', backupId: '' }))} />
      <TextField name="title" label="Compromisso *" value={v.title} onChangeText={set('title')} maxLength={90} placeholder="Ex.: Consulta de acompanhamento" />
      <View style={s.two}>
        <View style={{ flex: 1 }}><DateTimeField name="date" label="Data *" mode="date" value={v.date} onChange={set('date')} /></View>
        <View style={{ flex: 1 }}><DateTimeField name="time" label="Horário *" mode="time" value={v.time} onChange={set('time')} /></View>
      </View>
      <TextField name="place" label="Local *" value={v.place} onChangeText={set('place')} maxLength={100} placeholder="Ex.: Clínica do bairro" />
      <Choice name="inviteeId" label="Convidar responsável *" options={members} value={v.inviteeId} onChange={set('inviteeId')} />
      <Choice name="backupId" label="Substituto sugerido *" options={members} value={v.backupId} onChange={set('backupId')} />
      <TextField label="Observação logística" value={v.note} onChangeText={set('note')} multiline maxLength={280} placeholder="Ex.: confirmar transporte na véspera" />
    </Frame>
  );
}

// ---------- Familiar ----------
function MemberForm() {
  const { state, update, closeSheet } = useStore();
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role>('collaborator');
  const [recipientIds, setRecipientIds] = useState<string[]>(() => { const d = defaultRecipient(state); return d ? [d] : []; });
  const toggle = (id: string) => setRecipientIds(l => (l.includes(id) ? l.filter(x => x !== id) : [...l, id]));
  const save = () => { if (update(s => addMember(s, { name, role, recipientIds }))) closeSheet(); };
  return (
    <Frame title="Adicionar familiar" subtitle="O novo integrante poderá ser escolhido para compromissos nesta demonstração." onSave={save}>
      <TextField name="name" label="Nome *" value={name} onChangeText={setName} maxLength={50} placeholder="Nome do familiar" />
      <Choice<Role> label="Papel" value={role} onChange={setRole} options={[{ value: 'collaborator', label: 'Familiar' }, { value: 'caregiver', label: 'Cuidador autorizado' }]} />
      <View style={{ gap: 6 }}>
        <Label>Pode acompanhar *</Label>
        <FieldBox names={['recipientIds']} outline base={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
          {visibleRecipients(state).map(r => {
            const on = recipientIds.includes(r.id);
            return (
              <Pressable key={r.id} onPress={() => toggle(r.id)} accessibilityRole="checkbox" accessibilityState={{ checked: on }}
                style={[s.chip, on && s.chipOn]}>
                <Text style={[s.chipText, on && { color: '#fff' }]}>{on ? '✓ ' : ''}{r.name}</Text>
              </Pressable>
            );
          })}
        </FieldBox>
        <FieldMessage names={['recipientIds']} />
      </View>
    </Frame>
  );
}

// ---------- Documento ----------
function DocumentForm({ taskId, medicationId }: { taskId?: string; medicationId?: string }) {
  const { state, update, closeSheet, toast, flagField } = useStore();
  const linkedTask = taskId ? findTask(state, taskId) : undefined;
  const linkedMed = medicationId ? findMed(state, medicationId) : undefined;
  const [name, setName] = useState(linkedMed ? 'Receita médica · ' + linkedMed.name : '');
  const [category, setCategory] = useState(linkedMed ? 'Receita médica' : 'Outro');
  const [recipientId, setRecipientId] = useState(linkedTask?.recipientId || linkedMed?.recipientId || defaultRecipient(state));
  const [file, setFile] = useState<PickedFile | null>(null);
  const { saving, setSaving, store } = useStoring();
  const save = async () => {
    const missing = [!name.trim() && 'name', !file && 'file'].filter(Boolean).join(',');
    if (missing) { toast(!name.trim() ? 'Dê um nome ao documento.' : 'Escolha um PDF ou imagem fictícia.'); flagField(missing, !name.trim() ? 'Dê um nome ao documento.' : 'Escolha um PDF ou imagem fictícia.'); return; }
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
      <Choice name="recipientId" label="Pessoa cuidada *" options={useRecipientOptions()} value={recipientId} onChange={setRecipientId} disabled={!!(linkedTask || linkedMed)} />
      <TextField name="name" label="Nome do documento *" value={name} onChangeText={setName} maxLength={90} placeholder="Ex.: Pedido médico" />
      <Choice label="Categoria" options={DOC_CATEGORIES.map(c => ({ value: c, label: c }))} value={category} onChange={setCategory} />
      <View style={{ gap: 4 }}><FieldBox names={['file']} outline><AttachmentPicker label="Arquivo *" value={file} onChange={setFile} /></FieldBox><FieldMessage names={['file']} /></View>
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
  const [times, setTimes] = useState<string[]>(m?.times || []);
  const [days, setDays] = useState<number[]>(m ? medDays(m) : [0, 1, 2, 3, 4, 5, 6]);
  const [perDay, setPerDay] = useState(m ? String(m.times.length) : '');
  const inferred = inferSchedule(m?.times || []);
  const [startH, setStartH] = useState(inferred.start.slice(0, 2));
  const [startM, setStartM] = useState(inferred.start.slice(3));
  const start = startH && startM ? `${startH}:${startM}` : '';
  const [ivH, setIvH] = useState(inferred.interval ? String(Math.floor(inferred.interval / 60)).padStart(2, '0') : '');
  const [ivM, setIvM] = useState(inferred.interval ? String(inferred.interval % 60).padStart(2, '0') : '');
  const intervalMin = ivH && ivM ? Number(ivH) * 60 + Number(ivM) : 0;
  const perDayN = Number(perDay) || 0;
  /** Recalcula os horários quando muda a frequência, o início ou o intervalo. */
  const recalc = (next: { start?: string; interval?: number; perDay?: string }) => {
    const st = next.start ?? start, iv = next.interval ?? intervalMin, n = Number(next.perDay ?? perDay) || 0;
    setTimes(buildTimes(st, iv, n));
  };
  const overflow = perDayN > 1 && isCompleteTime(start) && intervalMin > 0 && !times.length;
  const [file, setFile] = useState<PickedFile | null>(null);
  const { saving, setSaving, store } = useStoring();
  const set = (k: keyof typeof v) => (x: string) => setV(o => ({ ...o, [k]: x }));
  const unitOptions = [...MED_UNITS, ...(v.unit && !MED_UNITS.includes(v.unit) ? [v.unit] : [])];
  const save = async () => {
    setSaving(true);
    const stored = await store(file);
    setSaving(false);
    if (stored === null) return;
    const ok = update(s => { saveMedication(s, { id, ...v, times, days, perDay: perDayN }, stored); return stored ? 'Medicamento e receita salvos.' : 'Medicamento salvo.'; });
    if (ok) closeSheet(); else if (stored) deleteFiles([stored.fileUri]);
  };
  return (
    <Frame title={m ? 'Editar medicamento' : 'Novo medicamento'} subtitle="Cadastre apenas o que está escrito na prescrição. Esta tela não sugere doses." onSave={save} saving={saving}>
      <Choice name="recipientId" label="Pessoa cuidada *" options={useRecipientOptions()} value={v.recipientId} onChange={set('recipientId')} />
      <TextField name="name" label="Nome do medicamento *" value={v.name} onChangeText={set('name')} maxLength={90} placeholder="Ex.: Medicamento de exemplo" />
      <AttachmentPicker label="Receita médica" value={file} onChange={setFile}
        hint={currentDoc ? `Receita atual: ${currentDoc.fileName} · escolha outra para atualizar.` : 'Nenhuma receita anexada ainda.'} />
      <View style={s.two}>
        <View style={{ flex: 1 }}><DateTimeField name="prescribedOn" label="Data da prescrição *" mode="date" value={v.prescribedOn} onChange={set('prescribedOn')} /></View>
        <View style={{ flex: 1 }}><DateTimeField name="endsOn" label="Fim (se houver)" mode="date" value={v.endsOn} onChange={set('endsOn')} optional /></View>
      </View>
      <SelectField name="unit" label="Unidade *" options={unitOptions.map(u => ({ value: u, label: u }))} value={v.unit} onChange={set('unit')} />
      <TextField name="stock" label="Quantidade disponível *" value={v.stock} onChangeText={set('stock')} keyboardType="decimal-pad" />
      <TextField name="doseQuantity" label="Quantidade por dose *" value={v.doseQuantity} onChangeText={set('doseQuantity')} keyboardType="decimal-pad" />
      <View style={{ gap: 6 }}>
        <Label>Dias da semana *</Label>
        <FieldBox names={['days']} outline base={{ flexDirection: 'row', gap: 5 }}>
          {WEEK_DAYS.map(d => {
            const on = days.includes(d.value);
            return (
              <Pressable key={d.value} onPress={() => setDays(ds => on ? ds.filter(x => x !== d.value) : [...ds, d.value])}
                accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={d.long}
                style={[s.chip, on && s.chipOn, { flex: 1, paddingHorizontal: 0, alignItems: 'center' }]}>
                <Text style={[s.chipText, on && { color: '#fff' }]}>{d.short}</Text>
              </Pressable>
            );
          })}
        </FieldBox>
        <FieldMessage names={['days']} />
        <Text style={{ color: colors.muted, fontWeight: '700' }}>{days.length ? frequencyLabel(days) : 'Nenhum dia escolhido'}</Text>
      </View>
      <View style={{ gap: 10 }}>
        <SelectField name="perDay" label="Vezes ao dia *" placeholder="Escolha a frequência"
          options={[...new Set([...DOSES_PER_DAY, ...(perDayN ? [perDayN] : [])])].sort((a, b) => a - b).map(n => ({ value: String(n), label: perDayLabel(n) }))}
          value={perDay} onChange={x => { setPerDay(x); recalc({ perDay: x }); }} />
        <FieldBox names={['times']}>
        {perDayN ? (
          <>
            <Label>{perDayN > 1 ? 'Horário da primeira dose *' : 'Horário da dose *'}</Label>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <SelectField name="times" quiet label="Hora" placeholder="HH" options={HOURS.map(h => ({ value: h, label: h }))} value={startH}
                  onChange={x => { setStartH(x); recalc({ start: startM ? `${x}:${startM}` : '' }); }} />
              </View>
              <View style={{ flex: 1 }}>
                <SelectField name="times" quiet label="Minutos" placeholder="MM" options={MINUTES.map(m => ({ value: m, label: m }))} value={startM}
                  onChange={x => { setStartM(x); recalc({ start: startH ? `${startH}:${x}` : '' }); }} />
              </View>
            </View>
            {perDayN > 1 ? (
              <>
                <Label>Intervalo entre as doses *</Label>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <SelectField name="times" quiet label="Horas" placeholder="HH" options={HOURS.map(h => ({ value: h, label: h }))} value={ivH}
                      onChange={x => { setIvH(x); recalc({ interval: ivM ? Number(x) * 60 + Number(ivM) : 0 }); }} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <SelectField name="times" quiet label="Minutos" placeholder="MM" options={MINUTES.map(m => ({ value: m, label: m }))} value={ivM}
                      onChange={x => { setIvM(x); recalc({ interval: ivH ? Number(ivH) * 60 + Number(x) : 0 }); }} />
                  </View>
                </View>
              </>
            ) : null}
            {overflow ? <Text style={{ color: colors.amber, fontWeight: '700' }}>As doses passam da meia-noite. Antecipe o início ou reduza o intervalo.</Text> : null}
            <Label>Horários das doses</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
              {times.map(t => <View key={t} style={s.timeChip}><Text style={s.timeChipText}>{t}</Text></View>)}
              {!times.length ? <Text style={{ color: colors.muted }}>{perDayN > 1 ? 'Informe o início e o intervalo.' : 'Informe o horário.'}</Text> : null}
            </View>
          </>
        ) : <Text style={{ color: colors.muted }}>Escolha quantas vezes ao dia para definir os horários.</Text>}
        </FieldBox>
        <FieldMessage names={['times']} />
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
      {purchase ? <TextField name="quantity" label={`Quantidade comprada${m ? ' (em ' + m.unit + ')' : ''}`} value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" placeholder="Ex.: 30" /> : null}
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
      <TextField name="name" label="Nome de exemplo *" value={v.name} onChangeText={set('name')} maxLength={70} placeholder="Ex.: Dona Lúcia" />
      <TextField name="relation" label="Relação com a família *" value={v.relation} onChangeText={set('relation')} maxLength={35} placeholder="Ex.: mãe, pai, avó" />
      <TextField label="Observação opcional" value={v.note} onChangeText={set('note')} multiline maxLength={200} placeholder="Somente contexto fictício" />
    </Frame>
  );
}

const s = StyleSheet.create({
  chip: { borderWidth: 1, borderColor: colors.line, backgroundColor: '#fff', borderRadius: 999, paddingVertical: 8, paddingHorizontal: 13 },
  chipOn: { backgroundColor: colors.green, borderColor: colors.green },
  chipText: { color: colors.green, fontWeight: '700' },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: colors.line },
  statLabel: { color: colors.ink, fontSize: 14 },
  statValue: { color: colors.green, fontWeight: '800', fontSize: 18 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.line },
  linkIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center' },
  linkLabel: { fontWeight: '800', fontSize: 15, color: colors.ink },
  linkHint: { fontSize: 12, color: colors.muted, marginTop: 1 },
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
