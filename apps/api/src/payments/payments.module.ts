import { BadRequestException, Body, Controller, Get, HttpCode, Module, NotFoundException, Param, Post, Req, ServiceUnavailableException } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Equals, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import type { Request } from 'express';
import { randomUUID } from 'node:crypto';
import { LeadDto, LeadsService, Trim } from '../common/leads.service';
import { PrismaService } from '../common/prisma.service';
import { EmailTexts, paragraphs } from '../common/email-texts';
import { escapeHtml, MailService } from '../mail/mail.service';
import { fcfa, newToken, PaymentsService, publicPath } from './payments.service';

class AcceptDto { @Equals(true) consent: boolean }
class ConfirmDto { @IsString() @MaxLength(64) token: string; @IsString() @MinLength(8) @MaxLength(64) reference: string }
class TokenDto { @IsString() @MaxLength(64) token: string }
export class DeepOrderDto extends LeadDto { @IsOptional() @Trim() @IsString() @MaxLength(3000) message?: string }

const positive = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v > 0 ? v : null);

/** Devis consulté et payé par le client, sur son lien privé. */
@Controller('quotes')
export class QuotesController {
  constructor(private prisma: PrismaService, private payments: PaymentsService) {}

  private async find(token: string) {
    const q = await this.prisma.quote.findUnique({
      where: { token },
      include: {
        lead: { select: { name: true, company: true, email: true, phone: true } },
        installments: { orderBy: { order: 'asc' } },
        payments: { where: { status: 'SUCCEEDED' }, orderBy: { paidAt: 'asc' }, select: { installmentId: true, amount: true, receiptNo: true, paidAt: true, method: true, token: true } },
      },
    });
    // Un brouillon n'existe pas encore pour le client.
    if (!q || q.status === 'DRAFT') throw new NotFoundException('Devis introuvable');
    return q;
  }

  @Get(':token')
  async view(@Param('token') token: string) {
    const q = await this.find(token);
    const transfer = (await this.prisma.setting.findUnique({ where: { key: 'payment.transfer' } }))?.value;
    const installments = q.installments.map((i) => {
      const paid = q.payments.filter((p) => p.installmentId === i.id).reduce((s, p) => s + p.amount, 0);
      return { id: i.id, label: i.label, amount: i.amount, dueAt: i.dueAt, remaining: Math.max(0, i.amount - paid) };
    });
    return {
      number: q.number, title: q.title, lines: q.lines, deduction: q.deduction, support: q.support, total: q.total, notes: q.notes, validUntil: q.validUntil,
      status: q.status, sentAt: q.sentAt, acceptedAt: q.acceptedAt, expired: this.expired(q.validUntil),
      client: { name: q.lead.name, company: q.lead.company },
      installments,
      payments: q.payments.map(({ installmentId: _i, ...p }) => p),
      transfer: typeof transfer === 'string' && transfer.trim() ? transfer : null,
      online: this.payments.online,
    };
  }

  private expired(validUntil: Date | null) {
    return !!validUntil && validUntil.getTime() < Date.now();
  }

  /** Accord du client, horodaté et gardé comme preuve. Le paiement de l'acompte vient ensuite. */
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @HttpCode(200) @Post(':token/accept')
  async accept(@Param('token') token: string, @Body() _dto: AcceptDto, @Req() req: Request) {
    const q = await this.find(token);
    if (q.status !== 'SENT') throw new BadRequestException(q.status === 'CANCELLED' ? 'Ce devis a été annulé' : 'Ce devis est déjà accepté');
    if (this.expired(q.validUntil)) throw new BadRequestException('Ce devis n’est plus valable : contactez-nous pour le mettre à jour');
    const now = new Date();
    const done = await this.prisma.$executeRaw`
      UPDATE Quote SET status = 'ACCEPTED', acceptedAt = ${now}, updatedAt = ${now}, acceptedIp = ${req.ip?.slice(0, 60) ?? null}, acceptedAgent = ${req.headers['user-agent'] ?? null}
      WHERE id = ${q.id} AND status = 'SENT'`;
    if (done) {
      const team = await this.prisma.user.findMany({ where: { active: true }, select: { id: true } });
      await this.prisma.$transaction([
        this.prisma.leadEvent.create({ data: { leadId: q.leadId, kind: 'DEVIS', body: `Devis ${q.number} accepté par le client`, authorName: 'Site' } }),
        this.prisma.notification.createMany({ data: team.map((u) => ({ userId: u.id, title: `Devis accepté : ${q.lead.name}`, body: `${q.number} · ${fcfa(q.total)}`, href: `/admin/devis/${q.id}` })) }),
      ]);
    }
    return { ok: true };
  }

