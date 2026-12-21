import { BadRequestException, Body, ConflictException, Controller, Get, HttpCode, NotFoundException, Param, Patch, Post, Put, Query, Req } from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsEmail, IsEnum, IsIn, IsInt, IsObject, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';
import { randomBytes } from 'node:crypto';
import { AuthService } from '../auth/auth.service';
import { Auth, CurrentUser, JwtUser } from '../common/auth';
import { EMAILS, EmailKey, EmailTexts, Field, MAX_LENGTH, SETTING_KEY } from '../common/email-texts';
import { Trim } from '../common/leads.service';
import { PrismaService } from '../common/prisma.service';
import { beninDay } from '../conversions/conversions.module';
import { AXES, QUESTIONS } from '../diagnostic/questions';
import { DiagnosticTexts, QUESTIONS_KEY } from '../diagnostic/texts';
import type { Request } from 'express';
import { Audited, writeAudit } from './audit';
import { paging } from './paging';

const nameOf = async (prisma: PrismaService, id: string) => {
  const u = await prisma.user.findUnique({ where: { id }, select: { firstName: true, lastName: true } });
  return u ? `${u.firstName} ${u.lastName ?? ''}`.trim() : '?';
};

// ---------- Utilisateurs

class InviteDto {
  @Trim() @IsString() @MinLength(1) @MaxLength(80) firstName: string;
  @IsOptional() @Trim() @IsString() @MaxLength(80) lastName?: string;
  @Trim() @IsEmail() @MaxLength(190) email: string;
  @IsEnum(Role) role: Role;
}
class UpdateUserDto {
  @IsOptional() @Trim() @IsString() @MinLength(1) @MaxLength(80) firstName?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(80) lastName?: string;
  @IsOptional() @IsEnum(Role) role?: Role;
  @IsOptional() @IsBoolean() active?: boolean;
}
const userRow = { id: true, email: true, firstName: true, lastName: true, role: true, active: true, lastLoginAt: true, createdAt: true, resetExpires: true } satisfies Prisma.UserSelect;

/** Comptes de l'équipe, réservés aux administrateurs. Un compte se désactive : il n'est jamais supprimé, pour garder le journal. */
@Auth('ADMIN') @Audited('utilisateur', 'user')
@Controller('admin/users')
export class UsersAdminController {
  constructor(private prisma: PrismaService, private auth: AuthService) {}

  @Get()
  async list() {
    const rows = await this.prisma.user.findMany({ orderBy: [{ active: 'desc' }, { firstName: 'asc' }], select: userRow });
    // Invitation en attente : jamais connecté, lien encore valable.
    return rows.map(({ resetExpires, ...u }) => ({ ...u, invited: !u.lastLoginAt && !!resetExpires && resetExpires > new Date() }));
  }

  @Post()
  async invite(@Body() dto: InviteDto, @CurrentUser() me: JwtUser) {
    const email = dto.email.toLowerCase();
    if (await this.prisma.user.count({ where: { email } })) throw new ConflictException('Un compte existe déjà avec cet email');
    // Mot de passe aléatoire jamais communiqué : le compte ne sert qu'après le choix du mot de passe.
    const passwordHash = await bcrypt.hash(randomBytes(32).toString('hex'), 12);
    const u = await this.prisma.user.create({ data: { email, firstName: dto.firstName, lastName: dto.lastName || null, role: dto.role, passwordHash }, select: { id: true } });
    const emailed = await this.auth.invite(u.id, await nameOf(this.prisma, me.sub));
    return { id: u.id, emailed };
  }

  @HttpCode(200) @Post(':id/invite')
  async resend(@Param('id') id: string, @CurrentUser() me: JwtUser) {
    const u = await this.prisma.user.findUnique({ where: { id }, select: { active: true } });
    if (!u) throw new NotFoundException('Compte introuvable');
    if (!u.active) throw new BadRequestException('Réactivez d’abord ce compte');
    return { emailed: await this.auth.invite(id, await nameOf(this.prisma, me.sub)) };
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateUserDto, @CurrentUser() me: JwtUser) {
    const u = await this.prisma.user.findUnique({ where: { id }, select: { role: true, active: true } });
    if (!u) throw new NotFoundException('Compte introuvable');
    const demoted = (dto.role && dto.role !== u.role) || dto.active === false;
    if (id === me.sub && demoted) throw new BadRequestException('Vous ne pouvez pas retirer vos propres droits ni désactiver votre compte');
    // Il reste toujours au moins un administrateur actif.
    if (demoted && u.role === 'ADMIN' && u.active && (await this.prisma.user.count({ where: { role: 'ADMIN', active: true } })) <= 1) throw new BadRequestException('Il doit rester au moins un administrateur actif');
    await this.prisma.user.update({ where: { id }, data: { ...dto, ...(dto.lastName !== undefined ? { lastName: dto.lastName || null } : {}) } });
    // Désactivé ou rôle changé : ses sessions sont fermées.
    if (demoted) await this.auth.revokeAll(id);
    return { ok: true };
  }
}

