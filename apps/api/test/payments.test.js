// Devis par lien privé, paiements (FeexPay vérifié par le serveur, virement, espèces), reçus, diagnostic approfondi.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { randomBytes } = require('node:crypto');

const url = process.env.TEST_DATABASE_URL;
const skip = url ? false : 'TEST_DATABASE_URL absente';
const id = randomBytes(6).toString('hex');
const email = `payeur-${id}@example.com`;
const deepEmail = `approfondi-${id}@example.com`;
let app, prisma, base, admin, editor, leadId, quote, feex;
const mails = [];
/** Transactions connues du faux FeexPay : référence → { amount, status }. */
const txs = {};

const call = async (method, path, body, as = admin) => {
  const r = await fetch(`${base}${path}`, { method, headers: { 'content-type': 'application/json', ...(as ? { authorization: `Bearer ${as.token}` } : {}) }, body: body && JSON.stringify(body) });
  return [r.status, await r.json().catch(() => null)];
};
const plan = (total) => [{ label: 'Acompte', amount: total * 0.4 }, { label: 'Solde', amount: total * 0.6, dueAt: new Date(Date.now() + 30 * 86_400_000).toISOString() }];
const quoteBody = { title: 'Automatisation des relances', lines: [{ label: 'Étude', amount: 200000 }, { label: 'Mise en place', amount: 300000 }], installments: plan(500000), notes: 'Délai : six semaines.' };
const tokenOf = (link) => link.split('/devis/')[1];

before(async () => {
  if (skip) return;
  process.env.DATABASE_URL = url;
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  process.env.BREVO_API_KEY = '';
  process.env.MAIL_ADMIN_EMAIL = '';
  process.env.FEEXPAY_API_KEY = '';
  // Faux FeexPay : même route et même réponse que l'API réelle.
  feex = http.createServer((req, res) => {
    const ref = decodeURIComponent(req.url.split('/status/')[1] ?? '');
    const t = txs[ref];
    if (req.headers.authorization !== 'Bearer cle-test' || !t) { res.writeHead(t ? 401 : 404); res.end('{}'); return; }
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ reference: ref, amount: t.amount, status: t.status }));
  });
  await new Promise((r) => feex.listen(0, r));
  process.env.FEEXPAY_API_BASE = `http://127.0.0.1:${feex.address().port}`;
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
  leadId = (await prisma.lead.create({ data: { name: `Payeur ${id}`, email, source: 'MANUEL', locale: 'fr' } })).id;
});
after(async () => {
  if (skip || !app) return;
  const leads = { email: { in: [email, deepEmail] } };
  await prisma.payment.deleteMany({ where: { lead: leads } });
  await prisma.installment.deleteMany({ where: { quote: { lead: leads } } });
  await prisma.quote.deleteMany({ where: { lead: leads } });
  await prisma.deepDiagnostic.deleteMany({ where: { lead: leads } });
  await prisma.lead.deleteMany({ where: leads });
  await prisma.setting.deleteMany({ where: { key: { in: ['deep.price', 'deep.deduction', 'payment.transfer'] } } });
  await prisma.auditLog.deleteMany({ where: { actorId: { in: [admin.id, editor.id] } } });
  await prisma.user.deleteMany({ where: { id: { in: [admin.id, editor.id] } } });
  await app.close();
  feex.close();
});

test('facturation : réservée à l’équipe, réglages aux administrateurs', { skip }, async () => {
  for (const p of ['quotes', 'quotes/x', 'payments', 'deep-diagnostics', 'billing/settings']) assert.equal((await call('GET', `/admin/${p}`, undefined, null))[0], 401, p);
  assert.equal((await call('POST', '/admin/payments', { installmentId: 'x', amount: 1, method: 'CASH' }, null))[0], 401);
  assert.equal((await call('PUT', '/admin/billing/settings', { values: { 'deep.price': 1000 } }, editor))[0], 403);
  assert.equal((await call('PUT', '/admin/billing/settings', { values: { inconnu: 1 } }))[0], 400);
  assert.equal((await call('PUT', '/admin/billing/settings', { values: { 'deep.price': 12.5 } }))[0], 400);
});

