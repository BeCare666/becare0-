// Étape 7A : fichier des entreprises prospectées, doublons, base légale, statuts, rappels, désinscriptions, passage en prospect.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');

const url = process.env.TEST_DATABASE_URL;
const skip = url ? false : 'TEST_DATABASE_URL absente';
const id = randomBytes(5).toString('hex');
let app, prisma, base, admin, editor;

const call = async (method, path, body, as = admin) => {
  const r = await fetch(`${base}${path}`, { method, headers: { 'content-type': 'application/json', ...(as ? { authorization: `Bearer ${as.token}` } : {}) }, body: body && JSON.stringify(body) });
  return [r.status, await r.json().catch(() => null)];
};
const mail = (who) => `${who}-${id}@exemple-${id}.fr`;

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
  const jwt = app.get(JwtService, { strict: false });
  const person = async (role) => { const u = await prisma.user.create({ data: { email: `${role}-p-${id}@example.com`, firstName: role, passwordHash: 'x', role } }); return { id: u.id, token: jwt.sign({ sub: u.id, role }) }; };
  admin = await person('ADMIN');
  editor = await person('EDITOR');
});
after(async () => {
  if (skip || !app) return;
  const companies = await prisma.company.findMany({ where: { name: { contains: id } }, select: { id: true, leadId: true } });
  const ids = companies.map((c) => c.id);
  await prisma.companyEvent.deleteMany({ where: { companyId: { in: ids } } });
  await prisma.companyTask.deleteMany({ where: { companyId: { in: ids } } });
  await prisma.company.deleteMany({ where: { id: { in: ids } } });
  const leads = companies.map((c) => c.leadId).filter(Boolean);
  await prisma.leadEvent.deleteMany({ where: { leadId: { in: leads } } });
  await prisma.lead.deleteMany({ where: { id: { in: leads } } });
  await prisma.unsubscribe.deleteMany({ where: { email: { contains: id } } });
  await prisma.setting.deleteMany({ where: { key: 'prospect.legalBases' } });
  await prisma.auditLog.deleteMany({ where: { actorId: { in: [admin.id, editor.id] } } });
  await prisma.user.deleteMany({ where: { id: { in: [admin.id, editor.id] } } });
  await app.close();
});

test('7A : accès réservé à l’équipe', { skip }, async () => {
  for (const p of ['companies', 'unsubscribes', 'prospecting/rules']) assert.equal((await call('GET', `/admin/${p}`, undefined, null))[0], 401, p);
  assert.equal((await call('GET', '/admin/companies', undefined, editor))[0], 200);
});

test('ajout : type d’adresse proposé, doublons refusés', { skip }, async () => {
  const [s, r] = await call('POST', '/admin/companies', { name: `Grossiste ${id}`, country: 'FR', city: 'Lyon', website: `https://www.exemple-${id}.fr/accueil`, email: mail('contact').toUpperCase() });
  assert.equal(s, 201);
  const c = await prisma.company.findUnique({ where: { id: r.id } });
  assert.equal(c.domain, `exemple-${id}.fr`, 'domaine sans www ni chemin');
  assert.equal(c.email, mail('contact'), 'adresse en minuscules');
  assert.equal(c.emailKind, 'GENERIC', 'contact@ : adresse générique');
  assert.equal(c.status, 'IDENTIFIED');
  assert.equal(c.source, 'Saisie manuelle');

  const [d1, dup] = await call('POST', '/admin/companies', { name: 'Autre', country: 'BE', email: mail('contact') });
  assert.equal(d1, 409, 'même adresse');
  assert.equal(dup.id, r.id, 'renvoie l’entreprise existante');
  assert.equal((await call('POST', '/admin/companies', { name: 'Autre', country: 'BE', website: `exemple-${id}.fr` }))[0], 409, 'même site');
  assert.equal((await call('POST', '/admin/companies', { name: `Grossiste ${id}`, country: 'FR' }))[0], 409, 'même nom, même pays');
  assert.equal((await call('POST', '/admin/companies', { name: `Grossiste ${id}`, country: 'FR', force: true }))[0], 201, 'homonyme confirmé');
  assert.equal((await call('POST', '/admin/companies', { name: `X ${id}`, country: 'US' }))[0], 400, 'pays hors cible');
});

