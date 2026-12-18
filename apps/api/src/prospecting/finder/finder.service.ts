import { ConflictException, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Company, Prisma, ProspectSearch } from '@prisma/client';
import { PrismaService } from '../../common/prisma.service';
import { checkEmail } from '../email-check';
import { legalBases } from '../prospecting.controller';
import { domainOf } from '../rules';
import { Anymail } from './anymail';
import { Apollo } from './apollo';
import { Hunter, ProviderResult, ProviderUnavailable } from './hunter';
import { companyPage, Exclusion, REGISTRY_SOURCE, searchFrance } from './registry-fr';
import { findOnSite } from './site';
import { Snov } from './snov';

export const AUTHOR = 'Recherche automatique';
export const SETTINGS_KEY = 'prospect.autoSearch';
const STATE_KEY = 'prospect.providerState';
const DAY = 86_400_000;
/** Plusieurs passages par jour au plus, pour ne pas épuiser le registre (7 appels par seconde) ni le serveur. */
const MAX_PAGES_PER_RUN = 200;
const RETRY_DAYS = 30;
const MAX_TRIES = 6;

export type ProviderKey = 'site' | 'hunter' | 'snov' | 'apollo' | 'anymail';
/** Services d'adresses, dans l'ordre choisi le 2026-12-18. Un service sans clé est sauté. */
export const PROVIDERS: Record<ProviderKey, { label: string; env: string[]; ready: boolean; note: string }> = {
  site: { label: 'Site de l’entreprise', env: [], ready: true, note: 'Gratuit. Pages de contact et mentions légales, robots.txt respecté, adresses génériques du domaine seulement. Il faut connaître le site.' },
  hunter: { label: 'Hunter', env: ['HUNTER_API_KEY'], ready: true, note: '50 crédits par mois sur le plan gratuit. Trouve aussi le site à partir du nom.' },
  snov: { label: 'Snov.io', env: ['SNOV_CLIENT_ID', 'SNOV_CLIENT_SECRET'], ready: true, note: 'Trouve le site à partir du nom, puis les adresses génériques seulement. Crédits selon votre plan.' },
  apollo: { label: 'Apollo', env: ['APOLLO_API_KEY'], ready: true, note: 'Plan gratuit avec une adresse professionnelle. Adresses nominatives de personnes dont la fonction est connue.' },
  anymail: { label: 'Anymail Finder', env: ['ANYMAIL_FINDER_API_KEY'], ready: true, note: 'Essai de 7 jours avec 100 crédits. Adresses génériques d\'abord, puis le dirigeant ; crédits dépensés seulement si une adresse valide est trouvée.' },
};

export interface AutoSettings { enabled: boolean; hour: number; dailyTarget: number; enrichPerRun: number; providers: ProviderKey[] }
/** Objectif de 500 entreprises par jour : celui de la présentation. Désactivé tant qu'un administrateur ne l'active pas. */
export const DEFAULT_SETTINGS: AutoSettings = { enabled: false, hour: 6, dailyTarget: 500, enrichPerRun: 100, providers: ['site', 'hunter', 'snov', 'apollo', 'anymail'] };
type State = Partial<Record<ProviderKey, { until: string; reason: string }>>;

/** Jour et heure au Bénin (UTC+1). */
const benin = (d = new Date()) => new Date(d.getTime() + 3_600_000);
const beninDay = (d = new Date()) => benin(d).toISOString().slice(0, 10);
const beninMidnight = () => new Date(`${beninDay()}T00:00:00+01:00`);

