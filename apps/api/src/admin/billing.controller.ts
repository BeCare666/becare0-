import { BadRequestException, Body, Controller, Get, HttpCode, NotFoundException, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { DeepStatus, PaymentStatus, Prisma, QuoteStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsDateString, IsIn, IsInt, IsObject, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateIf, ValidateNested } from 'class-validator';
import { Auth, CurrentUser, JwtUser } from '../common/auth';
import { Trim } from '../common/leads.service';
import { EmailTexts, paragraphs } from '../common/email-texts';
import { PrismaService } from '../common/prisma.service';
import { escapeHtml, MailService } from '../mail/mail.service';
import { BILLING_SETTINGS, fcfa, newToken, PaymentsService, publicPath } from '../payments/payments.service';
import { Audited } from './audit';
import { paging } from './paging';

const MAX = 1_000_000_000;
class LineDto { @Trim() @IsString() @MinLength(1) @MaxLength(250) label: string; @IsInt() @Min(1) @Max(MAX) amount: number }
class InstallmentDto {
  @Trim() @IsString() @MinLength(1) @MaxLength(120) label: string;
  @IsInt() @Min(1) @Max(MAX) amount: number;
  @ValidateIf((_, v) => v !== null && v !== undefined && v !== '') @IsDateString() dueAt?: string | null;
}
class QuoteDto {
  @Trim() @IsString() @MinLength(2) @MaxLength(200) title: string;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(60) @ValidateNested({ each: true }) @Type(() => LineDto) lines: LineDto[];
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(24) @ValidateNested({ each: true }) @Type(() => InstallmentDto) installments: InstallmentDto[];
  @IsOptional() @Trim() @IsString() @MaxLength(5000) notes?: string;
  /** Part prise en charge par BeCare. */
  @IsOptional() @IsInt() @Min(0) @Max(MAX) support?: number;
  @ValidateIf((_, v) => v !== null && v !== undefined && v !== '') @IsDateString() validUntil?: string | null;
}
class CreateQuoteDto extends QuoteDto { @IsString() @MaxLength(40) leadId: string }
class ManualDto {
  @IsOptional() @IsString() @MaxLength(40) installmentId?: string;
  @IsOptional() @IsString() @MaxLength(40) deepDiagnosticId?: string;
  @IsInt() @Min(1) @Max(MAX) amount: number;
  @IsIn(['TRANSFER', 'CASH']) method: 'TRANSFER' | 'CASH';
  @IsOptional() @IsDateString() paidAt?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(1000) note?: string;
}
class DeepStatusDto { @IsIn(['DONE', 'CANCELLED', 'PAID']) status: 'DONE' | 'CANCELLED' | 'PAID' }
class BillingSettingsDto { @IsObject() values: Record<string, unknown> }

const nameOf = async (prisma: PrismaService, user: JwtUser) => {
  const u = await prisma.user.findUnique({ where: { id: user.sub }, select: { firstName: true, lastName: true } });
  return u ? `${u.firstName} ${u.lastName ?? ''}`.trim() : '?';
};

const TOTAL = { fr: 'Total', en: 'Total' };

@Auth() @Audited('devis', 'quote')
@Controller('admin/quotes')
export class QuotesAdminController {
  constructor(private prisma: PrismaService, private payments: PaymentsService, private mail: MailService, private emails: EmailTexts) {}

  @Get()
  async list(@Query('status') status?: string, @Query('page') page?: string) {
    const where = status && status in QuoteStatus ? { status: status as QuoteStatus } : {};
    const [items, total] = await Promise.all([
      this.prisma.quote.findMany({ where, orderBy: { createdAt: 'desc' }, select: { id: true, number: true, title: true, total: true, status: true, createdAt: true, sentAt: true, lead: { select: { id: true, name: true, company: true } } }, ...paging(page) }),
      this.prisma.quote.count({ where }),
    ]);
    return { items, total };
  }

  @Get(':id')
  async get(@Param('id') id: string) {
    const q = await this.prisma.quote.findUnique({
      where: { id },
      include: {
        lead: { select: { id: true, name: true, company: true, email: true } },
        installments: { orderBy: { order: 'asc' } },
        project: { select: { id: true, openedAt: true } },
        payments: { orderBy: { createdAt: 'desc' }, select: { id: true, installmentId: true, amount: true, method: true, status: true, receiptNo: true, paidAt: true, token: true, recordedBy: true, note: true, providerRef: true, createdAt: true } },
      },
    });
    if (!q) throw new NotFoundException('Devis introuvable');
    return { ...q, link: `${this.mail.web}${publicPath(q.locale, `/devis/${q.token}`)}` };
  }

  /** Total = lignes − déduction − part BeCare ; les échéances (acompte en premier) doivent tomber juste. */
  private check(dto: QuoteDto, deduction: number) {
    const total = dto.lines.reduce((s, l) => s + l.amount, 0) - deduction - (dto.support ?? 0);
    if (total <= 0) throw new BadRequestException('Le total doit rester supérieur à zéro après la déduction et la part BeCare');
    const planned = dto.installments.reduce((s, i) => s + i.amount, 0);
    if (planned !== total) throw new BadRequestException(`L’acompte et les échéances font ${fcfa(planned)} : ils doivent faire exactement le total, ${fcfa(total)}`);
    return total;
  }
  private fields(dto: QuoteDto) {
    return {
      title: dto.title, lines: dto.lines.map((l) => ({ label: l.label, amount: l.amount })), notes: dto.notes || null, support: dto.support ?? 0,
      validUntil: dto.validUntil ? new Date(dto.validUntil) : null,
    };
  }
  private plan(dto: QuoteDto) {
    return dto.installments.map((i, order) => ({ label: i.label, amount: i.amount, dueAt: i.dueAt ? new Date(i.dueAt) : null, order }));
  }

  @Post()
  async create(@Body() dto: CreateQuoteDto) {
    const lead = await this.prisma.lead.findUnique({ where: { id: dto.leadId }, select: { id: true, locale: true } });
    if (!lead) throw new NotFoundException('Prospect introuvable');
    // Premier devis du prospect après un diagnostic approfondi payé : le montant fixé est déduit, sur une ligne visible.
    const deep = await this.prisma.deepDiagnostic.findFirst({ where: { leadId: lead.id, status: { in: ['PAID', 'DONE'] }, quote: null, deductible: { gt: 0 } }, orderBy: { createdAt: 'asc' } });
    const deduction = deep?.deductible ?? 0;
    const total = this.check(dto, deduction);
    const number = await this.payments.nextNumber('D');
    return this.prisma.quote.create({
      data: { ...this.fields(dto), number, token: newToken(), leadId: lead.id, locale: lead.locale, deduction, deepDiagnosticId: deep?.id ?? null, total, installments: { create: this.plan(dto) } },
      select: { id: true },
    });
  }

  /** Modifiable tant que le client ne l'a pas accepté. */
  @Put(':id')
  async update(@Param('id') id: string, @Body() dto: QuoteDto) {
    const q = await this.prisma.quote.findUnique({ where: { id } });
    if (!q) throw new NotFoundException('Devis introuvable');
    if (q.status !== 'DRAFT' && q.status !== 'SENT') throw new BadRequestException('Un devis accepté ne se modifie plus : annulez-le et faites-en un nouveau');
    const total = this.check(dto, q.deduction);
    await this.prisma.$transaction([
      this.prisma.installment.deleteMany({ where: { quoteId: id } }),
      this.prisma.quote.update({ where: { id }, data: { ...this.fields(dto), total, installments: { create: this.plan(dto) } } }),
    ]);
    return { ok: true };
  }

  /** Envoie (ou renvoie) le lien privé au client, dans sa langue. */
  @HttpCode(200) @Post(':id/send')
  async send(@Param('id') id: string, @CurrentUser() user: JwtUser) {
    const q = await this.prisma.quote.findUnique({ where: { id }, include: { lead: true } });
    if (!q) throw new NotFoundException('Devis introuvable');
    if (q.status !== 'DRAFT' && q.status !== 'SENT') throw new BadRequestException('Ce devis n’est plus à envoyer');
    const author = await nameOf(this.prisma, user);
    const early = ['NEW', 'CONTACTED', 'QUALIFIED'].includes(q.lead.status);
    await this.prisma.$transaction([
      this.prisma.quote.update({ where: { id }, data: { status: 'SENT', sentAt: new Date() } }),
      this.prisma.leadEvent.create({ data: { leadId: q.leadId, kind: 'DEVIS', body: `Devis ${q.number} envoyé (${fcfa(q.total)})`, authorName: author } }),
      // L'étape « Devis envoyé » du suivi commercial suit l'envoi réel du devis.
      ...(early ? [
        this.prisma.lead.update({ where: { id: q.leadId }, data: { status: 'PROPOSAL' } }),
        this.prisma.leadEvent.create({ data: { leadId: q.leadId, kind: 'STATUS', body: `${q.lead.status}>PROPOSAL`, authorName: author } }),
      ] : []),
    ]);
    const t = await this.emails.get('quote', q.locale);
    const total = TOTAL[q.locale === 'en' ? 'en' : 'fr'];
    const emailed = await this.mail.send(q.lead.email, `${t.subject} ${q.number}`, this.mail.layout(
      escapeHtml(t.title), `<p><b>${escapeHtml(q.title)}</b></p><p>${total} : ${fcfa(q.total, q.locale)}</p>${paragraphs(t.body)}`,
      { label: escapeHtml(t.cta), url: `${this.mail.web}${publicPath(q.locale, `/devis/${q.token}`)}` }, q.locale,
    ), q.lead.name);
    return { emailed };
  }

  @HttpCode(200) @Post(':id/cancel')
  async cancel(@Param('id') id: string, @CurrentUser() user: JwtUser) {
    const q = await this.prisma.quote.findUnique({ where: { id }, select: { id: true, number: true, leadId: true, status: true } });
    if (!q) throw new NotFoundException('Devis introuvable');
    if (q.status === 'CANCELLED') return { ok: true };
    if (await this.prisma.payment.count({ where: { quoteId: id, status: 'SUCCEEDED' } })) throw new BadRequestException('Des paiements sont déjà enregistrés sur ce devis : il ne peut pas être annulé');
    if (await this.prisma.project.count({ where: { quoteId: id } })) throw new BadRequestException('Un projet est rattaché à ce devis : supprimez d’abord le projet');
    await this.prisma.$transaction([
      // La déduction du diagnostic approfondi redevient disponible pour le prochain devis.
      this.prisma.quote.update({ where: { id }, data: { status: 'CANCELLED', deepDiagnosticId: null } }),
      this.prisma.payment.updateMany({ where: { quoteId: id, status: 'PENDING' }, data: { status: 'FAILED' } }),
      this.prisma.leadEvent.create({ data: { leadId: q.leadId, kind: 'DEVIS', body: `Devis ${q.number} annulé`, authorName: await nameOf(this.prisma, user) } }),
    ]);
    return { ok: true };
  }
}

@Auth() @Audited('paiement', 'payment')
@Controller('admin/payments')
export class PaymentsAdminController {
  constructor(private prisma: PrismaService, private payments: PaymentsService) {}

  @Get()
  async list(@Query('status') status?: string, @Query('page') page?: string) {
    const where = status && status in PaymentStatus ? { status: status as PaymentStatus } : {};
    const [items, total, sum] = await Promise.all([
      this.prisma.payment.findMany({
        where, orderBy: { createdAt: 'desc' }, ...paging(page),
        select: { id: true, label: true, amount: true, method: true, status: true, receiptNo: true, paidAt: true, createdAt: true, token: true, providerRef: true, recordedBy: true, quoteId: true, lead: { select: { id: true, name: true, company: true } } },
      }),
      this.prisma.payment.count({ where }),
      this.prisma.payment.aggregate({ where: { status: 'SUCCEEDED' }, _sum: { amount: true } }),
    ]);
    return { items, total, received: sum._sum.amount ?? 0 };
  }

  /** Virement ou espèces : un reçu numéroté part au client. */
  @Post()
  async record(@Body() dto: ManualDto, @CurrentUser() user: JwtUser) {
    if (!!dto.installmentId === !!dto.deepDiagnosticId) throw new BadRequestException('Indiquez l’échéance ou la commande concernée');
    const paidAt = dto.paidAt ? new Date(dto.paidAt) : undefined;
    if (paidAt && paidAt.getTime() > Date.now() + 86_400_000) throw new BadRequestException('La date du paiement ne peut pas être dans le futur');
    return this.payments.recordManual({ ...dto, paidAt }, await nameOf(this.prisma, user));
  }

  /** FeexPay n'avait pas répondu : nouvelle vérification avec la référence gardée. */
  @HttpCode(200) @Post(':id/recheck')
  recheck(@Param('id') id: string) {
    return this.payments.recheck(id);
  }
}

@Auth() @Audited('diagnostic approfondi', 'deepDiagnostic')
@Controller('admin/deep-diagnostics')
export class DeepDiagnosticsAdminController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async list(@Query('status') status?: string, @Query('page') page?: string) {
    const where = status && status in DeepStatus ? { status: status as DeepStatus } : {};
    const [items, total] = await Promise.all([
      this.prisma.deepDiagnostic.findMany({
        where, orderBy: { createdAt: 'desc' }, ...paging(page),
        select: { id: true, message: true, amount: true, deductible: true, status: true, createdAt: true, lead: { select: { id: true, name: true, company: true, email: true, phone: true } }, quote: { select: { id: true, number: true } } },
      }),
      this.prisma.deepDiagnostic.count({ where }),
    ]);
    return { items, total };
  }

  /** Réalisé, annulé (avant paiement seulement), ou de nouveau « payé » après un « réalisé » cliqué trop tôt. */
  @Patch(':id')
  async status(@Param('id') id: string, @Body() dto: DeepStatusDto) {
    const d = await this.prisma.deepDiagnostic.findUnique({ where: { id }, select: { status: true } });
    if (!d) throw new NotFoundException('Commande introuvable');
    const allowed: Record<string, DeepStatus[]> = { DONE: ['PAID'], PAID: ['DONE'], CANCELLED: ['PENDING_PAYMENT'] };
    if (!allowed[dto.status].includes(d.status)) throw new BadRequestException(dto.status === 'CANCELLED' ? 'Une commande payée ne s’annule pas ici' : 'Changement impossible pour cette commande');
    await this.prisma.$transaction([
      this.prisma.deepDiagnostic.update({ where: { id }, data: { status: dto.status } }),
      ...(dto.status === 'CANCELLED' ? [this.prisma.payment.updateMany({ where: { deepDiagnosticId: id, status: 'PENDING' }, data: { status: 'FAILED' } })] : []),
    ]);
    return { ok: true };
  }
}