test('devis : les échéances doivent faire le total ; brouillon invisible ; envoi au client', { skip }, async () => {
  const [bad, err] = await call('POST', '/admin/quotes', { ...quoteBody, leadId, installments: [{ label: 'Acompte', amount: 100000 }] });
  assert.equal(bad, 400);
  assert.match(err.message, /exactement le total/);
  const [s, created] = await call('POST', '/admin/quotes', { ...quoteBody, leadId });
  assert.equal(s, 201);
  const [, q] = await call('GET', `/admin/quotes/${created.id}`);
  quote = { id: q.id, token: tokenOf(q.link) };
  assert.match(q.number, /^D-\d{4}-\d{4}$/);
  assert.equal(q.total, 500000);
  assert.equal(q.deduction, 0);
  assert.deepEqual(q.installments.map((i) => i.amount), [200000, 300000]);
  assert.equal((await call('GET', `/quotes/${quote.token}`, undefined, null))[0], 404, 'brouillon');

  const [sent, r] = await call('POST', `/admin/quotes/${quote.id}/send`);
  assert.equal(sent, 200);
  assert.equal(r.emailed, true);
  const mail = mails.find((m) => m.to === email && m.subject.includes(q.number));
  assert.ok(mail?.html.includes(`/devis/${quote.token}`), 'lien privé dans l’email');
  const lead = await prisma.lead.findUnique({ where: { id: leadId }, include: { events: true } });
  assert.equal(lead.status, 'PROPOSAL', 'étape « Devis envoyé »');
  assert.ok(lead.events.some((e) => e.kind === 'DEVIS'));
});

test('devis : accepter avant de payer, preuve gardée, plus modifiable ensuite', { skip }, async () => {
  const [s, v] = await call('GET', `/quotes/${quote.token}`, undefined, null);
  assert.equal(s, 200);
  assert.equal(v.status, 'SENT');
  assert.equal(v.client.name, `Payeur ${id}`);
  assert.equal(v.client.email, undefined, 'pas d’email sur le lien');
  assert.equal((await call('GET', '/quotes/inconnu', undefined, null))[0], 404);
  assert.equal((await call('POST', `/quotes/${quote.token}/checkout`, {}, null))[0], 400, 'payer avant d’accepter');
  assert.equal((await call('POST', `/quotes/${quote.token}/accept`, { consent: false }, null))[0], 400);
  assert.equal((await call('POST', `/quotes/${quote.token}/accept`, { consent: true }, null))[0], 200);
  const q = await prisma.quote.findUnique({ where: { id: quote.id } });
  assert.equal(q.status, 'ACCEPTED');
  assert.ok(q.acceptedAt && q.acceptedIp, 'date et adresse gardées');
  assert.equal((await call('POST', `/quotes/${quote.token}/accept`, { consent: true }, null))[0], 400, 'déjà accepté');
  assert.equal((await call('PUT', `/admin/quotes/${quote.id}`, quoteBody))[0], 400);
});