// ---------- Journal

const ACTIONS = ['CREATE', 'UPDATE', 'DELETE'];
const day = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null);

/** Qui a modifié quoi et quand. Lecture seule, administrateurs seulement. */
@Auth('ADMIN')
@Controller('admin/audit')
export class AuditAdminController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async list(@Query('entity') entity?: string, @Query('actor') actor?: string, @Query('action') action?: string, @Query('from') from?: string, @Query('to') to?: string, @Query('page') page?: string) {
    const f = day(from); const t = day(to);
    const where: Prisma.AuditLogWhereInput = {
      ...(entity ? { entity: entity.slice(0, 60) } : {}),
      ...(actor ? { actorId: actor.slice(0, 40) } : {}),
      ...(action && ACTIONS.includes(action) ? { action } : {}),
      // Dates du Bénin (UTC+1) : du début du premier jour à la fin du dernier.
      ...(f || t ? { createdAt: { ...(f ? { gte: new Date(`${f}T00:00:00+01:00`) } : {}), ...(t ? { lte: new Date(`${t}T23:59:59.999+01:00`) } : {}) } } : {}),
    };
    const [items, total, entities, actors] = await Promise.all([
      this.prisma.auditLog.findMany({ where, orderBy: { createdAt: 'desc' }, ...paging(page) }),
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({ distinct: ['entity'], select: { entity: true }, orderBy: { entity: 'asc' } }),
      this.prisma.auditLog.findMany({ distinct: ['actorId'], select: { actorId: true, actorName: true }, orderBy: { actorName: 'asc' } }),
    ]);
    return { items, total, entities: entities.map((e) => e.entity), actors };
  }
}

// ---------- Paramètres

class BookingDto { @IsInt() @Min(0) @Max(720) minLeadHours: number }
class EmailLocaleDto {
  @IsOptional() @IsString() @MaxLength(MAX_LENGTH.subject) subject?: string;
  @IsOptional() @IsString() @MaxLength(MAX_LENGTH.title) title?: string;
  @IsOptional() @IsString() @MaxLength(MAX_LENGTH.body) body?: string;
  @IsOptional() @IsString() @MaxLength(MAX_LENGTH.cta) cta?: string;
}
class EmailDto {
  @IsIn(Object.keys(EMAILS)) key: EmailKey;
  @ValidateNested() @Type(() => EmailLocaleDto) fr: EmailLocaleDto;
  @ValidateNested() @Type(() => EmailLocaleDto) en: EmailLocaleDto;
}
class QuestionLocaleDto {
  @IsString() @MaxLength(300) question: string;
  @IsArray() @ArrayMinSize(4) @ArrayMaxSize(4) @IsString({ each: true }) @MaxLength(200, { each: true }) options: string[];
  @IsArray() @ArrayMinSize(2) @ArrayMaxSize(2) @IsString({ each: true }) @MaxLength(400, { each: true }) action: string[];
}
class QuestionDto {
  @IsIn(QUESTIONS.map((q) => q.id)) id: string;
  @ValidateNested() @Type(() => QuestionLocaleDto) fr: QuestionLocaleDto;
  @ValidateNested() @Type(() => QuestionLocaleDto) en: QuestionLocaleDto;
}
class ResetDto { @IsObject() target: { kind: 'email' | 'question'; key: string } }

const DEFAULT_LEAD_HOURS = 24;
/** Ne garde que les textes différents de l'original : vider un champ remet le texte d'origine. */
const changed = (own: Record<string, unknown>, base: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(own).filter(([k, v]) => (Array.isArray(v) ? v.some((x, i) => typeof x === 'string' && x.trim() && x !== (base[k] as string[])[i]) : typeof v === 'string' && v.trim() && v !== base[k])));

/** Délai avant rendez-vous, textes des emails, questions du diagnostic. Lecture par l'équipe, modification par les administrateurs. */
const FIELD_LABEL: Record<Field, string> = { subject: 'Objet', title: 'Titre', body: 'Texte', cta: 'Bouton' };
type Flat = Record<string, string | number>;

