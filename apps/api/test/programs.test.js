// Programmes BeCare : dates, places, candidatures et part BeCare sur un devis.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');

const url = process.env.TEST_DATABASE_URL;
const skip = url ? false : 'TEST_DATABASE_URL absente';
const id = randomBytes(6).toString('hex');
const mail = (n) => `prog-${n}-${id}@example.com`;
let app, prisma, base, admin, programStatus;
const call = async (method, path, body, as = admin) => {
  const r = await fetch(`${base}${path}`, { method, headers: { 'content-type': 'application/json', ...(as ? { authorization: `Bearer ${as.token}` } : {}) }, body: body && JSON.stringify(body) });
  return [r.status, await r.json().catch(() => null)];
};
const day = (n) => new Date(Date.now() + 3_600_000 + n * 86_400_000).toISOString().slice(0, 10);
const program = (over = {}) => ({
  titleFr: `Programme ${id}`, titleEn: 'Programme', excerptFr: 'E', excerptEn: 'E', bodyFr: 'B', bodyEn: 'B', includedFr: 'Un site', includedEn: 'A website', commitmentsFr: 'Partager', commitmentsEn: 'Share',
  price: 10000, months: 3, startsOn: day(-1), endsOn: day(1), places: 1, closed: false, published: true, ...over,
});
const apply = (slug, n, over = {}) => call('POST', `/programs/${slug}/apply`, { name: 'Candidat', email: mail(n), message: 'Notre entreprise a besoin d’un site.', locale: 'fr', consent: true, terms: true, ...over }, null);

before(async () => {
  if (skip) return;
  process.env.DATABASE_URL = url;
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  process.env.BREVO_API_KEY = '';
  process.env.MAIL_ADMIN_EMAIL = '';
  const { createApp } = require('../dist/app');
  const { PrismaService } = require('../dist/common/prisma.service');
  ({ programStatus } = require('../dist/programs/programs.module'));
  const { JwtService } = require('@nestjs/jwt');
  app = await createApp(['error']);
  await app.listen(0);
  base = `http://127.0.0.1:${app.getHttpServer().address().port}/api`;
  prisma = app.get(PrismaService, { strict: false });
  const u = await prisma.user.create({ data: { email: mail('admin'), firstName: 'ADMIN', passwordHash: 'x', role: 'ADMIN' } });
  admin = { id: u.id, token: app.get(JwtService, { strict: false }).sign({ sub: u.id, role: 'ADMIN' }) };
});
after(async () => {
  if (skip || !app) return;
  const leads = (await prisma.lead.findMany({ where: { email: { endsWith: `${id}@example.com` } }, select: { id: true } })).map((l) => l.id);
  const apps = await prisma.programApplication.findMany({ where: { leadId: { in: leads } }, select: { id: true } });
  await prisma.consentLog.deleteMany({ where: { refId: { in: apps.map((a) => a.id) } } });
  await prisma.installment.deleteMany({ where: { quote: { leadId: { in: leads } } } });
  await prisma.quote.deleteMany({ where: { leadId: { in: leads } } });
  await prisma.lead.deleteMany({ where: { id: { in: leads } } });
  await prisma.program.deleteMany({ where: { titleFr: { contains: id } } });
  await prisma.auditLog.deleteMany({ where: { actorId: admin.id } });
  await prisma.revision.deleteMany({ where: { authorName: 'ADMIN' } });
  await prisma.user.deleteMany({ where: { id: admin.id } });
  await app.close();
});

test('ouverture : dates comprises, places, fermeture à la main', { skip }, () => {
  const p = { closed: false, startsOn: '2027-01-10', endsOn: '2027-01-20', places: 2 };
  assert.equal(programStatus(p, 0, '2027-01-09'), 'soon');
  assert.equal(programStatus(p, 0, '2027-01-10'), 'open');
  assert.equal(programStatus(p, 1, '2027-01-20'), 'open');
  assert.equal(programStatus(p, 2, '2027-01-15'), 'full');
  assert.equal(programStatus(p, 0, '2027-01-21'), 'closed');
  assert.equal(programStatus({ ...p, closed: true }, 0, '2027-01-15'), 'closed');
  assert.equal(programStatus({ ...p, startsOn: null, endsOn: null }, 0, '2027-01-15'), 'soon', 'sans dates, rien n’ouvre');
  assert.equal(programStatus({ ...p, places: null }, 500, '2027-01-15'), 'open');
});

