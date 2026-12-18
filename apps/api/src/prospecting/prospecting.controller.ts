import { BadRequestException, Body, ConflictException, Controller, Delete, Get, HttpCode, NotFoundException, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { CompanyStatus, Prisma } from '@prisma/client';
import { plainToInstance, Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsDateString, IsEmail, IsEnum, IsIn, IsObject, IsOptional, IsString, MaxLength, MinLength, validate, ValidateIf, ValidateNested } from 'class-validator';
import { Audited } from '../admin/audit';
import { paging } from '../admin/paging';
import { Auth, CurrentUser, JwtUser } from '../common/auth';
import { Trim } from '../common/leads.service';
import { PrismaService } from '../common/prisma.service';
import { checkEmail } from './email-check';
import { prospectSettings } from './compose';
import { blockers, COUNTRIES, Country, DEFAULT_BASES, domainOf, guessKind, LegalBasis, RULES_KEY } from './rules';

const COUNTRY_KEYS = Object.keys(COUNTRIES);
const KINDS = ['GENERIC', 'NAMED'];
/** Ces étapes supposent un contact prêt : adresse vérifiée, base légale complète, pas de désinscription. */
const NEEDS_READY: CompanyStatus[] = ['VERIFIED', 'PREPARED', 'SENT'];

class CompanyDto {
  @Trim() @IsString() @MinLength(1) @MaxLength(160) name: string;
  @IsIn(COUNTRY_KEYS) country: Country;
  @IsOptional() @Trim() @IsString() @MaxLength(120) city?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(300) website?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(160) activity?: string;
  @IsOptional() @ValidateIf((o) => o.email !== '') @Trim() @IsEmail() @MaxLength(190) email?: string;
  @IsOptional() @ValidateIf((o) => o.emailKind !== '') @IsIn(KINDS) emailKind?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(120) contactName?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(120) contactRole?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(60) source?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(500) sourceUrl?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(40) legalBasis?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(500) legalNote?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(5000) notes?: string;
  @IsOptional() @IsIn(['fr', 'en']) locale?: 'fr' | 'en';
  @IsOptional() @ValidateIf((o) => o.category !== '') @IsString() @MaxLength(40) category?: string;
  @IsOptional() @ValidateIf((o) => o.service !== '') @IsString() @MaxLength(40) service?: string;
  /** Créer malgré une entreprise du même nom dans le même pays. */
  @IsOptional() @IsBoolean() force?: boolean;
}
class UpdateDto {
  @IsOptional() @Trim() @IsString() @MinLength(1) @MaxLength(160) name?: string;
  @IsOptional() @IsIn(COUNTRY_KEYS) country?: Country;
  @IsOptional() @Trim() @IsString() @MaxLength(120) city?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(300) website?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(160) activity?: string;
  @IsOptional() @ValidateIf((o) => o.email !== '') @Trim() @IsEmail() @MaxLength(190) email?: string;
  @IsOptional() @ValidateIf((o) => o.emailKind !== '') @IsIn(KINDS) emailKind?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(120) contactName?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(120) contactRole?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(500) sourceUrl?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(40) legalBasis?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(500) legalNote?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(5000) notes?: string;
  @IsOptional() @IsIn(['fr', 'en']) locale?: 'fr' | 'en';
  @IsOptional() @ValidateIf((o) => o.category !== '') @IsString() @MaxLength(40) category?: string;
  @IsOptional() @ValidateIf((o) => o.service !== '') @IsString() @MaxLength(40) service?: string;
  @IsOptional() @IsEnum(CompanyStatus) status?: CompanyStatus;
}
/** Lignes vérifiées une à une : une ligne fausse est écartée sans bloquer le reste du fichier. */
class ImportDto {
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(1000) @IsObject({ each: true }) rows: Record<string, unknown>[];
  @IsOptional() @Trim() @IsString() @MaxLength(60) source?: string;
}
class NoteDto { @Trim() @IsString() @MinLength(1) @MaxLength(5000) body: string }
class TaskDto { @Trim() @IsString() @MinLength(2) @MaxLength(200) title: string; @IsDateString() dueAt: string }
class DoneDto { @IsBoolean() done: boolean }
class LeadDto { @IsIn(['fr', 'en']) locale: 'fr' | 'en' }
class UnsubscribeDto { @Trim() @IsEmail() @MaxLength(190) email: string; @IsOptional() @Trim() @IsString() @MaxLength(300) note?: string }
class BasisDto {
  @Trim() @IsString() @MinLength(2) @MaxLength(40) key: string;
  @IsIn(COUNTRY_KEYS) country: Country;
  @Trim() @IsString() @MinLength(3) @MaxLength(300) label: string;
  @IsArray() @ArrayMinSize(1) @IsIn(KINDS, { each: true }) kinds: ('GENERIC' | 'NAMED')[];
  @IsBoolean() needsSourceUrl: boolean;
  @IsBoolean() needsNote: boolean;
}
class RulesDto { @IsArray() @ArrayMinSize(1) @ArrayMaxSize(50) @ValidateNested({ each: true }) @Type(() => BasisDto) bases: BasisDto[] }

const IMPORT_FIELDS: Record<string, string> = { name: 'nom', country: 'pays (FR, BE ou CA)', city: 'ville', website: 'site', activity: 'secteur', email: 'email', emailKind: 'type (GENERIC ou NAMED)', contactName: 'responsable', contactRole: 'fonction', sourceUrl: 'page_source', legalBasis: 'base_legale', legalNote: 'precision' };
const empty = (v?: string) => (v === undefined ? undefined : v.trim() || null);
const author = async (prisma: PrismaService, user: JwtUser) => {
  const u = await prisma.user.findUnique({ where: { id: user.sub }, select: { firstName: true, lastName: true } });
  return u ? `${u.firstName} ${u.lastName ?? ''}`.trim() : '?';
};

/** Catégorie et service : clés des listes de Admin › Modèles d'emails. */
async function checkLists(prisma: PrismaService, dto: { category?: string; service?: string }) {
  if (!dto.category && !dto.service) return;
  const s = await prospectSettings(prisma);
  if (dto.category && !s.categories.some((x) => x.key === dto.category)) throw new BadRequestException(`Catégorie inconnue : ${dto.category}`);
  if (dto.service && !s.services.some((x) => x.key === dto.service)) throw new BadRequestException(`Service inconnu : ${dto.service}`);
}

/** Bases légales en vigueur : celles de l'admin, sinon la liste validée par défaut. */
export async function legalBases(prisma: PrismaService): Promise<LegalBasis[]> {
  const v = (await prisma.setting.findUnique({ where: { key: RULES_KEY } }))?.value;
  return Array.isArray(v) && v.length ? (v as unknown as LegalBasis[]) : DEFAULT_BASES;
}

@Auth() @Audited('entreprise prospectée', 'company')
@Controller('admin/companies')
export class CompaniesAdminController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async list(@Query('status') status?: string, @Query('country') country?: string, @Query('q') q?: string, @Query('due') due?: string, @Query('page') page?: string, @Query('incomplete') incomplete?: string) {
    const text = q?.trim().slice(0, 100);
    const where: Prisma.CompanyWhereInput = {
      ...(status && status in CompanyStatus ? { status: status as CompanyStatus } : {}),
      ...(country && COUNTRY_KEYS.includes(country) ? { country } : {}),
      ...(text ? { OR: [{ name: { contains: text } }, { email: { contains: text } }, { domain: { contains: text } }, { city: { contains: text } }, { contactName: { contains: text } }] } : {}),
      ...(due === '1' ? { tasks: { some: { doneAt: null, dueAt: { lte: new Date() } } } } : {}),
      ...(incomplete === '1' ? { toComplete: true, email: null } : {}),
    };
    const [items, total, counts, dueCount, incompleteCount] = await Promise.all([
      this.prisma.company.findMany({
        where, orderBy: { updatedAt: 'desc' }, ...paging(page),
        select: { id: true, name: true, country: true, city: true, email: true, emailCheck: true, status: true, legalBasis: true, updatedAt: true, toComplete: true, tasks: { where: { doneAt: null }, orderBy: { dueAt: 'asc' }, take: 1, select: { dueAt: true, title: true } } },
      }),
      this.prisma.company.count({ where }),
      this.prisma.company.groupBy({ by: ['status'], _count: true }),
      this.prisma.company.count({ where: { tasks: { some: { doneAt: null, dueAt: { lte: new Date() } } } } }),
      this.prisma.company.count({ where: { toComplete: true, email: null } }),
    ]);
    return { items, total, counts: Object.fromEntries(counts.map((c) => [c.status, c._count])), due: dueCount, incomplete: incompleteCount };
  }

  @Get(':id')
  async get(@Param('id') id: string) {
    const c = await this.prisma.company.findUnique({
      where: { id },
      include: { events: { orderBy: { createdAt: 'desc' }, take: 200 }, tasks: { orderBy: [{ doneAt: 'asc' }, { dueAt: 'asc' }] }, lead: { select: { id: true, name: true, status: true } } },
    });
    if (!c) throw new NotFoundException('Entreprise introuvable');
    const unsubscribed = !!c.email && !!(await this.prisma.unsubscribe.count({ where: { email: c.email } }));
    return { ...c, unsubscribed, blockers: blockers(c, await legalBases(this.prisma), unsubscribed) };
  }

  @Post()
  async create(@Body() dto: CompanyDto, @CurrentUser() user: JwtUser) {
    const by = await author(this.prisma, user);
    const r = await this.insert(dto, dto.source || 'Saisie manuelle', by, !!dto.force);
    if ('duplicate' in r) throw new ConflictException({ message: r.duplicate, id: r.id });
    return { id: r.id };
  }

  /** Import d'un fichier (déjà lu par le navigateur) : les doublons sont écartés, jamais fusionnés. */
  @HttpCode(200) @Post('import')
  async import(@Body() dto: ImportDto, @CurrentUser() user: JwtUser) {
    const by = await author(this.prisma, user);
    // « duplicates » : lignes écartées (doublon ou base légale inconnue), numérotées comme dans le fichier (ligne 1 : titres).
    const report = { created: 0, duplicates: [] as { line: number; reason: string }[] };
    for (const [i, row] of dto.rows.entries()) {
      const line = plainToInstance(CompanyDto, { ...row, force: undefined });
      const wrong = await validate(line, { whitelist: true });
      if (wrong.length) {
        report.duplicates.push({ line: i + 2, reason: `${IMPORT_FIELDS[wrong[0].property] ?? wrong[0].property} invalide` });
        continue;
      }
      try {
        const r = await this.insert(line, dto.source || 'Import CSV', by, false);
        if ('duplicate' in r) report.duplicates.push({ line: i + 2, reason: r.duplicate });
        else report.created++;
      } catch (e) {
        if (!(e instanceof BadRequestException)) throw e;
        report.duplicates.push({ line: i + 2, reason: e.message });
      }
    }
    return report;
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateDto, @CurrentUser() user: JwtUser) {
    const c = await this.prisma.company.findUnique({ where: { id } });
    if (!c) throw new NotFoundException('Entreprise introuvable');
    const email = dto.email === undefined ? c.email : empty(dto.email)?.toLowerCase() ?? null;
    const domain = dto.website === undefined ? c.domain : domainOf(dto.website);
    const data: Prisma.CompanyUpdateInput = {
      name: dto.name, country: dto.country, city: empty(dto.city), website: empty(dto.website), domain: dto.website === undefined ? undefined : domain,
      activity: empty(dto.activity), contactName: empty(dto.contactName), contactRole: empty(dto.contactRole), sourceUrl: empty(dto.sourceUrl),
      legalBasis: empty(dto.legalBasis), legalNote: empty(dto.legalNote), notes: empty(dto.notes),
      locale: dto.locale, category: empty(dto.category), service: empty(dto.service),
      emailKind: dto.emailKind === undefined ? undefined : empty(dto.emailKind) ?? (email ? guessKind(email) : null),
      // Nouvelle adresse : la vérification précédente ne vaut plus.
      ...(email !== c.email ? { email, ...(email ? { toComplete: false, nextEnrichAt: null } : {}), emailCheck: 'UNCHECKED', emailCheckedAt: null, emailKind: empty(dto.emailKind) ?? (email ? guessKind(email) : null) } : {}),
    };
    const next = { ...c, ...Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined)) } as typeof c;
    if (dto.legalBasis && !(await legalBases(this.prisma)).some((b) => b.key === dto.legalBasis)) throw new BadRequestException('Base légale inconnue');
    await checkLists(this.prisma, dto);
    if (dto.status && dto.status !== c.status && NEEDS_READY.includes(dto.status)) {
      const unsubscribed = !!next.email && !!(await this.prisma.unsubscribe.count({ where: { email: next.email } }));
      const left = blockers(next, await legalBases(this.prisma), unsubscribed);
      if (left.length) throw new BadRequestException(`Contact pas encore prêt : ${left.join(' ; ')}`);
    }
    const by = await author(this.prisma, user);
    try {
      await this.prisma.$transaction([
        this.prisma.company.update({ where: { id }, data: { ...data, status: dto.status } }),
        ...(dto.status && dto.status !== c.status ? [this.prisma.companyEvent.create({ data: { companyId: id, kind: 'STATUS', body: `${c.status}>${dto.status}`, authorName: by } })] : []),
      ]);
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new ConflictException('Une autre entreprise a déjà cette adresse email ou ce site');
      throw e;
    }
    return { ok: true };
  }

  /** Vérification technique de l'adresse (syntaxe et serveur de messagerie). */
  @HttpCode(200) @Post(':id/check')
  async check(@Param('id') id: string, @CurrentUser() user: JwtUser) {
    const c = await this.prisma.company.findUnique({ where: { id }, select: { email: true } });
    if (!c) throw new NotFoundException('Entreprise introuvable');
    if (!c.email) throw new BadRequestException('Aucune adresse email à vérifier');
    const r = await checkEmail(c.email);
    await this.prisma.$transaction([
      this.prisma.company.update({ where: { id }, data: { emailCheck: r.result, emailCheckedAt: new Date() } }),
      this.prisma.companyEvent.create({ data: { companyId: id, kind: 'CHECK', body: `${c.email} : ${r.detail}`, authorName: await author(this.prisma, user) } }),
    ]);
    return r;
  }

  @Audited('note') @Post(':id/notes')
  async note(@Param('id') id: string, @Body() dto: NoteDto, @CurrentUser() user: JwtUser) {
    await this.exists(id);
    return this.prisma.companyEvent.create({ data: { companyId: id, kind: 'NOTE', body: dto.body, authorName: await author(this.prisma, user) } });
  }

  @Audited('rappel') @Post(':id/tasks')
  async task(@Param('id') id: string, @Body() dto: TaskDto) {
    await this.exists(id);
    return this.prisma.companyTask.create({ data: { companyId: id, title: dto.title, dueAt: new Date(dto.dueAt) } });
  }

  /** L'entreprise a répondu : elle devient un prospect de l'admin (devis, rendez-vous, paiements). */
  @Post(':id/lead')
  async toLead(@Param('id') id: string, @Body() dto: LeadDto, @CurrentUser() user: JwtUser) {
    const c = await this.prisma.company.findUnique({ where: { id } });
    if (!c) throw new NotFoundException('Entreprise introuvable');
    if (c.leadId) return { id: c.leadId };
    if (!c.email) throw new BadRequestException('Ajoutez d’abord l’adresse email du contact');
    const by = await author(this.prisma, user);
    const lead = await this.prisma.$transaction(async (tx) => {
      const l = await tx.lead.create({ data: { name: c.contactName || c.name, email: c.email!, company: c.name, sector: c.activity?.slice(0, 80) ?? null, source: 'PROSPECTION', locale: dto.locale, status: 'CONTACTED' } });
      await tx.leadEvent.create({ data: { leadId: l.id, kind: 'NOTE', body: `Issu de la prospection : ${c.name}${c.city ? `, ${c.city}` : ''} (${COUNTRIES[c.country as Country] ?? c.country}).`, authorName: by } });
      const replied = ['IDENTIFIED', 'VERIFIED', 'PREPARED', 'SENT', 'FOLLOW_UP'].includes(c.status);
      await tx.company.update({ where: { id }, data: { leadId: l.id, ...(replied ? { status: 'REPLIED' } : {}) } });
      if (replied) await tx.companyEvent.create({ data: { companyId: id, kind: 'STATUS', body: `${c.status}>REPLIED`, authorName: by } });
      await tx.companyEvent.create({ data: { companyId: id, kind: 'NOTE', body: 'Fiche prospect créée dans l’admin.', authorName: by } });
      return l;
    });
    return { id: lead.id };
  }

  /** Effacement complet (demande d'une personne, erreur de saisie). Une désinscription, elle, reste enregistrée. */
  @Auth('ADMIN') @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.exists(id);
    await this.prisma.$transaction([
      this.prisma.companyEvent.deleteMany({ where: { companyId: id } }),
      this.prisma.companyTask.deleteMany({ where: { companyId: id } }),
      this.prisma.company.delete({ where: { id } }),
    ]);
    return { ok: true };
  }

  private async exists(id: string) {
    if (!(await this.prisma.company.count({ where: { id } }))) throw new NotFoundException('Entreprise introuvable');
  }

  /** Doublon : même adresse, même site, ou même nom dans le même pays (sauf « force »). */
  private async insert(dto: CompanyDto, source: string, by: string, force: boolean): Promise<{ id: string } | { duplicate: string; id: string }> {
    const email = empty(dto.email)?.toLowerCase() ?? null;
    const domain = domainOf(dto.website);
    const same = await this.prisma.company.findFirst({
      where: { OR: [...(email ? [{ email }] : []), ...(domain ? [{ domain }] : []), ...(force ? [] : [{ name: dto.name.trim(), country: dto.country }])] },
      select: { id: true, name: true, email: true, domain: true },
    });
    if (same) {
      const why = email && same.email === email ? `adresse ${email} déjà enregistrée` : domain && same.domain === domain ? `site ${domain} déjà enregistré` : `${same.name} existe déjà dans ce pays`;
      return { duplicate: `${why} (${same.name})`, id: same.id };
    }
    if (dto.legalBasis && !(await legalBases(this.prisma)).some((b) => b.key === dto.legalBasis)) throw new BadRequestException(`Base légale inconnue : ${dto.legalBasis}`);
    await checkLists(this.prisma, dto);
    try {
      const c = await this.prisma.company.create({
        data: {
          name: dto.name.trim(), country: dto.country, city: empty(dto.city), website: empty(dto.website), domain, activity: empty(dto.activity),
          email, emailKind: empty(dto.emailKind) ?? (email ? guessKind(email) : null), contactName: empty(dto.contactName), contactRole: empty(dto.contactRole),
          source: source.slice(0, 60), sourceUrl: empty(dto.sourceUrl), legalBasis: empty(dto.legalBasis), legalNote: empty(dto.legalNote), notes: empty(dto.notes), createdBy: by,
          locale: dto.locale ?? 'fr', category: empty(dto.category) ?? null, service: empty(dto.service) ?? null,
          events: { create: { kind: 'NOTE', body: `Ajoutée (${source}).`, authorName: by } },
        },
        select: { id: true },
      });
      return c;
    } catch (e) {
      // Deux lignes identiques dans le même import, ou ajout simultané.
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return { duplicate: 'adresse ou site déjà enregistré', id: '' };
      throw e;
    }
  }
}

