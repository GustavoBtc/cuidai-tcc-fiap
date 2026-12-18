// Regras do Cuidaí, portadas de codigo/app.js.
// Este arquivo não importa nada de React Native para poder ser testado com Node.

export type Role = 'coordinator' | 'collaborator' | 'caregiver';
export type TaskStatus = 'pending' | 'unassigned' | 'accepted' | 'done';

/** `recipientIds`: pessoas cuidadas que esta pessoa pode ver. É a base de todas as telas. */
export type Person = { id: string; name: string; role: Role; recipientIds: string[] };
export type CareRecipient = { id: string; name: string; relation: string; note: string };
export type StoredFile = { fileName: string; fileUri: string; mimeType: string };
export type TaskDoc = { id: string; name: string; checked: boolean; libraryDocId?: string } & Partial<StoredFile>;
export type Task = {
  id: string; title: string; date: string; time: string; place: string;
  inviteeId: string; ownerId: string; backupId: string; status: TaskStatus;
  note: string; recipientId: string; outcome: string; documents: TaskDoc[]; proofDocumentId?: string;
};
/** Unidades de medida disponíveis para medicamentos. */
export const MED_UNITS = ['comprimido(s)', 'fração(ões) (½)', 'fração(ões) (¼)', 'unidade(s)', 'mL', 'gota(s)', 'colher(es)', 'copo-medida(s)', 'sachê(s)', 'g', 'mg', 'mcg', 'UI', 'medida(s)', 'scoop(s)', 'jato(s)', 'inalação(ões)', 'cápsula(s)', 'aplicação(ões)', 'cm (ponta do dedo)', 'adesivo(s)', 'aplicador(es)'];

export type Medication = {
  id: string; name: string; prescribedOn: string; endsOn: string; stock: number; unit: string;
  doseQuantity: number; times: string[]; /** Dias da semana (0=dom … 6=sáb). Ausente = todos os dias. */ days?: number[]; note: string; recipientId: string; prescriptionDocumentId?: string;
};
export type MedLog = {
  id: string; type: 'dose' | 'purchase'; medicationId: string; recipientId: string; doseKey: string;
  quantity: number; note: string; documentId: string; date: string; at: string; actorId?: string;
};
export type LibraryDoc = {
  id: string; name: string; category: string; taskId: string; medicationId: string; recipientId: string; at: string;
} & StoredFile;
export type Activity = { id: string; title: string; detail: string; recipientId: string; actorId: string; at: string };
export type State = {
  people: Person[]; activeUser: string; tasks: Task[]; activity: Activity[]; medications: Medication[];
  careRecipients: CareRecipient[]; activeRecipient: string; medLog: MedLog[]; libraryDocs: LibraryDoc[];
  /** true depois de "Sair da conta": o app pede para escolher quem está usando. */
  signedOut?: boolean;
};

export const DOC_CATEGORIES = ['Receita médica', 'Pedido de exame', 'Laudo', 'Nota fiscal ou recibo', 'Outro'];
export const PROOF_CATEGORIES = ['Laudo', 'Nota fiscal ou recibo', 'Pedido de exame', 'Outro'];

// ---------- Datas ----------
const pad = (n: number) => String(n).padStart(2, '0');
export const isoDate = (d: Date) => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
export const today = () => isoDate(new Date());
export const addDays = (n: number, from = new Date()) => {
  const d = new Date(from); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return isoDate(d);
};
export const parseDate = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const toDateTime = (date: string, time: string) => {
  const d = parseDate(date); const [h, m] = time.split(':').map(Number); d.setHours(h, m, 0, 0); return d;
};
export const displayDate = (s: string) =>
  new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' }).format(parseDate(s));
export const displayStamp = (s: string) =>
  new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(s));
export const monthTitle = (d: Date) => new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(d);
export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
export const uid = () => String(Date.now()) + Math.random().toString(36).slice(2, 7);

