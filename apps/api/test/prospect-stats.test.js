// Étape 7C : tableau de bord de la prospection (étapes atteintes, période, rendez-vous et chiffre d'affaires liés).
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');

const url = process.env.TEST_DATABASE_URL;
const skip = url ? false : 'TEST_DATABASE_URL absente';
const id = randomBytes(5).toString('hex');
const DAY = 86_400_000;
let app, prisma, base, admin, ids = [], leadIds = [], baseline;

const get = async (path) => { const r = await fetch(`${base}${path}`, { headers: { authorization: `Bearer ${admin.token}` } }); return [r.status, await r.json()]; };

/** Entreprise passée par les étapes données, chaque passage daté d'il y a `ago` jours. */
async function company(name, path, ago = 1, createdAgo = ago) {
  const at = new Date(Date.now() - ago * DAY);
  const c = await prisma.company.create({ data: { name: `${name} ${id}`, country: 'FR', source: 'test', createdBy: 'test', status: path.at(-1) ?? 'IDENTIFIED', createdAt: new Date(Date.now() - createdAgo * DAY) } });
  ids.push(c.id);
  let prev = 'IDENTIFIED';
  for (const s of path) { await prisma.companyEvent.create({ data: { companyId: c.id, kind: 'STATUS', body: `${prev}>${s}`, authorName: 'test', createdAt: at } }); prev = s; }
  return c;
}

before(async () => {
  if (skip) return;
  process.env.DATABASE_URL = url;
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  process.env.BREVO_API_KEY = '';
  const { createApp } = require('../dist/app');
  const { PrismaService } = require('../dist/common/prisma.service');
  const { JwtService } = require('@nestjs/jwt');
  app = await createApp(['error']);
  await app.listen(0);
  base = `http://127.0.0.1:${app.getHttpServer().address().port}/api`;
  prisma = app.get(PrismaService, { strict: false });
  const u = await prisma.user.create({ data: { email: `stats-${id}@example.com`, firstName: 'Stats', passwordHash: 'x', role: 'EDITOR' } });
  admin = { id: u.id, token: app.get(JwtService, { strict: false }).sign({ sub: u.id, role: 'EDITOR' }) };
  baseline = { d30: (await get('/admin/prospecting/stats?days=30'))[1], all: (await get('/admin/prospecting/stats?days=all'))[1] };
});
after(async () => {
  if (skip || !app) return;
  await prisma.payment.deleteMany({ where: { leadId: { in: leadIds } } });
  await prisma.appointment.deleteMany({ where: { leadId: { in: leadIds } } });
  await prisma.companyEmail.deleteMany({ where: { companyId: { in: ids } } });
  await prisma.companyEvent.deleteMany({ where: { companyId: { in: ids } } });
  await prisma.company.deleteMany({ where: { id: { in: ids } } });
  await prisma.leadEvent.deleteMany({ where: { leadId: { in: leadIds } } });
  await prisma.lead.deleteMany({ where: { id: { in: leadIds } } });
  await prisma.user.deleteMany({ where: { id: admin.id } });
  await app.close();
});

test('étapes atteintes : chaque entreprise compte aussi dans les étapes d’avant', { skip }, async () => {
  await company('Identifiée', []);
  await company('Vérifiée', ['VERIFIED']);
  await company('Envoyée', ['VERIFIED', 'PREPARED', 'SENT']);
  await company('Signée', ['VERIFIED', 'PREPARED', 'SENT', 'REPLIED', 'MEETING', 'PROPOSAL', 'SIGNED']);
  await company('Refus', ['VERIFIED', 'PREPARED', 'SENT', 'REPLIED', 'NOT_INTERESTED']);
  await company('Directe', ['MEETING']); // passée directement à « Rendez-vous obtenu »
  const [s, r] = await get('/admin/prospecting/stats?days=30');
  assert.equal(s, 200);
  const d = (k) => r.funnel[k] - baseline.d30.funnel[k];
  assert.deepEqual(
    { identified: d('identified'), qualified: d('qualified'), prepared: d('prepared'), sent: d('sent'), replied: d('replied'), interested: d('interested'), signed: d('signed') },
    { identified: 6, qualified: 5, prepared: 4, sent: 4, replied: 3, interested: 2, signed: 1 },
  );
});

