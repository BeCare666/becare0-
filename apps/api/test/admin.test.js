// Administration : accès, prospects, agenda, messages, effacement. Sur une base de test (voir auth.test.js).
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');

const url = process.env.TEST_DATABASE_URL;
const skip = url ? false : 'TEST_DATABASE_URL absente';
const id = randomBytes(6).toString('hex');
const email = `client-${id}@example.com`;
const name = `Client ${id}`;
const HOUR = 3_600_000;
let app, prisma, base, admin, editor, leadId;
const slots = [];
const mails = [];
const later = (h) => new Date(Date.now() + h * HOUR + Math.floor(Math.random() * HOUR)).toISOString();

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
  const person = async (role) => { const u = await prisma.user.create({ data: { email: `${role}-${id}@example.com`, firstName: role, passwordHash: 'x', role } }); return { id: u.id, token: jwt.sign({ sub: u.id, role }) }; };
  admin = await person('ADMIN');
  editor = await person('EDITOR');
});
after(async () => {
  if (skip || !app) return;
  await prisma.lead.deleteMany({ where: { email } });
  await prisma.slot.deleteMany({ where: { startsAt: { in: slots.map((s) => new Date(s)) } } });
  await prisma.auditLog.deleteMany({ where: { actorId: { in: [admin.id, editor.id] } } });
  await prisma.user.deleteMany({ where: { id: { in: [admin.id, editor.id] } } });
  await app.close();
});

test('aucune route d’administration sans session', { skip }, async () => {
  for (const p of ['dashboard', 'notifications', 'search?q=ab', 'team', 'leads', 'leads/board', 'leads/x', 'appointments', 'slots', 'messages', 'diagnostics', 'diagnostics/x']) {
    assert.equal((await call('GET', `/admin/${p}`, undefined, null))[0], 401, p);
  }
  assert.equal((await call('POST', '/admin/slots', { slots: [] }, null))[0], 401);
});

test('un prospect venu d’une publicité garde son origine, sans champ inconnu', { skip }, async () => {
  const [status] = await call('POST', '/contact', { name, email, subject: 'Automatisation', message: 'Un message assez long.', locale: 'fr', consent: true, campaign: { utm_source: 'facebook', utm_campaign: 'relances', intrus: 'x', utm_term: 5 } }, null);
  assert.equal(status, 200);
  const [, list] = await call('GET', `/admin/leads?q=${email}`);
  assert.equal(list.total, 1);
  assert.deepEqual(list.items[0].campaign, { utm_source: 'facebook', utm_campaign: 'relances' });
  leadId = list.items[0].id;
  const [, dash] = await call('GET', '/admin/dashboard');
  assert.ok(dash.byCampaign['facebook · relances'] >= 1);
  const [, bell] = await call('GET', '/admin/notifications');
  assert.equal(bell.items.some((n) => n.title.endsWith(name)), true);
  await call('POST', '/admin/notifications/read');
  assert.equal((await call('GET', '/admin/notifications'))[1].unread, 0);
});

test('prospect : étape, note, rappel et historique', { skip }, async () => {
  assert.equal((await call('PATCH', `/admin/leads/${leadId}`, { status: 'INCONNU' }))[0], 400);
  assert.equal((await call('PATCH', `/admin/leads/${leadId}`, { status: 'CONTACTED', ownerId: editor.id }, editor))[0], 200);
  assert.equal((await call('POST', `/admin/leads/${leadId}/notes`, { body: 'Rappeler jeudi.' }))[0], 201);
  const [, task] = await call('POST', `/admin/leads/${leadId}/tasks`, { title: 'Appeler', dueAt: new Date(Date.now() - HOUR).toISOString() });
  assert.equal((await call('GET', '/admin/dashboard'))[1].tasks.some((t) => t.id === task.id), true);
  await call('PATCH', `/admin/tasks/${task.id}`, { done: true });
  const [, lead] = await call('GET', `/admin/leads/${leadId}`);
  assert.deepEqual(lead.events.map((e) => e.kind).sort(), ['NOTE', 'STATUS']);
  assert.ok(lead.tasks[0].doneAt);
  assert.equal(lead.owner.id, editor.id);
  const [, board] = await call('GET', `/admin/leads/board?q=${email}`);
  assert.equal(board.find((c) => c.status === 'CONTACTED').total, 1);
  assert.equal((await call('POST', '/admin/leads/absent/notes', { body: 'x' }))[0], 404);
});

