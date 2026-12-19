import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { PaymentMethod, Prisma } from '@prisma/client';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../common/prisma.service';
import { EmailTexts } from '../common/email-texts';
import { SettingsService } from '../common/settings.service';
import { escapeHtml, MailService } from '../mail/mail.service';
import { fetchFeexPayTransaction, isReference, paymentRefused } from './feexpay';

/** Réglages de paiement modifiables dans l'admin. Vide : l'élément n'apparaît pas. */
export const BILLING_SETTINGS = ['deep.price', 'deep.deduction', 'payment.transfer'] as const;

/** Partie secrète d'un lien privé (devis, commande, reçu). */
export const newToken = () => randomBytes(24).toString('base64url');

/** 150000 → « 150 000 FCFA ». */
export const fcfa = (n: number, locale = 'fr') => `${new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'fr-FR').format(n).replace(/[\u202f\u00a0]/g, '\u00a0')}\u00a0FCFA`;

/** Chemin public dans la langue du client. */
export const publicPath = (locale: string, path: string) => (locale === 'en' ? `/en${path}` : path);

const MAIL = {
  fr: { amount: 'Montant', object: 'Objet' },
  en: { amount: 'Amount', object: 'For' },
};

export interface OnlineTarget { leadId: string; quoteId?: string; installmentId?: string; deepDiagnosticId?: string; label: string; amount: number }

@Injectable()
export class PaymentsService {
  private log = new Logger('Paiements');
  constructor(private prisma: PrismaService, private mail: MailService, private cfg: ConfigService, private settings: SettingsService, private emails: EmailTexts) {}

  /** D-2026-0001, R-2026-0001 : un compteur par préfixe et par année, incrémenté par la base. */
  async nextNumber(prefix: 'D' | 'R'): Promise<string> {
    const year = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Porto-Novo', year: 'numeric' }).format(new Date());
    const key = `${prefix}-${year}`;
    const bump = () => this.prisma.counter.upsert({ where: { key }, create: { key, value: 1 }, update: { value: { increment: 1 } } });
    // Deux premières demandes de l'année au même instant : l'une crée la ligne, l'autre réessaie et l'incrémente.
    const c = await bump().catch(bump);
    return `${key}-${String(c.value).padStart(4, '0')}`;
  }

  get online(): boolean {
    return !!this.cfg.get<string>('FEEXPAY_API_KEY') || process.env.NODE_ENV !== 'production';
  }

  /**
   * Prépare un paiement FeexPay : le navigateur ouvre le module FeexPay avec ce montant, puis renvoie la référence.
   * Une tentative abandonnée est reprise plutôt que d'empiler les paiements en attente.
   */
  async checkout(t: OnlineTarget, customer: { name: string; email: string; phone: string | null }) {
    if (t.amount <= 0) throw new BadRequestException('Rien à payer');
    if (!this.online) throw new ServiceUnavailableException('Le paiement en ligne n’est pas encore disponible. Contactez-nous pour payer par virement ou en espèces.');
    const where: Prisma.PaymentWhereInput = { method: 'FEEXPAY', status: 'PENDING', providerRef: null, ...(t.installmentId ? { installmentId: t.installmentId } : { deepDiagnosticId: t.deepDiagnosticId }) };
    const open = await this.prisma.payment.findFirst({ where, select: { id: true } });
    const data = { leadId: t.leadId, quoteId: t.quoteId, installmentId: t.installmentId, deepDiagnosticId: t.deepDiagnosticId, label: t.label, amount: t.amount, method: 'FEEXPAY' as const };
    const p = open ? await this.prisma.payment.update({ where: { id: open.id }, data }) : await this.prisma.payment.create({ data: { ...data, token: newToken() } });
    // Hors production et sans clé : paiement simulé, pour tester les parcours.
    const dev = !this.cfg.get<string>('FEEXPAY_API_KEY');
    return { paymentId: p.id, amount: p.amount, description: p.label, customer, ...(dev ? { dev: true } : {}) };
  }

  /** Paiement rattaché au devis ou à la commande dont le lien privé est fourni. */
  async owned(paymentId: string, token: string) {
    const p = await this.prisma.payment.findUnique({ where: { id: paymentId }, include: { quote: { select: { token: true } }, deepDiagnostic: { select: { token: true } } } });
    const parent = p?.quote?.token ?? p?.deepDiagnostic?.token;
    if (!p || !token || parent !== token || p.method !== 'FEEXPAY') throw new NotFoundException('Paiement introuvable');
    return p;
  }

  async confirmFeexPay(paymentId: string, token: string, reference: string) {
    const p = await this.owned(paymentId, token);
    if (p.status === 'SUCCEEDED') return { status: p.status };
    const ref = reference.trim();
    if (!isReference(ref)) throw paymentRefused('Référence de paiement FeexPay invalide.');
    // Gardée tout de suite : si FeexPay ne répond pas, l'équipe pourra refaire la vérification.
    if (!p.providerRef) await this.prisma.payment.updateMany({ where: { id: p.id, providerRef: null }, data: { providerRef: ref } });
    return this.verify(p.id, ref);
  }