test('paiement en ligne simulé (sans clé) : acompte, reçu numéroté, une seule fois', { skip }, async () => {
  const [s, c] = await call('POST', `/quotes/${quote.token}/checkout`, {}, null);
  assert.equal(s, 200);
  assert.equal(c.dev, true);
  assert.equal(c.amount, 200000, 'l’acompte d’abord');
  // Une tentative abandonnée est reprise, pas dupliquée.
  const [, again] = await call('POST', `/quotes/${quote.token}/checkout`, {}, null);
  assert.equal(again.paymentId, c.paymentId);
  assert.equal((await call('POST', `/payments/${c.paymentId}/dev-confirm`, { token: 'mauvais' }, null))[0], 404);
  assert.equal((await call('POST', `/payments/${c.paymentId}/dev-confirm`, { token: quote.token }, null))[0], 200);
  assert.equal((await call('POST', `/payments/${c.paymentId}/dev-confirm`, { token: quote.token }, null))[0], 200, 'idempotent');
  const p = await prisma.payment.findUnique({ where: { id: c.paymentId }, include: { installment: true } });
  assert.equal(p.status, 'SUCCEEDED');
  assert.match(p.receiptNo, /^R-\d{4}-\d{4}$/);
  assert.ok(p.installment.paidAt, 'acompte soldé');
  assert.equal(mails.filter((m) => m.to === email && m.subject.includes(p.receiptNo)).length, 1, 'un seul email de reçu');

  const [rs, receipt] = await call('GET', `/receipts/${p.token}`, undefined, null);
  assert.equal(rs, 200);
  assert.equal(receipt.receiptNo, p.receiptNo);
  assert.equal(receipt.amount, 200000);
  assert.equal(receipt.installment, 'Acompte');
  const [, v] = await call('GET', `/quotes/${quote.token}`, undefined, null);
  assert.deepEqual(v.installments.map((i) => i.remaining), [0, 300000]);
  assert.equal(v.payments.length, 1);
});

test('FeexPay : statut, montant et référence vérifiés par le serveur', { skip }, async () => {
  process.env.FEEXPAY_API_KEY = 'cle-test';
  try {
    const [, c] = await call('POST', `/quotes/${quote.token}/checkout`, {}, null);
    assert.equal(c.dev, undefined);
    assert.equal(c.amount, 300000, 'puis le solde');
    assert.equal((await call('POST', `/payments/${c.paymentId}/dev-confirm`, { token: quote.token }, null))[0], 403, 'pas de simulation avec une clé');
    txs[`low-${id}`] = { amount: 1000, status: 'SUCCESSFUL' };
    const [low, lowErr] = await call('POST', `/payments/${c.paymentId}/feexpay`, { token: quote.token, reference: `low-${id}` }, null);
    assert.equal(low, 402);
    assert.match(lowErr.message, /montant/);
    // La première référence transmise est gardée pour une vérification ultérieure par l'équipe.
    assert.equal((await prisma.payment.findUnique({ where: { id: c.paymentId } })).providerRef, `low-${id}`);
    assert.equal((await call('POST', `/payments/${c.paymentId}/feexpay`, { token: quote.token, reference: `absent-${id}` }, null))[0], 402);

    txs[`low-${id}`] = { amount: 300000, status: 'SUCCESSFUL' };
    const [rc] = await call('POST', `/admin/payments/${c.paymentId}/recheck`);
    assert.equal(rc, 200, 'nouvelle vérification depuis l’admin');
    assert.equal((await prisma.quote.findUnique({ where: { id: quote.id } })).status, 'PAID', 'tout est payé');

    // Une référence ne sert qu'une fois.
    const [, other] = await call('POST', '/admin/quotes', { ...quoteBody, leadId });
    const [, oq] = await call('GET', `/admin/quotes/${other.id}`);
    await call('POST', `/admin/quotes/${other.id}/send`);
    await call('POST', `/quotes/${tokenOf(oq.link)}/accept`, { consent: true }, null);
    const [, c2] = await call('POST', `/quotes/${tokenOf(oq.link)}/checkout`, {}, null);
    const [reused] = await call('POST', `/payments/${c2.paymentId}/feexpay`, { token: tokenOf(oq.link), reference: `low-${id}` }, null);
    assert.equal(reused, 409);
    txs[`failed-${id}`] = { amount: 200000, status: 'FAILED' };
    const [, c3] = await call('POST', `/quotes/${tokenOf(oq.link)}/checkout`, {}, null);
    assert.notEqual(c3.paymentId, c2.paymentId, 'une tentative avec référence n’est pas reprise');
    assert.equal((await call('POST', `/payments/${c3.paymentId}/feexpay`, { token: tokenOf(oq.link), reference: `failed-${id}` }, null))[0], 402);
    assert.equal((await prisma.payment.findUnique({ where: { id: c3.paymentId } })).status, 'FAILED');
    await call('POST', `/admin/quotes/${other.id}/cancel`);
  } finally {
    process.env.FEEXPAY_API_KEY = '';
  }
});

