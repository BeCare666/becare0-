import { BadRequestException, Body, ConflictException, Controller, Delete, Get, HttpCode, Module, NotFoundException, Param, Post, Put, Query } from '@nestjs/common';
import { Prisma, TemplateKind } from '@prisma/client';
import { Throttle } from '@nestjs/throttler';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsEmail, IsEnum, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength, ValidateIf, ValidateNested } from 'class-validator';
import { Audited } from '../admin/audit';
import { Auth, CurrentUser, JwtUser } from '../common/auth';
import { Trim } from '../common/leads.service';
import { PrismaService } from '../common/prisma.service';
import { SettingsService } from '../common/settings.service';
import { MailService } from '../mail/mail.service';
import { newToken, publicPath } from '../payments/payments.service';
import { fill, footer, gmailUrl, prospectSettings, SETTINGS, VARIABLES } from './compose';
import { legalBases, unsubscribe } from './prospecting.controller';
import { blockers } from './rules';

class TemplateDto {
  @Trim() @IsString() @MinLength(2) @MaxLength(120) name: string;
  @IsEnum(TemplateKind) kind: TemplateKind;
  @IsOptional() @ValidateIf((o) => o.category !== null) @IsString() @MaxLength(40) category?: string | null;
  @IsOptional() @ValidateIf((o) => o.service !== null) @IsString() @MaxLength(40) service?: string | null;
  @Trim() @IsString() @MinLength(2) @MaxLength(200) subjectFr: string;
  @Trim() @IsString() @MinLength(10) @MaxLength(5000) bodyFr: string;
  @Trim() @IsString() @MinLength(2) @MaxLength(200) subjectEn: string;
  @Trim() @IsString() @MinLength(10) @MaxLength(5000) bodyEn: string;
  @IsBoolean() active: boolean;
}
class ItemDto { @Matches(/^[a-z0-9-]{2,40}$/) key: string; @Trim() @IsString() @MinLength(2) @MaxLength(120) label: string }
class ProspectSettingsDto {
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(50) @ValidateNested({ each: true }) @Type(() => ItemDto) categories: ItemDto[];
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(50) @ValidateNested({ each: true }) @Type(() => ItemDto) services: ItemDto[];
  /** Compte Gmail d'envoi (facultatif). */
  @IsOptional() @ValidateIf((o) => o.sender !== '' && o.sender !== null) @IsEmail() @MaxLength(190) sender?: string | null;
  /** Emails préparés au plus par jour (facultatif). */
  @IsOptional() @ValidateIf((o) => o.dailyLimit !== null) @IsInt() @Min(1) @Max(1000) dailyLimit?: number | null;
}
class PreviewDto { @IsString() companyId: string; @IsString() templateId: string }
class PrepareDto { @IsString() templateId: string }


const author = async (prisma: PrismaService, user: JwtUser) => {
  const u = await prisma.user.findUnique({ where: { id: user.sub }, select: { firstName: true, lastName: true } });
  return u ? `${u.firstName} ${u.lastName ?? ''}`.trim() : '?';
};
/** Début du jour au Bénin (UTC+1). */
const beninMidnight = () => new Date(`${new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Porto-Novo' }).format(new Date())}T00:00:00+01:00`);
/** Après ces étapes, on ne sollicite plus : l'échange continue à la main. */
const CLOSED = ['REPLIED', 'MEETING', 'PROPOSAL', 'SIGNED', 'NOT_INTERESTED'];