// ---------- Estado inicial ----------
export function initial(): State {
  const now = new Date().toISOString();
  return {
    people: [
      // Marta, Paulo e Carla cuidam de Dona Lúcia (r1); Marta e Marina cuidam do Sr. João (r2).
      { id: 'marta', name: 'Marta', role: 'coordinator', recipientIds: ['r1', 'r2'] },
      { id: 'paulo', name: 'Paulo', role: 'collaborator', recipientIds: ['r1'] },
      { id: 'carla', name: 'Carla', role: 'collaborator', recipientIds: ['r1'] },
      { id: 'marina', name: 'Marina', role: 'collaborator', recipientIds: ['r2'] },
    ],
    activeUser: 'marta',
    tasks: [
      { id: 't1', title: 'Consulta de acompanhamento', date: addDays(2), time: '09:30', place: 'Clínica do bairro', inviteeId: 'paulo', ownerId: '', backupId: 'carla', status: 'pending', note: 'Confirmar transporte na véspera.', recipientId: 'r1', outcome: '', documents: [{ id: 'd1', name: 'Pedido médico', checked: false }, { id: 'd2', name: 'Documento com foto', checked: false }] },
      { id: 't2', title: 'Retirar resultado do exame', date: addDays(4), time: '14:00', place: 'Laboratório Central', inviteeId: '', ownerId: '', backupId: '', status: 'unassigned', note: 'Levar o protocolo de retirada.', recipientId: 'r1', outcome: '', documents: [{ id: 'd3', name: 'Protocolo de retirada', checked: false }] },
      { id: 't3', title: 'Separar documentos da próxima visita', date: addDays(1), time: '18:00', place: 'Em casa', inviteeId: 'marina', ownerId: 'marina', backupId: '', status: 'accepted', note: 'Deixar a pasta em lugar conhecido.', recipientId: 'r2', outcome: '', documents: [{ id: 'd4', name: 'Receita anterior e exames', checked: true }] },
    ],
    activity: [
      { id: 'a1', title: 'Marina assumiu um compromisso', detail: 'Separar documentos da próxima visita', recipientId: 'r2', actorId: 'marina', at: now },
      { id: 'a2', title: 'Consulta criada', detail: 'Aguardando confirmação de Paulo', recipientId: 'r1', actorId: 'marta', at: now },
    ],
    medications: [
      { id: 'm1', name: 'Medicamento fictício A', prescribedOn: addDays(-5), endsOn: '', stock: 12, unit: 'comprimido(s)', doseQuantity: 1, times: ['08:00', '20:00'], note: 'Exemplo para testar a rotina. Não representa orientação médica.', recipientId: 'r1' },
      { id: 'm2', name: 'Medicamento fictício B', prescribedOn: addDays(-3), endsOn: '', stock: 8, unit: 'comprimido(s)', doseQuantity: 1, times: ['09:00'], note: 'Exemplo da segunda pessoa cuidada.', recipientId: 'r2' },
    ],
    careRecipients: [
      { id: 'r1', name: 'Dona Lúcia', relation: 'Mãe', note: 'Exemplo fictício' },
      { id: 'r2', name: 'Sr. João', relation: 'Pai', note: 'Exemplo fictício' },
    ],
    activeRecipient: 'all',
    medLog: [],
    libraryDocs: [],
  };
}

export function migrate(raw: unknown): State {
  const s = raw as Partial<State> | null;
  if (!s || !Array.isArray(s.people) || !Array.isArray(s.tasks) || !Array.isArray(s.activity)) return initial();
  const base = initial();
  const careRecipients = s.careRecipients ?? base.careRecipients;
  // Dados salvos antes desta regra: quem já existia mantém o acesso do exemplo; quem foi adicionado depois vê todas.
  const people = s.people.map(p => ({ ...p, recipientIds: p.recipientIds ?? base.people.find(b => b.id === p.id)?.recipientIds ?? careRecipients.map(r => r.id) }));
  return {
    ...base, ...s, people,
    medications: s.medications ?? [], medLog: s.medLog ?? [], libraryDocs: s.libraryDocs ?? [],
    careRecipients, activeRecipient: s.activeRecipient ?? 'all',
  } as State;
}

// ---------- Consultas ----------
export const person = (s: State, id: string) => s.people.find(p => p.id === id);
export const personName = (s: State, id: string) => person(s, id)?.name || 'Não definido';
export const current = (s: State) => person(s, s.activeUser) || s.people[0];
export const recipient = (s: State, id: string) => s.careRecipients.find(p => p.id === id);
export const recipientName = (s: State, id: string) => recipient(s, id)?.name || 'Pessoa cuidada';

// ---------- Quem pode ver o quê ----------
/** Quem está logado só enxerga as pessoas cuidadas listadas em `recipientIds`. */
export const canSee = (s: State, recipientId: string) =>
  !!recipientId && !!recipient(s, recipientId) && !!current(s)?.recipientIds.includes(recipientId);
export const visibleRecipients = (s: State) => s.careRecipients.filter(r => canSee(s, r.id));
/** Vale para tudo que aparece nas telas: acesso de quem está logado + filtro "Pessoa cuidada" escolhido. */
export const shown = (s: State, id: string) => canSee(s, id) && (s.activeRecipient === 'all' || id === s.activeRecipient);
export const defaultRecipient = (s: State) => {
  const list = visibleRecipients(s);
  return (list.find(r => r.id === s.activeRecipient) || list[0])?.id || '';
};
export const hasAccess = (p: Person, recipientId: string) => p.recipientIds.includes(recipientId);
/** Familiares que dividem ao menos uma pessoa cuidada com quem está logado (inclui a própria pessoa). */
export const sharedPeople = (s: State) => {
  const me = current(s);
  return s.people.filter(p => p.id === me.id || p.recipientIds.some(r => me.recipientIds.includes(r) && recipient(s, r)));
};
export const findTask = (s: State, id: string) => s.tasks.find(t => t.id === id);
export const findMed = (s: State, id: string) => s.medications.find(m => m.id === id);
export const statusText = (t: Task) =>
  ({ pending: 'Aguardando aceite', unassigned: 'Sem responsável', accepted: 'Confirmado', done: 'Concluído' })[t.status] || 'Pendente';