test('virement et espèces : enregistrés par l’équipe, jamais au-delà du dû', { skip }, async () => {
  const [, created] = await call('POST', '/admin/quotes', { ...quoteBody, leadId });
  const [, q] = await call('GET', `/admin/quotes/${created.id}`);
  assert.equal((await call('POST', '/admin/payments', { installmentId: q.installments[0].id, amount: 1000, method: 'CASH' }))[0], 400, 'devis non envoyé');
  await call('POST', `/admin/quotes/${q.id}/send`);
  assert.equal((await call('POST', '/admin/payments', { installmentId: q.installments[0].id, amount: 200001, method: 'CASH' }))[0], 400, 'au-delà du dû');
  assert.equal((await call('POST', '/admin/payments', { installmentId: q.installments[0].id, deepDiagnosticId: 'x', amount: 1, method: 'CASH' }))[0], 400);
  assert.equal((await call('POST', '/admin/payments', { installmentId: q.installments[0].id, amount: 200000, method: 'BITCOIN' }))[0], 400);
  const [s1] = await call('POST', '/admin/payments', { installmentId: q.installments[0].id, amount: 120000, method: 'TRANSFER', note: 'Virement Ecobank' }, editor);
  assert.equal(s1, 201);
  const [s2] = await call('POST', '/admin/payments', { installmentId: q.installments[0].id, amount: 80000, method: 'CASH' });
  assert.equal(s2, 201);
  const [, after] = await call('GET', `/admin/quotes/${q.id}`);
  assert.ok(after.installments[0].paidAt, 'deux versements soldent l’acompte');
  assert.equal(after.payments.filter((p) => p.status === 'SUCCEEDED').length, 2);
  assert.equal(after.payments.find((p) => p.method === 'TRANSFER').recordedBy, 'EDITOR');
  assert.equal((await call('POST', `/admin/quotes/${q.id}/cancel`))[0], 400, 'payé en partie : pas d’annulation');
  const [, list] = await call('GET', '/admin/payments?status=SUCCEEDED');
  assert.ok(list.received >= 700000);
  const [del, delErr] = await call('DELETE', `/admin/leads/${leadId}`);
  assert.equal(del, 409, 'les reçus restent');
  assert.match(delErr.message, /reçus/);
});