@Auth() @Audited('modèle d’email', 'emailTemplate')
@Controller('admin/email-templates')
export class EmailTemplatesController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async list() {
    const [items, settings] = await Promise.all([
      this.prisma.emailTemplate.findMany({ orderBy: [{ kind: 'asc' }, { name: 'asc' }], include: { _count: { select: { emails: true } } } }),
      prospectSettings(this.prisma),
    ]);
    return { items, variables: VARIABLES, ...settings };
  }

  @Auth('ADMIN') @Post()
  async create(@Body() dto: TemplateDto) {
    await this.checkKeys(dto);
    return this.prisma.emailTemplate.create({ data: { ...dto, category: dto.category || null, service: dto.service || null }, select: { id: true } });
  }

  @Auth('ADMIN') @Put(':id')
  async update(@Param('id') id: string, @Body() dto: TemplateDto) {
    if (!(await this.prisma.emailTemplate.count({ where: { id } }))) throw new NotFoundException('Modèle introuvable');
    await this.checkKeys(dto);
    await this.prisma.emailTemplate.update({ where: { id }, data: { ...dto, category: dto.category || null, service: dto.service || null } });
    return { ok: true };
  }

  /** Un modèle déjà utilisé se désactive : les emails préparés gardent leur texte. */
  @Auth('ADMIN') @Delete(':id')
  async remove(@Param('id') id: string) {
    const used = await this.prisma.companyEmail.count({ where: { templateId: id } });
    if (used) throw new ConflictException('Ce modèle a déjà servi : désactivez-le plutôt');
    await this.prisma.emailTemplate.deleteMany({ where: { id } });
    return { ok: true };
  }

  /** Aperçu d'un modèle pour une entreprise : texte final et ce qui bloquerait la préparation. */
  @HttpCode(200) @Post('preview')
  async preview(@Body() dto: PreviewDto) {
    const [c, t] = await Promise.all([this.prisma.company.findUnique({ where: { id: dto.companyId } }), this.prisma.emailTemplate.findUnique({ where: { id: dto.templateId } })]);
    if (!c || !t) throw new NotFoundException('Entreprise ou modèle introuvable');
    return compose(this.prisma, c, t, 'https://…/desinscription/…');
  }

  @Auth('ADMIN') @Put('settings/all')
  async settings(@Body() dto: ProspectSettingsDto) {
    for (const [name, list] of [['catégories', dto.categories], ['services', dto.services]] as const) {
      const keys = list.map((x) => x.key);
      if (new Set(keys).size !== keys.length) throw new BadRequestException(`Deux ${name} ont la même clé`);
    }
    const keep = async (key: string, value: unknown) => (value === null || value === undefined || value === ''
      ? this.prisma.setting.deleteMany({ where: { key } })
      : this.prisma.setting.upsert({ where: { key }, update: { value: value as Prisma.InputJsonValue }, create: { key, value: value as Prisma.InputJsonValue } }));
    await keep(SETTINGS.categories, dto.categories);
    await keep(SETTINGS.services, dto.services);
    await keep(SETTINGS.sender, dto.sender?.toLowerCase());
    await keep(SETTINGS.dailyLimit, dto.dailyLimit);
    return { ok: true };
  }

  private async checkKeys(dto: TemplateDto) {
    const s = await prospectSettings(this.prisma);
    if (dto.category && !s.categories.some((x) => x.key === dto.category)) throw new BadRequestException('Catégorie inconnue');
    if (dto.service && !s.services.some((x) => x.key === dto.service)) throw new BadRequestException('Service inconnu');
    const problems = new Set<string>();
    const sample = { name: 'x', city: 'x', country: 'FR', contactName: 'x', contactRole: 'x', activity: 'x', website: 'x' };
    for (const text of [dto.subjectFr, dto.bodyFr, dto.subjectEn, dto.bodyEn]) fill(text, sample, 'fr', problems);
    if (problems.size) throw new BadRequestException([...problems][0]);
  }
}

/** Texte final d'un email : modèle rempli, identification de BeCare et lien de désinscription. */
async function compose(prisma: PrismaService, c: Prisma.CompanyGetPayload<object>, t: Prisma.EmailTemplateGetPayload<object>, unsubscribeUrl: string) {
  const locale = c.locale === 'en' ? 'en' : 'fr';
  const problems = new Set<string>();
  const subject = fill(locale === 'en' ? t.subjectEn : t.subjectFr, c, locale, problems);
  const body = fill(locale === 'en' ? t.bodyEn : t.bodyFr, c, locale, problems);
  const legal = await new SettingsService(prisma).publicValues();
  const site = (process.env.WEB_URL || 'http://localhost:3000').split(',')[0];
  return { locale, subject, body: `${body.trim()}\n\n${footer(legal, site, unsubscribeUrl, locale, problems)}`, problems: [...problems] };
}

@Auth() @Audited('email de prospection')
@Controller('admin')
export class CompanyEmailsController {
  constructor(private prisma: PrismaService, private mail: MailService) {}

  /** Modèles possibles pour cette entreprise : le bon type, puis les plus précis (catégorie et service) d'abord. */
  @Get('companies/:id/templates')
  async templates(@Param('id') id: string) {
    const c = await this.prisma.company.findUnique({ where: { id } });
    if (!c) throw new NotFoundException('Entreprise introuvable');
    const kind: TemplateKind = c.sentCount > 0 ? 'FOLLOW_UP' : 'FIRST';
    const items = await this.prisma.emailTemplate.findMany({
      where: { active: true, kind, AND: [{ OR: [{ category: null }, { category: c.category }] }, { OR: [{ service: null }, { service: c.service }] }] },
      select: { id: true, name: true, category: true, service: true },
    });
    const score = (t: { category: string | null; service: string | null }) => (t.category ? 2 : 0) + (t.service ? 1 : 0);
    const pending = await this.prisma.companyEmail.findFirst({ where: { companyId: id, status: 'PREPARED' }, orderBy: { createdAt: 'desc' } });
    return { kind, items: items.sort((a, b) => score(b) - score(a)), pending: pending && { ...pending, gmail: gmailUrl(pending.to, pending.subject, pending.body, (await prospectSettings(this.prisma)).sender) } };
  }

