// Testa as regras do app (src/lib/logic.ts) com o Node 22.6+ (remoção de tipos nativa).
// Rodar: npm test
import assert from 'node:assert/strict';
import test from 'node:test';
import * as L from '../src/lib/logic.ts';

const file = { fileName: 'receita.pdf', fileUri: 'file:///receita.pdf', mimeType: 'application/pdf' };

test('estado inicial tem duas pessoas cuidadas e três compromissos', () => {
  const s = L.initial();
  assert.equal(s.careRecipients.length, 2);
  assert.equal(s.tasks.length, 3);
  assert.equal(L.migrate(null).people.length, 4);
});

test('aceite só para convidado ou tarefa sem responsável', () => {
  const s = L.initial();
  assert.throws(() => L.acceptTask(s, 't1'), /não está disponível/); // Marta não foi convidada
  s.activeUser = 'paulo';
  L.acceptTask(s, 't1');
  assert.equal(L.findTask(s, 't1').ownerId, 'paulo');
  assert.equal(L.findTask(s, 't1').status, 'accepted');
  s.activeUser = 'marta';
  L.acceptTask(s, 't2'); // sem responsável: qualquer um assume
  assert.equal(L.findTask(s, 't2').ownerId, 'marta');
});

test('recusa passa para o substituto; substituição volta a pendente', () => {
  const s = L.initial();
  s.activeUser = 'paulo';
  L.declineTask(s, 't1');
  const t = L.findTask(s, 't1');
  assert.equal(t.inviteeId, 'carla');
  assert.equal(t.status, 'pending');
  s.activeUser = 'carla';
  L.acceptTask(s, 't1');
  L.replaceTask(s, 't1');
  assert.equal(t.status, 'unassigned'); // substituto era a própria Carla
});

test('só o responsável conclui, com comprovante no repositório', () => {
  const s = L.initial();
  assert.throws(() => L.finishTask(s, 't3', 'ok'));
  s.activeUser = 'marina';
  L.finishTask(s, 't3', 'Feito', { file, category: 'Laudo' });
  const t = L.findTask(s, 't3');
  assert.equal(t.status, 'done');
  assert.ok(s.libraryDocs.find(d => d.id === t.proofDocumentId && d.taskId === 't3'));
});

test('campos obrigatórios do compromisso', () => {
  const s = L.initial();
  const ok = { title: 'Consulta', recipientId: 'r1', date: '2027-01-10', time: '08:00', place: 'Clínica', inviteeId: 'carla', backupId: 'paulo', note: '' };
  const bad = (patch, re) => assert.throws(() => L.saveTask(s, { ...ok, ...patch }), re);
  bad({ title: ' ' }, /compromisso/);
  bad({ date: '' }, /data/);
  bad({ time: '' }, /horário/);
  assert.doesNotThrow(() => L.saveTask(s, { ...ok, inviteeId: '', backupId: '' }));
  assert.doesNotThrow(() => L.saveTask(s, ok));
});

test('novo compromisso valida responsável e substituto diferentes', () => {
  const s = L.initial();
  const base = { title: 'Consulta da avó', recipientId: 'r1', date: '2027-01-10', time: '08:00', place: 'Clínica', inviteeId: 'carla', backupId: 'carla', note: '' };
  assert.throws(() => L.saveTask(s, base), /diferentes/);
  const t = L.saveTask(s, { ...base, backupId: 'paulo' });
  assert.equal(t.status, 'pending');
  assert.equal(s.activity[0].title, 'Compromisso criado');
});