  /** Paiement en ligne de la prochaine échéance, après acceptation. */
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @HttpCode(200) @Post(':token/checkout')
  async checkout(@Param('token') token: string) {
    const q = await this.find(token);
    if (q.status !== 'ACCEPTED') throw new BadRequestException(q.status === 'SENT' ? 'Acceptez d’abord le devis' : 'Ce devis n’attend pas de paiement');
    for (const i of q.installments) {
      const remaining = await this.payments.remaining(i.id);
      if (remaining > 0) {
        return this.payments.checkout(
          { leadId: q.leadId, quoteId: q.id, installmentId: i.id, label: `${q.number} · ${i.label}`, amount: remaining },
          { name: q.lead.name, email: q.lead.email, phone: q.lead.phone },
        );
      }
    }
    throw new BadRequestException('Tout est déjà payé');
  }
}

/** Diagnostic approfondi : offre, commande, suivi et paiement. */
@Controller('deep-diagnostic')
export class DeepDiagnosticController {
  constructor(private prisma: PrismaService, private leads: LeadsService, private payments: PaymentsService, private mail: MailService, private emails: EmailTexts) {}

  private async price() {
    return positive((await this.prisma.setting.findUnique({ where: { key: 'deep.price' } }))?.value);
  }

  /** Sans prix fixé dans l'admin, l'offre n'est pas proposée. */
  @Get('offer')
  async offer() {
    const price = await this.price();
    const set = (await this.prisma.setting.findUnique({ where: { key: 'deep.deduction' } }))?.value;
    // Montant déduit du premier devis : celui de l'admin, sinon le prix payé.
    const deduction = price ? (typeof set === 'number' && set >= 0 ? Math.min(set, price) : price) : 0;
    return { price, deduction, online: this.payments.online };
  }

  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  @HttpCode(200) @Post()
  async order(@Body() dto: DeepOrderDto, @Req() req: Request) {
    const price = await this.price();
    if (!price) throw new ServiceUnavailableException('Le diagnostic approfondi n’est pas proposé pour le moment');
    const token = newToken();
    if (dto.website) return { token: randomUUID() };
    const t = await this.emails.get('deep', dto.locale);
    await this.leads.intake(dto, req, {
      source: 'DIAGNOSTIC_APPROFONDI',
      writes: (id, leadId) => [this.prisma.deepDiagnostic.create({ data: { id, token, leadId, message: dto.message || null, amount: price, locale: dto.locale } })],
      team: { title: 'Diagnostic approfondi commandé', summary: `${fcfa(price)}, paiement en attente`, href: '/admin/diagnostics-approfondis', text: dto.message },
      reply: { subject: t.subject, title: escapeHtml(t.title), body: paragraphs(t.body), cta: { label: escapeHtml(t.cta), url: `${this.mail.web}${publicPath(dto.locale, `/diagnostic-approfondi/suivi/${token}`)}` } },
    });
    return { token };
  }

  private async find(token: string) {
    const d = await this.prisma.deepDiagnostic.findUnique({
      where: { token },
      include: { lead: { select: { name: true, email: true, phone: true } }, payments: { where: { status: 'SUCCEEDED' }, select: { receiptNo: true, amount: true, paidAt: true, method: true, token: true } } },
    });
    if (!d) throw new NotFoundException('Commande introuvable');
    return d;
  }

  @Get('order/:token')
  async view(@Param('token') token: string) {
    const d = await this.find(token);
    return { status: d.status, amount: d.amount, createdAt: d.createdAt, client: { name: d.lead.name }, payments: d.payments, online: this.payments.online };
  }

  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @HttpCode(200) @Post('order/:token/checkout')
  async checkout(@Param('token') token: string) {
    const d = await this.find(token);
    if (d.status !== 'PENDING_PAYMENT') throw new BadRequestException('Cette commande est déjà payée ou annulée');
    return this.payments.checkout({ leadId: d.leadId, deepDiagnosticId: d.id, label: 'Diagnostic approfondi', amount: d.amount }, { name: d.lead.name, email: d.lead.email, phone: d.lead.phone });
  }
}

@Controller()
export class PaymentsController {
  constructor(private payments: PaymentsService) {}

  /** Le navigateur transmet la référence FeexPay ; seul le serveur décide si le paiement est valide. */
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @HttpCode(200) @Post('payments/:id/feexpay')
  confirm(@Param('id') id: string, @Body() dto: ConfirmDto) {
    return this.payments.confirmFeexPay(id, dto.token, dto.reference);
  }

  /** Hors production et sans clé FeexPay seulement. */
  @HttpCode(200) @Post('payments/:id/dev-confirm')
  dev(@Param('id') id: string, @Body() dto: TokenDto) {
    return this.payments.devConfirm(id, dto.token);
  }

  @Get('receipts/:token')
  receipt(@Param('token') token: string) {
    return this.payments.receipt(token);
  }
}


@Module({ controllers: [QuotesController, DeepDiagnosticController, PaymentsController], providers: [PaymentsService], exports: [PaymentsService] })
export class PaymentsModule {}