  /** Nouvelle vérification depuis l'admin, avec la référence transmise par le navigateur. */
  async recheck(paymentId: string) {
    const p = await this.prisma.payment.findUnique({ where: { id: paymentId } });
    if (!p || p.method !== 'FEEXPAY') throw new NotFoundException('Paiement introuvable');
    if (p.status === 'SUCCEEDED') return { status: p.status };
    if (!p.providerRef) throw new BadRequestException('Aucune référence FeexPay n’a été transmise pour ce paiement : le client n’est pas allé au bout.');
    return this.verify(p.id, p.providerRef);
  }

  private async verify(paymentId: string, ref: string) {
    const p = await this.prisma.payment.findUniqueOrThrow({ where: { id: paymentId } });
    const tx = await fetchFeexPayTransaction(ref);
    if (tx.status === 'PENDING') throw paymentRefused('Paiement en cours de confirmation chez FeexPay : réessayez dans un instant.');
    if (tx.status !== 'SUCCESSFUL' && tx.status !== 'SUCCESS') {
      await this.prisma.$executeRaw`UPDATE Payment SET status = 'FAILED', updatedAt = ${new Date()} WHERE id = ${p.id} AND status = 'PENDING'`;
      throw paymentRefused('Paiement non confirmé par FeexPay.');
    }
    if (tx.reference && tx.reference !== ref) throw paymentRefused('Référence de paiement incohérente.');
    if (!Number.isFinite(tx.amount) || tx.amount < p.amount) throw paymentRefused('Le montant payé ne couvre pas le montant dû.');
    const reused = await this.prisma.payment.findFirst({ where: { providerRef: ref, status: 'SUCCEEDED', id: { not: p.id } }, select: { id: true } });
    if (reused) throw new ConflictException('Ce paiement a déjà été utilisé.');
    await this.markSucceeded(p.id, { providerRef: ref });
    return { status: 'SUCCEEDED' };
  }

  async devConfirm(paymentId: string, token: string) {
    if (process.env.NODE_ENV === 'production' || this.cfg.get<string>('FEEXPAY_API_KEY')) throw new ForbiddenException();
    const p = await this.owned(paymentId, token);
    await this.markSucceeded(p.id, { providerRef: `dev-${p.id}` });
    return { status: 'SUCCEEDED' };
  }

  /** Reste à payer sur une échéance. */
  async remaining(installmentId: string): Promise<number> {
    const i = await this.prisma.installment.findUniqueOrThrow({ where: { id: installmentId }, select: { amount: true } });
    const paid = await this.prisma.payment.aggregate({ where: { installmentId, status: 'SUCCEEDED' }, _sum: { amount: true } });
    return Math.max(0, i.amount - (paid._sum.amount ?? 0));
  }

  /** Virement ou espèces, enregistré par l'équipe. */
  async recordManual(o: { installmentId?: string; deepDiagnosticId?: string; amount: number; method: Exclude<PaymentMethod, 'FEEXPAY'>; paidAt?: Date; note?: string }, actor: string) {
    let target: OnlineTarget;
    if (o.installmentId) {
      const i = await this.prisma.installment.findUnique({ where: { id: o.installmentId }, include: { quote: true } });
      if (!i) throw new NotFoundException('Échéance introuvable');
      if (i.quote.status !== 'SENT' && i.quote.status !== 'ACCEPTED') throw new BadRequestException('Ce devis n’attend pas de paiement');
      if (o.amount > (await this.remaining(i.id))) throw new BadRequestException('Le montant dépasse ce qui reste à payer sur cette échéance');
      target = { leadId: i.quote.leadId, quoteId: i.quoteId, installmentId: i.id, label: `${i.quote.number} · ${i.label}`, amount: o.amount };
    } else if (o.deepDiagnosticId) {
      const d = await this.prisma.deepDiagnostic.findUnique({ where: { id: o.deepDiagnosticId } });
      if (!d) throw new NotFoundException('Commande introuvable');
      if (d.status !== 'PENDING_PAYMENT') throw new BadRequestException('Cette commande est déjà payée ou annulée');
      if (o.amount !== d.amount) throw new BadRequestException(`Le diagnostic approfondi se paie en une fois : ${fcfa(d.amount)}`);
      target = { leadId: d.leadId, deepDiagnosticId: d.id, label: 'Diagnostic approfondi', amount: o.amount };
    } else throw new BadRequestException('Indiquez l’échéance ou la commande concernée');
    const p = await this.prisma.payment.create({ data: { ...target, token: newToken(), method: o.method, note: o.note || null, recordedBy: actor } });
    await this.markSucceeded(p.id, { paidAt: o.paidAt, actor });
    return { id: p.id };
  }