@Auth() @Audited('rappel', 'companyTask')
@Controller('admin/company-tasks')
export class CompanyTasksController {
  constructor(private prisma: PrismaService) {}

  @Patch(':id')
  async done(@Param('id') id: string, @Body() dto: DoneDto) {
    await this.prisma.companyTask.updateMany({ where: { id }, data: { doneAt: dto.done ? new Date() : null } });
    return { ok: true };
  }
  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.prisma.companyTask.deleteMany({ where: { id } });
    return { ok: true };
  }
}

/** Liste des désinscrits : jamais vidée. Toute adresse présente bloque la préparation d'un email. */
@Auth() @Audited('désinscription')
@Controller('admin/unsubscribes')
export class UnsubscribesAdminController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async list(@Query('q') q?: string, @Query('page') page?: string) {
    const where = q?.trim() ? { email: { contains: q.trim().toLowerCase().slice(0, 100) } } : {};
    const [items, total] = await Promise.all([this.prisma.unsubscribe.findMany({ where, orderBy: { createdAt: 'desc' }, ...paging(page) }), this.prisma.unsubscribe.count({ where })]);
    return { items, total };
  }

  /** Demande reçue par email ou par téléphone : l'entreprise passe à « non intéressé ». */
  @Post()
  async add(@Body() dto: UnsubscribeDto, @CurrentUser() user: JwtUser) {
    const email = dto.email.toLowerCase();
    const by = await author(this.prisma, user);
    return unsubscribe(this.prisma, email, 'MANUAL', by, dto.note);
  }
}