/** Délai avant rendez-vous, textes des emails, questions du diagnostic. Lecture par l'équipe, modification par les administrateurs. */
@Auth()
@Controller('admin/settings')
export class SettingsAdminController {
  constructor(private prisma: PrismaService, private emails: EmailTexts, private texts: DiagnosticTexts) {}

  /** Journal : textes en vigueur avant et après, un champ lisible par ligne. */
  private audit(req: Request & { user: JwtUser }, entityId: string, before: Flat, after: Flat) {
    return writeAudit(this.prisma, { userId: req.user.sub, ip: req.ip }, { action: 'UPDATE', entity: 'paramètres', entityId, before, after });
  }
  private async emailFlat(key: EmailKey): Promise<Flat> {
    const out: Flat = {};
    for (const l of ['fr', 'en'] as const) {
      const t = await this.emails.get(key, l);
      for (const f of EMAILS[key].fields) out[`${l.toUpperCase()} · ${FIELD_LABEL[f]}`] = t[f];
    }
    return out;
  }
  private async questionFlat(id: string): Promise<Flat> {
    const q = (await this.texts.questions()).find((x) => x.id === id)!;
    const out: Flat = {};
    for (const l of ['fr', 'en'] as const) {
      const L = l.toUpperCase();
      out[`${L} · Question`] = q[l].question;
      q[l].options.forEach((o, i) => (out[`${L} · Réponse ${i + 1} (${i} point${i > 1 ? 's' : ''})`] = o));
      out[`${L} · Piste : titre`] = q[l].action[0];
      out[`${L} · Piste : texte`] = q[l].action[1];
    }
    return out;
  }

  private async read(key: string) {
    return ((await this.prisma.setting.findUnique({ where: { key } }))?.value ?? {}) as Record<string, Record<string, Record<string, unknown>>>;
  }
  private save(key: string, value: object) {
    return this.prisma.setting.upsert({ where: { key }, update: { value: value as Prisma.InputJsonValue }, create: { key, value: value as Prisma.InputJsonValue } });
  }

  @Get()
  async all() {
    const [hours, emails, questions] = await Promise.all([this.prisma.setting.findUnique({ where: { key: 'booking.minLeadHours' } }), this.read(SETTING_KEY), this.read(QUESTIONS_KEY)]);
    return {
      booking: { minLeadHours: typeof hours?.value === 'number' ? hours.value : DEFAULT_LEAD_HOURS, default: DEFAULT_LEAD_HOURS },
      emails: (Object.keys(EMAILS) as EmailKey[]).map((key) => ({ key, label: EMAILS[key].label, note: EMAILS[key].note, fields: EMAILS[key].fields, original: { fr: EMAILS[key].fr, en: EMAILS[key].en }, saved: emails[key] ?? {} })),
      questions: QUESTIONS.map((q) => ({ id: q.id, axis: AXES[q.axis].fr, original: { fr: q.fr, en: q.en }, saved: questions[q.id] ?? {} })),
      maxLength: MAX_LENGTH,
    };
  }

  @Auth('ADMIN') @Put('booking')
  async booking(@Body() dto: BookingDto, @Req() req: Request & { user: JwtUser }) {
    const label = 'Délai minimum avant un rendez-vous (heures)';
    const before = (await this.all()).booking.minLeadHours;
    await this.save('booking.minLeadHours', dto.minLeadHours as unknown as object);
    await this.audit(req, 'rendez-vous', { [label]: before }, { [label]: dto.minLeadHours });
    return { ok: true };
  }

  @Auth('ADMIN') @Put('emails')
  async email(@Body() dto: EmailDto, @Req() req: Request & { user: JwtUser }) {
    const all = await this.read(SETTING_KEY);
    const before = await this.emailFlat(dto.key);
    const t = EMAILS[dto.key];
    const keep = (l: 'fr' | 'en') => changed(Object.fromEntries(t.fields.map((f) => [f, dto[l][f] ?? ''])), t[l]);
    const next = { ...all, [dto.key]: { fr: keep('fr'), en: keep('en') } };
    await this.save(SETTING_KEY, next);
    await this.audit(req, `email : ${t.label}`, before, await this.emailFlat(dto.key));
    return { ok: true };
  }

  @Auth('ADMIN') @Put('questions')
  async question(@Body() dto: QuestionDto, @Req() req: Request & { user: JwtUser }) {
    const all = await this.read(QUESTIONS_KEY);
    const before = await this.questionFlat(dto.id);
    const q = QUESTIONS.find((x) => x.id === dto.id)!;
    const keep = (l: 'fr' | 'en') => changed({ question: dto[l].question, options: dto[l].options, action: dto[l].action }, q[l] as unknown as Record<string, unknown>);
    await this.save(QUESTIONS_KEY, { ...all, [dto.id]: { fr: keep('fr'), en: keep('en') } });
    await this.audit(req, `question : ${dto.id}`, before, await this.questionFlat(dto.id));
    return { ok: true };
  }

