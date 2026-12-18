// Tests de bout en bout de la connexion, sur une VRAIE base de test.
//   TEST_DATABASE_URL="mysql://…/becare_test" npm test
// La base doit avoir reçu les migrations. Le compte de test est supprimé à la fin.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createHash, randomBytes } = require('node:crypto');

const url = process.env.TEST_DATABASE_URL;
const skip = url ? false : 'TEST_DATABASE_URL absente';
const email = `test-${randomBytes(6).toString('hex')}@example.com`;
const password = 'mot-de-passe-de-test';
const next = 'nouveau-mot-de-passe';
let app, prisma, base;
let throttle = false;

const post = (path, body, cookie) => fetch(base + path, {
  method: 'POST', headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body ?? {}),
});
const cookieOf = (res) => res.headers.getSetCookie()[0]?.split(';')[0];
const sha = (v) => createHash('sha256').update(v).digest('hex');
const login = (p = password) => post('/auth/login', { email, password: p });

before(async () => {
  if (skip) return;
  process.env.DATABASE_URL = url;
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  process.env.BREVO_API_KEY = '';
  const { createApp } = require('../dist/app');
  const { PrismaService } = require('../dist/common/prisma.service');
  const { ThrottlerStorage } = require('@nestjs/throttler');
  app = await createApp(['error']);
  // Limitation de débit neutralisée, sauf dans le test qui la vérifie.
  const storage = app.get(ThrottlerStorage, { strict: false });
  const real = storage.increment.bind(storage);
  storage.increment = (...a) => (throttle ? real(...a) : Promise.resolve({ totalHits: 1, timeToExpire: 60, isBlocked: false, timeToBlockExpire: 0 }));
  await app.listen(0);
  base = `http://127.0.0.1:${app.getHttpServer().address().port}/api`;
  prisma = app.get(PrismaService, { strict: false });
  await prisma.user.create({ data: { email, firstName: 'Test', passwordHash: require('bcryptjs').hashSync(password, 4), role: 'ADMIN' } });
});
after(async () => {
  if (skip || !app) return;
  await prisma.user.deleteMany({ where: { email } });
  await app.close();
});

test('santé et données publiques', { skip }, async () => {
  assert.equal((await fetch(`${base}/health`)).status, 200);
  assert.equal((await fetch(`${base}/site/fr`)).status, 200);
  assert.equal((await fetch(`${base}/site/xx`)).status, 400);
});

test('mauvais mot de passe et compte inconnu : même réponse', { skip }, async () => {
  const a = await login('faux');
  const b = await post('/auth/login', { email: 'inconnu@example.com', password });
  assert.equal(a.status, 401);
  assert.equal(b.status, 401);
  assert.deepEqual(await a.json(), await b.json());
});

test('connexion : cookie httpOnly, aucun secret renvoyé, accès protégé', { skip }, async () => {
  const res = await login();
  assert.equal(res.status, 200);
  assert.match(res.headers.getSetCookie()[0], /HttpOnly/i);
  const body = await res.json();
  assert.equal(JSON.stringify(body).includes('Hash'), false);
  assert.equal((await fetch(`${base}/auth/me`)).status, 401);
  assert.equal((await fetch(`${base}/auth/me`, { headers: { authorization: `Bearer ${body.token}` } })).status, 200);
});

test('rotation : tolérance courte, puis réutilisation = toutes les sessions fermées', { skip }, async () => {
  const c1 = cookieOf(await login());
  const r = await post('/auth/refresh', {}, c1);
  assert.equal(r.status, 200);
  const c2 = cookieOf(r);
  assert.notEqual(c1, c2);
  assert.equal((await post('/auth/refresh', {}, c1)).status, 200, 'deuxième onglet toléré');
  await prisma.refreshToken.update({ where: { tokenHash: sha(c1.split('=')[1]) }, data: { revokedAt: new Date(Date.now() - 120_000) } });
  assert.equal((await post('/auth/refresh', {}, c1)).status, 401);
  assert.equal((await post('/auth/refresh', {}, c2)).status, 401, 'les autres sessions sont fermées aussi');
});

test('déconnexion : le cookie ne sert plus', { skip }, async () => {
  const c = cookieOf(await login());
  await post('/auth/logout', {}, c);
  assert.equal((await post('/auth/refresh', {}, c)).status, 401);
});

test('mot de passe oublié : jeton haché, usage unique, sessions fermées', { skip }, async () => {
  const c = cookieOf(await login());
  const raw = randomBytes(48).toString('hex');
  await prisma.user.update({ where: { email }, data: { resetTokenHash: sha(raw), resetExpires: new Date(Date.now() + 60_000) } });
  assert.equal((await post('/auth/reset', { token: raw, password: 'court' })).status, 400);
  assert.equal((await post('/auth/reset', { token: raw, password: next })).status, 200);
  assert.equal((await post('/auth/reset', { token: raw, password: next })).status, 400);
  assert.equal((await post('/auth/refresh', {}, c)).status, 401);
  assert.equal((await login()).status, 401);
  assert.equal((await login(next)).status, 200);
  const a = await post('/auth/forgot', { email });
  const b = await post('/auth/forgot', { email: 'inconnu@example.com' });
  assert.deepEqual([a.status, await a.json()], [b.status, await b.json()]);
  await new Promise((r) => setTimeout(r, 500)); // laisse finir l'envoi en arrière-plan
});

test('compte désactivé : plus aucun accès', { skip }, async () => {
  const c = cookieOf(await login(next));
  await prisma.user.update({ where: { email }, data: { active: false } });
  assert.equal((await post('/auth/refresh', {}, c)).status, 401);
  assert.equal((await login(next)).status, 401);
});

test('connexion limitée à 8 essais par minute', { skip }, async () => {
  throttle = true;
  const codes = [];
  for (let i = 0; i < 10; i++) codes.push((await login('faux')).status);
  throttle = false;
  assert.deepEqual(codes, [...Array(8).fill(401), 429, 429]);
});