/** Inscrit une adresse dans la liste des désinscrits et clôt les entreprises qui l'utilisent. Sans effet si elle y est déjà. */
export async function unsubscribe(prisma: PrismaService, email: string, origin: 'LINK' | 'REPLY' | 'MANUAL', by: string | null, note?: string) {
  const known = await prisma.unsubscribe.findUnique({ where: { email } });
  if (known) return { ok: true, already: true };
  const companies = await prisma.company.findMany({ where: { email }, select: { id: true, status: true } });
  await prisma.$transaction([
    prisma.unsubscribe.create({ data: { email, origin, note: note || null, createdBy: by } }),
    ...companies.flatMap((c) => [
      prisma.company.update({ where: { id: c.id }, data: { status: 'NOT_INTERESTED' } }),
      prisma.companyEvent.create({ data: { companyId: c.id, kind: 'STATUS', body: `${c.status}>NOT_INTERESTED`, authorName: by ?? 'Lien de désinscription' } }),
      prisma.companyEvent.create({ data: { companyId: c.id, kind: 'NOTE', body: 'Désinscription : cette adresse ne doit plus être sollicitée.', authorName: by ?? 'Lien de désinscription' } }),
    ]),
  ]);
  return { ok: true, already: false };
}

/** Bases légales par pays : lues par l'équipe, modifiées par les administrateurs. */
@Auth() @Audited('règles de prospection')
@Controller('admin/prospecting/rules')
export class ProspectingRulesController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async get() {
    const { categories, services } = await prospectSettings(this.prisma);
    return { bases: await legalBases(this.prisma), countries: COUNTRIES, isDefault: !(await this.prisma.setting.count({ where: { key: RULES_KEY } })), categories, services };
  }

  @Auth('ADMIN') @Put()
  async put(@Body() dto: RulesDto) {
    const keys = dto.bases.map((b) => b.key);
    if (new Set(keys).size !== keys.length) throw new BadRequestException('Deux bases légales ont la même clé');
    const used = await this.prisma.company.findMany({ where: { legalBasis: { notIn: keys, not: null } }, distinct: ['legalBasis'], select: { legalBasis: true } });
    if (used.length) throw new BadRequestException(`Base encore utilisée par des entreprises : ${used.map((u) => u.legalBasis).join(', ')}`);
    const value = dto.bases.map((b) => ({ key: b.key, country: b.country, label: b.label, kinds: [...new Set(b.kinds)], needsSourceUrl: b.needsSourceUrl, needsNote: b.needsNote }));
    await this.prisma.setting.upsert({ where: { key: RULES_KEY }, update: { value }, create: { key: RULES_KEY, value } });
    return { ok: true };
  }
}

export const PROSPECTING_CONTROLLERS = [CompaniesAdminController, CompanyTasksController, UnsubscribesAdminController, ProspectingRulesController];
