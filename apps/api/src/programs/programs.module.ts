import { BadRequestException, Body, ConflictException, Controller, Get, HttpCode, Module, NotFoundException, Param, ParseEnumPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApplicationStatus, Program } from '@prisma/client';
import { Equals, IsEnum, IsString, MaxLength, MinLength } from 'class-validator';
import type { Request } from 'express';
import { Audited } from '../admin/audit';
import { paging } from '../admin/paging';
import { Auth } from '../common/auth';
import { EmailTexts, paragraphs } from '../common/email-texts';
import { LeadDto, LeadsService, Trim } from '../common/leads.service';
import { Locale, localize } from '../common/locale';
import { PrismaService } from '../common/prisma.service';
import { escapeHtml } from '../mail/mail.service';

class ApplyDto extends LeadDto {
  @Trim() @IsString() @MinLength(10) @MaxLength(5000) message: string;
  @Equals(true) terms: boolean;
}
class StatusDto { @IsEnum(ApplicationStatus) status: ApplicationStatus }

/** Jour courant au Bénin (UTC+1 toute l'année) : 2026-12-24. */
const today = () => new Date(Date.now() + 3_600_000).toISOString().slice(0, 10);

/** Ouvert entre les deux dates comprises, tant qu'il reste des places. Sans dates : pas encore ouvert. */
export function programStatus(p: Pick<Program, 'closed' | 'startsOn' | 'endsOn' | 'places'>, accepted: number, day = today()): 'soon' | 'open' | 'full' | 'closed' {
  if (p.closed || (p.endsOn && day > p.endsOn)) return 'closed';
  if (p.places !== null && accepted >= p.places) return 'full';
  return p.startsOn && p.endsOn && day >= p.startsOn ? 'open' : 'soon';
}

const accepted = { _count: { select: { applications: { where: { status: ApplicationStatus.ACCEPTED } } } } };
const noBody = { bodyFr: true, bodyEn: true } as const;
function view<T extends Omit<Program, 'bodyFr' | 'bodyEn'> & { _count: { applications: number } }>({ _count, closed, published: _p, ...p }: T) {
  const taken = _count.applications;
  return { ...p, status: programStatus({ ...p, closed }, taken), placesLeft: p.places === null ? null : Math.max(0, p.places - taken) };
}

@Controller()
export class ProgramsController {
  constructor(private prisma: PrismaService, private leads: LeadsService, private emails: EmailTexts) {}

  @Get('content/:locale/programs')
  async list(@Param('locale', new ParseEnumPipe(Locale)) l: Locale) {
    const rows = await this.prisma.program.findMany({ where: { published: true }, orderBy: [{ order: 'asc' }, { id: 'asc' }], omit: noBody, include: accepted });
    return localize(rows.map(view), l);
  }

  @Get('content/:locale/programs/:slug')
  async one(@Param('locale', new ParseEnumPipe(Locale)) l: Locale, @Param('slug') slug: string) {
    const row = await this.prisma.program.findFirst({ where: { slug, published: true }, include: accepted });
    if (!row) throw new NotFoundException('Contenu introuvable');
    return localize([view(row)], l)[0];
  }

  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  @HttpCode(200) @Post('programs/:slug/apply')
  async apply(@Param('slug') slug: string, @Body() dto: ApplyDto, @Req() req: Request) {
    if (dto.website) return { ok: true };
    const p = await this.prisma.program.findFirst({ where: { slug, published: true }, include: accepted });
    if (!p) throw new NotFoundException('Programme introuvable');
    if (programStatus(p, p._count.applications) !== 'open') throw new ConflictException('Les candidatures sont fermées');
    // Même personne, même programme : son message est remplacé, sans créer une deuxième candidature.
    const known = await this.prisma.programApplication.findFirst({ where: { programId: p.id, status: 'PENDING', lead: { email: dto.email.toLowerCase() } }, select: { id: true } });
    const t = await this.emails.get('program', dto.locale);
    await this.leads.intake(dto, req, {
      source: 'PROGRAMME',
      writes: (id, leadId) => [known
        ? this.prisma.programApplication.update({ where: { id: known.id }, data: { message: dto.message } })
        : this.prisma.programApplication.create({ data: { id, leadId, programId: p.id, programTitle: p.titleFr, message: dto.message } })],
      team: { title: 'Candidature à un programme', summary: p.titleFr, href: '/admin/candidatures', text: dto.message },
      reply: { subject: t.subject, title: escapeHtml(t.title), body: paragraphs(t.body) },
    });
    return { ok: true };
  }
}

@Auth() @Audited('candidature', 'programApplication')
@Controller('admin/program-applications')
export class ApplicationsAdminController {
  constructor(private prisma: PrismaService) {}

  private include = { lead: { select: { id: true, name: true, company: true, email: true, phone: true } }, program: { select: { id: true, price: true, months: true, places: true } } } as const;

  @Get()
  async list(@Query('status') status?: string, @Query('page') page?: string) {
    const where = status && status in ApplicationStatus ? { status: status as ApplicationStatus } : {};
    const [items, total] = await Promise.all([
      this.prisma.programApplication.findMany({ where, orderBy: { createdAt: 'desc' }, include: this.include, ...paging(page) }),
      this.prisma.programApplication.count({ where }),
    ]);
    return { items, total };
  }

  @Get(':id')
  async get(@Param('id') id: string) {
    const a = await this.prisma.programApplication.findUnique({ where: { id }, include: this.include });
    if (!a) throw new NotFoundException('Candidature introuvable');
    return a;
  }

  /** Une candidature acceptée prend une place. */
  @Patch(':id')
  async status(@Param('id') id: string, @Body() dto: StatusDto) {
    const a = await this.get(id);
    if (dto.status === 'ACCEPTED' && a.status !== 'ACCEPTED' && a.program?.places) {
      const taken = await this.prisma.programApplication.count({ where: { programId: a.program.id, status: 'ACCEPTED' } });
      if (taken >= a.program.places) throw new BadRequestException('Toutes les places sont prises. Augmentez le nombre de places du programme pour accepter cette candidature.');
    }
    await this.prisma.programApplication.update({ where: { id }, data: { status: dto.status } });
    return { ok: true };
  }
}

@Module({ controllers: [ProgramsController, ApplicationsAdminController] })
export class ProgramsModule {}
