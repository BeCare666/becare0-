import { Body, ConflictException, Controller, Get, HttpCode, Module, Post, Req } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Prisma } from '@prisma/client';
import { IsOptional, IsString, MaxLength, MinLength, ValidateIf } from 'class-validator';
import { Request } from 'express';
import { LeadDto, LeadsService, Trim } from '../common/leads.service';
import { beninDate } from '../common/locale';
import { EmailTexts, paragraphs } from '../common/email-texts';
import { PrismaService } from '../common/prisma.service';
import { escapeHtml } from '../mail/mail.service';
import { SettingsService } from '../common/settings.service';

export class AppointmentDto extends LeadDto {
  @Trim() @IsString() @MinLength(2) @MaxLength(80) topic: string;
  @IsOptional() @IsString() @MaxLength(40) slotId?: string;
  /** Sans créneau, le message est obligatoire : il contient les disponibilités du visiteur. */
  @ValidateIf((o: AppointmentDto) => !o.slotId || !!o.message) @Trim() @IsString() @MinLength(10) @MaxLength(3000) message?: string;
}

const DAYS_AHEAD = 60;
const REPLY = {
  fr: { slot: 'Créneau demandé ', zone: 'heure du Bénin' },
  en: { slot: 'Requested time', zone: 'Benin time' },
};

@Controller('appointments')
export class AppointmentsController {
  constructor(private prisma: PrismaService, private leads: LeadsService, private settings: SettingsService, private emails: EmailTexts) {}

  /** Créneaux libres, ni trop proches ni trop lointains. */
  private async bookable(): Promise<Prisma.SlotWhereInput> {
    const from = new Date(Date.now() + (await this.settings.minLeadHours()) * 3_600_000);
    return { appointment: { is: null }, startsAt: { gte: from, lte: new Date(Date.now() + DAYS_AHEAD * 86_400_000) } };
  }

  @Get('slots')
  async slots() {
    return this.prisma.slot.findMany({ where: await this.bookable(), orderBy: { startsAt: 'asc' }, select: { id: true, startsAt: true, endsAt: true } });
  }

  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  @HttpCode(200) @Post()
  async request(@Body() dto: AppointmentDto, @Req() req: Request) {
    if (dto.website) return { ok: true };
    const slot = dto.slotId ? await this.prisma.slot.findFirst({ where: { id: dto.slotId, ...(await this.bookable()) } }) : null;
    if (dto.slotId && !slot) throw new ConflictException('Ce créneau n’est plus disponible');
    const t = REPLY[dto.locale];
    const e = await this.emails.get('booking', dto.locale);
    try {
      await this.leads.intake(dto, req, {
        source: 'RENDEZ_VOUS',
        writes: (id, leadId) => [this.prisma.appointment.create({ data: { id, leadId, slotId: slot?.id ?? null, topic: dto.topic, message: dto.message || null } })],
        team: {
          title: 'Demande de rendez-vous', summary: slot ? beninDate(slot.startsAt, 'fr') : 'créneau à proposer', href: '/admin/rendez-vous',
          lines: [['Sujet', dto.topic], ['Créneau', slot ? `${beninDate(slot.startsAt, 'fr')} (heure du Bénin)` : 'à proposer']], text: dto.message,
        },
        reply: {
          subject: e.subject, title: escapeHtml(e.title),
          body: (slot ? `<p><b>${t.slot}:</b> ${beninDate(slot.startsAt, dto.locale)} (${t.zone})</p>` : '') + paragraphs(e.body),
        },
      });
    } catch (e) {
      // Deux demandes au même instant : la contrainte unique sur slotId n'en laisse passer qu'une.
      if (slot && e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new ConflictException('Ce créneau n’est plus disponible');
      throw e;
    }
    return { ok: true };
  }
}

@Module({ controllers: [AppointmentsController] })
export class AppointmentsModule {}