@Injectable()
export class FinderService implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger('Prospection');
  private timer?: NodeJS.Timeout;
  running: string | null = null;

  constructor(private prisma: PrismaService) {}

  onModuleInit() {
    if (process.env.PROSPECT_SCHEDULER === 'off') return;
    this.timer = setInterval(() => void this.tick().catch((e) => this.log.error(e)), 10 * 60_000);
    this.timer.unref();
  }
  onModuleDestroy() { if (this.timer) clearInterval(this.timer); }

  async settings(): Promise<AutoSettings> {
    const v = (await this.prisma.setting.findUnique({ where: { key: SETTINGS_KEY } }))?.value as Partial<AutoSettings> | undefined;
    const s = { ...DEFAULT_SETTINGS, ...(v ?? {}) };
    // Un service ajouté après l'enregistrement des réglages se place en dernier.
    return { ...s, providers: [...s.providers, ...DEFAULT_SETTINGS.providers.filter((k) => !s.providers.includes(k))] };
  }
  async state(): Promise<State> {
    return ((await this.prisma.setting.findUnique({ where: { key: STATE_KEY } }))?.value ?? {}) as State;
  }
  private async setState(s: State) {
    await this.prisma.setting.upsert({ where: { key: STATE_KEY }, update: { value: s as Prisma.InputJsonValue }, create: { key: STATE_KEY, value: s as Prisma.InputJsonValue } });
  }

  /** Client du service : les clés restent dans les variables d'environnement. */
  private client(key: Exclude<ProviderKey, 'site'>): { find(t: { domain?: string | null; company: string }): Promise<ProviderResult> } {
    if (key === 'hunter') return new Hunter(process.env.HUNTER_API_KEY!);
    if (key === 'snov') return new Snov(process.env.SNOV_CLIENT_ID!, process.env.SNOV_CLIENT_SECRET!);
    if (key === 'apollo') return new Apollo(process.env.APOLLO_API_KEY!);
    return new Anymail(process.env.ANYMAIL_FINDER_API_KEY!);
  }

  /** Configuré : clé présente et intégration faite. Disponible : configuré et pas en pause (crédits épuisés…). */
  configured(k: ProviderKey) { return PROVIDERS[k].ready && PROVIDERS[k].env.every((e) => !!process.env[e]); }

  /** Toutes les 10 minutes : un passage automatique par jour, à partir de l'heure choisie (heure du Bénin). */
  async tick() {
    const s = await this.settings();
    if (!s.enabled || this.running || benin().getUTCHours() < s.hour) return;
    const last = await this.prisma.prospectRun.findFirst({ where: { trigger: 'AUTO' }, orderBy: { startedAt: 'desc' } });
    if (last && beninDay(last.startedAt) === beninDay()) return;
    await this.run('AUTO');
  }

  /** Lance un passage ; refusé si un autre est en cours. Renvoie l'identifiant du passage sans attendre la fin. */
  async start(trigger: 'AUTO' | 'MANUAL') {
    if (this.running) throw new ConflictException('Un passage est déjà en cours');
    const run = await this.prisma.prospectRun.create({ data: { trigger } });
    this.running = run.id;
    void this.execute(run.id).catch((e) => this.log.error(e)).finally(() => { this.running = null; });
    return run.id;
  }
  async run(trigger: 'AUTO' | 'MANUAL') {
    if (this.running) return;
    const run = await this.prisma.prospectRun.create({ data: { trigger } });
    this.running = run.id;
    try { await this.execute(run.id); } finally { this.running = null; }
  }

  private async execute(runId: string) {
    const s = await this.settings();
    const stats = { examined: 0, created: 0, excluded: 0, duplicates: 0, enriched: 0, emailsFound: 0 };
    const log: string[] = [];
    try {
      const today = await this.prisma.company.count({ where: { source: REGISTRY_SOURCE, createdAt: { gte: beninMidnight() } } });
      let quota = Math.max(0, s.dailyTarget - today);
      if (!quota) log.push(`Objectif du jour déjà atteint (${s.dailyTarget} entreprises).`);
      let pages = 0;
      const searches = await this.prisma.prospectSearch.findMany({ where: { active: true, exhausted: false, country: 'FR' }, orderBy: [{ lastRunAt: 'asc' }, { createdAt: 'asc' }] });
      if (!searches.length && quota) log.push('Aucune recherche active : ajoutez-en une dans Recherche automatique.');
      let open = [...searches];
      while (quota > 0 && open.length && pages < MAX_PAGES_PER_RUN) {
        for (const search of [...open]) {
          if (quota <= 0 || pages >= MAX_PAGES_PER_RUN) break;
          pages++;
          const done = await this.readPage(search, stats, log, quota).catch((e: Error) => { log.push(`« ${search.name} » : ${e.message}`); return 'stop' as const; });
          quota = Math.max(0, s.dailyTarget - today - stats.created);
          if (done !== 'more') open = open.filter((x) => x.id !== search.id);
          await new Promise((r) => setTimeout(r, 200)); // 5 appels par seconde au plus
        }
      }
      await this.enrichQueue(s, stats, log);
    } catch (e) {
      log.push(`Erreur : ${(e as Error).message}`);
    } finally {
      await this.prisma.prospectRun.update({ where: { id: runId }, data: { ...stats, finishedAt: new Date(), log: log.join('\n').slice(0, 20_000) || null } });
    }
  }

  /** Lit une page du registre pour une recherche ; « more » s'il reste des pages. */
  private async readPage(search: ProspectSearch, stats: Record<string, number>, log: string[], quota: number): Promise<'more' | 'end' | 'stop'> {
    const page = await searchFrance(search, search.nextPage);
    stats.examined += page.found.length + Object.values(page.excluded).reduce((a, b) => a + b, 0);
    stats.excluded += Object.values(page.excluded).reduce((a, b) => a + b, 0);
    let created = 0;
    for (const f of page.found) {
      if (created >= quota) break;
      const twin = await this.prisma.company.findFirst({ where: { OR: [{ siren: f.siren }, { name: f.name, country: 'FR', city: f.city }] }, select: { id: true } });
      if (twin) { stats.duplicates++; continue; }
      try {
        await this.prisma.company.create({ data: {
          name: f.name, country: 'FR', city: f.city, siren: f.siren, naf: f.naf, source: REGISTRY_SOURCE, createdBy: AUTHOR,
          category: search.category, service: search.service, searchId: search.id, toComplete: true,
          events: { create: { kind: 'NOTE', authorName: AUTHOR, body: `Trouvée dans le registre public par la recherche « ${search.name} » : ${companyPage(f.siren)}` } },
        } });
        created++; stats.created++;
      } catch (e) {
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') { stats.duplicates++; continue; }
        throw e;
      }
    }
    const last = search.nextPage >= page.pages || page.pages === 0;
    // Si l'objectif est atteint au milieu d'une page, on la relira : les entreprises déjà prises seront des doublons.
    const next = created >= quota && created < page.found.length ? search.nextPage : search.nextPage + 1;
    await this.prisma.prospectSearch.update({ where: { id: search.id }, data: { nextPage: next, exhausted: last && next > search.nextPage, totalFound: page.total, lastRunAt: new Date() } });
    if (last && next > search.nextPage) log.push(`« ${search.name} » : toutes les pages du registre ont été lues.`);
    search.nextPage = next;
    return last ? 'end' : 'more';
  }

  /** Entreprises à compléter : les plus anciennes d'abord, celles dont le prochain essai est arrivé. */
  private async enrichQueue(s: AutoSettings, stats: Record<string, number>, log: string[]) {
    const due = await this.prisma.company.findMany({
      where: { toComplete: true, email: null, enrichTries: { lt: MAX_TRIES }, OR: [{ nextEnrichAt: null }, { nextEnrichAt: { lte: new Date() } }] },
      orderBy: { createdAt: 'asc' }, take: s.enrichPerRun,
    });
    for (const c of due) {
      const r = await this.enrich(c, s, log);
      stats.enriched++;
      if (r) stats.emailsFound++;
    }
  }

  /**
   * Cherche une adresse pour une entreprise, service après service dans l'ordre choisi. Un service sans clé,
   * pas encore branché ou en pause (crédits épuisés) est sauté. Le site ne peut être lu que si son adresse est connue.
   */
  async enrich(c: Company, s?: AutoSettings, log: string[] = []): Promise<boolean> {
    const settings = s ?? (await this.settings());
    const state = await this.state();
    let domain = c.domain ?? domainOf(c.website);
    let learned: string | null = null;
    let siteTried = false;
    const tried: string[] = [];
    const site = async () => {
      siteTried = true; tried.push('site');
      const r = await findOnSite(domain!);
      return r ? { email: r.email, kind: 'GENERIC' as const, page: r.page, by: 'site' as const } : null;
    };
    for (const key of settings.providers) {
      let found: (NonNullable<ProviderResult['found']> & { by: ProviderKey }) | null = null;
      if (key === 'site') { if (domain && !siteTried) found = await site(); }
      else {
        if (!this.configured(key)) continue;
        const pause = state[key];
        if (pause && new Date(pause.until) > new Date()) continue;
        try {
          tried.push(key);
          const r = await this.client(key).find({ domain, company: c.name });
          if (r.domain && !domain) { domain = r.domain.toLowerCase().replace(/^www\./, ''); learned = domain; }
          if (r.found) found = { ...r.found, by: key };
          else if (domain && !siteTried && settings.providers.includes('site')) found = await site();
        } catch (e) {
          if (e instanceof ProviderUnavailable) {
            state[key] = { until: e.until.toISOString(), reason: e.message };
            await this.setState(state);
            if (!log.includes(e.message)) log.push(e.message);
            continue;
          }
          log.push(`${PROVIDERS[key].label} : ${(e as Error).message}`);
          continue;
        }
      }
      if (found && (await this.save(c, found, learned))) return true;
    }
    await this.prisma.company.update({ where: { id: c.id }, data: {
      enrichTries: { increment: 1 }, nextEnrichAt: new Date(Date.now() + RETRY_DAYS * DAY), ...(await this.domainData(c, learned)),
    } });
    if (tried.length) await this.prisma.companyEvent.create({ data: { companyId: c.id, kind: 'NOTE', authorName: AUTHOR, body: `Aucune adresse trouvée (${tried.map((k) => PROVIDERS[k as ProviderKey].label).join(', ')}). Nouvel essai dans ${RETRY_DAYS} jours.` } });
    return false;
  }

  /** Site appris en chemin : gardé seulement s'il n'appartient pas déjà à une autre entreprise. */
  private async domainData(c: Company, learned: string | null) {
    if (!learned || c.domain) return {};
    const other = await this.prisma.company.findFirst({ where: { domain: learned, id: { not: c.id } }, select: { name: true } });
    return other ? {} : { domain: learned, website: c.website ?? `https://${learned}` };
  }

  private async save(c: Company, f: NonNullable<ProviderResult['found']> & { by: ProviderKey }, learned: string | null) {
    const [used, unsub] = await Promise.all([
      this.prisma.company.findFirst({ where: { email: f.email, id: { not: c.id } }, select: { name: true } }),
      this.prisma.unsubscribe.count({ where: { email: f.email } }),
    ]);
    if (used || unsub) {
      await this.prisma.companyEvent.create({ data: { companyId: c.id, kind: 'NOTE', authorName: AUTHOR, body: `Adresse ${f.email} écartée : ${unsub ? 'désinscrite' : `déjà utilisée par ${used!.name}`}.` } });
      return false;
    }
    const bases = await legalBases(this.prisma);
    // France : selon le type d'adresse. Canada : « adresse publiée » seulement si la page où elle figure est connue (décision du 2026-12-18).
    const proposal = c.country === 'FR' ? (f.kind === 'GENERIC' ? 'fr-generique' : 'fr-nominative') : c.country === 'CA' && (f.page || c.sourceUrl) ? 'ca-publication' : null;
    const basis = !c.legalBasis && proposal && bases.some((b) => b.key === proposal) ? proposal : null;
    const check = await checkEmail(f.email).catch(() => ({ result: 'UNKNOWN' as const }));
    const by = PROVIDERS[f.by].label;
    await this.prisma.$transaction([
      this.prisma.company.update({ where: { id: c.id }, data: {
        email: f.email, emailKind: f.kind, emailSource: f.by, emailCheck: check.result, emailCheckedAt: new Date(), toComplete: false, nextEnrichAt: null,
        contactName: c.contactName ?? f.contactName ?? null, contactRole: c.contactRole ?? f.contactRole ?? null,
        sourceUrl: c.sourceUrl ?? f.page?.slice(0, 500) ?? null,
        ...(basis ? { legalBasis: basis, legalNote: basis === 'ca-publication' ? `Proposée par la recherche automatique (adresse publiée, trouvée par ${by}) : vérifiez sur la page qu'aucune mention ne refuse les messages et que l'offre concerne la fonction.` : `Proposée par la recherche automatique (adresse ${f.kind === 'GENERIC' ? 'générique' : 'nominative'} trouvée par ${by}) : à confirmer.` } : {}),
        ...(await this.domainData(c, learned)),
      } }),
      this.prisma.companyEvent.create({ data: { companyId: c.id, kind: 'NOTE', authorName: AUTHOR, body: `Adresse trouvée par ${by} : ${f.email}${f.page ? ` (${f.page})` : ''}.${basis ? ' Base légale proposée, à confirmer avant de passer à « Contact vérifié ».' : ''}` } }),
    ]);
    return true;
  }
}

export const EXCLUSIONS: Record<Exclusion, string> = {
  inactive: 'cessée', opposition: 'opposée à la prospection', partial: 'diffusion partielle', individual: 'entrepreneur individuel', 'not-company': 'pas une société',
};