export const roleText = (r: Role) => (r === 'caregiver' ? 'Cuidador(a)' : 'Familiar');

export const orderedTasks = (s: State) =>
  s.tasks.filter(t => shown(s, t.recipientId)).sort((a, b) =>
    Number(a.status === 'done') - Number(b.status === 'done') || (a.date + a.time).localeCompare(b.date + b.time));

export const responsibleText = (s: State, t: Task) =>
  t.ownerId ? 'Responsável: ' + personName(s, t.ownerId) : t.inviteeId ? 'Convite para ' + personName(s, t.inviteeId) : 'Ninguém convidado';

/** Dias da semana na ordem do app (seg → dom), com o número do dia (0=dom … 6=sáb). */
export const WEEK_DAYS = [
  { value: 1, short: 'Seg', long: 'Segunda-feira' }, { value: 2, short: 'Ter', long: 'Terça-feira' }, { value: 3, short: 'Qua', long: 'Quarta-feira' },
  { value: 4, short: 'Qui', long: 'Quinta-feira' }, { value: 5, short: 'Sex', long: 'Sexta-feira' }, { value: 6, short: 'Sáb', long: 'Sábado' },
  { value: 0, short: 'Dom', long: 'Domingo' },
];
export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
export const medDays = (m: Pick<Medication, 'days'>) => (m.days && m.days.length ? m.days : ALL_DAYS);
/** Opções de vezes ao dia; o número de horários cadastrados precisa ser igual à escolha. */
export const DOSES_PER_DAY = [1, 2, 3, 4, 6, 8];
export const perDayLabel = (n: number) => `${n}x ao dia`;
/** Opções de hora (00–23) e minutos (00–59) para escolher o horário. */
export const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
export const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
const fromMin = (n: number) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
/** Horários das doses a partir da primeira e do intervalo (em minutos). Vazio se faltar dado ou passar da meia-noite. */
export function buildTimes(start: string, intervalMin: number, n: number): string[] {
  if (!isCompleteTime(start) || !n) return [];
  if (n === 1) return [start];
  if (!intervalMin) return [];
  const out = Array.from({ length: n }, (_, i) => toMin(start) + i * intervalMin);
  return out[n - 1] >= 24 * 60 ? [] : out.map(fromMin);
}
/** Deduz início e intervalo (em minutos) de horários já salvos; intervalo 0 se forem irregulares ou houver só um. */
export function inferSchedule(times: string[]) {
  const ts = [...times].sort();
  if (!ts.length) return { start: '', interval: 0 };
  if (ts.length === 1) return { start: ts[0], interval: 0 };
  const gap = toMin(ts[1]) - toMin(ts[0]);
  const even = gap > 0 && ts.every((x, i) => toMin(x) === toMin(ts[0]) + i * gap);
  return { start: ts[0], interval: even ? gap : 0 };
}
export const frequencyLabel = (days: number[]) => days.length >= 7 ? 'Todos os dias' : `${days.length}x por semana`;
export const doseKey = (m: Medication, date: string, time: string) => `${m.id}|${date}|${time}`;
export type Dose = { med: Medication; time: string; key: string; date: string; done: boolean };
export function dosesOn(s: State, date = today(), all = false): Dose[] {
  return s.medications
    .filter(m => canSee(s, m.recipientId) && (all || shown(s, m.recipientId)))
    .flatMap(m => (m.times || [])
      .filter(() => m.prescribedOn <= date && (!m.endsOn || m.endsOn >= date) && medDays(m).includes(parseDate(date).getDay()))
      .map(time => {
        const key = doseKey(m, date, time);
        return { med: m, time, key, date, done: s.medLog.some(x => x.type === 'dose' && x.doseKey === key) };
      }))
    .sort((a, b) => a.time.localeCompare(b.time));
}