test('medicamento com receita aparece em Documentos e dose reduz o saldo', () => {
  const s = L.initial();
  const m = L.saveMedication(s, { name: 'Medicamento C', recipientId: 'r2', prescribedOn: L.today(), endsOn: '', stock: '5', unit: 'comprimidos', doseQuantity: '1,5', times: ['10:00', '08:00', '10:00'], note: '' }, file);
  assert.deepEqual(m.times, ['08:00', '10:00']);
  assert.equal(m.doseQuantity, 1.5);
  const doc = s.libraryDocs.find(d => d.id === m.prescriptionDocumentId);
  assert.equal(doc.category, 'Receita médica');
  assert.equal(doc.recipientId, 'r2');
  const dose = L.dosesOn(s, L.today(), true).find(d => d.med.id === m.id && d.time === '08:00');
  L.registerMedEvent(s, { type: 'dose', medicationId: m.id, doseKey: dose.key, note: '' });
  assert.equal(L.findMed(s, m.id).stock, 3.5);
  assert.throws(() => L.registerMedEvent(s, { type: 'dose', medicationId: m.id, doseKey: dose.key, note: '' }), /já foi registrada/);
  L.registerMedEvent(s, { type: 'purchase', medicationId: m.id, quantity: '10', note: '' });
  assert.equal(L.findMed(s, m.id).stock, 13.5);
});

test('horário inválido e fim antes do início são recusados', () => {
  const s = L.initial();
  const v = { name: 'X', recipientId: 'r1', prescribedOn: '2027-01-10', endsOn: '', stock: '1', unit: 'un', doseQuantity: '1', times: ['25:00'], note: '' };
  assert.throws(() => L.saveMedication(s, v), /horário/);
  assert.throws(() => L.saveMedication(s, { ...v, times: ['08:00'], endsOn: '2027-01-01' }), /fim/);
});

test('campos obrigatórios do medicamento', () => {
  const s = L.initial();
  const ok = { name: 'X', recipientId: 'r1', prescribedOn: '2027-01-10', endsOn: '', stock: '0', unit: 'mL', doseQuantity: '1', times: ['08:00'], note: '' };
  const bad = (patch, re) => assert.throws(() => L.saveMedication(s, { ...ok, ...patch }), re);
  bad({ name: ' ' }, /nome/);
  bad({ prescribedOn: '' }, /data da prescrição/);
  bad({ unit: '' }, /unidade/);
  bad({ stock: '' }, /disponível/);
  bad({ stock: '-1' }, /negativa/);
  bad({ doseQuantity: '' }, /por dose/);
  bad({ doseQuantity: '0,5' }, /1 ou mais/);
  bad({ times: [] }, /horário das doses/);
  assert.doesNotThrow(() => L.saveMedication(s, ok));
});

test('saldo baixo: status, mensagem e lembretes', () => {
  const s = L.initial();
  const m = { ...s.medications[0], stock: 50, doseQuantity: 1, times: ['08:00', '20:00'], endsOn: '' };
  assert.equal(L.stockStatus(m), 'ok');
  assert.equal(L.stockStatus({ ...m, stock: 6 }), 'low');
  assert.equal(L.stockStatus({ ...m, stock: 0 }), 'out');
  assert.match(L.stockMessage({ ...m, stock: 4 }), /restam 4/);
  s.medications[0] = { ...m, stock: 4 };
  assert.ok(L.upcomingReminders(s).some(r => r.id.startsWith('stock|' + m.id)));
  s.medications[0] = { ...m, stock: 50 };
  assert.ok(!L.upcomingReminders(s).some(r => r.id.startsWith('stock|' + m.id)));
});

test('estoque para 3 dias ou menos avisa todos que cuidam da pessoa', () => {
  const base = L.initial();
  const m0 = base.medications[0];
  const med = { ...m0, doseQuantity: 1, times: ['08:00', '20:00'], endsOn: '' };
  assert.equal(L.stockStatus({ ...med, stock: 6 }), 'low');
  assert.equal(L.stockStatus({ ...med, stock: 7 }), 'ok');
  const alerted = (user, filter) => {
    const s = L.initial();
    s.medications[0] = { ...med, stock: 6 };
    L.switchUser(s, user);
    if (filter) s.activeRecipient = filter;
    return L.upcomingReminders(s, new Date(), 7).some(r => r.id.startsWith('stock|' + med.id));
  };
  const cared = L.initial().people.filter(p => p.recipientIds.includes(med.recipientId)).map(p => p.id);
  assert.ok(cared.length >= 3);
  for (const id of cared) {
    assert.equal(alerted(id), true, id + ' deve receber o aviso');
    assert.equal(alerted(id, 'r2'), true, id + ' recebe mesmo com outro filtro ativo');
  }
  const outsiders = L.initial().people.filter(p => !p.recipientIds.includes(med.recipientId)).map(p => p.id);
  for (const id of outsiders) assert.equal(alerted(id), false);
});

