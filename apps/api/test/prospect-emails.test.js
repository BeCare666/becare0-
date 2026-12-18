// Étape 7B : modèles d'emails, préparation pour Gmail, envoi confirmé, relances, désinscription par lien.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');

const url = process.env.TEST_DATABASE_URL;
const skip = url ? false : 'TEST_DATABASE_URL absente';
const id = randomBytes(5).toString('hex');
let app, prisma, base, admin, editor, legalBefore, company, first, follow;

const call = async (method, path, body, as = admin) => {
  const r = await fetch(`${base}${path}`, { method, headers: { 'content-type': 'application/json', ...(as ? { authorization: `Bearer ${as.token}` } : {}) }, body: body && JSON.stringify(body) });
  return [r.status, await r.json().catch(() => null)];
};
const tpl = (over) => ({ name: `Modèle ${id}`, kind: 'FIRST', subjectFr: 'Bonjour {entreprise}', bodyFr: 'Bonjour {responsable|Madame, Monsieur},\n\nTexte de {entreprise} à {ville}.', subjectEn: 'Hello {entreprise}', bodyEn: 'Hello {responsable|there},\n\nText for {entreprise} in {pays}.', active: true, ...over });

before(async () => {
  if (skip) return;
  process.env.DATABASE_URL = url;
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  process.env.BREVO_API_KEY = '';
  process.env.WEB_URL = 'https://becare.test';
  const { createApp } = require('../dist/app');
  const { PrismaService } = require('../dist/common/prisma.service');
  const { JwtService } = require('@nestjs/jwt');
  app = await createApp(['error']);
  await app.listen(0);
  base = `http://127.0.0.1:${app.getHttpServer().address().port}/api`;
  prisma = app.get(PrismaService, { strict: false });
  const jwt = app.get(JwtService, { strict: false });
  const person = async (role) => { const u = await prisma.user.create({ data: { email: `${role}-e-${id}@example.com`, firstName: role, passwordHash: 'x', role } }); return { id: u.id, token: jwt.sign({ sub: u.id, role }) }; };
  admin = await person('ADMIN');
  editor = await person('EDITOR');
  legalBefore = await prisma.setting.findUnique({ where: { key: 'legal.name' } });
  await prisma.setting.deleteMany({ where: { key: 'legal.name' } });
  company = await prisma.company.create({ data: { name: `Grossiste ${id}`, country: 'FR', city: 'Lyon', email: `contact@exemple-${id}.fr`, emailKind: 'GENERIC', emailCheck: 'VALID', legalBasis: 'fr-generique', status: 'IDENTIFIED', source: 'test', createdBy: 'test', category: 'distributeurs' } });
});
after(async () => {
  if (skip || !app) return;
  const ids = (await prisma.company.findMany({ where: { name: { contains: id } }, select: { id: true } })).map((c) => c.id);
  await prisma.companyEmail.deleteMany({ where: { companyId: { in: ids } } });
  await prisma.companyEvent.deleteMany({ where: { companyId: { in: ids } } });
  await prisma.company.deleteMany({ where: { id: { in: ids } } });
  await prisma.emailTemplate.deleteMany({ where: { name: { contains: id } } });
  await prisma.unsubscribe.deleteMany({ where: { email: { contains: id } } });
  await prisma.setting.deleteMany({ where: { key: { in: ['prospect.dailyLimit', 'prospect.sender', 'prospect.categories', 'prospect.services', 'legal.name'] } } });
  if (legalBefore) await prisma.setting.create({ data: { key: 'legal.name', value: legalBefore.value } });
  await prisma.auditLog.deleteMany({ where: { actorId: { in: [admin.id, editor.id] } } });
  await prisma.user.deleteMany({ where: { id: { in: [admin.id, editor.id] } } });
  await app.close();
});

test('modèles : lus par l’équipe, écrits par les administrateurs, variables contrôlées', { skip }, async () => {
  const [s, list] = await call('GET', '/admin/email-templates', undefined, editor);
  assert.equal(s, 200);
  assert.deepEqual(list.categories.map((c) => c.key), ['distributeurs', 'commerce', 'pme', 'services', 'presence'], 'catégories de la présentation');
  assert.deepEqual(list.services.map((c) => c.key), ['site', 'plateforme', 'application', 'ecommerce', 'automatisation', 'maintenance'], 'services de la présentation');
  assert.ok('responsable' in list.variables);
  assert.equal((await call('POST', '/admin/email-templates', tpl(), editor))[0], 403);
  assert.equal((await call('POST', '/admin/email-templates', tpl({ bodyFr: 'Bonjour {prenom}, un texte assez long.' })))[1].message, 'Variable inconnue : {prenom}');
  assert.equal((await call('POST', '/admin/email-templates', tpl({ category: 'inconnue' })))[0], 400);
  const [c1, a] = await call('POST', '/admin/email-templates', tpl({ category: 'distributeurs' }));
  assert.equal(c1, 201);
  first = a.id;
  const [, b] = await call('POST', '/admin/email-templates', tpl({ name: `Relance ${id}`, kind: 'FOLLOW_UP', subjectFr: 'Suite à mon message, {entreprise}', bodyFr: 'Je me permets de revenir vers vous.' }));
  follow = b.id;
});