  /** Idempotent : un paiement validé deux fois ne produit qu'un reçu et qu'une série d'emails. */
  async markSucceeded(paymentId: string, o: { providerRef?: string; paidAt?: Date; actor?: string } = {}) {
    const now = new Date();
    const ref = o.providerRef ?? null;
    const changed = await this.prisma.$executeRaw`
      UPDATE Payment SET status = 'SUCCEEDED', paidAt = ${o.paidAt ?? now}, updatedAt = ${now}, providerRef = COALESCE(${ref}, providerRef), settledRef = ${ref}
      WHERE id = ${paymentId} AND status <> 'SUCCEEDED'`.catch((e) => {
      // settledRef est unique : la même référence ne règle jamais deux paiements, même envoyée deux fois au même instant.
      if (/1062|Duplicate entry/.test(String((e as Error).message))) throw new ConflictException('Ce paiement a déjà été utilisé.');
      throw e;
    });
    if (!changed) return;
    const receiptNo = await this.nextNumber('R');
    const p = await this.prisma.payment.update({
      where: { id: paymentId }, data: { receiptNo },
      include: { lead: true, quote: true, deepDiagnostic: true },
    });

    if (p.installmentId && (await this.remaining(p.installmentId)) === 0) {
      await this.prisma.installment.update({ where: { id: p.installmentId }, data: { paidAt: new Date() } });
    }
    if (p.quoteId) {
      const open = await this.prisma.installment.count({ where: { quoteId: p.quoteId, paidAt: null } });
      if (!open) await this.prisma.quote.update({ where: { id: p.quoteId }, data: { status: 'PAID' } });
    }
    if (p.deepDiagnosticId) {
      const set = (await this.prisma.setting.findUnique({ where: { key: 'deep.deduction' } }))?.value;
      const deductible = typeof set === 'number' && set >= 0 ? Math.min(set, p.amount) : p.amount;
      await this.prisma.deepDiagnostic.update({ where: { id: p.deepDiagnosticId }, data: { status: 'PAID', deductible } });
    }

    const locale = p.quote?.locale ?? p.deepDiagnostic?.locale ?? p.lead.locale;
    const how = { FEEXPAY: 'FeexPay', TRANSFER: 'virement', CASH: 'espèces' }[p.method];
    const team = await this.prisma.user.findMany({ where: { active: true }, select: { id: true } });
    await this.prisma.$transaction([
      this.prisma.leadEvent.create({ data: { leadId: p.leadId, kind: 'PAIEMENT', body: `Paiement reçu (${how}) : ${fcfa(p.amount)}, ${p.label}, reçu ${receiptNo}`, authorName: o.actor ?? 'Site' } }),
      this.prisma.notification.createMany({ data: team.map((u) => ({ userId: u.id, title: `Paiement reçu : ${p.lead.name}`, body: `${fcfa(p.amount)} · ${p.label}`, href: '/admin/paiements' })) }),
    ]);

    const t = MAIL[locale === 'en' ? 'en' : 'fr'];
    const e = await this.emails.get('payment', locale);
    const label = p.deepDiagnosticId && locale === 'en' ? 'In-depth assessment' : p.label;
    void this.mail.send(p.lead.email, `${e.subject} · ${receiptNo}`, this.mail.layout(
      escapeHtml(e.title),
      `<p><b>${t.amount} :</b> ${fcfa(p.amount, locale)}</p><p><b>${t.object} :</b> ${escapeHtml(label)}</p>`,
      { label: escapeHtml(e.cta), url: `${this.mail.web}${publicPath(locale, `/recu/${p.token}`)}` }, locale,
    ), p.lead.name);
    const admin = this.cfg.get<string>('MAIL_ADMIN_EMAIL');
    if (admin) void this.mail.send(admin, `Paiement reçu : ${fcfa(p.amount)}`, this.mail.layout('Paiement reçu',
      `<p><b>${escapeHtml(p.lead.name)}</b> · ${escapeHtml(p.label)}</p><p>${fcfa(p.amount)} par ${how}, reçu ${receiptNo}.</p>`,
      { label: 'Ouvrir l’administration', url: `${this.mail.web}/admin/paiements` }));
    this.log.log(`Paiement ${p.id} validé : ${p.amount} FCFA (${p.method})`);
  }

  /** Reçu imprimable. Les coordonnées de l'émetteur viennent des mentions légales et des contacts de l'admin. */
  async receipt(token: string) {
    const p = await this.prisma.payment.findUnique({
      where: { token },
      include: { lead: { select: { name: true, company: true } }, quote: { select: { number: true, title: true, locale: true } }, installment: { select: { label: true } }, deepDiagnostic: { select: { locale: true } } },
    });
    if (!p || p.status !== 'SUCCEEDED' || !p.receiptNo) throw new NotFoundException('Reçu introuvable');
    const s = await this.settings.publicValues();
    const issuer = Object.fromEntries(['legal.name', 'legal.form', 'legal.rccm', 'legal.ifu', 'legal.address', 'contact.email', 'contact.phone'].filter((k) => s[k]).map((k) => [k, s[k]]));
    return {
      receiptNo: p.receiptNo, paidAt: p.paidAt, amount: p.amount, method: p.method,
      client: p.lead, issuer,
      quote: p.quote ? { number: p.quote.number, title: p.quote.title } : null,
      installment: p.installment?.label ?? null,
      deep: !!p.deepDiagnosticId,
    };
  }
}