test('filtro por pessoa cuidada separa compromissos e doses', () => {
  const s = L.initial();
  s.activeRecipient = 'r1';
  assert.ok(L.orderedTasks(s).every(t => t.recipientId === 'r1'));
  assert.ok(L.dosesOn(s).every(d => d.med.recipientId === 'r1'));
  s.activeRecipient = 'all';
  assert.equal(L.orderedTasks(s).length, 3);
});

test('nova pessoa cuidada vira o filtro ativo; familiar repetido é recusado', () => {
  const s = L.initial();
  const p = L.saveRecipient(s, { name: 'Dona Ana', relation: 'Avó', note: '' });
  assert.equal(s.activeRecipient, p.id);
  assert.throws(() => L.addMember(s, { name: 'marta', role: 'collaborator', recipientIds: ['r1'] }), /já está/);
});

test('remover documento limpa vínculos', () => {
  const s = L.initial();
  const d = L.addDocument(s, { name: 'Pedido', category: 'Pedido de exame', recipientId: 'r1', taskId: 't1', file });
  assert.equal(L.findTask(s, 't1').documents.at(-1).libraryDocId, d.id);
  const uris = L.removeLibraryDoc(s, d.id);
  assert.deepEqual(uris, [file.fileUri]);
  assert.ok(!L.findTask(s, 't1').documents.some(x => x.libraryDocId === d.id));
});

test('lembretes: só futuros, ordenados, sem doses já tomadas e no máximo 60', () => {
  const s = L.initial();
  const now = new Date();
  const list = L.upcomingReminders(s, now);
  assert.ok(list.length > 0 && list.length <= 60);
  assert.ok(list.every(r => r.date > now));
  for (let i = 1; i < list.length; i++) assert.ok(list[i - 1].date <= list[i].date);
  assert.ok(list.some(r => r.id.startsWith('task-hour|t1')));
});

test('arquivo .ics é gerado para compromisso e doses', () => {
  const s = L.initial();
  assert.match(L.taskIcs(s, L.findTask(s, 't1')), /BEGIN:VEVENT[\s\S]*SUMMARY:Consulta de acompanhamento/);
  assert.match(L.medicationIcs(s), /Lembrete: Dona Lúcia · Medicamento fictício A/);
});

test('familiares da mesma pessoa cuidada veem os mesmos compromissos e remédios; os demais não', () => {
  const s = L.initial();
  const view = id => { L.switchUser(s, id); return { tasks: L.orderedTasks(s).map(t => t.id).sort(), meds: L.dosesOn(s).map(d => d.med.id).sort() }; };
  const paulo = view('paulo'), carla = view('carla');
  assert.deepEqual(paulo, carla);
  assert.deepEqual(paulo.tasks, ['t1', 't2']);
  assert.deepEqual(paulo.meds, ['m1', 'm1']);
  assert.deepEqual(view('marina').tasks, ['t3']);
  assert.equal(view('marta').tasks.length, 3);
});

test('quem não tem acesso não vê, não age e não convida', () => {
  const s = L.initial();
  L.switchUser(s, 'paulo');
  assert.deepEqual(L.visibleRecipients(s).map(r => r.id), ['r1']);
  assert.equal(L.shown(s, 'r2'), false);
  assert.equal(L.lowStockMeds(s).some(m => m.recipientId === 'r2'), false);
  assert.ok(L.upcomingReminders(s, new Date(), 7).every(r => !/Sr\. João/.test(r.body)));
  assert.throws(() => L.acceptTask(s, 't3'), /Compromisso não/);
  assert.throws(() => L.registerMedEvent(s, { type: 'purchase', medicationId: 'm2', quantity: '5', note: '' }), /não encontrado/);
  assert.throws(() => L.saveTask(s, { title: 'X', recipientId: 'r2', date: L.addDays(1), time: '10:00', place: 'Casa', inviteeId: '', backupId: '', note: '' }), /não tem acesso/);
  // Marina não tem acesso a r1: não pode ser convidada para um compromisso da Dona Lúcia.
  assert.throws(() => L.saveTask(s, { title: 'X', recipientId: 'r1', date: L.addDays(1), time: '10:00', place: 'Casa', inviteeId: 'marina', backupId: '', note: '' }), /não tem acesso/);
  assert.deepEqual(L.sharedPeople(s).map(p => p.id).sort(), ['carla', 'marta', 'paulo']);
  assert.ok(L.visibleRecipients(s).every(r => L.canSee(s, r.id)));
});

