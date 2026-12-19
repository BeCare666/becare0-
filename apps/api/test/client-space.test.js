// Espace client : projet créé depuis un devis accepté, connexion par lien, étapes, messages, fichiers, cloisonnement.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');

const url = process.env.TEST_DATABASE_URL;
const skip = url ? false : 'TEST_DATABASE_URL absente';
const id = randomBytes(6).toString('hex');
const mailA = `client-a-${id}@example.com`;
const mailB = `client-b-${id}@example.com`;
let app, prisma, base, admin, editor, leadA, leadB, quoteA, quoteB, project, clientA, clientB;
const mails = [];
const stored = new Map();

const send = async (method, path, { body, token, form } = {}) => {
  const r = await fetch(`${base}${path}`, { method, headers: { ...(form ? {} : { 'content-type': 'application/json' }), ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: form ?? (body && JSON.stringify(body)) });
  return [r.status, await r.json().catch(() => null), r];
};
const team = (method, path, body, as = admin) => send(method, path, { body, token: as.token });
const form = (body, files = []) => { const f = new FormData(); if (body) f.append('body', body); for (const [name, content] of files) f.append('files', new Blob([content]), name); return f; };
const until = async (fn) => { for (let i = 0; i < 50; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 100)); } return null; };
const PDF = Buffer.from('%PDF-1.4\ntest');

/** Parcours complet : demande du lien, lecture du lien dans l'email, session, jeton d'accès. */
const signIn = async (email) => {
  const seen = mails.length;
  assert.equal((await send('POST', '/client/link', { body: { email: email.toUpperCase(), locale: 'fr' } }))[0], 200);
  const mail = await until(() => mails.slice(seen).find((m) => m.to === email && m.html.includes('/espace/connexion/')));
  assert.ok(mail, 'email de connexion reçu');
  const link = mail.html.match(/\/espace\/connexion\/([\w-]+)/)[1];
  const tries = await Promise.all([1, 2, 3].map(() => send('POST', '/client/session', { body: { token: link } })));
  assert.deepEqual(tries.map((r) => r[0]).sort(), [200, 401, 401], 'un lien ouvert trois fois au même instant ne donne qu’une session');
  const opened = tries.find((r) => r[0] === 200)[1];
  const [, access] = await send('POST', '/client/access', { token: opened.session });
  return { link, session: opened.session, token: access.token };
};

before(async () => {
  if (skip) return;
  process.env.DATABASE_URL = url;
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  process.env.BREVO_API_KEY = '';
  process.env.MAIL_ADMIN_EMAIL = 'equipe@example.com';
  const { createApp } = require('../dist/app');
  const { PrismaService } = require('../dist/common/prisma.service');
  const { MailService } = require('../dist/mail/mail.service');
  const { FilesService } = require('../dist/projects/files.service');
  const { JwtService } = require('@nestjs/jwt');
  app = await createApp(['error']);
  await app.listen(0);
  base = `http://127.0.0.1:${app.getHttpServer().address().port}/api`;
  prisma = app.get(PrismaService, { strict: false });
  app.get(MailService, { strict: false }).send = async (to, subject, html) => { mails.push({ to, subject, html }); return true; };
  const files = app.get(FilesService, { strict: false });
  files.store = async (list) => list.map((f) => { const publicId = randomBytes(8).toString('hex'); stored.set(publicId, f.buffer); return { name: f.name, mime: f.mime, size: f.size, publicId, resourceType: f.image ? 'image' : 'raw' }; });
  files.read = async (f) => stored.get(f.publicId);
  files.remove = async (list) => { for (const f of list) stored.delete(f.publicId); };
  const jwt = app.get(JwtService, { strict: false });
  const person = async (role) => { const u = await prisma.user.create({ data: { email: `${role}-${id}@example.com`, firstName: role, passwordHash: 'x', role } }); return { id: u.id, token: jwt.sign({ sub: u.id, role }) }; };
  admin = await person('ADMIN');
  editor = await person('EDITOR');
  const lead = (name, email) => prisma.lead.create({ data: { name: `${name} ${id}`, email, source: 'MANUEL', locale: 'fr' } });
  const quote = (l, status, n) => prisma.quote.create({ data: { number: `T-${id}-${n}`, token: randomBytes(12).toString('hex'), leadId: l.id, title: `Plateforme ${n}`, lines: [{ label: 'x', amount: 1000 }], total: 1000, status } });
  leadA = await lead('Client A', mailA);
  leadB = await lead('Client B', mailB);
  quoteA = await quote(leadA, 'SENT', 1);
  quoteB = await quote(leadB, 'ACCEPTED', 2);
});
after(async () => {
  if (skip || !app) return;
  const lead = { email: { in: [mailA, mailB] } };
  const of = { project: { lead } };
  await prisma.projectFile.deleteMany({ where: of });
  await prisma.projectEntry.deleteMany({ where: of });
  await prisma.projectStep.deleteMany({ where: of });
  await prisma.project.deleteMany({ where: { lead } });
  await prisma.quote.deleteMany({ where: { lead } });
  await prisma.lead.deleteMany({ where: lead });
  await prisma.clientLink.deleteMany({ where: lead });
  await prisma.clientSession.deleteMany({ where: lead });
  await prisma.auditLog.deleteMany({ where: { actorId: { in: [admin.id, editor.id] } } });
  await prisma.user.deleteMany({ where: { id: { in: [admin.id, editor.id] } } });
  await app.close();
});

