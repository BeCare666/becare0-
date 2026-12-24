// Contenus et réglages du site, de l'admin aux données publiques.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');

const url = process.env.TEST_DATABASE_URL;
const skip = url ? false : 'TEST_DATABASE_URL absente';
const id = randomBytes(6).toString('hex');
let app, prisma, base, admin, editor, saved;
const call = async (method, path, body, as = admin) => {
  const r = await fetch(`${base}${path}`, { method, headers: { 'content-type': 'application/json', ...(as ? { authorization: `Bearer ${as.token}` } : {}) }, body: body && JSON.stringify(body) });
  return [r.status, await r.json().catch(() => null)];
};
before(async () => {
  if (skip) return;
  process.env.DATABASE_URL = url;
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  const { createApp } = require('../dist/app');
  const { PrismaService } = require('../dist/common/prisma.service');
  const { JwtService } = require('@nestjs/jwt');
  app = await createApp(['error']);
  await app.listen(0);
  base = `http://127.0.0.1:${app.getHttpServer().address().port}/api`;
  prisma = app.get(PrismaService, { strict: false });
  const jwt = app.get(JwtService, { strict: false });
  const person = async (role) => { const u = await prisma.user.create({ data: { email: `${role}-${id}@example.com`, firstName: role, passwordHash: 'x', role } }); return { id: u.id, token: jwt.sign({ sub: u.id, role }) }; };
  admin = await person('ADMIN');
  editor = await person('EDITOR');
});
after(async () => {
  if (skip || !app) return;
  await prisma.caseStudy.deleteMany({ where: { client: id } });
  await prisma.keyFigure.deleteMany({ where: { labelFr: { startsWith: id } } });
  await prisma.testimonial.deleteMany({ where: { author: id } });
  for (const t of ['solution', 'training', 'landing', 'article']) await prisma[t].deleteMany({ where: { titleEn: id } });
  await prisma.siteText.deleteMany({ where: { key: { startsWith: `t${id}` } } });
  await prisma.revision.deleteMany({ where: { authorName: 'EDITOR' } });
  if (saved) { for (const key of ['contact.whatsapp', 'layout.home']) { await prisma.setting.deleteMany({ where: { key } }); if (saved[key] !== undefined) await prisma.setting.create({ data: { key, value: saved[key] } }); } }
  await prisma.auditLog.deleteMany({ where: { actorId: { in: [admin.id, editor.id] } } });
  await prisma.user.deleteMany({ where: { id: { in: [admin.id, editor.id] } } });
  await app.close();
});

test('accès réservé à l’équipe, suppression aux administrateurs', { skip }, async () => {
  for (const p of ['figures', 'cases', 'testimonials', 'solutions', 'sectors', 'trainings', 'landings', 'programs', 'articles', 'faq', 'members']) {
    assert.equal((await call('GET', `/admin/${p}`, undefined, null))[0], 401);
    assert.equal((await call('POST', `/admin/${p}`, {}, null))[0], 401);
    assert.equal((await call('PUT', `/admin/${p}/x`, {}, null))[0], 401);
    assert.equal((await call('DELETE', `/admin/${p}/x`, undefined, editor))[0], 403);
  }
});

test('chiffre clé : brouillon, publication bilingue, ordre, suppression', { skip }, async () => {
  const f = { value: '6', labelFr: `${id} projets`, labelEn: '', published: false };
  assert.equal((await call('POST', '/admin/figures', { ...f, published: true }))[0], 400, 'anglais exigé pour publier');
  assert.equal((await call('POST', '/admin/figures', { ...f, value: '' }))[0], 400);
  const [, a] = await call('POST', '/admin/figures', { ...f, intrus: 1 });
  const [, b] = await call('POST', '/admin/figures', { ...f, labelFr: `${id} clients`, labelEn: 'clients', published: true });
  const seen = async (l) => (await call('GET', `/content/${l}/figures`, undefined, null))[1];
  assert.equal((await seen('fr')).some((x) => x.id === a.id), false, 'brouillon invisible');
  assert.equal((await seen('en')).find((x) => x.id === b.id).label, 'clients');
  assert.equal((await call('PUT', `/admin/figures/${a.id}`, { ...f, labelEn: 'projects', published: true }, editor))[0], 200);
  assert.equal((await call('PUT', '/admin/figures/order', { ids: [b.id, a.id] }))[0], 200);
  assert.deepEqual((await seen('fr')).filter((x) => x.label.startsWith(id)).map((x) => x.id), [b.id, a.id]);
  assert.equal((await call('PUT', '/admin/figures/absent', f))[0], 404);
  await call('DELETE', `/admin/figures/${a.id}`);
  assert.equal((await seen('fr')).some((x) => x.id === a.id), false);
});

