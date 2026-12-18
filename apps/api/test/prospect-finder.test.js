// Étape 7D : recherche automatique (registre public français, sociétés seulement) et services d'adresses enchaînés.
// Les appels extérieurs (registre, Hunter, sites) sont simulés : aucun crédit consommé, aucun site réel lu.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');

const url = process.env.TEST_DATABASE_URL;
const skip = url ? false : 'TEST_DATABASE_URL absente';
const id = randomBytes(5).toString('hex');
const digits = () => String(100000000 + Math.floor(Math.random() * 899999999));
let app, prisma, base, admin, editor;
const realFetch = globalThis.fetch;
const calls = { hunter: 0, site: [], snov: [], apollo: [], anymail: [] };
let hunterMode = 'ok';

const result = (name, extra = {}) => ({
  siren: digits(), nom_raison_sociale: `${name} ${id}`, nature_juridique: '5710', etat_administratif: 'A', statut_diffusion: 'O',
  opposition_diffusion_commerciale: false, activite_principale: '46.90Z', complements: { est_entrepreneur_individuel: false }, siege: { libelle_commune: 'LYON' }, ...extra,
});
const PAGES = {
  '46.90Z': [result('Alpha'), result('Beta'), result('Gamma'), result('Opposee', { opposition_diffusion_commerciale: true }), result('Partielle', { statut_diffusion: 'P' }),
    result('Individuel', { nature_juridique: '1000', complements: { est_entrepreneur_individuel: true } }), result('Association', { nature_juridique: '9220' })],
  '47.11B': [result('Un'), result('Deux'), result('Trois')],
};