test('fichiers : le contenu doit correspondre à l’extension', { skip }, () => {
  const { checkFiles } = require('../dist/projects/files.service');
  const f = (originalname, content) => ({ originalname: Buffer.from(originalname).toString('latin1'), size: content.length, buffer: Buffer.from(content) });
  assert.equal(checkFiles([f('Cahier été.pdf', PDF)])[0].name, 'Cahier été.pdf');
  assert.equal(checkFiles([f('../../x.pdf', PDF)])[0].name, '.._.._x.pdf');
  const word = Buffer.concat([Buffer.from('504b0304', 'hex'), Buffer.from('[Content_Types].xml word/document.xml')]);
  assert.equal(checkFiles([f('devis.docx', word)])[0].ext, 'docx');
  for (const [name, content] of [['page.html', '<script>'], ['faux.pdf', 'MZ programme'], ['photo.png', PDF], ['archive.zip', word], ['tableau.xlsx', word], ['logo.svg', '<svg/>'], ['constructor', 'x'], ['macro.docm', word]]) {
    assert.throws(() => checkFiles([f(name, content)]), /pas accepté/, name);
  }
});

test('projet : seulement depuis un devis accepté, puis étapes et ouverture', { skip }, async () => {
  assert.equal((await send('GET', '/admin/projects'))[0], 401);
  assert.equal((await team('POST', '/admin/projects', { quoteId: quoteA.id }))[0], 400, 'devis pas encore accepté');
  await prisma.quote.update({ where: { id: quoteA.id }, data: { status: 'ACCEPTED' } });
  const [s, p] = await team('POST', '/admin/projects', { quoteId: quoteA.id }, editor);
  assert.equal(s, 201);
  assert.equal((await team('POST', '/admin/projects', { quoteId: quoteA.id }))[1].id, p.id, 'un seul projet par devis');
  project = p.id;
  assert.equal((await team('POST', `/admin/projects/${project}/open`))[0], 400, 'aucune étape');
  assert.equal((await team('PUT', `/admin/projects/${project}`, { title: 'Plateforme A', steps: [{ title: 'Maquettes', text: 'Les écrans' }, { title: 'Développement', dueAt: '2027-02-01' }] }))[0], 200);
  // Avant l'ouverture, le client ne peut pas se connecter et ne reçoit rien.
  await send('POST', '/client/link', { body: { email: mailA, locale: 'fr' } });
  await new Promise((r) => setTimeout(r, 400));
  assert.equal(mails.filter((m) => m.to === mailA).length, 0);
  const [, o] = await team('POST', `/admin/projects/${project}/open`);
  assert.equal(o.emailed, true);
  assert.ok(mails.find((m) => m.to === mailA).html.includes(`/espace/projets/${project}`));
  assert.equal((await team('POST', `/admin/quotes/${quoteA.id}/cancel`))[0], 400, 'devis rattaché à un projet');
});

