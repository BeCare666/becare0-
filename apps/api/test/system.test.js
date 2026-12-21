// Utilisateurs (invitation, rôles, désactivation), journal, paramètres (délai, emails, questions), statistiques.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');

const url = process.env.TEST_DATABASE_URL;
const skip = url ? false : 'TEST_DATABASE_URL absente';
const id = randomBytes(6).toString('hex');
const guestEmail = `invite-${id}@example.com`;
const visitor = `visiteur-${id}@example.com`;
let app, prisma, base, admin, editor, admin2;
const mails = [];

const call = async (method, path, body, as = admin) => {
  const r = await fetch(`${base}${path}`, { method, headers: { 'content-type': 'application/json', ...(as ? { authorization: `Bearer ${as.token}` } : {}) }, body: body && JSON.stringify(body) });
  return [r.status, await r.json().catch(() => null)];
};

before(async () => {
  if (skip) return;
  process.env.DATABASE_URL = url;
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  process.env.BREVO_API_KEY = '';
  process.env.MAIL_ADMIN_EMAIL = '';
  const { createApp } = require('../dist/app');
  const { PrismaService } = require('../dist/common/prisma.service');
  const { MailService } = require('../dist/mail/mail.service');
  const { JwtService } = require('@nestjs/jwt');
  app = await createApp(['error']);
  await app.listen(0);
  base = `http://127.0.0.1:${app.getHttpServer().address().port}/api`;
  prisma = app.get(PrismaService, { strict: false });
  app.get(MailService, { strict: false }).send = async (to, subject, html) => { mails.push({ to, subject, html }); return true; };
  const jwt = app.get(JwtService, { strict: false });
  const person = async (role, tag = role) => { const u = await prisma.user.create({ data: { email: `${tag}-${id}@example.com`, firstName: tag, passwordHash: 'x', role } }); return { id: u.id, token: jwt.sign({ sub: u.id, role }) }; };
  admin = await person('ADMIN');
  admin2 = await person('ADMIN', 'second');
  editor = await person('EDITOR');
});
after(async () => {
  if (skip || !app) return;
  await prisma.lead.deleteMany({ where: { email: visitor } });
  const ids = (await prisma.user.findMany({ where: { email: { endsWith: `-${id}@example.com` } }, select: { id: true } })).map((u) => u.id);
  await prisma.refreshToken.deleteMany({ where: { userId: { in: ids } } });
  await prisma.auditLog.deleteMany({ where: { actorId: { in: ids } } });
  await prisma.user.deleteMany({ where: { id: { in: ids } } });
  await app.close();
});

test('5D : accès selon le rôle', { skip }, async () => {
  for (const p of ['users', 'audit', 'settings', 'stats']) assert.equal((await call('GET', `/admin/${p}`, undefined, null))[0], 401, p);
  assert.equal((await call('GET', '/admin/users', undefined, editor))[0], 403, 'utilisateurs : administrateurs');
  assert.equal((await call('GET', '/admin/audit', undefined, editor))[0], 403, 'journal : administrateurs');
  assert.equal((await call('GET', '/admin/settings', undefined, editor))[0], 200, 'paramètres : lecture par l’équipe');
  assert.equal((await call('PUT', '/admin/settings/booking', { minLeadHours: 12 }, editor))[0], 403);
  assert.equal((await call('GET', '/admin/stats', undefined, editor))[0], 200);
});

test('utilisateurs : invitation par email, mot de passe choisi, connexion', { skip }, async () => {
  const [s, r] = await call('POST', '/admin/users', { firstName: 'Awa', email: guestEmail.toUpperCase(), role: 'EDITOR' });
  assert.equal(s, 201);
  assert.equal(r.emailed, true);
  assert.equal((await call('POST', '/admin/users', { firstName: 'Awa', email: guestEmail, role: 'EDITOR' }))[0], 409, 'email déjà utilisé');
  const [, list] = await call('GET', '/admin/users');
  const row = list.find((u) => u.id === r.id);
  assert.equal(row.invited, true);
  assert.equal(row.email, guestEmail);
  assert.equal(row.passwordHash, undefined, 'aucun secret renvoyé');
  const mail = mails.find((m) => m.to === guestEmail);
  const token = mail.html.match(/reinitialiser\?token=([a-f0-9]+)/)[1];
  assert.equal((await call('POST', '/auth/login', { email: guestEmail, password: 'n-importe-quoi-123' }, null))[0], 401, 'pas d’accès avant le choix du mot de passe');
  assert.equal((await call('POST', '/auth/reset', { token, password: 'mot-de-passe-choisi-42' }, null))[0], 200);
  const [ls, login] = await call('POST', '/auth/login', { email: guestEmail, password: 'mot-de-passe-choisi-42' }, null);
  assert.equal(ls, 200);
  assert.equal(login.user.role, 'EDITOR');
  const [, again] = await call('GET', '/admin/users');
  assert.equal(again.find((u) => u.id === r.id).invited, false, 'invitation utilisée');
});