function stub() {
  globalThis.fetch = async (input, init) => {
    const href = String(typeof input === 'string' || input instanceof URL ? input : input.url);
    const u = new URL(href);
    if (u.hostname === '127.0.0.1') return realFetch(input, init);
    const json = (b, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json' } });
    const html = (b) => new Response(b, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
    if (u.hostname === 'recherche-entreprises.api.gouv.fr') {
      const results = PAGES[u.searchParams.get('activite_principale')] ?? [];
      return json({ results, total_results: results.length, total_pages: 1, page: 1, per_page: 25 });
    }
    if (u.hostname === 'api.hunter.io') {
      if (u.pathname === '/v2/account') return json({ data: { reset_date: '2099-01-01' } });
      calls.hunter++;
      if (hunterMode === '429') return json({ errors: [{ id: 'too_many_requests' }] }, 429);
      const company = u.searchParams.get('company') ?? '';
      if (company.startsWith('Alpha')) return json({ data: { domain: 'example.com', emails: [] } });
      if (company.startsWith('Beta') && u.searchParams.get('type') === 'generic') return json({ data: { domain: 'example.org', emails: [{ value: 'Info@example.org', type: 'generic', sources: [{ uri: 'https://example.org/contact' }] }] } });
      return json({ data: { domain: null, emails: [] } });
    }
    if (u.hostname === 'api.snov.io') {
      calls.snov.push(u.pathname);
      if (u.pathname === '/v1/oauth/access_token') return json({ access_token: 'jeton', token_type: 'Bearer', expires_in: 3600 });
      if (init?.headers?.authorization !== 'Bearer jeton') return json({}, 401);
      const body = String(init?.body ?? '');
      if (u.pathname === '/v2/company-domain-by-name/start') return json({ data: { task_hash: body.includes('Echo') ? 'h-echo' : 'h-rien' }, meta: {} });
      if (u.pathname === '/v2/company-domain-by-name/result') return json({ status: 'completed', data: [{ name: 'x', result: { domain: u.searchParams.get('task_hash') === 'h-echo' ? 'echo.example' : '' } }] });
      if (u.pathname === '/v2/domain-search/generic-contacts/start') return json({ data: {}, meta: { task_hash: 'h-gen' }, links: { result: 'https://api.snov.io/v2/domain-search/generic-contacts/result/h-gen' } });
      if (u.pathname === '/v2/domain-search/generic-contacts/result/h-gen') return json({ status: 'completed', data: [{ email: 'jean.dupont@echo.example' }, { email: 'Contact@echo.example' }] });
      return json({}, 404);
    }
    if (u.hostname === 'api.anymailfinder.com') {
      const body = init?.body ? JSON.parse(init.body) : {};
      calls.anymail.push([u.pathname, body]);
      if (init?.headers?.authorization !== 'cle-anymail') return json({ error: 'unauthorized', message: 'Invalid API key.' }, 401);
      if (u.pathname === '/v5.1/account') return json({ credits_left: 100, email: 'test@example.com' });
      const hotel = String(body.company_name ?? '').startsWith('Hotel');
      const india = String(body.company_name ?? '').startsWith('India');
      if (u.pathname === '/v5.1/find-email/company') return json(!india ? { credits_charged: 0, email_status: 'not_found', emails: [], valid_emails: [] } : { credits_charged: 1, email_status: 'valid', emails: ['info@india.example'], valid_emails: ['info@india.example'] });
      if (u.pathname === '/v5.1/find-email/decision-maker') return json(hotel ? { credits_charged: 2, decision_maker_category: 'ceo', email: 'marc.blanc@hotel.example', email_status: 'valid', valid_email: 'marc.blanc@hotel.example', person_full_name: 'Marc Blanc', person_job_title: 'Gérant' } : { email_status: 'not_found', email: null, valid_email: null });
      return json({}, 404);
    }
    if (u.hostname === 'api.apollo.io') {
      calls.apollo.push(u.pathname);
      if (init?.headers?.['x-api-key'] !== 'cle-apollo') return json({}, 401);
      if (u.pathname === '/api/v1/organizations/enrich') return json({ organization: u.searchParams.get('name').startsWith('Foxtrot') ? { primary_domain: 'foxtrot.example' } : null });
      if (u.pathname === '/api/v1/mixed_people/api_search') return json({ people: [{ id: 'p0', first_name: 'Sans', title: null }, { id: 'p1', first_name: 'Jane', title: 'Directrice commerciale' }] });
      if (u.pathname === '/api/v1/people/match') return json({ person: { id: u.searchParams.get('id'), name: 'Jane Roy', title: 'Directrice commerciale', email: 'jane.roy@foxtrot.example', email_status: 'verified' } });
      return json({}, 404);
    }
    if (u.hostname === 'example.net') {
      if (u.pathname === '/robots.txt') return new Response('', { status: 404 });
      return html('<p>Écrivez-nous : info@example.net</p>');
    }
    if (u.hostname === 'example.com') {
      calls.site.push(u.pathname);
      if (u.pathname === '/robots.txt') return new Response('User-agent: *\nDisallow: /prive/\n', { status: 200, headers: { 'content-type': 'text/plain' } });
      if (u.pathname === '/') return html('<a href="/nous-contacter">Contact</a> <a href="/prive/contact">Privé</a> <a href="https://autre.fr/contact">x</a>');
      if (u.pathname === '/nous-contacter') return html('Écrivez à webmaster@hebergeur.fr ou contact&#64;example.com');
      return new Response('', { status: 404 });
    }
    return new Response('', { status: 404 });
  };
}

const call = async (method, path, body, as = admin) => {
  const r = await fetch(`${base}${path}`, { method, headers: { 'content-type': 'application/json', authorization: `Bearer ${as.token}` }, body: body && JSON.stringify(body) });
  return [r.status, await r.json().catch(() => null)];
};
const settings = (over = {}) => ({ enabled: false, hour: 6, dailyTarget: 500, enrichPerRun: 100, providers: ['site', 'hunter', 'snov', 'apollo'], ...over });
const search = (over = {}) => ({ name: `Grossistes ${id}`, naf: '46.90Z', departments: '69', sizes: [], category: 'distributeurs', service: null, active: true, ...over });
async function runAndWait() {
  const [s, r] = await call('POST', '/admin/prospect-finder/run');
  assert.equal(s, 202);
  for (let i = 0; i < 100; i++) {
    const run = await prisma.prospectRun.findUnique({ where: { id: r.id } });
    if (run.finishedAt) return run;
    await new Promise((x) => setTimeout(x, 200));
  }
  throw new Error('passage trop long');
}
const mine = { name: { contains: id } };

before(async () => {
  if (skip) return;
  process.env.DATABASE_URL = url;
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  process.env.BREVO_API_KEY = '';
  process.env.PROSPECT_SCHEDULER = 'off';
  process.env.HUNTER_API_KEY = 'cle-de-test';
  process.env.SNOV_CLIENT_ID = 'id-snov';
  process.env.SNOV_CLIENT_SECRET = 'secret-snov';
  process.env.APOLLO_API_KEY = 'cle-apollo';
  process.env.ANYMAIL_FINDER_API_KEY = 'cle-anymail';
  const { createApp } = require('../dist/app');
  const { PrismaService } = require('../dist/common/prisma.service');
  const { JwtService } = require('@nestjs/jwt');
  app = await createApp(['error']);
  await app.listen(0);
  base = `http://127.0.0.1:${app.getHttpServer().address().port}/api`;
  prisma = app.get(PrismaService, { strict: false });
  const jwt = app.get(JwtService, { strict: false });
  const person = async (role) => { const u = await prisma.user.create({ data: { email: `${role}-f-${id}@example.com`, firstName: role, passwordHash: 'x', role } }); return { id: u.id, token: jwt.sign({ sub: u.id, role }) }; };
  admin = await person('ADMIN');
  editor = await person('EDITOR');
  // Le passage traite toutes les entreprises à compléter : on part d'une file vide et de services disponibles.
  await prisma.company.updateMany({ where: { toComplete: true }, data: { nextEnrichAt: new Date('2099-01-01') } });
  await prisma.company.updateMany({ where: { domain: { in: ['example.com', 'example.org', 'example.net', 'echo.example', 'foxtrot.example', 'india.example', 'hotel.example'] } }, data: { domain: null } });
  await prisma.company.updateMany({ where: { email: { in: ['contact@example.com', 'info@example.org', 'info@example.net', 'contact@echo.example', 'jane.roy@foxtrot.example', 'info@india.example', 'marc.blanc@hotel.example'] } }, data: { email: null } });
  await prisma.setting.deleteMany({ where: { key: { in: ['prospect.providerState', 'prospect.autoSearch'] } } });
  // Seules les recherches de ce fichier doivent tourner (restes éventuels d'un essai interrompu).
  await prisma.prospectSearch.updateMany({ data: { active: false } });
  stub();
});
after(async () => {
  if (skip || !app) return;
  globalThis.fetch = realFetch;
  const ids = (await prisma.company.findMany({ where: mine, select: { id: true } })).map((c) => c.id);
  await prisma.companyEvent.deleteMany({ where: { companyId: { in: ids } } });
  await prisma.company.deleteMany({ where: { id: { in: ids } } });
  await prisma.prospectSearch.deleteMany({ where: mine });
  await prisma.prospectRun.deleteMany({ where: { startedAt: { gte: new Date(Date.now() - 3_600_000) } } });
  await prisma.setting.deleteMany({ where: { key: { in: ['prospect.providerState', 'prospect.autoSearch'] } } });
  await prisma.auditLog.deleteMany({ where: { actorId: { in: [admin.id, editor.id] } } });
  await prisma.user.deleteMany({ where: { id: { in: [admin.id, editor.id] } } });
  await app.close();
});

test('règles : robots.txt et exclusions du registre', { skip }, () => {
  const { disallowed } = require('../dist/prospecting/finder/site');
  const { exclusion } = require('../dist/prospecting/finder/registry-fr');
  assert.deepEqual(disallowed('User-agent: Googlebot\nDisallow: /a\n\nUser-agent: *\nUser-agent: autre\nDisallow: /b\nAllow: /c\n# x\nDisallow:'), ['/b']);
  for (const [r, why] of PAGES['46.90Z'].map((r) => [r, r.nom_raison_sociale.split(' ')[0]])) {
    assert.equal(exclusion(r), { Alpha: null, Beta: null, Gamma: null, Opposee: 'opposition', Partielle: 'partial', Individuel: 'individual', Association: 'not-company' }[why], why);
  }
  assert.equal(exclusion({ ...PAGES['46.90Z'][0], etat_administratif: 'C' }), 'inactive');
});

test('réglages et recherches : lus par l’équipe, écrits par les administrateurs', { skip }, async () => {
  const [s, st] = await call('GET', '/admin/prospect-finder', undefined, editor);
  assert.equal(s, 200);
  assert.equal(st.settings.enabled, false, 'désactivée par défaut');
  assert.equal(st.settings.dailyTarget, 500, 'objectif de la présentation');
  assert.deepEqual(st.providers.map((p) => [p.key, p.configured]), [['site', true], ['hunter', true], ['snov', true], ['apollo', true], ['anymail', true]]);
  assert.equal((await call('PUT', '/admin/prospect-finder/settings', settings(), editor))[0], 403);
  assert.equal((await call('PUT', '/admin/prospect-finder/settings', settings({ providers: ['site', 'site'] })))[0], 400);
  assert.equal((await call('PUT', '/admin/prospect-finder/settings', settings()))[0], 200);
  assert.equal((await call('POST', '/admin/prospect-finder/searches', search({ naf: '4690Z' })))[0], 400, 'code NAF mal écrit');
  assert.equal((await call('POST', '/admin/prospect-finder/searches', search({ sizes: ['99'] })))[0], 400, 'tranche inconnue');
  assert.equal((await call('POST', '/admin/prospect-finder/searches', search(), editor))[0], 403);
  const [p, preview] = await call('POST', '/admin/prospect-finder/preview', search());
  assert.equal(p, 200);
  assert.equal(preview.sample.length, 3, 'sociétés retenues seulement');
  assert.deepEqual(preview.excluded, { inactive: 0, opposition: 1, partial: 1, individual: 1, 'not-company': 1 });
  assert.equal(await prisma.company.count({ where: mine }), 0, 'l’aperçu n’enregistre rien');
});

test('passage : sociétés créées, exclusions, puis adresses par le site et par Hunter', { skip }, async () => {
  const [, s] = await call('POST', '/admin/prospect-finder/searches', search());
  const run = await runAndWait();
  assert.equal(run.created, 3);
  assert.equal(run.excluded, 4);
  assert.equal(run.examined, 7);
  const companies = await prisma.company.findMany({ where: mine, orderBy: { name: 'asc' } });
  assert.deepEqual(companies.map((c) => c.name.split(' ')[0]), ['Alpha', 'Beta', 'Gamma']);
  assert.ok(companies.every((c) => c.siren && c.category === 'distributeurs' && c.status === 'IDENTIFIED' && c.searchId === s.id && c.source === 'Registre public (Sirene)'));

  const [alpha, beta, gamma] = companies;
  assert.equal(alpha.email, 'contact@example.com', 'trouvée sur le site, après que Hunter a donné le domaine');
  assert.equal(alpha.emailSource, 'site');
  assert.equal(alpha.website, 'https://example.com');
  assert.equal(alpha.sourceUrl, 'https://example.com/nous-contacter');
  assert.equal(alpha.legalBasis, 'fr-generique', 'base légale proposée');
  assert.ok(alpha.legalNote.includes('à confirmer'));
  assert.equal(alpha.toComplete, false);
  assert.ok(!calls.site.includes('/prive/contact'), 'robots.txt respecté');
  assert.equal(beta.email, 'info@example.org');
  assert.equal(beta.emailSource, 'hunter');
  assert.equal(gamma.email, null);
  assert.equal(gamma.toComplete, true, 'gardée, à compléter');
  assert.equal(gamma.enrichTries, 1);
  assert.ok(gamma.nextEnrichAt > new Date(Date.now() + 29 * 86_400_000), 'nouvel essai dans 30 jours');
  assert.equal(run.emailsFound, 2);

  const again = await runAndWait();
  assert.equal(again.created, 0, 'recherche entièrement lue : plus rien à prendre');
  assert.ok((await prisma.prospectSearch.findUnique({ where: { id: s.id } })).exhausted);
  const [, list] = await call('GET', '/admin/companies?incomplete=1');
  assert.ok(list.items.some((c) => c.id === gamma.id));
});

test('objectif du jour respecté', { skip }, async () => {
  const today = await prisma.company.count({ where: { source: 'Registre public (Sirene)', createdAt: { gte: new Date(`${new Date(Date.now() + 3_600_000).toISOString().slice(0, 10)}T00:00:00+01:00`) } } });
  await call('PUT', '/admin/prospect-finder/settings', settings({ dailyTarget: today + 1, enrichPerRun: 0 }));
  await call('POST', '/admin/prospect-finder/searches', search({ name: `Commerce ${id}`, naf: '47.11B' }));
  const run = await runAndWait();
  assert.equal(run.created, 1);
  assert.equal(await prisma.company.count({ where: { name: { in: [`Un ${id}`, `Deux ${id}`, `Trois ${id}`] } } }), 1);
  const s = await prisma.prospectSearch.findFirst({ where: { name: `Commerce ${id}` } });
  assert.equal(s.nextPage, 1, 'page à relire au prochain passage');
  assert.equal(s.exhausted, false);
});

test('Hunter épuisé : mis en pause jusqu’à la remise à zéro, puis sauté', { skip }, async () => {
  const c = await prisma.company.create({ data: { name: `Delta ${id}`, country: 'FR', source: 'test', createdBy: 'test', toComplete: true } });
  hunterMode = '429';
  const before = calls.hunter;
  const [s, r] = await call('POST', `/admin/prospect-finder/companies/${c.id}/enrich`, {}, editor);
  assert.equal(s, 200);
  assert.equal(r.found, false);
  assert.ok(r.log.some((l) => l.includes('crédits du mois épuisés')));
  const [, st] = await call('GET', '/admin/prospect-finder');
  assert.equal(st.providers.find((p) => p.key === 'hunter').pause.until.slice(0, 4), '2099');
  const n = calls.hunter;
  assert.equal(n, before + 1);
  await call('POST', `/admin/prospect-finder/companies/${c.id}/enrich`, {});
  assert.equal(calls.hunter, n, 'service en pause : plus appelé');
  assert.equal((await call('POST', `/admin/prospect-finder/companies/${c.id}/enrich`, {}))[0], 200);
  const alpha = await prisma.company.findFirst({ where: { name: `Alpha ${id}` } });
  assert.equal((await call('POST', `/admin/prospect-finder/companies/${alpha.id}/enrich`, {}))[0], 400, 'déjà une adresse');
});

test('Snov.io puis Apollo prennent le relais de Hunter en pause', { skip }, async () => {
  // Hunter est en pause depuis le test précédent (crédits épuisés jusqu'en 2099).
  const apolloBefore = calls.apollo.length;
  const echo = await prisma.company.create({ data: { name: `Echo ${id}`, country: 'FR', source: 'test', createdBy: 'test', toComplete: true } });
  const [, r1] = await call('POST', `/admin/prospect-finder/companies/${echo.id}/enrich`, {});
  assert.equal(r1.found, true);
  const e = await prisma.company.findUnique({ where: { id: echo.id } });
  assert.equal(e.email, 'contact@echo.example', 'générique seulement : l’adresse nominative de Snov.io est ignorée');
  assert.equal(e.emailSource, 'snov');
  assert.equal(e.domain, 'echo.example');
  assert.equal(e.legalBasis, 'fr-generique');
  assert.equal(calls.apollo.length, apolloBefore, 'Apollo pas appelé : Snov.io a trouvé');

  const fox = await prisma.company.create({ data: { name: `Foxtrot ${id}`, country: 'FR', source: 'test', createdBy: 'test', toComplete: true } });
  const [, r2] = await call('POST', `/admin/prospect-finder/companies/${fox.id}/enrich`, {});
  assert.equal(r2.found, true);
  const f = await prisma.company.findUnique({ where: { id: fox.id } });
  assert.equal(f.email, 'jane.roy@foxtrot.example');
  assert.equal(f.emailKind, 'NAMED');
  assert.equal(f.emailSource, 'apollo');
  assert.equal(f.contactName, 'Jane Roy');
  assert.equal(f.contactRole, 'Directrice commerciale', 'fonction connue');
  assert.equal(f.legalBasis, 'fr-nominative');
  assert.deepEqual(calls.apollo.slice(apolloBefore), ['/api/v1/organizations/enrich', '/api/v1/mixed_people/api_search', '/api/v1/people/match']);
});

test('Canada : base « adresse publiée » proposée quand la page est connue', { skip }, async () => {
  const c = await prisma.company.create({ data: { name: `Golf ${id}`, country: 'CA', website: 'https://example.net', domain: 'example.net', source: 'test', createdBy: 'test' } });
  const [, r] = await call('POST', `/admin/prospect-finder/companies/${c.id}/enrich`, {});
  assert.equal(r.found, true);
  const g = await prisma.company.findUnique({ where: { id: c.id } });
  assert.equal(g.email, 'info@example.net');
  assert.equal(g.legalBasis, 'ca-publication');
  assert.equal(g.sourceUrl, 'https://example.net/');
  assert.ok(g.legalNote.includes('aucune mention ne refuse'));
  assert.equal(g.status, 'IDENTIFIED', 'à confirmer par une personne');
});

test('Anymail Finder en dernier : générique d’abord, puis le dirigeant avec sa fonction', { skip }, async () => {
  const before = calls.anymail.length;
  const india = await prisma.company.create({ data: { name: `India ${id}`, country: 'FR', source: 'test', createdBy: 'test', toComplete: true } });
  const [, r1] = await call('POST', `/admin/prospect-finder/companies/${india.id}/enrich`, {});
  assert.equal(r1.found, true);
  const i = await prisma.company.findUnique({ where: { id: india.id } });
  assert.equal(i.email, 'info@india.example');
  assert.equal(i.emailSource, 'anymail');
  assert.equal(i.domain, 'india.example');
  assert.equal(i.legalBasis, 'fr-generique');
  const used = calls.anymail.slice(before);
  assert.deepEqual(used.map((c) => c[0]), ['/v5.1/account', '/v5.1/find-email/company'], 'pas de recherche de dirigeant quand une générique est trouvée');
  assert.equal(used[1][1].email_type, 'generic');

  const hotel = await prisma.company.create({ data: { name: `Hotel ${id}`, country: 'FR', source: 'test', createdBy: 'test', toComplete: true } });
  await call('POST', `/admin/prospect-finder/companies/${hotel.id}/enrich`, {});
  const h = await prisma.company.findUnique({ where: { id: hotel.id } });
  assert.equal(h.email, 'marc.blanc@hotel.example');
  assert.equal(h.emailKind, 'NAMED');
  assert.equal(h.contactRole, 'Gérant');
  assert.equal(h.legalBasis, 'fr-nominative');
  const dm = calls.anymail.filter((c) => c[0] === '/v5.1/find-email/decision-maker').pop();
  assert.deepEqual(dm[1].decision_maker_category, ['ceo'], 'dirigeant seulement');
});

test('un service ajouté après l’enregistrement des réglages se place en dernier', { skip }, async () => {
  await prisma.setting.upsert({ where: { key: 'prospect.autoSearch' }, update: { value: { providers: ['hunter', 'site'] } }, create: { key: 'prospect.autoSearch', value: { providers: ['hunter', 'site'] } } });
  const [, st] = await call('GET', '/admin/prospect-finder');
  assert.deepEqual(st.settings.providers, ['hunter', 'site', 'snov', 'apollo', 'anymail']);
  await prisma.setting.deleteMany({ where: { key: 'prospect.autoSearch' } });
});