test('connexion : lien à usage unique, session révocable, adresse inconnue indiscernable', { skip }, async () => {
  const [s, r] = await send('POST', '/client/link', { body: { email: `inconnu-${id}@example.com`, locale: 'fr' } });
  assert.deepEqual([s, r], [200, { ok: true }]);
  clientA = await signIn(mailA);
  assert.equal((await send('POST', '/client/session', { body: { token: clientA.link } }))[0], 401, 'lien déjà utilisé');
  assert.ok(!(await prisma.clientLink.findFirst({ where: { tokenHash: clientA.link } })), 'le lien n’est jamais gardé en clair');
  const expired = randomBytes(32).toString('base64url');
  await prisma.clientLink.create({ data: { email: mailA, tokenHash: require('node:crypto').createHash('sha256').update(expired).digest('hex'), expiresAt: new Date(Date.now() - 1000) } });
  assert.equal((await send('POST', '/client/session', { body: { token: expired } }))[0], 401, 'lien expiré');
  const open = await send('POST', '/client/access', { token: clientA.session });
  assert.equal(open[0], 200);
});

test('cloisonnement : un client n’ouvre ni l’administration ni le projet d’un autre', { skip }, async () => {
  for (const p of ['leads', 'projects', `projects/${project}`, 'quotes', 'payments', 'notifications']) assert.equal((await send('GET', `/admin/${p}`, { token: clientA.token }))[0], 401, p);
  assert.equal((await send('GET', '/auth/me', { token: clientA.token }))[0], 401);
  assert.equal((await send('GET', '/client/home', { token: admin.token }))[0], 401, 'un jeton de l’équipe n’est pas un jeton client');
  assert.equal((await send('GET', '/client/home'))[0], 401);

  const [, pb] = await team('POST', '/admin/projects', { quoteId: quoteB.id });
  await team('PUT', `/admin/projects/${pb.id}`, { title: 'Projet B', steps: [{ title: 'Étude' }] });
  await team('POST', `/admin/projects/${pb.id}/open`);
  clientB = await signIn(mailB);
  for (const [m, p, o] of [['GET', ''], ['GET', '/version'], ['POST', '/messages', { form: form('bonjour') }]]) assert.equal((await send(m, `/client/projects/${project}${p}`, { token: clientB.token, ...o }))[0], 404, p);
  const [, home] = await send('GET', '/client/home', { token: clientB.token });
  assert.deepEqual(home.projects.map((p) => p.title), ['Projet B']);
  assert.deepEqual(home.quotes.map((q) => q.number), [quoteB.number]);
});

test('échanges : message et fichier dans les deux sens, notifications, téléchargement privé', { skip }, async () => {
  const v = async () => (await send('GET', `/client/projects/${project}/version`, { token: clientA.token }))[1].version;
  const before = await v();
  const [s] = await send('POST', `/client/projects/${project}/messages`, { token: clientA.token, form: form('Voici notre <b>logo</b>', [['Logo été.pdf', PDF]]) });
  assert.equal(s, 201);
  assert.ok((await v()) > before, 'la page ouverte saura qu’il y a du nouveau');
  const note = await prisma.notification.findFirst({ where: { userId: editor.id, href: `/admin/projets/${project}` } });
  assert.equal(note.title, `Fichier reçu d’un client : Client A ${id}`);
  const alert = await until(() => mails.find((m) => m.to === 'equipe@example.com' && m.subject.includes('Fichier reçu')));
  assert.ok(alert.html.includes('&lt;b&gt;logo'), 'texte du client échappé');

  const [, seen] = await send('GET', `/client/projects/${project}`, { token: clientA.token });
  const file = seen.entries.find((e) => e.files.length).files[0];
  assert.deepEqual(Object.keys(file).sort(), ['id', 'mime', 'name', 'size'], 'aucune adresse de stockage');
  assert.ok(!('approvedIp' in seen.steps[0]));
  const r = await fetch(`${base}/client/projects/${project}/files/${file.id}`, { headers: { authorization: `Bearer ${clientA.token}` } });
  assert.equal(r.headers.get('content-disposition'), `attachment; filename*=UTF-8''${encodeURIComponent('Logo été.pdf')}`);
  assert.deepEqual(Buffer.from(await r.arrayBuffer()), PDF);
  assert.equal((await send('GET', `/client/projects/${project}/files/${file.id}`, { token: clientB.token }))[0], 404);

  assert.equal((await send('POST', `/client/projects/${project}/messages`, { token: clientA.token, form: form('', []) }))[0], 400, 'vide');
  assert.equal((await send('POST', `/client/projects/${project}/messages`, { token: clientA.token, form: form('', [['virus.pdf', 'MZ']]) }))[0], 400);
  assert.equal((await send('POST', `/client/projects/${project}/messages`, { token: clientA.token, form: form('', [['gros.pdf', Buffer.concat([PDF, Buffer.alloc(10 * 1024 * 1024)])]]) }))[0], 413, 'plus de 10 Mo');

  const seenMails = mails.length;
  assert.equal((await send('POST', `/admin/projects/${project}/messages`, { token: editor.token, form: form('Première maquette en ligne') }))[0], 201);
  assert.ok(await until(() => mails.slice(seenMails).find((m) => m.to === mailA && m.html.includes('Première maquette en ligne'))));
});

