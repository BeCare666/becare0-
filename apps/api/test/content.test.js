// Contenus publics et formulaire de contact, sur une base de test (voir auth.test.js).
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');

const url = process.env.TEST_DATABASE_URL;
const skip = url ? false : 'TEST_DATABASE_URL absente';
const id = randomBytes(6).toString('hex');
const email = `visiteur-${id}@example.com`;
let app, prisma, base;

const json = async (p) => { const r = await fetch(base + p); return [r.status, await r.json()]; };
const send = (over = {}) => fetch(`${base}/contact`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ name: 'Visiteur', email, subject: 'Automatisation', message: 'Un message assez long.', locale: 'fr', consent: true, ...over }),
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
  const t = { icon: 'auto', titleFr: 'Titre FR', titleEn: 'Title EN', excerptFr: 'x', excerptEn: 'x', bodyFr: 'Corps FR', bodyEn: 'Body EN' };
  await prisma.solution.createMany({ data: [{ ...t, slug: `on-${id}`, published: true }, { ...t, slug: `off-${id}`, published: false }] });
});
after(async () => {
  if (skip || !app) return;
  await prisma.solution.deleteMany({ where: { slug: { endsWith: id } } });
  const msgs = await prisma.contactMessage.findMany({ where: { email } });
  await prisma.consentLog.deleteMany({ where: { refId: { in: msgs.map((m) => m.id) } } });
  await prisma.contactMessage.deleteMany({ where: { email } });
  await prisma.lead.deleteMany({ where: { email } });
  await app.close();
});

test('une seule langue renvoyée, brouillons invisibles, liste sans le corps', { skip }, async () => {
  const [, list] = await json('/content/en/solutions');
  const row = list.find((s) => s.slug === `on-${id}`);
  assert.equal(row.title, 'Title EN');
  assert.equal('titleFr' in row || 'body' in row || 'bodyEn' in row, false);
  assert.equal(list.some((s) => s.slug === `off-${id}`), false);
  const [status, full] = await json(`/content/fr/solutions/on-${id}`);
  assert.equal(status, 200);
  assert.equal(full.body, 'Corps FR');
  assert.equal((await json(`/content/fr/solutions/off-${id}`))[0], 404);
  assert.equal((await json('/content/xx/solutions'))[0], 400);
});

test('contact : message, prospect unique et consentement enregistrés', { skip }, async () => {
  assert.equal((await send({ consent: false })).status, 400);
  assert.equal((await send({ website: 'http://spam.example' })).status, 200);
  assert.equal(await prisma.contactMessage.count({ where: { email } }), 0, 'le robot est ignoré');
  assert.equal((await send()).status, 200);
  assert.equal((await send({ subject: 'Second message' })).status, 200);
  const msgs = await prisma.contactMessage.findMany({ where: { email } });
  assert.equal(msgs.length, 2);
  assert.equal(await prisma.lead.count({ where: { email } }), 1);
  assert.equal(await prisma.consentLog.count({ where: { refId: { in: msgs.map((m) => m.id) } } }), 2);
  await send();
  assert.equal((await send()).status, 429, 'cinq envois par minute au plus');
});