export const taskPermissions = (s: State, t: Task) => {
  const ok = canSee(s, t.recipientId);
  return {
    accept: ok && ((t.status === 'pending' && t.inviteeId === s.activeUser) || t.status === 'unassigned'),
    decline: ok && t.status === 'pending' && t.inviteeId === s.activeUser,
    replace: ok && t.status === 'accepted' && t.ownerId === s.activeUser,
    finish: ok && t.status === 'accepted' && t.ownerId === s.activeUser,
  };
};
/** Erro de validação ligado a um ou mais campos do formulário (nomes separados por vírgula), para destacá-los em vermelho. */
export class FieldError extends Error {
  field: string;
  constructor(field: string, message: string) { super(message); this.field = field; }
}
const NO_ACCESS = 'Você não tem acesso a essa pessoa cuidada.';
/** Compromisso ou medicamento só existem para quem tem acesso à pessoa cuidada. */
export const ownTask = (s: State, id: string) => { const t = findTask(s, id); return t && canSee(s, t.recipientId) ? t : undefined; };
export const ownMed = (s: State, id: string) => { const m = findMed(s, id); return m && canSee(s, m.recipientId) ? m : undefined; };

/** Avisa quando o saldo cobre no máximo este número de dias de doses. */
export const STOCK_ALERT_DAYS = 3;
export type StockStatus = 'ok' | 'low' | 'out';
/** Consumo médio por dia: dose × horários, proporcional aos dias da semana em que toma. */
const dailyUse = (m: Medication) => m.doseQuantity * Math.max(m.times.length, 1) * medDays(m).length / 7;
/** 'out': não dá para uma dose; 'low': cobre até STOCK_ALERT_DAYS dias; 'ok': saldo confortável. */
export const stockStatus = (m: Medication): StockStatus =>
  m.stock < m.doseQuantity ? 'out' : m.stock <= dailyUse(m) * STOCK_ALERT_DAYS ? 'low' : 'ok';