test('utilisateurs : rôle, désactivation, ses propres droits protégés', { skip }, async () => {
  const guest = await prisma.user.findUnique({ where: { email: guestEmail } });
  assert.equal((await call('PATCH', `/admin/users/${admin.id}`, { role: 'EDITOR' }))[0], 400, 'pas sur soi-même');
  assert.equal((await call('PATCH', `/admin/users/${admin.id}`, { active: false }))[0], 400);
  assert.equal((await call('PATCH', `/admin/users/${guest.id}`, { role: 'ADMIN', lastName: 'Dossou' }))[0], 200);
  assert.equal((await prisma.user.findUnique({ where: { id: guest.id } })).role, 'ADMIN');
  assert.equal((await call('PATCH', `/admin/users/${guest.id}`, { active: false }))[0], 200);
  assert.equal((await call('POST', '/auth/login', { email: guestEmail, password: 'mot-de-passe-choisi-42' }, null))[0], 401, 'compte désactivé');
  assert.equal((await prisma.refreshToken.count({ where: { userId: guest.id, revokedAt: null } })), 0, 'sessions fermées');
  assert.equal((await call('POST', `/admin/users/${guest.id}/invite`))[0], 400, 'réactiver avant de réinviter');
  assert.equal((await call('PATCH', `/admin/users/${admin2.id}`, { role: 'EDITOR' }))[0], 200, 'un autre administrateur peut être rétrogradé');
});

test('paramètres : délai avant rendez-vous', { skip }, async () => {
  const before = await prisma.setting.findUnique({ where: { key: 'booking.minLeadHours' } });
  try {
    assert.equal((await call('PUT', '/admin/settings/booking', { minLeadHours: -1 }))[0], 400);
    assert.equal((await call('PUT', '/admin/settings/booking', { minLeadHours: 48 }))[0], 200);
    assert.equal((await call('GET', '/admin/settings'))[1].booking.minLeadHours, 48);
  } finally {
    if (before) await prisma.setting.update({ where: { key: before.key }, data: { value: before.value } });
    else await prisma.setting.deleteMany({ where: { key: 'booking.minLeadHours' } });
  }
});

test('paramètres : texte d’un email modifié, échappé, puis remis d’origine', { skip }, async () => {
  const [, all] = await call('GET', '/admin/settings');
  const contact = all.emails.find((e) => e.key === 'contact');
  assert.deepEqual(contact.fields, ['subject', 'title', 'body']);
  try {
    const custom = { subject: `Merci ${id}`, title: 'Bien reçu <b>!</b>', body: 'Premier paragraphe.\n\nSecond paragraphe.' };
    assert.equal((await call('PUT', '/admin/settings/emails', { key: 'contact', fr: custom, en: {} }))[0], 200);
    assert.equal((await call('PUT', '/admin/settings/emails', { key: 'inconnu', fr: {}, en: {} }))[0], 400);
    assert.equal((await call('PUT', '/admin/settings/emails', { key: 'contact', fr: { subject: 'x'.repeat(151) }, en: {} }))[0], 400);
    await call('POST', '/contact', { name: 'Visiteur', email: visitor, subject: 'Question', message: 'Un message assez long.', locale: 'fr', consent: true }, null);
    await new Promise((r) => setTimeout(r, 200));
    const reply = mails.find((m) => m.to === visitor);
    assert.equal(reply.subject, `Merci ${id}`);
    assert.ok(reply.html.includes('Bien reçu &lt;b&gt;!&lt;/b&gt;'), 'HTML saisi échappé');
    assert.ok(reply.html.includes('<p>Premier paragraphe.</p><p>Second paragraphe.</p>'));
    // Anglais non modifié : texte d'origine.
    assert.deepEqual((await call('GET', '/admin/settings'))[1].emails.find((e) => e.key === 'contact').saved.en, {});
  } finally {
    assert.equal((await call('POST', '/admin/settings/reset', { target: { kind: 'email', key: 'contact' } }))[0], 200);
  }
  assert.deepEqual((await call('GET', '/admin/settings'))[1].emails.find((e) => e.key === 'contact').saved, {});
});

