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
const calls = { hunter: 0, site: [] };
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
  await prisma.company.updateMany({ where: { domain: { in: ['example.com', 'example.org'] } }, data: { domain: null } });
  await prisma.company.updateMany({ where: { email: { in: ['contact@example.com', 'info@example.org'] } }, data: { email: null } });
  await prisma.setting.deleteMany({ where: { key: { in: ['prospect.providerState', 'prospect.autoSearch'] } } });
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
  assert.deepEqual(st.providers.map((p) => [p.key, p.configured]), [['site', true], ['hunter', true], ['snov', false], ['apollo', false]]);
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