test('trocar de usuário zera o filtro; familiar novo só recebe acesso que quem cadastra tem', () => {
  const s = L.initial();
  s.activeRecipient = 'r2';
  L.switchUser(s, 'paulo');
  assert.equal(s.activeRecipient, 'all');
  assert.equal(L.orderedTasks(s).length, 2);
  assert.throws(() => L.addMember(s, { name: 'Rita', role: 'collaborator', recipientIds: ['r2'] }), /não tem acesso/);
  assert.throws(() => L.addMember(s, { name: 'Rita', role: 'collaborator', recipientIds: [] }), /pelo menos uma/);
  L.addMember(s, { name: 'Rita', role: 'collaborator', recipientIds: ['r1'] });
  assert.deepEqual(s.people.at(-1).recipientIds, ['r1']);
  const p = L.saveRecipient(s, { name: 'Dona Ana', relation: 'Avó', note: '' });
  assert.ok(L.canSee(s, p.id));
  L.switchUser(s, 'carla');
  assert.equal(L.canSee(s, p.id), false);
});

test('documentos, doses registradas e alertas da pessoa cuidada são comuns a quem tem acesso', () => {
  const s = L.initial();
  L.switchUser(s, 'paulo');
  const med = L.saveMedication(s, { name: 'Remédio C', recipientId: 'r1', prescribedOn: L.today(), endsOn: '', stock: '2', unit: 'comprimido(s)', doseQuantity: '1', times: ['08:00', '20:00'], note: '' }, file);
  L.registerMedEvent(s, { type: 'dose', medicationId: med.id, doseKey: L.dosesOn(s).find(d => d.med.id === med.id).key, note: '' });
  const seen = id => {
    L.switchUser(s, id);
    return {
      docs: s.libraryDocs.filter(d => L.shown(s, d.recipientId)).length,
      logs: s.medLog.filter(x => L.shown(s, x.recipientId)).length,
      low: L.lowStockMeds(s).map(m => m.id),
      reminders: L.upcomingReminders(s, new Date(), 7).length > 0,
    };
  };
  const carla = seen('carla'), marina = seen('marina');
  assert.deepEqual(carla, seen('paulo'));
  assert.equal(carla.docs, 1); assert.equal(carla.logs, 1); assert.ok(carla.low.includes(med.id));
  assert.deepEqual({ docs: marina.docs, logs: marina.logs, low: marina.low.includes(med.id) }, { docs: 0, logs: 0, low: false });
  L.switchUser(s, 'marina');
  assert.equal(L.ownTask(s, 't1'), undefined);
});

test('horas 00–23 e minutos 00–59 para escolher', () => {
  assert.equal(L.HOURS.length, 24);
  assert.equal(L.MINUTES.length, 60);
  assert.equal(L.HOURS[0], '00');
  assert.equal(L.MINUTES[59], '59');
});