test('diagnostic approfondi : prix réglé dans l’admin, paiement, déduction sur le premier devis', { skip }, async () => {
  const person = { name: 'Client Approfondi', email: deepEmail, locale: 'fr', consent: true, message: 'Nous voulons revoir toute la facturation.' };
  assert.deepEqual((await call('GET', '/deep-diagnostic/offer', undefined, null))[1], { price: null, deduction: 0, online: true });
  assert.equal((await call('POST', '/deep-diagnostic', person, null))[0], 503, 'pas de prix, pas d’offre');
  assert.equal((await call('PUT', '/admin/billing/settings', { values: { 'deep.price': 75000, 'deep.deduction': 50000, 'payment.transfer': 'Banque X, compte 0000' } }))[0], 200);
  assert.deepEqual((await call('GET', '/deep-diagnostic/offer', undefined, null))[1], { price: 75000, deduction: 50000, online: true });

  const [s, o] = await call('POST', '/deep-diagnostic', person, null);
  assert.equal(s, 200);
  const deep = await prisma.deepDiagnostic.findUnique({ where: { token: o.token }, include: { lead: true } });
  assert.equal(deep.status, 'PENDING_PAYMENT');
  assert.equal(deep.amount, 75000);
  assert.equal(deep.lead.source, 'DIAGNOSTIC_APPROFONDI');
  assert.ok(mails.some((m) => m.to === deepEmail && m.html.includes(`/diagnostic-approfondi/suivi/${o.token}`)), 'lien de suivi envoyé');
  assert.equal((await call('POST', '/admin/quotes', { ...quoteBody, leadId: deep.leadId }))[1].id ? 'ok' : 'ko', 'ok');
  // Devis fait avant le paiement : pas de déduction.
  const before = await prisma.quote.findFirst({ where: { leadId: deep.leadId } });
  assert.equal(before.deduction, 0);
  await call('POST', `/admin/quotes/${before.id}/cancel`);

  const [, c] = await call('POST', `/deep-diagnostic/order/${o.token}/checkout`, {}, null);
  assert.equal(c.amount, 75000);
  await call('POST', `/payments/${c.paymentId}/dev-confirm`, { token: o.token }, null);
  const [, view] = await call('GET', `/deep-diagnostic/order/${o.token}`, undefined, null);
  assert.equal(view.status, 'PAID');
  assert.equal(view.payments.length, 1);
  assert.equal((await prisma.deepDiagnostic.findUnique({ where: { id: deep.id } })).deductible, 50000, 'montant de l’admin');
  assert.equal((await call('POST', `/deep-diagnostic/order/${o.token}/checkout`, {}, null))[0], 400, 'déjà payé');

  const body = { ...quoteBody, installments: plan(500000 - 50000).map((i) => ({ ...i, amount: Math.round(i.amount) })) };
  const [, first] = await call('POST', '/admin/quotes', { ...body, leadId: deep.leadId });
  const q1 = await prisma.quote.findUnique({ where: { id: first.id } });
  assert.equal(q1.deduction, 50000);
  assert.equal(q1.total, 450000);
  assert.equal((await call('POST', '/admin/quotes', { ...body, leadId: deep.leadId }))[0], 400, 'second devis : pas de déduction, le plan ne tombe plus juste');
  const [, second] = await call('POST', '/admin/quotes', { ...quoteBody, leadId: deep.leadId });
  assert.equal((await prisma.quote.findUnique({ where: { id: second.id } })).deduction, 0);
  // Premier devis annulé : la déduction revient au suivant.
  await call('POST', `/admin/quotes/${first.id}/cancel`);
  const [, third] = await call('POST', '/admin/quotes', { ...body, leadId: deep.leadId });
  assert.equal((await prisma.quote.findUnique({ where: { id: third.id } })).deduction, 50000);

  assert.equal((await call('PATCH', `/admin/deep-diagnostics/${deep.id}`, { status: 'CANCELLED' }))[0], 400, 'payé : pas d’annulation');
  assert.equal((await call('PATCH', `/admin/deep-diagnostics/${deep.id}`, { status: 'DONE' }))[0], 200);
  const [, list] = await call('GET', '/admin/deep-diagnostics?status=DONE');
  assert.ok(list.items.some((d) => d.id === deep.id));
});

test('simultané : un paiement n’est validé qu’une fois, une référence ne règle qu’un paiement', { skip }, async () => {
  const { PaymentsService } = require('../dist/payments/payments.service');
  const payments = app.get(PaymentsService, { strict: false });
  const make = (n) => prisma.payment.create({ data: { token: `sim-${id}-${n}`, leadId, label: `Simultané ${n}`, amount: 1000, method: 'FEEXPAY' } });
  const sent = (n) => mails.filter((m) => m.to === email && m.html.includes(`Simultané ${n}`)).length;
  for (let n = 0; n < 5; n++) {
    const p = await make(n);
    await Promise.all([1, 2, 3].map(() => payments.markSucceeded(p.id, { providerRef: `SIM-${id}-${n}` })));
    assert.equal(await prisma.leadEvent.count({ where: { leadId, kind: 'PAIEMENT', body: { contains: `Simultané ${n}` } } }), 1, 'une seule validation');
    assert.equal(sent(n), 1, 'un seul email');
  }
  const [a, b] = [await make('a'), await make('b')];
  const r = await Promise.allSettled([a, b].map((p) => payments.markSucceeded(p.id, { providerRef: `SIM-${id}-unique` })));
  assert.deepEqual(r.map((x) => x.status).sort(), ['fulfilled', 'rejected']);
  assert.equal(r.find((x) => x.status === 'rejected').reason.getStatus(), 409);
  assert.equal(await prisma.payment.count({ where: { id: { in: [a.id, b.id] }, status: 'SUCCEEDED' } }), 1);
});