test('réalisation : adresse unique et stable, lien vérifié', { skip }, async () => {
  const c = { client: id, titleFr: `Été ${id}`, titleEn: 'T', excerptFr: 'E', excerptEn: 'E', bodyFr: 'B', bodyEn: 'B', url: '', published: true };
  const [, one] = await call('POST', '/admin/cases', c);
  const [, two] = await call('POST', '/admin/cases', c);
  assert.equal(one.slug, `ete-${id}`);
  assert.equal(two.slug, `ete-${id}-2`);
  assert.equal(one.url, null);
  assert.equal((await call('PUT', `/admin/cases/${one.id}`, { ...c, url: 'javascript:alert(1)' }))[0], 400);
  await call('PUT', `/admin/cases/${one.id}`, { ...c, titleFr: 'Autre titre' });
  assert.equal((await call('GET', `/content/fr/cases/${one.slug}`, undefined, null))[1].title, 'Autre titre');
});

test('témoignage publié dans les deux langues', { skip }, async () => {
  const [status, t] = await call('POST', '/admin/testimonials', { author: id, roleFr: '', roleEn: null, quoteFr: 'Bien', quoteEn: 'Good', published: true });
  assert.equal(status, 201);
  assert.equal((await call('GET', '/content/en/testimonials', undefined, null))[1].find((x) => x.id === t.id).quote, 'Good');
});

const page = () => ({ titleFr: `Page ${id}`, titleEn: id, excerptFr: 'E', excerptEn: 'E', bodyFr: 'Un', bodyEn: 'One', coverUrl: '', published: true });

test('formation : prix masqué jamais envoyé, versions précédentes gardées', { skip }, async () => {
  const t = { ...page(), durationFr: '2 jours', durationEn: '2 days', price: '25000', priceVisible: false };
  assert.equal((await call('POST', '/admin/trainings', { ...t, price: 'gratuit' }))[0], 400);
  assert.equal((await call('POST', '/admin/trainings', { ...t, coverUrl: 'https://exemple.com/x.jpg' }))[0], 400, 'image hors Cloudinary refusée');
  const [status, row] = await call('POST', '/admin/trainings', t);
  assert.equal(status, 201);
  assert.equal(row.price, 25000);
  const seen = async () => (await call('GET', `/content/fr/trainings/${row.slug}`, undefined, null))[1];
  assert.equal((await seen()).price, null);
  assert.equal('priceVisible' in (await seen()), false);
  await call('PUT', `/admin/trainings/${row.id}`, { ...t, priceVisible: true, bodyFr: 'Deux' }, editor);
  assert.equal((await seen()).price, 25000);
  const [, versions] = await call('GET', `/admin/trainings/${row.id}/revisions`);
  assert.equal(versions.length, 1);
  assert.equal(versions[0].data.bodyFr, 'Un');
  assert.equal((await call('GET', '/site/fr', undefined, null))[1].has.trainings, true);
});

test('solution publiée : elle rejoint le menu du site', { skip }, async () => {
  const s = { ...page(), icon: 'online', shortFr: 'Court', shortEn: 'Short', tagsFr: 'a, b', tagsEn: 'a, b', price: null, priceVisible: false };
  assert.equal((await call('POST', '/admin/solutions', { ...s, shortEn: '' }))[0], 400);
  const [, row] = await call('POST', '/admin/solutions', s);
  const menu = async () => (await call('GET', '/site/en', undefined, null))[1].menu.solutions.find((x) => x.slug === row.slug);
  assert.equal((await menu()).short, 'Short');
  await call('PUT', `/admin/solutions/${row.id}`, { ...s, published: false });
  assert.equal(await menu(), undefined);
});