  /** Remet le texte d'origine d'un email ou d'une question. */
  @Auth('ADMIN') @HttpCode(200) @Post('reset')
  async reset(@Body() dto: ResetDto, @Req() req: Request & { user: JwtUser }) {
    const email = dto.target?.kind === 'email' && dto.target.key in EMAILS ? (dto.target.key as EmailKey) : null;
    const question = dto.target?.kind === 'question' && QUESTIONS.some((q) => q.id === dto.target.key) ? dto.target.key : null;
    if (!email && !question) throw new BadRequestException('Élément inconnu');
    const flat = () => (email ? this.emailFlat(email) : this.questionFlat(question!));
    const key = email ? SETTING_KEY : QUESTIONS_KEY;
    const before = await flat();
    const { [dto.target.key]: _gone, ...rest } = await this.read(key);
    await this.save(key, rest);
    await this.audit(req, email ? `email : ${EMAILS[email].label}` : `question : ${question}`, before, await flat());
    return { ok: true };
  }
}

// ---------- Statistiques

const PERIODS = { '30': 30, '90': 90, '365': 365 } as const;
const DAY = 86_400_000;

/** Période choisie (30 jours, 90 jours, 12 mois) comparée à la précédente de même durée. */
@Auth()
@Controller('admin/stats')
export class StatsAdminController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async stats(@Query('days') days?: string) {
    const n = PERIODS[(days ?? '30') as keyof typeof PERIODS] ?? 30;
    const now = Date.now();
    const cur = { gte: new Date(now - n * DAY), lt: new Date(now) };
    const prev = { gte: new Date(now - 2 * n * DAY), lt: cur.gte };
    const period = async (range: { gte: Date; lt: Date }) => {
      const [leads, diagnostics, appointments, quotesSent, quotesAccepted, received, deepPaid] = await Promise.all([
        this.prisma.lead.count({ where: { createdAt: range } }),
        this.prisma.diagnostic.aggregate({ where: { createdAt: range }, _count: true, _avg: { score: true } }),
        this.prisma.appointment.count({ where: { createdAt: range } }),
        this.prisma.quote.count({ where: { sentAt: range } }),
        this.prisma.quote.count({ where: { acceptedAt: range } }),
        this.prisma.payment.aggregate({ where: { status: 'SUCCEEDED', paidAt: range }, _sum: { amount: true } }),
        this.prisma.payment.count({ where: { status: 'SUCCEEDED', paidAt: range, deepDiagnosticId: { not: null } } }),
      ]);
      return {
        leads, diagnostics: diagnostics._count, avgScore: diagnostics._avg.score === null ? null : Math.round(diagnostics._avg.score),
        appointments, quotesSent, quotesAccepted, received: received._sum.amount ?? 0, deepPaid,
      };
    };
    const [current, previous, origin, statuses, methods, conversions] = await Promise.all([
      period(cur), period(prev),
      this.prisma.lead.findMany({ where: { createdAt: cur }, select: { source: true, campaign: true } }),
      this.prisma.lead.groupBy({ by: ['status'], where: { createdAt: cur }, _count: true }),
      this.prisma.payment.groupBy({ by: ['method'], where: { status: 'SUCCEEDED', paidAt: cur }, _sum: { amount: true } }),
      this.prisma.conversion.groupBy({ by: ['event'], where: { day: { gt: beninDay(cur.gte) } }, _sum: { count: true } }),
    ]);
    const bySource: Record<string, number> = {};
    const byCampaign: Record<string, number> = {};
    for (const l of origin) {
      bySource[l.source] = (bySource[l.source] ?? 0) + 1;
      const c = l.campaign as Record<string, string> | null;
      const name = c ? [c.utm_source, c.utm_campaign].filter(Boolean).join(' · ') || 'Campagne sans nom' : 'Sans publicité identifiée';
      byCampaign[name] = (byCampaign[name] ?? 0) + 1;
    }
    return {
      days: n, current, previous, bySource, byCampaign,
      byStatus: Object.fromEntries(statuses.map((s) => [s.status, s._count])),
      byMethod: Object.fromEntries(methods.map((m) => [m.method, m._sum.amount ?? 0])),
      byConversion: Object.fromEntries(conversions.map((c) => [c.event, c._sum.count ?? 0])),
    };
  }
}

export const SYSTEM_CONTROLLERS = [UsersAdminController, AuditAdminController, SettingsAdminController, StatsAdminController];