test('admin : contrôle des dates, page publique, brouillon invisible', { skip }, async () => {
  assert.equal((await call('GET', '/admin/programs', undefined, null))[0], 401);
  assert.equal((await call('GET', '/admin/program-applications', undefined, null))[0], 401);
  assert.equal((await call('POST', '/admin/programs', program({ endsOn: day(-3) })))[0], 400, 'fin avant début');
  assert.equal((await call('POST', '/admin/programs', program({ startsOn: '2027-02-31' })))[0], 400, 'date impossible');
  assert.equal((await call('POST', '/admin/programs', program({ commitmentsEn: '' })))[0], 400, 'anglais exigé pour publier');
  const [status, p] = await call('POST', '/admin/programs', program({ startsOn: '', endsOn: '' }));
  assert.equal(status, 201);
  assert.equal(p.startsOn, null);
  const [, seen] = await call('GET', `/content/en/programs/${p.slug}`, undefined, null);
  assert.equal(seen.status, 'soon');
  assert.equal(seen.included, 'A website');
  assert.equal('bodyFr' in seen || 'closed' in seen || '_count' in seen, false);
  assert.equal((await apply(p.slug, 'tot'))[0], 409, 'pas encore ouvert');
  assert.equal((await call('PUT', `/admin/programs/${p.id}`, program({ published: false })))[0], 200);
  assert.equal((await call('GET', `/content/fr/programs/${p.slug}`, undefined, null))[0], 404);
  assert.equal((await call('GET', '/content/fr/programs', undefined, null))[1].some((x) => x.slug === p.slug), false);
});

test('candidature : engagements exigés, places, devis avec la part BeCare', { skip }, async () => {
  const [, p] = await call('POST', '/admin/programs', program());
  assert.equal((await apply(p.slug, 'a', { terms: false }))[0], 400);
  assert.equal((await apply(p.slug, 'a'))[0], 200);
  assert.equal((await apply(p.slug, 'a', { message: 'Message corrigé, plus précis.' }))[0], 200);
  assert.equal((await apply(p.slug, 'b'))[0], 200);
  const rows = await prisma.programApplication.findMany({ where: { programId: p.id }, include: { lead: true } });
  assert.equal(rows.length, 2, 'une seule candidature par personne');
  const a = rows.find((r) => r.lead.email === mail('a')), b = rows.find((r) => r.lead.email === mail('b'));
  assert.equal(a.message, 'Message corrigé, plus précis.');
  assert.equal(a.lead.source, 'PROGRAMME');
  assert.equal((await call('PATCH', `/admin/program-applications/${a.id}`, { status: 'ACCEPTED' }))[0], 200);
  assert.equal((await call('PATCH', `/admin/program-applications/${b.id}`, { status: 'ACCEPTED' }))[0], 400, 'une seule place');
  const [, seen] = await call('GET', `/content/fr/programs/${p.slug}`, undefined, null);
  assert.deepEqual([seen.status, seen.placesLeft], ['full', 0]);

  const quote = { leadId: a.leadId, title: 'Site', lines: [{ label: 'Site au prix normal', amount: 600000 }], support: 570000, installments: [1, 2, 3].map((n) => ({ label: `Mois ${n}`, amount: 10000 })) };
  assert.equal((await call('POST', '/admin/quotes', { ...quote, support: 0 }))[0], 400, 'les échéances ne font pas le total');
  assert.equal((await call('POST', '/admin/quotes', { ...quote, support: 600000 }))[0], 400, 'total nul');
  const [created, q] = await call('POST', '/admin/quotes', quote);
  assert.equal(created, 201);
  const row = await prisma.quote.findUnique({ where: { id: q.id } });
  assert.deepEqual([row.total, row.support], [30000, 570000]);
  await call('POST', `/admin/quotes/${q.id}/send`, {});
  assert.equal((await call('GET', `/quotes/${row.token}`, undefined, null))[1].support, 570000, 'visible par le client');

  // Programme supprimé : les candidatures restent, avec le nom du programme. Prospect effacé : sa candidature part.
  assert.equal((await call('DELETE', `/admin/programs/${p.id}`))[0], 200);
  assert.equal((await prisma.programApplication.findUnique({ where: { id: b.id } })).programId, null);
  assert.equal((await call('DELETE', `/admin/leads/${b.leadId}`))[0], 200);
  assert.equal(await prisma.programApplication.count({ where: { id: b.id } }), 0);
  assert.equal(await prisma.consentLog.count({ where: { refId: b.id } }), 0);
});
