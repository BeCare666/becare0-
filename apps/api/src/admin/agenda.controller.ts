import { BadRequestException, Body, ConflictException, Controller, Delete, Get, NotFoundException, Param, Patch, Post, Query } from '@nestjs/common';
import { AppointmentStatus, Prisma } from '@prisma/client';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsDateString, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { Auth, CurrentUser, JwtUser } from '../common/auth';
import { Trim } from '../common/leads.service';
import { beninDate } from '../common/locale';
import { EmailTexts, paragraphs } from '../common/email-texts';
import { PrismaService } from '../common/prisma.service';
import { escapeHtml, MailService } from '../mail/mail.service';
import { Audited } from './audit';
import { paging } from './paging';

class UpdateAppointmentDto {
  @IsOptional() @IsIn(['CONFIRMED', 'DONE', 'CANCELLED']) status?: 'CONFIRMED' | 'DONE' | 'CANCELLED';
  @IsOptional() @Trim() @IsString() @MaxLength(300) location?: string;
  /** Nouvelle date, ou date proposée quand le visiteur n'avait pas choisi de créneau. */
  @IsOptional() @IsDateString() startsAt?: string;
  @IsOptional() @IsInt() @Min(10) @Max(480) minutes?: number;
}
class SlotDto { @IsDateString() startsAt: string; @IsDateString() endsAt: string }
class CreateSlotsDto { @IsArray() @ArrayMinSize(1) @ArrayMaxSize(500) @ValidateNested({ each: true }) @Type(() => SlotDto) slots: SlotDto[] }

const MAIL = {
  fr: { when: 'Date ', zone: 'heure du Bénin', where: 'Lieu ou lien ', path: '/rendez-vous' },
  en: { when: 'Date', zone: 'Benin time', where: 'Place or link', path: '/en/rendez-vous' },
};

@Auth() @Audited('rendez-vous', 'appointment')
@Controller('admin/appointments')
export class AppointmentsAdminController {
  constructor(private prisma: PrismaService, private mail: MailService, private emails: EmailTexts) {}

  @Get()
  async list(@Query('status') status?: string, @Query('page') page?: string) {
    const where = status && status in AppointmentStatus ? { status: status as AppointmentStatus } : {};
    const [items, total] = await Promise.all([
      this.prisma.appointment.findMany({ where, orderBy: { createdAt: 'desc' }, include: { slot: true, lead: { select: { id: true, name: true, email: true, phone: true, company: true, locale: true } } }, ...paging(page) }),
      this.prisma.appointment.count({ where }),
    ]);
    return { items, total };
  }

  /** Confirmer, déplacer, clore ou annuler. Le visiteur est prévenu par email, sauf quand le rendez-vous est marqué terminé. */
  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateAppointmentDto, @CurrentUser() user: JwtUser) {
    const a = await this.prisma.appointment.findUnique({ where: { id }, include: { slot: true, lead: true } });
    if (!a) throw new NotFoundException('Rendez-vous introuvable');
    if (a.status === 'CANCELLED' || a.status === 'DONE') throw new BadRequestException('Ce rendez-vous est déjà clos');

    const status = dto.status ?? a.status;
    let slot = a.slot;
    if (dto.startsAt && status !== 'CANCELLED') {
      const startsAt = new Date(dto.startsAt);
      if (startsAt <= new Date()) throw new BadRequestException('Choisissez une date à venir');
      if (+startsAt !== +(a.slot?.startsAt ?? 0)) {
        const endsAt = new Date(+startsAt + (dto.minutes ?? 30) * 60_000);
        const found = await this.prisma.slot.findUnique({ where: { startsAt }, include: { appointment: { select: { id: true } } } });
        if (found?.appointment) throw new ConflictException('Un autre rendez-vous occupe déjà cette date');
        slot = found ?? (await this.prisma.slot.create({ data: { startsAt, endsAt } }));
      }
    }
    if (status === 'CONFIRMED' && !slot) throw new BadRequestException('Choisissez une date avant de confirmer');

    const location = dto.location === undefined ? a.location : dto.location || null;
    const told = status === 'CANCELLED' || (status === 'CONFIRMED' && (a.status !== 'CONFIRMED' || slot?.id !== a.slotId || location !== a.location));
    const date = slot ? beninDate(slot.startsAt, 'fr') : 'sans date';
    const label = { CONFIRMED: 'Rendez-vous confirmé', DONE: 'Rendez-vous terminé', CANCELLED: 'Rendez-vous annulé', REQUESTED: 'Rendez-vous modifié' }[status];
    const author = await this.prisma.user.findUnique({ where: { id: user.sub }, select: { firstName: true, lastName: true } });
    try {
      await this.prisma.$transaction([
        // Annulé : le créneau redevient libre. La date reste dans l'historique du prospect.
        this.prisma.appointment.update({ where: { id }, data: { status, location, slotId: status === 'CANCELLED' ? null : slot?.id ?? null } }),
        this.prisma.leadEvent.create({ data: { leadId: a.leadId, kind: 'RDV', body: `${label} : ${date}`, authorName: author ? `${author.firstName} ${author.lastName ?? ''}`.trim() : '?' } }),
      ]);
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new ConflictException('Un autre rendez-vous occupe déjà cette date');
      throw e;
    }
    return { ok: true, emailed: told ? await this.tell(a.lead, status === 'CANCELLED', slot?.startsAt, location) : null };
  }

  private async tell(lead: { email: string; locale: string }, off: boolean, at?: Date, location?: string | null) {
    const lang = lead.locale === 'en' ? 'en' : 'fr';
    const t = MAIL[lang];
    const e = await this.emails.get(off ? 'bookingCancelled' : 'bookingConfirmed', lang);
    const when = at ? `<p><b>${t.when}:</b> ${beninDate(at, lang)} (${t.zone})</p>` : '';
    return this.mail.send(lead.email, e.subject, off
      ? this.mail.layout(escapeHtml(e.title), when + paragraphs(e.body), { label: escapeHtml(e.cta), url: `${this.mail.web}${t.path}` }, lang)
      : this.mail.layout(escapeHtml(e.title), when + (location ? `<p><b>${t.where}:</b> ${escapeHtml(location)}</p>` : ''), undefined, lang));
  }

}

@Auth() @Audited('créneau', 'slot')
@Controller('admin/slots')
export class SlotsAdminController {
  constructor(private prisma: PrismaService) {}

  @Get()
  list() {
    return this.prisma.slot.findMany({
      where: { endsAt: { gte: new Date() } }, orderBy: { startsAt: 'asc' }, take: 1000,
      include: { appointment: { select: { id: true, status: true, lead: { select: { id: true, name: true } } } } },
    });
  }

  @Post()
  async create(@Body() dto: CreateSlotsDto) {
    const data = dto.slots.map((s) => ({ startsAt: new Date(s.startsAt), endsAt: new Date(s.endsAt) }));
    if (data.some((s) => s.endsAt <= s.startsAt || s.startsAt <= new Date())) throw new BadRequestException('Un créneau est passé ou invalide');
    // Une heure déjà ouverte est ignorée, pas dupliquée.
    const { count } = await this.prisma.slot.createMany({ data, skipDuplicates: true });
    return { created: count };
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    const { count } = await this.prisma.slot.deleteMany({ where: { id, appointment: { is: null } } });
    if (!count) throw new BadRequestException('Ce créneau est réservé : annulez ou déplacez d’abord le rendez-vous');
    return { ok: true };
  }
}