test('période : une étape atteinte avant la période ne compte pas', { skip }, async () => {
  await company('Ancienne', ['VERIFIED', 'PREPARED', 'SENT'], 60);
  const c = await company('Ancienne puis signée', ['VERIFIED'], 60);
  await prisma.companyEvent.create({ data: { companyId: c.id, kind: 'STATUS', body: 'VERIFIED>SIGNED', authorName: 'test', createdAt: new Date(Date.now() - DAY) } });
  const [, r30] = await get('/admin/prospecting/stats?days=30');
  const [, all] = await get('/admin/prospecting/stats?days=all');
  const d30 = (k) => r30.funnel[k] - baseline.d30.funnel[k];
  const dAll = (k) => all.funnel[k] - baseline.all.funnel[k];
  assert.equal(d30('identified'), 6, 'ajoutées il y a 60 jours : hors période');
  assert.equal(d30('qualified'), 5);
  assert.equal(d30('signed'), 2, 'signée pendant la période');
  assert.equal(d30('sent'), 5, 'envoi « déduit » de la signature, dans la période');
  assert.equal(dAll('identified'), 8);
  assert.equal(dAll('qualified'), 7);
  assert.equal(all.byMonth, true);
  assert.equal(r30.sentSeries.length, 30, 'un point par jour');
  assert.equal((await get('/admin/prospecting/stats?days=7'))[1].sentSeries.length, 7);
});

test('emails, rendez-vous de l’agenda et chiffre d’affaires des fiches issues de la prospection', { skip }, async () => {
  const c = await company('Client', ['VERIFIED', 'PREPARED', 'SENT', 'REPLIED', 'MEETING']);
  const lead = await prisma.lead.create({ data: { name: `Client ${id}`, email: `client-${id}@example.com`, source: 'PROSPECTION', locale: 'fr', status: 'CONTACTED' } });
  const other = await prisma.lead.create({ data: { name: `Autre ${id}`, email: `autre-${id}@example.com`, source: 'CONTACT', locale: 'fr' } });
  leadIds.push(lead.id, other.id);
  await prisma.company.update({ where: { id: c.id }, data: { leadId: lead.id } });
  for (const [l, status] of [[lead, 'CONFIRMED'], [lead, 'DONE'], [lead, 'CANCELLED'], [other, 'CONFIRMED']]) await prisma.appointment.create({ data: { leadId: l.id, status } });
  for (const [l, status, amount] of [[lead, 'SUCCEEDED', 150000], [lead, 'FAILED', 999], [other, 'SUCCEEDED', 70000]]) await prisma.payment.create({ data: { leadId: l.id, token: randomBytes(16).toString('hex'), label: 'Essai', amount, status, method: 'CASH', paidAt: status === 'SUCCEEDED' ? new Date() : null } });
  await prisma.companyEmail.createMany({ data: [
    { companyId: c.id, kind: 'FIRST', locale: 'fr', to: 'x@example.com', subject: 's', body: 'b', preparedBy: 't', status: 'SENT', sentAt: new Date() },
    { companyId: c.id, kind: 'FOLLOW_UP', locale: 'fr', to: 'x@example.com', subject: 's', body: 'b', preparedBy: 't', status: 'SENT', sentAt: new Date() },
    { companyId: c.id, kind: 'FOLLOW_UP', locale: 'fr', to: 'x@example.com', subject: 's', body: 'b', preparedBy: 't', status: 'CANCELLED' },
  ] });
  const [, r] = await get('/admin/prospecting/stats?days=30');
  assert.equal(r.funnel.meetings - baseline.d30.funnel.meetings, 2, 'rendez-vous non annulés de la fiche liée');
  assert.equal(r.funnel.revenue - baseline.d30.funnel.revenue, 150000, 'paiements reçus de la fiche liée seulement');
  assert.equal(r.emails.sent - baseline.d30.emails.sent, 2);
  assert.equal(r.emails.followUps - baseline.d30.emails.followUps, 1);
  assert.equal(r.emails.prepared - baseline.d30.emails.prepared, 2, 'les annulés ne comptent pas');
  assert.equal(r.sentSeries.at(-1)[1] - baseline.d30.sentSeries.at(-1)[1], 2, 'envois du jour');
});