test('page de campagne : ouverte par son lien seulement ; article daté à la publication', { skip }, async () => {
  const [, l] = await call('POST', '/admin/landings', { ...page(), action: 'whatsapp' });
  assert.equal((await call('GET', `/content/fr/landings/${l.slug}`, undefined, null))[1].action, 'whatsapp');
  assert.equal((await call('GET', '/content/fr/landings', undefined, null))[0], 404);
  const [, a] = await call('POST', '/admin/articles', { ...page(), published: false });
  assert.equal(a.publishedAt, null);
  await call('PUT', `/admin/articles/${a.id}`, page());
  assert.ok((await prisma.article.findUnique({ where: { id: a.id } })).publishedAt);
});

test('textes, coordonnées et disposition', { skip }, async () => {
  saved = (await call('GET', '/admin/site/settings'))[1];
  const key = `t${id}.0`;
  assert.equal((await call('PUT', '/admin/site/texts', { items: [{ key: '../x', locale: 'fr', value: 'a' }] }))[0], 400);
  await call('PUT', '/admin/site/texts', { items: [{ key, locale: 'fr', value: 'Bonjour' }] }, editor);
  const site = async () => (await call('GET', '/site/fr', undefined, null))[1];
  assert.equal((await site()).texts[key], 'Bonjour');
  await call('PUT', '/admin/site/texts', { items: [{ key, locale: 'fr', value: ' ' }] });
  assert.equal((await site()).texts[key], undefined, 'vide : texte d’origine');
  const set = (values, as) => call('PUT', '/admin/site/settings', { values }, as);
  assert.equal((await set({ 'contact.whatsapp': '+229 01 00 00 00 00' }, editor))[0], 403);
  assert.equal((await set({ 'contact.whatsapp': '0100000000' }))[0], 400, 'indicatif exigé');
  assert.equal((await set({ 'social.facebook': 'javascript:alert(1)' }))[0], 400);
  assert.equal((await set({ 'booking.minLeadHours': '0' }))[0], 400, 'réglage hors liste refusé');
  assert.equal((await set({ 'contact.whatsapp': '+229 01 00 00 00 00' }))[0], 200);
  assert.equal((await site()).settings['contact.whatsapp'], '+229 01 00 00 00 00');
  assert.equal((await call('PUT', '/admin/site/layouts/autre', { blocks: [] }))[0], 400);
  await call('PUT', '/admin/site/layouts/home', { blocks: [{ key: 'faq', on: false, intrus: 1 }] });
  assert.deepEqual((await site()).layouts.home, [{ key: 'faq', on: false }]);
});

test('images : signature refusée sans clés, emplacement et adresse vérifiés', { skip }, async () => {
  assert.equal((await call('POST', '/admin/site/upload-signature', {}, null))[0], 401);
  process.env.CLOUDINARY_CLOUD_NAME = ''; process.env.CLOUDINARY_API_KEY = ''; process.env.CLOUDINARY_API_SECRET = '';
  assert.equal((await call('POST', '/admin/site/upload-signature', {}))[0], 503);
  process.env.CLOUDINARY_CLOUD_NAME = 'demo'; process.env.CLOUDINARY_API_KEY = '1'; process.env.CLOUDINARY_API_SECRET = 'secret-de-test';
  const [status, s] = await call('POST', '/admin/site/upload-signature', {});
  assert.equal(status, 200);
  const { createHash } = require('node:crypto');
  assert.equal(s.fields.signature, createHash('sha1').update(`allowed_formats=${s.fields.allowed_formats}&folder=becare&timestamp=${s.fields.timestamp}secret-de-test`).digest('hex'));
  assert.equal(JSON.stringify(s).includes('secret-de-test'), false);
  assert.equal((await call('PUT', '/admin/site/images/autre', { url: 'https://res.cloudinary.com/demo/x.jpg' }))[0], 400);
  assert.equal((await call('PUT', '/admin/site/images/share', { url: 'https://exemple.com/x.jpg' }))[0], 400);
});