test('préparation : refusée tant que le contact n’est pas vérifié ou que BeCare n’est pas identifiée', { skip }, async () => {
  assert.equal((await call('POST', `/admin/companies/${company.id}/prepare`, { templateId: first }))[1].message, 'Passez d’abord l’entreprise à « Contact vérifié »');
  assert.equal((await call('PATCH', `/admin/companies/${company.id}`, { status: 'VERIFIED' }))[0], 200);
  const [s, r] = await call('POST', `/admin/companies/${company.id}/prepare`, { templateId: first });
  assert.equal(s, 400);
  assert.ok(r.message.includes('raison sociale'), 'identification de BeCare obligatoire');
  assert.equal((await call('POST', `/admin/companies/${company.id}/prepare`, { templateId: follow }))[0], 400, 'pas de relance avant un premier envoi');
});

test('préparation : texte rempli, identification, lien de désinscription, fenêtre Gmail', { skip }, async () => {
  await prisma.setting.create({ data: { key: 'legal.name', value: `BeCare test ${id}` } });
  const [, tpls] = await call('GET', `/admin/companies/${company.id}/templates`);
  assert.equal(tpls.kind, 'FIRST');
  assert.equal(tpls.items[0].id, first, 'modèle de la catégorie en premier');
  const [, pv] = await call('POST', '/admin/email-templates/preview', { companyId: company.id, templateId: first });
  assert.deepEqual(pv.problems, []);
  assert.ok(pv.body.startsWith('Bonjour Madame, Monsieur,'), 'texte de repli');

  const [s, r] = await call('POST', `/admin/companies/${company.id}/prepare`, { templateId: first });
  assert.equal(s, 201);
  assert.equal(r.subject, `Bonjour Grossiste ${id}`);
  assert.ok(r.body.includes(`Texte de Grossiste ${id} à Lyon.`));
  assert.ok(r.body.includes(`--\nBeCare test ${id}\nhttps://becare.test`), 'identification de BeCare');
  const token = (await prisma.company.findUnique({ where: { id: company.id } })).unsubToken;
  assert.ok(r.body.endsWith(`Ne plus recevoir de message de BeCare : https://becare.test/desinscription/${token}`));
  const g = new URL(r.gmail);
  assert.equal(g.origin + g.pathname, 'https://mail.google.com/mail/');
  assert.equal(g.searchParams.get('to'), `contact@exemple-${id}.fr`);
  assert.equal(g.searchParams.get('su'), r.subject);
  assert.equal(g.searchParams.get('body'), r.body);
  assert.equal((await prisma.company.findUnique({ where: { id: company.id } })).status, 'PREPARED');
  assert.equal((await call('POST', `/admin/companies/${company.id}/prepare`, { templateId: first }))[0], 409, 'un seul email en attente');

  assert.equal((await call('POST', `/admin/company-emails/${r.id}/cancel`))[0], 200);
  assert.equal((await prisma.company.findUnique({ where: { id: company.id } })).status, 'VERIFIED', 'annulé : retour à « Contact vérifié »');
});

test('envoi confirmé, puis relance', { skip }, async () => {
  const [, r] = await call('POST', `/admin/companies/${company.id}/prepare`, { templateId: first });
  assert.equal((await call('POST', `/admin/company-emails/${r.id}/sent`, undefined, editor))[0], 200);
  let c = await prisma.company.findUnique({ where: { id: company.id } });
  assert.equal(c.status, 'SENT');
  assert.equal(c.sentCount, 1);
  assert.ok(c.lastSentAt);
  assert.equal((await call('POST', `/admin/company-emails/${r.id}/sent`))[0], 400, 'pas deux fois');

  const [, tpls] = await call('GET', `/admin/companies/${company.id}/templates`);
  assert.equal(tpls.kind, 'FOLLOW_UP');
  assert.deepEqual(tpls.items.map((t) => t.id), [follow]);
  assert.equal((await call('POST', `/admin/companies/${company.id}/prepare`, { templateId: first }))[0], 400, 'premier contact déjà fait');
  await call('PATCH', `/admin/companies/${company.id}`, { status: 'FOLLOW_UP' });
  const [, n] = await call('GET', '/admin/companies-next?kind=FOLLOW_UP');
  assert.ok(n.id, 'une relance à faire');
  const [s, f] = await call('POST', `/admin/companies/${company.id}/prepare`, { templateId: follow });
  assert.equal(s, 201);
  assert.equal(f.subject, `Suite à mon message, Grossiste ${id}`);
  await call('POST', `/admin/company-emails/${f.id}/sent`);
  c = await prisma.company.findUnique({ where: { id: company.id } });
  assert.equal(c.sentCount, 2);
  const [, emails] = await call('GET', `/admin/companies/${company.id}/emails`);
  assert.deepEqual(emails.map((e) => e.status), ['SENT', 'SENT', 'CANCELLED']);

  await call('PATCH', `/admin/companies/${company.id}`, { status: 'REPLIED' });
  assert.ok((await call('POST', `/admin/companies/${company.id}/prepare`, { templateId: follow }))[1].message.includes('a répondu'), 'plus de sollicitation après une réponse');
});