/** Horário só vale quando os 4 números foram digitados e a hora/minutos existem. */
export const isCompleteTime = (v: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
export const stockDaysLeft = (m: Medication) => Math.floor(m.stock / dailyUse(m));
export const isLowStock = (m: Medication) => stockStatus(m) !== 'ok';
export function stockMessage(m: Medication) {
  if (stockStatus(m) === 'out') return `${m.name}: o saldo acabou (${m.stock} ${m.unit}). Registre a compra.`;
  const d = stockDaysLeft(m);
  return `${m.name}: restam ${m.stock} ${m.unit}, para ${d < 1 ? 'menos de 1 dia' : d === 1 ? 'cerca de 1 dia' : 'cerca de ' + d + ' dias'}. Providencie a compra.`;
}
const prescriptionActive = (m: Medication) => !m.endsOn || m.endsOn >= today();
/** Medicamentos com saldo baixo ou zerado, da pessoa cuidada selecionada, com prescrição em vigor. */
export const lowStockMeds = (s: State) => s.medications.filter(m => shown(s, m.recipientId) && prescriptionActive(m) && isLowStock(m));

// ---------- Ações (mutam o rascunho; lançam Error com mensagem para o usuário) ----------
export function log(s: State, title: string, detail: string, recipientId = '') {
  s.activity.unshift({ id: uid(), title, detail, recipientId, actorId: s.activeUser, at: new Date().toISOString() });
  s.activity = s.activity.slice(0, 80);
}

export function acceptTask(s: State, id: string) {
  const t = ownTask(s, id); if (!t) throw Error('Compromisso não encontrado.');
  if (!taskPermissions(s, t).accept) throw Error('Este compromisso não está disponível para você assumir.');
  t.ownerId = s.activeUser; t.inviteeId = s.activeUser; t.status = 'accepted';
  log(s, current(s).name + ' assumiu um compromisso', t.title, t.recipientId);
  return 'Responsabilidade confirmada.';
}

export function declineTask(s: State, id: string) {
  const t = ownTask(s, id); if (!t || !taskPermissions(s, t).decline) throw Error('Ação indisponível.');
  t.ownerId = ''; t.inviteeId = t.backupId && t.backupId !== s.activeUser ? t.backupId : '';
  t.status = t.inviteeId ? 'pending' : 'unassigned';
  log(s, current(s).name + ' não poderá ir', t.title + (t.inviteeId ? ' · convite para ' + personName(s, t.inviteeId) : ' · sem substituto'), t.recipientId);
  return t.inviteeId ? 'O substituto foi convidado.' : 'O compromisso está sem responsável.';
}

export function replaceTask(s: State, id: string) {
  const t = ownTask(s, id); if (!t || !taskPermissions(s, t).replace) throw Error('Ação indisponível.');
  const previous = t.ownerId; t.ownerId = '';
  t.inviteeId = t.backupId && t.backupId !== previous ? t.backupId : '';
  t.status = t.inviteeId ? 'pending' : 'unassigned';
  log(s, 'Substituição solicitada', t.title + (t.inviteeId ? ' · aguardando ' + personName(s, t.inviteeId) : ''), t.recipientId);
  return t.inviteeId ? 'Aguardando aceite do substituto.' : 'Defina um substituto no compromisso.';
}

export type TaskInput = { id?: string; title: string; recipientId: string; date: string; time: string; place: string; inviteeId: string; backupId: string; note: string };
export function saveTask(s: State, v: TaskInput) {
  if (!recipient(s, v.recipientId)) throw new FieldError('recipientId', 'Escolha a pessoa cuidada.');
  if (!canSee(s, v.recipientId)) throw Error(NO_ACCESS);
  if (!v.title.trim()) throw new FieldError('title', 'Informe o compromisso.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date)) throw new FieldError('date', 'Informe a data.');
  if (!TIME_RE.test(v.time)) throw new FieldError('time', 'Informe o horário.');
  if (!v.place.trim()) throw new FieldError('place', 'Informe o local.');
  if (v.inviteeId && v.inviteeId === v.backupId) throw new FieldError('inviteeId,backupId', 'Escolha pessoas diferentes para responsável e substituto.');
  for (const [id, label] of [[v.inviteeId, 'O responsável convidado'], [v.backupId, 'O substituto']] as const) {
    const p = id ? person(s, id) : undefined;
    if (id && (!p || !hasAccess(p, v.recipientId))) throw Error(label + ' não tem acesso a ' + recipientName(s, v.recipientId) + '.');
  }
  let t = v.id ? ownTask(s, v.id) : undefined;
  if (v.id && !t) throw Error('Compromisso não encontrado.');
  const fields = { title: v.title.trim(), recipientId: v.recipientId, date: v.date, time: v.time, place: v.place.trim(), inviteeId: v.inviteeId, backupId: v.backupId, note: v.note.trim() };
  if (t) {
    const previous = t.inviteeId; Object.assign(t, fields);
    for (const d of s.libraryDocs.filter(d => d.taskId === t!.id)) d.recipientId = t.recipientId;
    if (previous !== v.inviteeId && t.status !== 'done') { t.ownerId = ''; t.status = v.inviteeId ? 'pending' : 'unassigned'; }
    log(s, 'Compromisso atualizado', t.title, t.recipientId);
  } else {
    t = { id: uid(), ...fields, ownerId: '', status: v.inviteeId ? 'pending' : 'unassigned', outcome: '', documents: [] };
    s.tasks.push(t); log(s, 'Compromisso criado', t.title, t.recipientId);
  }
  return t;
}

export function newLibraryDoc(s: State, name: string, category: string, file: StoredFile, taskId = '', medicationId = '', recipientId = '') {
  const d: LibraryDoc = {
    id: uid(), name, category, ...file, taskId, medicationId,
    recipientId: recipientId || findTask(s, taskId)?.recipientId || findMed(s, medicationId)?.recipientId || defaultRecipient(s),
    at: new Date().toISOString(),
  };
  s.libraryDocs.push(d); return d;
}

export function finishTask(s: State, id: string, outcome: string, proof?: { file: StoredFile; category: string }) {
  const t = ownTask(s, id); if (!t || !taskPermissions(s, t).finish) throw Error('Somente a pessoa responsável pode concluir.');
  if (proof) t.proofDocumentId = newLibraryDoc(s, 'Comprovante · ' + t.title, proof.category, proof.file, t.id).id;
  t.status = 'done'; t.outcome = outcome.trim();
  log(s, 'Compromisso concluído', t.title, t.recipientId);
}

export function toggleTaskDoc(s: State, taskId: string, docId: string) {
  const t = ownTask(s, taskId), d = t?.documents.find(x => x.id === docId);
  if (!t || !d || t.status === 'done') return;
  d.checked = !d.checked;
  log(s, d.checked ? 'Documento preparado' : 'Documento marcado como pendente', d.name + ' · ' + t.title, t.recipientId);
}

/** Remove um item de compromisso. Devolve URIs de arquivos que podem ser apagados. */
export function removeTaskDoc(s: State, taskId: string, docId: string): string[] {
  const t = ownTask(s, taskId), item = t?.documents.find(d => d.id === docId);
  if (!t || !item) return [];
  const uris: string[] = [];
  if (item.libraryDocId) {
    const d = s.libraryDocs.find(x => x.id === item.libraryDocId); if (d?.fileUri) uris.push(d.fileUri);
    s.libraryDocs = s.libraryDocs.filter(x => x.id !== item.libraryDocId);
  } else if (item.fileUri) uris.push(item.fileUri);
  t.documents = t.documents.filter(d => d.id !== docId);
  log(s, 'Documento removido', item.name + ' · ' + t.title, t.recipientId);
  return uris;
}

export function removeLibraryDoc(s: State, id: string): string[] {
  const d = s.libraryDocs.find(x => x.id === id); if (!d || !canSee(s, d.recipientId)) return [];
  s.libraryDocs = s.libraryDocs.filter(x => x.id !== id);
  for (const t of s.tasks) { t.documents = t.documents.filter(x => x.libraryDocId !== id); if (t.proofDocumentId === id) t.proofDocumentId = ''; }
  for (const x of s.medLog) if (x.documentId === id) x.documentId = '';
  for (const m of s.medications) if (m.prescriptionDocumentId === id) m.prescriptionDocumentId = '';
  log(s, 'Documento removido', d.name, d.recipientId);
  return d.fileUri ? [d.fileUri] : [];
}

export function addDocument(s: State, v: { name: string; category: string; recipientId: string; taskId?: string; medicationId?: string; file: StoredFile }) {
  if (!v.name.trim()) throw new FieldError('name', 'Dê um nome ao documento.');
  const t = v.taskId ? ownTask(s, v.taskId) : undefined, m = v.medicationId ? ownMed(s, v.medicationId) : undefined;
  if (!canSee(s, t?.recipientId || m?.recipientId || v.recipientId)) throw Error(NO_ACCESS);
  const d = newLibraryDoc(s, v.name.trim(), v.category, v.file, t?.id || '', m?.id || '', t?.recipientId || m?.recipientId || v.recipientId);
  if (t) t.documents.push({ id: uid(), name: d.name, checked: false, libraryDocId: d.id, ...v.file });
  if (m && v.category === 'Receita médica') m.prescriptionDocumentId = d.id;
  log(s, 'Documento adicionado', d.name, d.recipientId);
  return d;
}

const parseNumber = (v: string | number) => Number(String(v).replace(',', '.'));

export type MedInput = { id?: string; name: string; recipientId: string; prescribedOn: string; endsOn: string; stock: string; unit: string; doseQuantity: string; times: string[]; days?: number[]; perDay?: number; note: string };
export function saveMedication(s: State, v: MedInput, prescription?: StoredFile) {
  const times = [...new Set(v.times.map(x => x.trim()).filter(Boolean))].sort();
  const days = [...new Set(v.days ?? ALL_DAYS)].filter(d => ALL_DAYS.includes(d)).sort((a, b) => a - b);
  if (!v.name.trim()) throw new FieldError('name', 'Informe o nome do medicamento.');
  if (!recipient(s, v.recipientId)) throw new FieldError('recipientId', 'Escolha a pessoa cuidada.');
  if (!canSee(s, v.recipientId)) throw Error(NO_ACCESS);
  if (!v.prescribedOn) throw new FieldError('prescribedOn', 'Informe a data da prescrição.');
  if (v.endsOn && v.endsOn < v.prescribedOn) throw new FieldError('endsOn', 'O fim da prescrição deve ser após o início.');
  if (!v.unit.trim()) throw new FieldError('unit', 'Escolha a unidade.');
  const stock = parseNumber(v.stock), doseQuantity = parseNumber(v.doseQuantity);
  if (!String(v.stock).trim() || !Number.isFinite(stock)) throw new FieldError('stock', 'Informe a quantidade disponível.');
  if (stock < 0) throw new FieldError('stock', 'A quantidade disponível não pode ser negativa.');
  if (!String(v.doseQuantity).trim() || !Number.isFinite(doseQuantity)) throw new FieldError('doseQuantity', 'Informe a quantidade por dose.');
  if (doseQuantity < 1) throw new FieldError('doseQuantity', 'A quantidade por dose deve ser 1 ou mais.');
  if (!days.length) throw new FieldError('days', 'Escolha pelo menos um dia da semana.');
  if ('perDay' in v && !v.perDay) throw new FieldError('perDay', 'Escolha quantas vezes ao dia toma.');
  if (!times.length) throw new FieldError('times', 'Informe o horário das doses.');
  if (v.perDay && times.length !== v.perDay) throw new FieldError('times', `Para ${perDayLabel(v.perDay)}, informe ${v.perDay} horário(s). Hoje há ${times.length}.`);
  if (times.some(x => !TIME_RE.test(x))) throw Error('Use horários no formato 08:00.');
  const data = { name: v.name.trim(), recipientId: v.recipientId, prescribedOn: v.prescribedOn, endsOn: v.endsOn, stock, unit: v.unit.trim(), doseQuantity, times, days, note: v.note.trim() };
  let m = v.id ? ownMed(s, v.id) : undefined;
  if (v.id && !m) throw Error('Medicamento não encontrado.');
  if (m) {
    Object.assign(m, data);
    for (const x of s.medLog.filter(x => x.medicationId === m!.id)) x.recipientId = m.recipientId;
    for (const d of s.libraryDocs.filter(d => d.medicationId === m!.id)) d.recipientId = m.recipientId;
    log(s, 'Medicamento atualizado', m.name, m.recipientId);
  } else {
    m = { id: uid(), ...data }; s.medications.push(m); log(s, 'Medicamento cadastrado', m.name, m.recipientId);
  }
  if (prescription) {
    m.prescriptionDocumentId = newLibraryDoc(s, 'Receita médica · ' + m.name, 'Receita médica', prescription, '', m.id, m.recipientId).id;
    log(s, 'Receita anexada', m.name, m.recipientId);
  }
  return m;
}

export function registerMedEvent(s: State, v: { type: 'dose' | 'purchase'; medicationId: string; doseKey?: string; quantity?: string; note: string; proof?: StoredFile }) {
  const m = ownMed(s, v.medicationId); if (!m) throw Error('Medicamento não encontrado.');
  const key = v.doseKey || '';
  if (v.type === 'dose' && (!key.startsWith(m.id + '|' + today() + '|') || s.medLog.some(x => x.type === 'dose' && x.doseKey === key)))
    throw Error('Esta dose já foi registrada ou não é de hoje.');
  const quantity = v.type === 'dose' ? m.doseQuantity : parseNumber(v.quantity ?? '');
  if (!Number.isFinite(quantity) || quantity <= 0) throw new FieldError('quantity', 'Informe uma quantidade válida.');
  if (v.type === 'dose' && m.stock < quantity) throw Error('Saldo insuficiente. Registre a compra ou corrija o saldo.');
  let documentId = '';
  if (v.proof) documentId = newLibraryDoc(s, (v.type === 'purchase' ? 'Comprovante de compra · ' : 'Comprovante de dose · ') + m.name, v.type === 'purchase' ? 'Nota fiscal ou recibo' : 'Outro', v.proof, '', m.id).id;
  m.stock = Math.round((m.stock + (v.type === 'purchase' ? quantity : -quantity)) * 100) / 100;
  s.medLog.push({ id: uid(), type: v.type, medicationId: m.id, recipientId: m.recipientId, doseKey: key, quantity, note: v.note.trim(), documentId, date: today(), at: new Date().toISOString(), actorId: s.activeUser });
  log(s, v.type === 'purchase' ? 'Compra registrada' : 'Dose tomada', m.name + ' · ' + quantity + ' ' + m.unit, m.recipientId);
  if (v.type === 'purchase') return 'Compra registrada e saldo atualizado.';
  return 'Dose registrada e saldo atualizado.' + (isLowStock(m) ? ' Atenção: ' + stockMessage(m) : '');
}

export function saveRecipient(s: State, v: { id?: string; name: string; relation: string; note: string }) {
  const name = v.name.trim(), relation = v.relation.trim();
  if (!name || !relation) throw new FieldError([!name && 'name', !relation && 'relation'].filter(Boolean).join(','), 'Preencha nome e relação com a família.');
  if (v.id && !canSee(s, v.id)) throw Error(NO_ACCESS);
  let p = v.id ? recipient(s, v.id) : undefined;
  if (p) { Object.assign(p, { name, relation, note: v.note.trim() }); log(s, 'Pessoa cuidada atualizada', name, p.id); }
  else { p = { id: uid(), name, relation, note: v.note.trim() }; s.careRecipients.push(p); current(s).recipientIds.push(p.id); s.activeRecipient = p.id; log(s, 'Pessoa cuidada adicionada', name, p.id); }
  return p;
}

/** Troca quem está usando o app e volta o filtro para "Todas" (o filtro antigo pode ser de uma pessoa que o novo usuário não vê). */
export function switchUser(s: State, id: string) {
  if (!person(s, id)) throw Error('Pessoa não encontrada.');
  s.activeUser = id; s.activeRecipient = 'all'; s.signedOut = false;
}

/** Só dá acesso a pessoas cuidadas que quem cadastra também enxerga. */
export function addMember(s: State, v: { name: string; role: Role; recipientIds: string[] }) {
  const n = v.name.trim(); if (!n) throw new FieldError('name', 'Informe o nome.');
  if (s.people.some(p => p.name.toLocaleLowerCase('pt-BR') === n.toLocaleLowerCase('pt-BR'))) throw Error('Essa pessoa já está na família.');
  if (!v.recipientIds.length) throw new FieldError('recipientIds', 'Escolha pelo menos uma pessoa cuidada para esse familiar acompanhar.');
  if (v.recipientIds.some(r => !canSee(s, r))) throw Error(NO_ACCESS);
  s.people.push({ id: uid(), name: n, role: v.role, recipientIds: [...v.recipientIds] }); log(s, 'Pessoa adicionada à família', n);
  return n + ' foi adicionado(a).';
}

// ---------- Textos e calendário ----------
export const taskSummary = (s: State, t: Task) =>
  `Cuidaí: ${t.title}\nPessoa cuidada: ${recipientName(s, t.recipientId)}\n${displayDate(t.date)} às ${t.time} — ${t.place}\n` +
  `Responsável: ${t.ownerId ? personName(s, t.ownerId) : t.inviteeId ? 'aguardando ' + personName(s, t.inviteeId) : 'a definir'}\n` +
  `Substituto: ${personName(s, t.backupId)}\nDocumentos: ${t.documents.map(d => d.name).join(', ') || 'não indicados'}`;

const icsSafe = (x: string) => String(x).replace(/[\\,;]/g, '\\$&').replace(/\n/g, '\\n');
const icsStamp = () => new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const icsLocal = (d: Date) => isoDate(d).replace(/-/g, '') + 'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00';

export function taskIcs(s: State, t: Task) {
  const start = toDateTime(t.date, t.time), end = new Date(start.getTime() + 3600000);
  return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Cuidaí//App//PT-BR\r\nBEGIN:VEVENT\r\nUID:${t.id}@cuidai.local\r\nDTSTAMP:${icsStamp()}\r\nDTSTART:${icsLocal(start)}\r\nDTEND:${icsLocal(end)}\r\nSUMMARY:${icsSafe(t.title)}\r\nLOCATION:${icsSafe(t.place)}\r\nDESCRIPTION:${icsSafe(taskSummary(s, t).replace(/\n/g, ' | '))}\r\nBEGIN:VALARM\r\nTRIGGER:-P1D\r\nACTION:DISPLAY\r\nDESCRIPTION:Lembrete de compromisso\r\nEND:VALARM\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n`;
}

export function medicationIcs(s: State) {
  const events: string[] = [];
  for (let n = 0; n < 7; n++) {
    const date = addDays(n);
    for (const d of dosesOn(s, date)) {
      events.push(`BEGIN:VEVENT\r\nUID:${d.key.replace(/\|/g, '-')}@cuidai.local\r\nDTSTAMP:${icsStamp()}\r\nDTSTART:${icsLocal(toDateTime(date, d.time))}\r\nDURATION:PT5M\r\nSUMMARY:${icsSafe('Lembrete: ' + recipientName(s, d.med.recipientId) + ' · ' + d.med.name)}\r\nBEGIN:VALARM\r\nTRIGGER:PT0M\r\nACTION:DISPLAY\r\nDESCRIPTION:Lembrete de medicamento\r\nEND:VALARM\r\nEND:VEVENT`);
    }
  }
  return 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Cuidaí//App//PT-BR\r\n' + events.join('\r\n') + '\r\nEND:VCALENDAR\r\n';
}

// ---------- Lembretes que o app agenda no celular ----------
export type Reminder = { id: string; date: Date; title: string; body: string };
/** Próximos lembretes (doses pendentes e compromissos), em ordem, limitados (o iOS aceita até 64 agendados). */
export function upcomingReminders(s: State, now = new Date(), days = 7, limit = 60): Reminder[] {
  const list: Reminder[] = [];
  for (let n = 0; n < days; n++) {
    const date = addDays(n, now);
    for (const d of dosesOn(s, date, true)) {
      if (d.done) continue;
      list.push({ id: 'dose|' + d.key, date: toDateTime(date, d.time), title: 'Hora do medicamento', body: `${recipientName(s, d.med.recipientId)} · ${d.med.name} · ${d.med.doseQuantity} ${d.med.unit} às ${d.time}` });
    }
  }
  for (const m of s.medications.filter(m => canSee(s, m.recipientId) && prescriptionActive(m) && isLowStock(m))) {
    for (let n = 0; n < days; n++) {
      list.push({ id: `stock|${m.id}|${n}`, date: toDateTime(addDays(n, now), '09:00'), title: stockStatus(m) === 'out' ? 'Medicamento acabou' : 'Medicamento acabando', body: `${recipientName(s, m.recipientId)} · ${stockMessage(m)}` });
    }
  }
  for (const t of s.tasks) {
    if (t.status === 'done' || !canSee(s, t.recipientId)) continue;
    const at = toDateTime(t.date, t.time);
    const who = t.ownerId ? personName(s, t.ownerId) : 'sem responsável';
    list.push({ id: 'task-day|' + t.id, date: new Date(at.getTime() - 24 * 3600000), title: 'Compromisso amanhã', body: `${recipientName(s, t.recipientId)} · ${t.title} às ${t.time} (${who})` });
    list.push({ id: 'task-hour|' + t.id, date: new Date(at.getTime() - 3600000), title: 'Compromisso em 1 hora', body: `${recipientName(s, t.recipientId)} · ${t.title} · ${t.place}` });
  }
  const limitDate = new Date(now.getTime() + days * 24 * 3600000);
  return list.filter(r => r.date > now && r.date <= limitDate).sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, limit);
}