test('paramètres : question du diagnostic modifiée, barème inchangé', { skip }, async () => {
  const [, all] = await call('GET', '/admin/settings');
  const q = all.questions.find((x) => x.id === 'impayes');
  const fr = { ...q.original.fr, question: `Vos factures impayées ${id} ?`, options: ['A', ...q.original.fr.options.slice(1)] };
  try {
    assert.equal((await call('PUT', '/admin/settings/questions', { id: 'impayes', fr: { ...fr, options: ['A', 'B', 'C'] }, en: q.original.en }))[0], 400, 'quatre réponses');
    assert.equal((await call('PUT', '/admin/settings/questions', { id: 'inconnue', fr, en: q.original.en }))[0], 400, 'pas de nouvelle question');
    assert.equal((await call('PUT', '/admin/settings/questions', { id: 'impayes', fr, en: q.original.en }))[0], 200);
    const shown = (await (await fetch(`${base}/diagnostic/fr`)).json()).find((x) => x.id === 'impayes');
    assert.equal(shown.question, fr.question);
    assert.deepEqual(shown.options, fr.options);
    const [, saved] = await call('GET', '/admin/settings');
    assert.deepEqual(Object.keys(saved.questions.find((x) => x.id === 'impayes').saved.fr).sort(), ['options', 'question'], 'seuls les textes changés sont gardés');
  } finally {
    await call('POST', '/admin/settings/reset', { target: { kind: 'question', key: 'impayes' } });
  }
  const back = (await (await fetch(`${base}/diagnostic/fr`)).json()).find((x) => x.id === 'impayes');
  assert.equal(back.question, q.original.fr.question);
});

test('journal : écritures visibles, filtres', { skip }, async () => {
  const [s, j] = await call('GET', '/admin/audit?entity=utilisateur');
  assert.equal(s, 200);
  assert.ok(j.items.some((e) => e.actorId === admin.id && e.action === 'CREATE'));
  assert.ok(j.items.every((e) => e.entity === 'utilisateur'));
  assert.ok(j.entities.includes('paramètres'));
  const [, upd] = await call('GET', `/admin/audit?actor=${admin.id}&action=UPDATE`);
  assert.ok(upd.items.length && upd.items.every((e) => e.action === 'UPDATE' && e.actorId === admin.id));
  const [, none] = await call('GET', `/admin/audit?actor=${admin.id}&to=2000-01-01`);
  assert.equal(none.total, 0);
  const [, set] = await call('GET', `/admin/audit?entity=${encodeURIComponent('paramètres')}&actor=${admin.id}`);
  const mail = set.items.find((e) => e.entityId.startsWith('email') && e.after['FR · Objet'] === `Merci ${id}`);
  assert.ok(mail, 'modification d’un email au journal');
  assert.equal(mail.before['FR · Objet'], 'Nous avons bien reçu votre message', 'texte précédent conservé');
  assert.ok(set.items.some((e) => e.entityId === 'question : impayes' && e.after['FR · Question'] === `Vos factures impayées ${id} ?`));
  assert.ok(set.items.some((e) => e.entityId === 'rendez-vous' && e.after['Délai minimum avant un rendez-vous (heures)'] === 48));
  const pwd = await prisma.auditLog.findMany({ where: { actorId: admin.id } });
  assert.ok(pwd.every((e) => !JSON.stringify(e.after ?? {}).includes('mot-de-passe')), 'aucun mot de passe au journal');
});

test('statistiques : période au choix comparée à la précédente', { skip }, async () => {
  const [s, st] = await call('GET', '/admin/stats?days=90');
  assert.equal(s, 200);
  assert.equal(st.days, 90);
  for (const k of ['leads', 'diagnostics', 'avgScore', 'appointments', 'quotesSent', 'quotesAccepted', 'received', 'deepPaid']) {
    assert.ok(k in st.current && k in st.previous, k);
  }
  assert.ok(st.current.leads >= 1, 'le visiteur de ce test compte');
  assert.ok(st.bySource.CONTACT >= 1);
  // Compteur anonyme : une action connue ajoute exactement 1, une action inconnue est refusée.
  const seen = st.byConversion.whatsapp ?? 0;
  const both = await Promise.all([1, 2].map(() => call('POST', '/conversions', { event: 'whatsapp' }, null)));
  assert.deepEqual(both.map(([code]) => code), [200, 200]);
  assert.equal((await call('POST', '/conversions', { event: 'inconnu' }, null))[0], 400);
  assert.equal((await call('GET', '/admin/stats?days=90'))[1].byConversion.whatsapp, seen + 2);
  assert.equal((await call('GET', '/admin/stats?days=7'))[1].days, 30, 'période inconnue : 30 jours');
  assert.equal((await call('GET', '/admin/stats?days=365'))[1].days, 365);
});