test('import : doublons et bases inconnues écartés, ligne par ligne', { skip }, async () => {
  const rows = [
    { name: `Import A ${id}`, country: 'CA', email: mail('jean.tremblay') },
    { name: `Import B ${id}`, country: 'BE', email: mail('contact') },
    { name: `Import C ${id}`, country: 'FR', legalBasis: 'inventee' },
    { name: `Import D ${id}`, country: 'FR', email: mail('info') },
    { name: `Import E ${id}`, country: 'US' },
    { name: `Import F ${id}`, country: 'FR', email: 'pas-une-adresse' },
  ];
  const [s, r] = await call('POST', '/admin/companies/import', { rows });
  assert.equal(s, 200);
  assert.equal(r.created, 2);
  assert.deepEqual(r.duplicates.map((d) => d.line), [3, 4, 6, 7], 'lignes du fichier, titres compris');
  assert.equal(r.duplicates[2].reason, 'pays (FR, BE ou CA) invalide');
  assert.equal(r.duplicates[3].reason, 'email invalide');
  const a = await prisma.company.findFirst({ where: { name: `Import A ${id}` } });
  assert.equal(a.emailKind, 'NAMED');
  assert.equal(a.source, 'Import CSV');
});

test('base légale : bloque « Contact vérifié » tant que le contact n’est pas prêt', { skip }, async () => {
  const c = await prisma.company.findFirst({ where: { name: `Import A ${id}` } }); // Canada, adresse nominative
  let [, f] = await call('GET', `/admin/companies/${c.id}`);
  assert.ok(f.blockers.some((b) => b.includes('vérification technique')));
  assert.ok(f.blockers.some((b) => b.includes('base légale')));
  assert.equal((await call('PATCH', `/admin/companies/${c.id}`, { status: 'VERIFIED' }))[0], 400);
  assert.equal((await call('PATCH', `/admin/companies/${c.id}`, { legalBasis: 'inconnue' }))[0], 400);

  await prisma.company.update({ where: { id: c.id }, data: { emailCheck: 'VALID' } });
  await call('PATCH', `/admin/companies/${c.id}`, { legalBasis: 'fr-nominative' });
  [, f] = await call('GET', `/admin/companies/${c.id}`);
  assert.ok(f.blockers.some((b) => b.includes('ne vaut pas pour Canada')), 'base d’un autre pays');

  await call('PATCH', `/admin/companies/${c.id}`, { legalBasis: 'ca-publication' });
  [, f] = await call('GET', `/admin/companies/${c.id}`);
  assert.deepEqual(f.blockers, ['Indiquez la page où la personne a publié son adresse']);
  assert.equal((await call('PATCH', `/admin/companies/${c.id}`, { sourceUrl: 'https://exemple.ca/equipe', status: 'VERIFIED' }))[0], 200);
  [, f] = await call('GET', `/admin/companies/${c.id}`);
  assert.equal(f.status, 'VERIFIED');
  assert.ok(f.events.some((e) => e.kind === 'STATUS' && e.body === 'IDENTIFIED>VERIFIED'));

  // Nouvelle adresse : vérification à refaire.
  await call('PATCH', `/admin/companies/${c.id}`, { email: mail('marie.roy') });
  assert.equal((await prisma.company.findUnique({ where: { id: c.id } })).emailCheck, 'UNCHECKED');
});

test('vérification technique : résultat enregistré et inscrit à l’historique', { skip }, async () => {
  const c = await prisma.company.findFirst({ where: { name: `Import D ${id}` } });
  const [s, r] = await call('POST', `/admin/companies/${c.id}/check`);
  assert.equal(s, 200);
  assert.ok(['VALID', 'INVALID', 'NO_MX', 'UNKNOWN'].includes(r.result));
  const after = await prisma.company.findUnique({ where: { id: c.id }, include: { events: true } });
  assert.equal(after.emailCheck, r.result);
  assert.ok(after.emailCheckedAt);
  assert.ok(after.events.some((e) => e.kind === 'CHECK'));
});

test('rappels et notes', { skip }, async () => {
  const c = await prisma.company.findFirst({ where: { name: `Import D ${id}` } });
  assert.equal((await call('POST', `/admin/companies/${c.id}/notes`, { body: 'Appelé le standard.' }))[0], 201);
  const [, t] = await call('POST', `/admin/companies/${c.id}/tasks`, { title: 'Relancer', dueAt: new Date(Date.now() - 60_000).toISOString() });
  const [, due] = await call('GET', '/admin/companies?due=1');
  assert.ok(due.items.some((x) => x.id === c.id), 'rappel échu listé');
  assert.ok(due.due >= 1);
  await call('PATCH', `/admin/company-tasks/${t.id}`, { done: true });
  assert.ok(!(await call('GET', '/admin/companies?due=1'))[1].items.some((x) => x.id === c.id));
});