  /** Prépare l'email et renvoie l'adresse de la fenêtre Gmail. Rien n'est envoyé par BeCare : la personne relit et envoie depuis Gmail. */
  @Post('companies/:id/prepare')
  async prepare(@Param('id') id: string, @Body() dto: PrepareDto, @CurrentUser() user: JwtUser) {
    const c = await this.prisma.company.findUnique({ where: { id } });
    if (!c) throw new NotFoundException('Entreprise introuvable');
    const t = await this.prisma.emailTemplate.findUnique({ where: { id: dto.templateId } });
    if (!t?.active) throw new BadRequestException('Modèle introuvable ou désactivé');
    const kind: TemplateKind = c.sentCount > 0 ? 'FOLLOW_UP' : 'FIRST';
    if (t.kind !== kind) throw new BadRequestException(kind === 'FIRST' ? 'Aucun email n’a encore été envoyé : choisissez un modèle de premier contact' : 'Un premier email a déjà été envoyé : choisissez un modèle de relance');
    if (CLOSED.includes(c.status)) throw new BadRequestException('L’entreprise a répondu ou ne souhaite plus être sollicitée : poursuivez l’échange à la main');
    if (kind === 'FIRST' && !['VERIFIED', 'PREPARED'].includes(c.status)) throw new BadRequestException('Passez d’abord l’entreprise à « Contact vérifié »');
    if (await this.prisma.companyEmail.count({ where: { companyId: id, status: 'PREPARED' } })) throw new ConflictException('Un email préparé attend déjà : marquez-le envoyé ou annulez-le');
    const unsubscribed = !!c.email && !!(await this.prisma.unsubscribe.count({ where: { email: c.email } }));
    const left = blockers(c, await legalBases(this.prisma), unsubscribed);
    if (left.length) throw new BadRequestException(`Contact pas encore prêt : ${left.join(' ; ')}`);
    const settings = await prospectSettings(this.prisma);
    if (settings.dailyLimit) {
      const today = await this.prisma.companyEmail.count({ where: { status: { in: ['PREPARED', 'SENT'] }, createdAt: { gte: beninMidnight() } } });
      if (today >= settings.dailyLimit) throw new BadRequestException(`Limite du jour atteinte (${settings.dailyLimit} emails) : reprenez demain`);
    }
    const token = c.unsubToken ?? newToken();
    const locale = c.locale === 'en' ? 'en' : 'fr';
    const e = await compose(this.prisma, c, t, `${this.mail.web}${publicPath(locale, `/desinscription/${token}`)}`);
    if (e.problems.length) throw new BadRequestException(e.problems.join(' ; '));
    const by = await author(this.prisma, user);
    const [row] = await this.prisma.$transaction([
      this.prisma.companyEmail.create({ data: { companyId: id, templateId: t.id, kind, locale, to: c.email!, subject: e.subject.slice(0, 250), body: e.body, preparedBy: by } }),
      this.prisma.company.update({ where: { id }, data: { unsubToken: token, ...(kind === 'FIRST' ? { status: 'PREPARED' } : {}) } }),
      ...(kind === 'FIRST' && c.status !== 'PREPARED' ? [this.prisma.companyEvent.create({ data: { companyId: id, kind: 'STATUS', body: `${c.status}>PREPARED`, authorName: by } })] : []),
      this.prisma.companyEvent.create({ data: { companyId: id, kind: 'EMAIL', body: `${kind === 'FIRST' ? 'Premier email' : 'Relance'} préparé : « ${e.subject} » (modèle ${t.name}), par ${by}`, authorName: by } }),
    ]);
    return { id: row.id, subject: e.subject, body: e.body, gmail: gmailUrl(c.email!, e.subject, e.body, settings.sender) };
  }