test('anglais : textes anglais et page de désinscription anglaise', { skip }, async () => {
  const c = await prisma.company.create({ data: { name: `Toronto ${id}`, country: 'CA', email: `jane-${id}@exemple-${id}.ca`, emailKind: 'NAMED', emailCheck: 'VALID', legalBasis: 'ca-expres', legalNote: 'Accord écrit', status: 'VERIFIED', source: 'test', createdBy: 'test', locale: 'en', contactName: 'Jane Roy' } });
  const [, r] = await call('POST', `/admin/companies/${c.id}/prepare`, { templateId: first });
  assert.ok(r.body.startsWith('Hello Jane Roy,\n\nText for Toronto'));
  assert.ok(r.body.includes('in Canada.'));
  assert.ok(r.body.includes('Stop receiving messages from BeCare : https://becare.test/en/desinscription/'));
});

test('désinscription par lien : confirmation requise, adresse masquée, définitive', { skip }, async () => {
  const c = await prisma.company.findFirst({ where: { name: `Toronto ${id}` } });
  assert.equal((await call('GET', '/unsubscribe/inconnu-inconnu-inconnu-0', undefined, null))[0], 404);
  const [s, g] = await call('GET', `/unsubscribe/${c.unsubToken}`, undefined, null);
  assert.equal(s, 200);
  assert.equal(g.email, `ja…@exemple-${id}.ca`, 'adresse masquée');
  assert.equal(g.locale, 'en');
  assert.equal(g.done, false);
  assert.equal(await prisma.unsubscribe.count({ where: { email: c.email } }), 0, 'ouvrir le lien ne suffit pas');
  assert.equal((await call('POST', `/unsubscribe/${c.unsubToken}`, undefined, null))[0], 200);
  assert.equal((await call('GET', `/unsubscribe/${c.unsubToken}`, undefined, null))[1].done, true);
  const after = await prisma.unsubscribe.findUnique({ where: { email: c.email } });
  assert.equal(after.origin, 'LINK');
  assert.equal((await prisma.company.findUnique({ where: { id: c.id } })).status, 'NOT_INTERESTED');
});

test('réglages : limite par jour et compte Gmail', { skip }, async () => {
  const [, list] = await call('GET', '/admin/email-templates');
  assert.equal((await call('PUT', '/admin/email-templates/settings/all', { categories: list.categories, services: list.services, sender: 'prospection@becare.test', dailyLimit: 1 }, editor))[0], 403);
  assert.equal((await call('PUT', '/admin/email-templates/settings/all', { categories: [...list.categories, list.categories[0]], services: list.services }))[0], 400, 'clé en double');
  assert.equal((await call('PUT', '/admin/email-templates/settings/all', { categories: list.categories, services: list.services, sender: 'prospection@becare.test', dailyLimit: 1 }))[0], 200);
  const c = await prisma.company.create({ data: { name: `Limite ${id}`, country: 'FR', city: 'Paris', email: `info@limite-${id}.fr`, emailKind: 'GENERIC', emailCheck: 'VALID', legalBasis: 'fr-generique', status: 'VERIFIED', source: 'test', createdBy: 'test' } });
  const [s, r] = await call('POST', `/admin/companies/${c.id}/prepare`, { templateId: first });
  assert.equal(s, 400, 'des emails ont déjà été préparés aujourd’hui');
  assert.ok(r.message.includes('Limite du jour'));
  await call('PUT', '/admin/email-templates/settings/all', { categories: list.categories, services: list.services, sender: 'prospection@becare.test', dailyLimit: null });
  const [, ok] = await call('POST', `/admin/companies/${c.id}/prepare`, { templateId: first });
  assert.equal(new URL(ok.gmail).searchParams.get('authuser'), 'prospection@becare.test');
});

test('modèle déjà utilisé : désactivable, pas supprimable', { skip }, async () => {
  assert.equal((await call('DELETE', `/admin/email-templates/${first}`))[0], 409);
  assert.equal((await call('PUT', `/admin/email-templates/${first}`, tpl({ category: 'distributeurs', active: false })))[0], 200);
  const c = await prisma.company.findFirst({ where: { name: `Grossiste ${id}` } });
  assert.equal((await call('POST', `/admin/companies/${c.id}/prepare`, { templateId: first }))[0], 400, 'modèle désactivé');
});