test('désinscription : définitive, clôt l’entreprise et bloque la préparation', { skip }, async () => {
  const c = await prisma.company.findFirst({ where: { name: `Import D ${id}` } });
  await prisma.company.update({ where: { id: c.id }, data: { emailCheck: 'VALID', legalBasis: 'fr-generique' } });
  assert.deepEqual((await call('GET', `/admin/companies/${c.id}`))[1].blockers, []);
  const [s, r] = await call('POST', '/admin/unsubscribes', { email: mail('info').toUpperCase(), note: 'Demande par téléphone' });
  assert.equal(s, 201);
  assert.equal(r.already, false);
  assert.equal((await call('POST', '/admin/unsubscribes', { email: mail('info') }))[1].already, true);
  const [, f] = await call('GET', `/admin/companies/${c.id}`);
  assert.equal(f.status, 'NOT_INTERESTED');
  assert.equal(f.unsubscribed, true);
  assert.ok(f.blockers[0].includes('désinscrite'));
  assert.equal((await call('PATCH', `/admin/companies/${c.id}`, { status: 'VERIFIED' }))[0], 400);
  const [, list] = await call('GET', `/admin/unsubscribes?q=${id}`);
  assert.equal(list.items[0].origin, 'MANUAL');
});

test('réponse reçue : l’entreprise devient un prospect de l’admin', { skip }, async () => {
  const c = await prisma.company.findFirst({ where: { name: `Grossiste ${id}`, email: { not: null } } });
  const [s, r] = await call('POST', `/admin/companies/${c.id}/lead`, { locale: 'fr' });
  assert.equal(s, 201);
  const lead = await prisma.lead.findUnique({ where: { id: r.id } });
  assert.equal(lead.source, 'PROSPECTION');
  assert.equal(lead.company, `Grossiste ${id}`);
  assert.equal(lead.email, mail('contact'));
  const after = await prisma.company.findUnique({ where: { id: c.id } });
  assert.equal(after.leadId, r.id);
  assert.equal(after.status, 'REPLIED');
  assert.ok(await prisma.companyEvent.findFirst({ where: { companyId: c.id, kind: 'STATUS', body: { endsWith: '>REPLIED' } } }), 'passage à « Réponse reçue » dans l’historique');
  assert.equal((await call('POST', `/admin/companies/${c.id}/lead`, { locale: 'fr' }))[1].id, r.id, 'pas de second prospect');
});

test('règles : lues par l’équipe, modifiées par les administrateurs, base utilisée protégée', { skip }, async () => {
  const [, rules] = await call('GET', '/admin/prospecting/rules', undefined, editor);
  assert.equal(rules.isDefault, true);
  assert.deepEqual(rules.bases.map((b) => b.key), ['fr-generique', 'fr-nominative', 'be-impersonnelle', 'be-consentement', 'ca-expres', 'ca-publication']);
  assert.equal((await call('PUT', '/admin/prospecting/rules', { bases: rules.bases }, editor))[0], 403);
  const without = rules.bases.filter((b) => b.key !== 'ca-publication');
  assert.equal((await call('PUT', '/admin/prospecting/rules', { bases: without }))[0], 400, 'base encore utilisée');
  const edited = rules.bases.map((b) => (b.key === 'be-consentement' ? { ...b, label: `Consentement préalable écrit ${id}` } : b));
  assert.equal((await call('PUT', '/admin/prospecting/rules', { bases: edited }))[0], 200);
  assert.equal((await call('GET', '/admin/prospecting/rules'))[1].bases.find((b) => b.key === 'be-consentement').label, `Consentement préalable écrit ${id}`);
  assert.equal((await call('PUT', '/admin/prospecting/rules', { bases: [...edited, edited[0]] }))[0], 400, 'clé en double');
});

test('effacement : administrateurs seulement, la désinscription reste', { skip }, async () => {
  const c = await prisma.company.findFirst({ where: { name: `Import D ${id}` } });
  assert.equal((await call('DELETE', `/admin/companies/${c.id}`, undefined, editor))[0], 403);
  assert.equal((await call('DELETE', `/admin/companies/${c.id}`))[0], 200);
  assert.equal(await prisma.company.count({ where: { id: c.id } }), 0);
  assert.equal(await prisma.unsubscribe.count({ where: { email: mail('info') } }), 1);
});