@Auth() @Audited('réglages de paiement')
@Controller('admin/billing')
export class BillingSettingsController {
  constructor(private prisma: PrismaService) {}

  @Get('settings')
  async settings() {
    const rows = await this.prisma.setting.findMany({ where: { key: { in: [...BILLING_SETTINGS] } } });
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  }

  /** Prix et déduction en FCFA (vide : pas d'offre / déduction du prix payé). Coordonnées de virement en texte libre. */
  @Auth('ADMIN') @Put('settings')
  async save(@Body() dto: BillingSettingsDto) {
    const writes = Object.entries(dto.values).map(([key, raw]) => {
      if (!(BILLING_SETTINGS as readonly string[]).includes(key)) throw new BadRequestException('Réglage inconnu');
      if (key === 'payment.transfer') {
        if (raw !== null && (typeof raw !== 'string' || raw.length > 1000)) throw new BadRequestException('Coordonnées de virement trop longues');
      } else if (raw !== null && !(typeof raw === 'number' && Number.isInteger(raw) && raw >= (key === 'deep.price' ? 1 : 0) && raw <= MAX)) {
        throw new BadRequestException('Montant en FCFA, nombre entier');
      }
      const value = typeof raw === 'string' ? raw.trim() : raw;
      return value === null || value === ''
        ? this.prisma.setting.deleteMany({ where: { key } })
        : this.prisma.setting.upsert({ where: { key }, update: { value: value as Prisma.InputJsonValue }, create: { key, value: value as Prisma.InputJsonValue } });
    });
    await this.prisma.$transaction(writes);
    return { ok: true };
  }
}

export const BILLING_CONTROLLERS = [QuotesAdminController, PaymentsAdminController, DeepDiagnosticsAdminController, BillingSettingsController];