test('rendez-vous : date proposée, confirmation, déplacement, annulation', { skip }, async () => {
  const a = await prisma.appointment.create({ data: { leadId, topic: 'Automatisation' } });
  const path = `/admin/appointments/${a.id}`;
  assert.equal((await call('PATCH', path, { status: 'CONFIRMED' }))[0], 400, 'pas de confirmation sans date');
  slots.push(later(50), later(80));
  mails.length = 0;
  assert.deepEqual(await call('PATCH', path, { status: 'CONFIRMED', startsAt: slots[0], location: 'Visio <b>1</b>' }), [200, { ok: true, emailed: true }]);
  assert.equal(mails[0].to, email);
  assert.match(mails[0].html, /Visio &lt;b&gt;1/, 'texte échappé dans l’email');
  assert.equal((await call('PATCH', path, { status: 'CONFIRMED' }))[1].emailed, null, 'pas de second email sans changement');
  const other = await prisma.appointment.create({ data: { leadId, topic: 'Autre' } });
  assert.equal((await call('PATCH', `/admin/appointments/${other.id}`, { status: 'CONFIRMED', startsAt: slots[0] }))[0], 409);
  const busy = (await prisma.appointment.findUnique({ where: { id: a.id } })).slotId;
  assert.equal((await call('DELETE', `/admin/slots/${busy}`))[0], 400, 'créneau réservé protégé');
  await call('PATCH', path, { startsAt: slots[1] });
  assert.equal(mails.length, 2, 'déplacement annoncé');
  await call('PATCH', path, { status: 'CANCELLED' });
  assert.equal(mails[2].subject, 'Votre rendez-vous est annulé');
  assert.equal((await prisma.appointment.findUnique({ where: { id: a.id } })).slotId, null);
  assert.equal((await call('PATCH', path, { status: 'CONFIRMED' }))[0], 400, 'rendez-vous clos');
});

test('créneaux : ouverture en série, sans doublon ni date passée', { skip }, async () => {
  const s = later(100);
  slots.push(s);
  const one = { startsAt: s, endsAt: new Date(+new Date(s) + HOUR / 2).toISOString() };
  assert.equal((await call('POST', '/admin/slots', { slots: [one] }))[1].created, 1);
  assert.equal((await call('POST', '/admin/slots', { slots: [one] }))[1].created, 0);
  assert.equal((await call('POST', '/admin/slots', { slots: [{ startsAt: '2020-01-01T08:00:00Z', endsAt: '2020-01-01T09:00:00Z' }] }))[0], 400);
});

test('effacement : réservé aux administrateurs, ne laisse aucune donnée personnelle', { skip }, async () => {
  const [, inbox] = await call('GET', '/admin/messages?unread=1');
  const message = inbox.items.find((m) => m.email === email);
  assert.equal((await call('PATCH', `/admin/messages/${message.id}`, { read: true }))[0], 200);
  await new Promise((r) => setTimeout(r, 500)); // le journal s'écrit après la réponse
  assert.ok(await prisma.auditLog.count({ where: { entityId: leadId } }) >= 3);
  assert.equal((await call('DELETE', `/admin/leads/${leadId}`, undefined, editor))[0], 403);
  assert.equal((await call('DELETE', `/admin/leads/${leadId}`))[0], 200);
  assert.equal(await prisma.contactMessage.count({ where: { email } }), 0);
  assert.equal(await prisma.consentLog.count({ where: { refId: message.id } }), 0);
  assert.equal(await prisma.notification.count({ where: { title: { endsWith: name } } }), 0);
  const logs = await prisma.auditLog.findMany({ where: { entityId: { in: [leadId, message.id] } } });
  assert.equal(logs.some((l) => JSON.stringify([l.before, l.after]).includes(id)), false);
});