test('étapes : avancement annoncé, accord gardé comme preuve, correction demandée', { skip }, async () => {
  const steps = async () => (await team('GET', `/admin/projects/${project}`))[1].steps;
  const [first, second] = await steps();
  const answer = (step, body) => send('POST', `/client/projects/${project}/steps/${step}/answer`, { token: clientA.token, body });
  assert.equal((await answer(first.id, { answer: 'approve' }))[0], 400, 'rien à valider encore');
  const seenMails = mails.length;
  assert.equal((await team('PATCH', `/admin/projects/${project}/steps/${first.id}`, { status: 'REVIEW' }))[0], 200);
  assert.ok(await until(() => mails.slice(seenMails).find((m) => m.to === mailA && m.html.includes('à valider par vous'))));
  assert.equal((await answer(first.id, { answer: 'change' }))[0], 400, 'correction sans explication');
  assert.equal((await answer(first.id, { answer: 'change', body: 'Le bouton est trop petit' }))[0], 200);
  assert.equal((await steps())[0].status, 'DOING');
  await team('PATCH', `/admin/projects/${project}/steps/${first.id}`, { status: 'REVIEW' });
  const twice = await Promise.all([answer(first.id, { answer: 'approve' }), answer(first.id, { answer: 'approve' })]);
  assert.deepEqual(twice.map((r) => r[0]).sort(), [200, 400], 'un double clic ne compte qu’une fois');
  const done = (await steps())[0];
  assert.equal(done.status, 'DONE');
  assert.equal(done.approvedBy, mailA);
  assert.ok(done.approvedAt && done.approvedIp);

  const plan = (list) => team('PUT', `/admin/projects/${project}`, { title: 'Plateforme A', steps: list });
  assert.equal((await team('PATCH', `/admin/projects/${project}/steps/${first.id}`, { status: 'DOING' }))[0], 400, 'validée : figée');
  assert.equal((await plan([{ id: second.id, title: second.title }]))[0], 400, 'étape validée retirée');
  assert.equal((await plan([{ id: first.id, title: 'Autre chose', text: 'Les écrans' }]))[0], 400, 'étape validée modifiée');
  assert.equal((await plan([{ id: 'inconnue', title: 'Xx' }]))[0], 400);
  assert.equal((await plan([{ id: first.id, title: 'Maquettes', text: 'Les écrans' }, { title: 'Recette' }, { id: second.id, title: 'Développement' }]))[0], 200);
  assert.deepEqual((await steps()).map((x) => x.title), ['Maquettes', 'Recette', 'Développement']);
});

test('fin de session, suppression du projet et de ses fichiers', { skip }, async () => {
  assert.equal((await send('POST', '/client/logout', { token: clientA.session }))[0], 200);
  assert.equal((await send('POST', '/client/access', { token: clientA.session }))[0], 401);
  assert.equal((await team('DELETE', `/admin/projects/${project}`, undefined, editor))[0], 403);
  assert.ok(stored.size > 0);
  // Effacement de la fiche (droit à l'effacement) : projet, échanges, fichiers et accès partent avec elle.
  assert.equal((await team('DELETE', `/admin/leads/${leadA.id}`))[0], 200);
  assert.equal(stored.size, 0);
  assert.equal(await prisma.project.count({ where: { id: project } }), 0);
  assert.equal(await prisma.projectEntry.count({ where: { projectId: project } }), 0);
  assert.equal(await prisma.clientSession.count({ where: { email: mailA } }), 0);
  assert.equal(await prisma.notification.count({ where: { title: { endsWith: ` : Client A ${id}` } } }), 0);
});