test('frequência semanal: doses só nos dias marcados e estoque proporcional', () => {
  const s = L.initial();
  const m = s.medications[0];
  const tue = '2026-12-15'; // terça-feira
  const wed = '2026-12-16';
  m.prescribedOn = '2026-01-01';
  m.days = [2];
  assert.equal(L.dosesOn(s, tue, true).filter(d => d.med.id === m.id).length, m.times.length);
  assert.equal(L.dosesOn(s, wed, true).filter(d => d.med.id === m.id).length, 0);
  assert.equal(L.frequencyLabel([2]), '1x por semana');
  assert.equal(L.frequencyLabel(L.ALL_DAYS), 'Todos os dias');
  // 1 dia por semana: 14 comprimidos duram 7 dias de consumo médio => 14 / (2/7) = 49 dias
  assert.equal(L.stockStatus({ ...m, doseQuantity: 1, stock: 14 }), 'ok');
  assert.throws(() => L.saveMedication(s, { ...{ id: m.id, name: m.name, recipientId: m.recipientId, prescribedOn: m.prescribedOn, endsOn: '', stock: '5', unit: m.unit, doseQuantity: '1', times: ['08:00'], note: '' }, days: [] }), /dia da semana/);
  L.saveMedication(s, { id: m.id, name: m.name, recipientId: m.recipientId, prescribedOn: m.prescribedOn, endsOn: '', stock: '5', unit: m.unit, doseQuantity: '1', times: ['08:00'], note: '' });
  assert.equal(L.medDays(s.medications[0]).length, 7);
});

test('vezes ao dia: precisa escolher e bater com o número de horários', () => {
  const s = L.initial(); const m = s.medications[0];
  const v = { id: m.id, name: m.name, recipientId: m.recipientId, prescribedOn: m.prescribedOn, endsOn: '', stock: '5', unit: m.unit, doseQuantity: '1', times: ['08:00', '20:00'], note: '' };
  assert.throws(() => L.saveMedication(s, { ...v, perDay: 0 }), /quantas vezes/);
  assert.throws(() => L.saveMedication(s, { ...v, perDay: 3 }), /3x ao dia/);
  assert.doesNotThrow(() => L.saveMedication(s, { ...v, perDay: 2 }));
  assert.equal(L.perDayLabel(2), '2x ao dia');
});

test('horário de início e intervalo geram os horários das doses', () => {
  assert.deepEqual(L.buildTimes('08:00', 0, 1), ['08:00']);
  assert.deepEqual(L.buildTimes('10:00', 480, 3), []);
  assert.deepEqual(L.buildTimes('06:00', 480, 3), ['06:00', '14:00', '22:00']);
  assert.deepEqual(L.buildTimes('08:00', 720, 2), ['08:00', '20:00']);
  assert.deepEqual(L.buildTimes('14:00', 720, 2), []);
  assert.deepEqual(L.buildTimes('08:0', 360, 2), []);
  assert.deepEqual(L.buildTimes('08:00', 0, 2), []);
  assert.deepEqual(L.inferSchedule(['06:00', '14:00', '22:00']), { start: '06:00', interval: 480 });
  assert.deepEqual(L.inferSchedule(['08:00', '09:30']), { start: '08:00', interval: 90 });
  assert.deepEqual(L.buildTimes('08:00', 90, 3), ['08:00', '09:30', '11:00']);
  assert.deepEqual(L.inferSchedule(['08:00', '09:00', '11:00']), { start: '08:00', interval: 0 });
});

test('erro de campo obrigatório indica qual campo destacar', () => {
  const s = L.initial(); const m = s.medications[0];
  const v = { id: m.id, name: '', recipientId: m.recipientId, prescribedOn: m.prescribedOn, endsOn: '', stock: '5', unit: m.unit, doseQuantity: '1', times: ['08:00'], note: '' };
  const field = fn => { try { fn(); } catch (e) { return e.field; } };
  assert.equal(field(() => L.saveMedication(s, v)), 'name');
  assert.equal(field(() => L.saveMedication(s, { ...v, name: 'X', stock: '' })), 'stock');
  assert.equal(field(() => L.saveMedication(s, { ...v, name: 'X', times: [] })), 'times');
  assert.equal(field(() => L.saveMedication(s, { ...v, name: 'X', days: [] })), 'days');
  assert.equal(field(() => L.saveRecipient(s, { name: '', relation: '', note: '' })), 'name,relation');
  assert.equal(field(() => L.saveTask(s, { title: '', recipientId: 'r1', date: '2026-12-20', time: '09:00', place: '', inviteeId: '', backupId: '', note: '' })), 'title');
});
