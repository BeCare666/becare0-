// Diagnostic et rendez-vous, sur une base de test (voir auth.test.js).
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');

const url = process.env.TEST_DATABASE_URL;
const skip = url ? false : 'TEST_DATABASE_URL absente';
const id = randomBytes(6).toString('hex');
const email = `prospect-${id}@example.com`;
const HOUR = 3_600_000;
let app, prisma, base, free, near;

const post = (path, body) => fetch(base + path, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ name: 'Prospect', email, locale: 'fr', consent: true, ...body }),
});

before(async () => {
  if (skip) return;
  process.env.DATABASE_URL = url;
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  process.env.BREVO_API_KEY = '';
  process.env.MAIL_ADMIN_EMAIL = '';
  const { createApp } = require('../dist/app');
  const { PrismaService } = require('../dist/common/prisma.service');
  app = await createApp(['error']);
  await app.listen(0);
  base = `http://127.0.0.1:${app.getHttpServer().address().port}/api`;
  prisma = app.get(PrismaService, { strict: false });
  // Millisecondes au hasard : startsAt est unique et la base de test est partagée.
  const slot = (hours) => { const t = Date.now() + hours * HOUR + Math.floor(Math.random() * HOUR); return prisma.slot.create({ data: { startsAt: new Date(t), endsAt: new Date(t + HOUR / 2) } }); };
  free = await slot(72);
  near = await slot(1);
});
after(async () => {
  if (skip || !app) return;
  const leads = (await prisma.lead.findMany({ where: { email } })).map((l) => l.id);
  const where = { leadId: { in: leads } };
  const refs = [...(await prisma.diagnostic.findMany({ where })), ...(await prisma.appointment.findMany({ where }))].map((r) => r.id);
  await prisma.consentLog.deleteMany({ where: { refId: { in: refs } } });
  await prisma.diagnostic.deleteMany({ where });
  await prisma.appointment.deleteMany({ where });
  await prisma.lead.deleteMany({ where: { email } });
  await prisma.slot.deleteMany({ where: { id: { in: [free.id, near.id] } } });
  await app.close();
});

test('calcul du diagnostic : score, niveau et priorités', { skip }, () => {
  const { QUESTIONS } = require('../dist/diagnostic/questions');
  const { compute, describe, readAnswers } = require('../dist/diagnostic/scoring');
  const all = (n, over = {}) => ({ ...Object.fromEntries(QUESTIONS.map((q) => [q.id, n])), ...over });
  assert.equal(QUESTIONS.length, 10);
  assert.deepEqual([compute(all(0)).score, compute(all(0)).level], [0, 'start']);
  assert.deepEqual([compute(all(3)).score, compute(all(3)).level, compute(all(3)).priorities], [100, 'solid', []]);
  const r = compute(all(2, { impayes: 0, usage: 1 }));
  assert.equal(r.score, 57);
  assert.equal(r.level, 'progress');
  assert.deepEqual(r.priorities, ['impayes', 'usage', 'demandes']);
  assert.deepEqual(r.axes, { digital: 67, auto: 50, training: 50 });
  for (const l of ['fr', 'en']) assert.equal(describe(r, l).priorities.length, 3);
  assert.equal(readAnswers({}), null);
  assert.equal(readAnswers(all(4)), null);
  assert.equal(readAnswers(all('1')), null);
  assert.equal('intrus' in readAnswers(all(1, { intrus: 9 })), false);
});

test('diagnostic : questions sans barème, résultat et prospect enregistrés', { skip }, async () => {
  const questions = await (await fetch(`${base}/diagnostic/en`)).json();
  assert.equal(questions.length, 10);
  assert.deepEqual(Object.keys(questions[0]).sort(), ['id', 'options', 'question']);
  const answers = Object.fromEntries(questions.map((q) => [q.id, 1]));
  assert.equal((await post('/diagnostic', { answers: {} })).status, 400);
  assert.equal((await post('/diagnostic', { answers, consent: false })).status, 400);
  const res = await post('/diagnostic', { answers, sector: 'Santé', locale: 'en' });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).score, 33);
  const lead = await prisma.lead.findFirst({ where: { email }, include: { diagnostics: true } });
  assert.equal(lead.source, 'DIAGNOSTIC');
  assert.equal(lead.sector, 'Santé');
  assert.equal(lead.diagnostics[0].score, 33);
  assert.equal(await prisma.consentLog.count({ where: { refId: lead.diagnostics[0].id, kind: 'DIAGNOSTIC' } }), 1);
});

test('rendez-vous : un créneau ne sert qu’une fois, même demandé deux fois au même instant', { skip }, async () => {
  const ids = async () => (await (await fetch(`${base}/appointments/slots`)).json()).map((s) => s.id);
  const before = await ids();
  assert.equal(before.includes(free.id), true);
  assert.equal(before.includes(near.id), false, 'moins de 24 h : non proposé');
  const body = { topic: 'Automatisation', slotId: free.id, phone: '+229 00 00 00 00' };
  const statuses = (await Promise.all([post('/appointments', body), post('/appointments', body)])).map((r) => r.status).sort();
  assert.deepEqual(statuses, [200, 409]);
  assert.equal((await ids()).includes(free.id), false);
  assert.equal((await post('/appointments', { topic: 'Automatisation', slotId: near.id })).status, 409);
  const lead = await prisma.lead.findFirst({ where: { email }, include: { appointments: true } });
  assert.equal(lead.appointments.length, 1);
  assert.equal(lead.appointments[0].status, 'REQUESTED');
  assert.equal(lead.phone, '+229 00 00 00 00', 'information manquante complétée');
});

test('rendez-vous sans créneau : les disponibilités sont demandées', { skip }, async () => {
  assert.equal((await post('/appointments', { topic: 'Digitalisation' })).status, 400);
  assert.equal((await post('/appointments', { topic: 'Digitalisation', message: 'Libre le mardi matin.' })).status, 200);
});
