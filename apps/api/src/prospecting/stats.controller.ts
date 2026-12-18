import { Controller, Get, Query } from '@nestjs/common';
import { CompanyStatus, Prisma } from '@prisma/client';
import { Auth } from '../common/auth';
import { PrismaService } from '../common/prisma.service';

const DAY = 86_400_000;
const PERIODS: Record<string, number | null> = { '7': 7, '30': 30, '90': 90, '365': 365, all: null };

/**
 * Étapes atteintes (décision du 2026-12-18) : une entreprise compte dans chaque étape qu'elle a atteinte,
 * même si elle est allée plus loin. Elle compte dans la période où elle a atteint l'étape pour la première fois.
 * « Prospect non intéressé » ne fait avancer dans aucune étape.
 */
const FROM: Record<'qualified' | 'prepared' | 'sent' | 'replied' | 'interested' | 'signed', CompanyStatus[]> = {
  qualified: ['VERIFIED', 'PREPARED', 'SENT', 'FOLLOW_UP', 'REPLIED', 'MEETING', 'PROPOSAL', 'SIGNED'],
  prepared: ['PREPARED', 'SENT', 'FOLLOW_UP', 'REPLIED', 'MEETING', 'PROPOSAL', 'SIGNED'],
  sent: ['SENT', 'FOLLOW_UP', 'REPLIED', 'MEETING', 'PROPOSAL', 'SIGNED'],
  replied: ['REPLIED', 'MEETING', 'PROPOSAL', 'SIGNED'],
  /** Intéressée : « Rendez-vous obtenu » ou plus loin. */
  interested: ['MEETING', 'PROPOSAL', 'SIGNED'],
  signed: ['SIGNED'],
};

/** Jour au Bénin (UTC+1), AAAA-MM-JJ. */
const beninDay = (d: Date) => new Date(d.getTime() + 3_600_000).toISOString().slice(0, 10);

@Auth()
@Controller('admin/prospecting/stats')
export class ProspectingStatsController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async stats(@Query('days') days?: string) {
    const key = days && days in PERIODS ? days : '30';
    const n = PERIODS[key];
    const since = n === null ? null : new Date(Date.now() - n * DAY);
    const range = since ? { gte: since } : undefined;
    const fromProspecting = { prospectCompany: { isNot: null } } satisfies Prisma.LeadWhereInput;

    const reached = async (statuses: CompanyStatus[]) => {
      const rows = await this.prisma.$queryRaw<{ n: bigint }[]>`
        SELECT COUNT(*) AS n FROM (
          SELECT companyId, MIN(createdAt) AS first FROM CompanyEvent
          WHERE kind = 'STATUS' AND SUBSTRING_INDEX(body, '>', -1) IN (${Prisma.join(statuses)})
          GROUP BY companyId
        ) t ${since ? Prisma.sql`WHERE t.first >= ${since}` : Prisma.empty}`;
      return Number(rows[0]?.n ?? 0);
    };

    const [identified, qualified, prepared, sent, replied, interested, signed, emailsPrepared, followUps, meetings, revenue, sentRows] = await Promise.all([
      this.prisma.company.count({ where: { createdAt: range } }),
      reached(FROM.qualified), reached(FROM.prepared), reached(FROM.sent), reached(FROM.replied), reached(FROM.interested), reached(FROM.signed),
      this.prisma.companyEmail.count({ where: { status: { not: 'CANCELLED' }, createdAt: range } }),
      this.prisma.companyEmail.count({ where: { status: 'SENT', kind: 'FOLLOW_UP', sentAt: range } }),
      this.prisma.appointment.count({ where: { status: { not: 'CANCELLED' }, createdAt: range, lead: fromProspecting } }),
      this.prisma.payment.aggregate({ where: { status: 'SUCCEEDED', paidAt: range, lead: fromProspecting }, _sum: { amount: true } }),
      this.prisma.companyEmail.findMany({ where: { status: 'SENT', sentAt: since ? { gte: since } : { not: null } }, select: { sentAt: true } }),
    ]);

    // Emails envoyés par jour (période de 90 jours au plus) ou par mois.
    const byMonth = n === null || n > 90;
    const sentBy: Record<string, number> = {};
    for (const r of sentRows) { const k = beninDay(r.sentAt!).slice(0, byMonth ? 7 : 10); sentBy[k] = (sentBy[k] ?? 0) + 1; }
    const keys: string[] = [];
    if (byMonth) {
      const first = n === null ? Object.keys(sentBy).sort()[0] : beninDay(since!).slice(0, 7);
      if (first) for (let [y, m] = first.split('-').map(Number), end = beninDay(new Date()).slice(0, 7); ; m === 12 ? (y++, m = 1) : m++) {
        const k = `${y}-${String(m).padStart(2, '0')}`; keys.push(k); if (k >= end) break;
      }
    } else for (let i = n! - 1; i >= 0; i--) keys.push(beninDay(new Date(Date.now() - i * DAY)));

    return {
      days: key, byMonth,
      funnel: { identified, qualified, prepared, sent, replied, interested, meetings, signed, revenue: revenue._sum.amount ?? 0 },
      emails: { prepared: emailsPrepared, sent: sentRows.length, followUps },
      sentSeries: keys.map((k) => [k, sentBy[k] ?? 0] as [string, number]),
    };
  }
}