  /** La personne a cliqué « Envoyer » dans Gmail. */
  @HttpCode(200) @Post('company-emails/:id/sent')
  async sent(@Param('id') id: string, @CurrentUser() user: JwtUser) {
    const e = await this.prisma.companyEmail.findUnique({ where: { id }, include: { company: true } });
    if (!e) throw new NotFoundException('Email introuvable');
    if (e.status !== 'PREPARED') throw new BadRequestException('Cet email n’est plus en attente');
    const by = await author(this.prisma, user);
    const at = new Date();
    await this.prisma.$transaction([
      this.prisma.companyEmail.update({ where: { id }, data: { status: 'SENT', sentAt: at, sentBy: by } }),
      this.prisma.company.update({ where: { id: e.companyId }, data: { status: 'SENT', sentCount: { increment: 1 }, lastSentAt: at } }),
      ...(e.company.status !== 'SENT' ? [this.prisma.companyEvent.create({ data: { companyId: e.companyId, kind: 'STATUS', body: `${e.company.status}>SENT`, authorName: by } })] : []),
      this.prisma.companyEvent.create({ data: { companyId: e.companyId, kind: 'EMAIL', body: `${e.kind === 'FIRST' ? 'Premier email' : 'Relance'} envoyé depuis Gmail : « ${e.subject} », par ${by}`, authorName: by } }),
    ]);
    return { ok: true };
  }

  /** Email non envoyé : l'entreprise revient à l'étape d'avant. */
  @HttpCode(200) @Post('company-emails/:id/cancel')
  async cancel(@Param('id') id: string, @CurrentUser() user: JwtUser) {
    const e = await this.prisma.companyEmail.findUnique({ where: { id }, include: { company: true } });
    if (!e) throw new NotFoundException('Email introuvable');
    if (e.status !== 'PREPARED') throw new BadRequestException('Cet email n’est plus en attente');
    const by = await author(this.prisma, user);
    const back = e.kind === 'FIRST' && e.company.status === 'PREPARED';
    await this.prisma.$transaction([
      this.prisma.companyEmail.update({ where: { id }, data: { status: 'CANCELLED' } }),
      ...(back ? [this.prisma.company.update({ where: { id: e.companyId }, data: { status: 'VERIFIED' } }), this.prisma.companyEvent.create({ data: { companyId: e.companyId, kind: 'STATUS', body: 'PREPARED>VERIFIED', authorName: by } })] : []),
      this.prisma.companyEvent.create({ data: { companyId: e.companyId, kind: 'EMAIL', body: `Email annulé sans envoi : « ${e.subject} », par ${by}`, authorName: by } }),
    ]);
    return { ok: true };
  }

  /** Entreprise suivante à traiter : premiers contacts (« Contact vérifié ») ou relances (« Relance à effectuer »), la plus ancienne d'abord. */
  @Get('companies-next')
  async next(@Query('kind') kind?: string, @Query('after') after?: string) {
    const status = kind === 'FOLLOW_UP' ? 'FOLLOW_UP' : 'VERIFIED';
    const c = await this.prisma.company.findFirst({
      where: { status, ...(after ? { id: { not: after } } : {}), emails: { none: { status: 'PREPARED' } } },
      orderBy: { updatedAt: 'asc' }, select: { id: true },
    });
    return { id: c?.id ?? null };
  }

  /** Historique des emails préparés pour une entreprise. */
  @Get('companies/:id/emails')
  emails(@Param('id') id: string) {
    return this.prisma.companyEmail.findMany({ where: { companyId: id }, orderBy: { createdAt: 'desc' }, take: 50 });
  }
}

/** Lien de désinscription, public. La désinscription demande un clic de confirmation : un robot qui suit les liens ne désinscrit personne. */
@Throttle({ default: { ttl: 60_000, limit: 20 } })
@Controller('unsubscribe')
export class UnsubscribeController {
  constructor(private prisma: PrismaService) {}

  private async find(token: string) {
    const c = /^[A-Za-z0-9_-]{20,64}$/.test(token) ? await this.prisma.company.findUnique({ where: { unsubToken: token }, select: { email: true, locale: true } }) : null;
    if (!c?.email) throw new NotFoundException('Lien inconnu');
    return c as { email: string; locale: string };
  }

  @Get(':token')
  async get(@Param('token') token: string) {
    const c = await this.find(token);
    const [user, domain] = c.email.split('@');
    return { email: `${user.slice(0, 2)}…@${domain}`, locale: c.locale, done: !!(await this.prisma.unsubscribe.count({ where: { email: c.email } })) };
  }

  @HttpCode(200) @Post(':token')
  async confirm(@Param('token') token: string) {
    const c = await this.find(token);
    await unsubscribe(this.prisma, c.email, 'LINK', null);
    return { ok: true };
  }
}

@Module({ controllers: [UnsubscribeController] })
export class ProspectingPublicModule {}

export const PROSPECTING_EMAIL_CONTROLLERS = [EmailTemplatesController, CompanyEmailsController];
