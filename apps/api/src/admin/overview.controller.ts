import { Controller, Get, HttpCode, Post, Query } from '@nestjs/common';
import { Auth, CurrentUser, JwtUser } from '../common/auth';
import { PrismaService } from '../common/prisma.service';

const DAY = 86_400_000;
/** Fin de la journée au Bénin (UTC+1 toute l'année). */
const endOfToday = () => new Date(Math.floor((Date.now() + 3_600_000) / DAY) * DAY + DAY - 3_600_000);

@Auth()
@Controller('admin')
export class OverviewController {
  constructor(private prisma: PrismaService) {}

  @Get('dashboard')
  async dashboard() {
    const now = new Date();
    const since = new Date(+now - 30 * DAY);
    const before = new Date(+now - 60 * DAY);
    const period = async (gte: Date, lt: Date) => {
      const createdAt = { gte, lt };
      const [leads, diagnostics, appointments, won] = await Promise.all([
        this.prisma.lead.count({ where: { createdAt } }),
        this.prisma.diagnostic.count({ where: { createdAt } }),
        this.prisma.appointment.count({ where: { createdAt } }),
        // Comptés au passage à « gagné », quelle que soit la date d'arrivée du prospect.
        this.prisma.leadEvent.findMany({ where: { createdAt, kind: 'STATUS', body: { endsWith: '>WON' }, lead: { status: 'WON' } }, select: { leadId: true }, distinct: ['leadId'] }).then((r) => r.length),
      ]);
      return { leads, diagnostics, appointments, won };
    };
    const person = { select: { id: true, name: true, company: true } };
    const [newLeads, toConfirm, unread, tasks, upcoming, current, previous, recent, origin] = await Promise.all([
      this.prisma.lead.count({ where: { status: 'NEW' } }),
      this.prisma.appointment.count({ where: { status: 'REQUESTED' } }),
      this.prisma.contactMessage.count({ where: { readAt: null } }),
      this.prisma.leadTask.findMany({ where: { doneAt: null, dueAt: { lt: endOfToday() } }, orderBy: { dueAt: 'asc' }, take: 20, include: { lead: person } }),
      this.prisma.appointment.findMany({ where: { status: 'CONFIRMED', slot: { endsAt: { gte: now } } }, orderBy: { slot: { startsAt: 'asc' } }, take: 6, select: { id: true, topic: true, location: true, slot: { select: { startsAt: true } }, lead: person } }),
      period(since, now), period(before, since),
      this.prisma.lead.findMany({ orderBy: { createdAt: 'desc' }, take: 6, select: { id: true, name: true, company: true, source: true, status: true, createdAt: true } }),
      this.prisma.lead.findMany({ where: { createdAt: { gte: since } }, select: { source: true, campaign: true } }),
    ]);
    const bySource: Record<string, number> = {};
    const byCampaign: Record<string, number> = {};
    for (const l of origin) {
      bySource[l.source] = (bySource[l.source] ?? 0) + 1;
      const c = l.campaign as Record<string, string> | null;
      const name = c ? [c.utm_source, c.utm_campaign].filter(Boolean).join(' · ') || 'Campagne sans nom' : 'Sans publicité identifiée';
      byCampaign[name] = (byCampaign[name] ?? 0) + 1;
    }
    return { todo: { newLeads, toConfirm, unread }, tasks, upcoming, current, previous, recent, bySource, byCampaign };
  }

  @Get('notifications')
  async notifications(@CurrentUser() user: JwtUser) {
    const [items, unread] = await Promise.all([
      this.prisma.notification.findMany({ where: { userId: user.sub }, orderBy: { createdAt: 'desc' }, take: 20 }),
      this.prisma.notification.count({ where: { userId: user.sub, readAt: null } }),
    ]);
    return { items, unread };
  }
  @HttpCode(200) @Post('notifications/read')
  async read(@CurrentUser() user: JwtUser) {
    await this.prisma.notification.updateMany({ where: { userId: user.sub, readAt: null }, data: { readAt: new Date() } });
    return { ok: true };
  }

  /** Recherche rapide (Ctrl+K). */
  @Get('search')
  async search(@Query('q') q?: string) {
    const text = q?.trim().slice(0, 100) ?? '';
    if (text.length < 2) return [];
    return this.prisma.lead.findMany({
      where: { OR: [{ name: { contains: text } }, { email: { contains: text } }, { company: { contains: text } }, { phone: { contains: text } }] },
      orderBy: { updatedAt: 'desc' }, take: 8, select: { id: true, name: true, company: true, email: true },
    });
  }

  /** Personnes à qui confier un prospect. */
  @Get('team')
  team() {
    return this.prisma.user.findMany({ where: { active: true }, orderBy: { firstName: 'asc' }, select: { id: true, firstName: true, lastName: true } });
  }
}
