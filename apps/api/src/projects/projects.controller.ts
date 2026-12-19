import { BadRequestException, Body, ConflictException, Controller, Delete, Get, HttpCode, NotFoundException, Param, Patch, Post, Put, Query, Res, UploadedFiles } from '@nestjs/common';
import { Prisma, StepStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsDateString, IsEnum, IsOptional, IsString, MaxLength, MinLength, ValidateIf, ValidateNested } from 'class-validator';
import type { Response } from 'express';
import { Audited } from '../admin/audit';
import { paging } from '../admin/paging';
import { Auth, CurrentUser } from '../common/auth';
import type { JwtUser } from '../common/auth';
import { Trim } from '../common/leads.service';
import { PrismaService } from '../common/prisma.service';
import { Files, MessageDto, sendFile } from './client.controller';
import type { Upload } from './files.service';
import { ProjectsService, THREAD } from './projects.service';

class CreateDto { @IsString() @MaxLength(40) quoteId: string }
class StepDto {
  @IsOptional() @IsString() @MaxLength(40) id?: string;
  @Trim() @IsString() @MinLength(2) @MaxLength(160) title: string;
  @IsOptional() @Trim() @IsString() @MaxLength(3000) text?: string | null;
  @ValidateIf((_, v) => v !== null && v !== undefined && v !== '') @IsDateString() dueAt?: string | null;
}
class PlanDto {
  @Trim() @IsString() @MinLength(2) @MaxLength(200) title: string;
  @IsArray() @ArrayMaxSize(40) @ValidateNested({ each: true }) @Type(() => StepDto) steps: StepDto[];
}
class StatusDto { @IsEnum(StepStatus) status: StepStatus }
class ClosedDto { @IsBoolean() closed: boolean }

const LEAD = { select: { id: true, name: true, company: true, email: true, locale: true } } as const;

/** Projets suivis par les clients. L'équipe écrit les étapes, publie les nouvelles et répond aux messages. */
@Auth() @Audited('projet', 'project')
@Controller('admin/projects')
export class ProjectsAdminController {
  constructor(private prisma: PrismaService, private projects: ProjectsService) {}

  private async find(id: string) {
    const p = await this.prisma.project.findUnique({ where: { id }, include: { lead: LEAD, steps: { orderBy: { order: 'asc' } } } });
    if (!p) throw new NotFoundException('Projet introuvable');
    return p;
  }
  private async author(user: JwtUser) {
    const u = await this.prisma.user.findUnique({ where: { id: user.sub }, select: { firstName: true, lastName: true } });
    return u ? `${u.firstName} ${u.lastName ?? ''}`.trim() : 'BeCare';
  }

  @Get()
  async list(@Query('state') state?: string, @Query('page') page?: string) {
    const states: Record<string, Prisma.ProjectWhereInput> = { draft: { openedAt: null }, open: { openedAt: { not: null }, closedAt: null }, closed: { closedAt: { not: null } } };
    const where = (state && states[state]) || {};
    const [items, total] = await Promise.all([
      this.prisma.project.findMany({ where, orderBy: { updatedAt: 'desc' }, select: { id: true, title: true, openedAt: true, closedAt: true, updatedAt: true, lead: LEAD, steps: { select: { status: true } } }, ...paging(page) }),
      this.prisma.project.count({ where }),
    ]);
    return { items, total };
  }

  @Get(':id')
  async get(@Param('id') id: string) {
    const p = await this.prisma.project.findUnique({ where: { id }, include: { lead: LEAD, quote: { select: { id: true, number: true } }, ...THREAD } });
    if (!p) throw new NotFoundException('Projet introuvable');
    return p;
  }

  @Get(':id/version')
  async version(@Param('id') id: string) {
    const p = await this.prisma.project.findUnique({ where: { id }, select: { version: true } });
    if (!p) throw new NotFoundException('Projet introuvable');
    return p;
  }

  /** Un projet par devis, dès que le client l'a accepté. Invisible pour lui jusqu'à l'ouverture. */
  @Post()
  async create(@Body() dto: CreateDto, @CurrentUser() user: JwtUser) {
    const q = await this.prisma.quote.findUnique({ where: { id: dto.quoteId }, select: { id: true, title: true, leadId: true, status: true, project: { select: { id: true } } } });
    if (!q) throw new NotFoundException('Devis introuvable');
    if (q.project) return { id: q.project.id };
    if (q.status !== 'ACCEPTED' && q.status !== 'PAID') throw new BadRequestException('Le projet se crée quand le client a accepté le devis');
    const authorName = await this.author(user);
    const [p] = await this.prisma.$transaction([
      this.prisma.project.create({ data: { quoteId: q.id, leadId: q.leadId, title: q.title }, select: { id: true } }),
      this.prisma.leadEvent.create({ data: { leadId: q.leadId, kind: 'PROJET', body: `Projet créé : ${q.title}`, authorName } }),
    ]);
    return p;
  }

  /** Titre et étapes. Une étape validée par le client reste telle qu'il l'a validée. */
  @Put(':id')
  async plan(@Param('id') id: string, @Body() dto: PlanDto) {
    const p = await this.find(id);
    const known = new Set(p.steps.map((s) => s.id));
    const kept = new Set<string>();
    for (const s of dto.steps) {
      if (!s.id) continue;
      if (!known.has(s.id) || kept.has(s.id)) throw new BadRequestException('Étape inconnue : rechargez la page');
      kept.add(s.id);
    }
    for (const s of p.steps.filter((x) => x.approvedAt)) {
      const n = dto.steps.find((x) => x.id === s.id);
      if (!n || n.title !== s.title || (n.text || null) !== s.text) throw new BadRequestException(`L’étape « ${s.title} » a été validée par le client : elle ne peut plus être modifiée ni retirée`);
    }
    if (p.openedAt && !dto.steps.length) throw new BadRequestException('Gardez au moins une étape : le client suit déjà ce projet');
    await this.prisma.$transaction([
      this.prisma.projectStep.deleteMany({ where: { projectId: id, id: { notIn: [...kept] } } }),
      ...dto.steps.map((s, order) => {
        const data = { title: s.title, text: s.text || null, dueAt: s.dueAt ? new Date(s.dueAt) : null, order };
        return s.id ? this.prisma.projectStep.update({ where: { id: s.id }, data }) : this.prisma.projectStep.create({ data: { ...data, projectId: id } });
      }),
      this.prisma.project.update({ where: { id }, data: { title: dto.title, version: { increment: 1 } } }),
    ]);
    return { ok: true };
  }

  /** Rend le projet visible et prévient le client. Rappelé sur un projet déjà ouvert, renvoie seulement l'email. */
  @HttpCode(200) @Post(':id/open')
  async open(@Param('id') id: string, @CurrentUser() user: JwtUser) {
    const p = await this.find(id);
    if (!p.steps.length) throw new BadRequestException('Ajoutez au moins une étape avant d’ouvrir l’espace au client');
    if (!p.openedAt) {
      const now = new Date();
      const done = await this.prisma.$executeRaw`UPDATE Project SET openedAt = ${now}, updatedAt = ${now}, version = version + 1 WHERE id = ${id} AND openedAt IS NULL`;
      if (!done) throw new ConflictException('Ce projet vient d’être ouvert');
      await this.prisma.leadEvent.create({ data: { leadId: p.leadId, kind: 'PROJET', body: `Espace client ouvert : ${p.title}`, authorName: await this.author(user) } });
    }
    return { emailed: await this.projects.tellClient(p, 'projectOpened') };
  }

  /** Projet terminé (ou repris). Le client garde l'accès. */
  @Patch(':id/closed')
  async closed(@Param('id') id: string, @Body() dto: ClosedDto) {
    const p = await this.find(id);
    if (!p.openedAt) throw new BadRequestException('Ce projet n’est pas encore ouvert');
    await this.prisma.project.update({ where: { id }, data: { closedAt: dto.closed ? p.closedAt ?? new Date() : null, version: { increment: 1 } } });
    return { ok: true };
  }

  /** Changement d'état : inscrit au fil et annoncé au client. */
  @Patch(':id/steps/:step')
  async step(@Param('id') id: string, @Param('step') stepId: string, @Body() dto: StatusDto, @CurrentUser() user: JwtUser) {
    const p = await this.find(id);
    const s = p.steps.find((x) => x.id === stepId);
    if (!s) throw new NotFoundException('Étape introuvable');
    if (s.status === dto.status) return { ok: true };
    if (s.approvedAt) throw new BadRequestException('Le client a validé cette étape : elle reste terminée');
    const done = await this.prisma.$executeRaw`UPDATE ProjectStep SET status = ${dto.status} WHERE id = ${stepId} AND status = ${s.status}`;
    if (!done) throw new ConflictException('Cette étape vient de changer : rechargez la page');
    const authorName = await this.author(user);
    await this.prisma.$transaction([
      ...(p.openedAt ? [this.prisma.projectEntry.create({ data: { projectId: id, kind: 'STEP', authorName, body: `${s.title}|${s.status}>${dto.status}` } })] : []),
      this.projects.touch(id),
    ]);
    if (p.openedAt) void this.projects.tellClient(p, 'projectNews', this.projects.stepHtml(p.lead.locale, s.title, dto.status));
    return { ok: true };
  }

  @Files() @Post(':id/messages')
  async message(@Param('id') id: string, @Body() dto: MessageDto, @UploadedFiles() files: Upload[] | undefined, @CurrentUser() user: JwtUser) {
    const p = await this.find(id);
    const body = dto.body ?? '';
    if (!p.openedAt) throw new BadRequestException('Ouvrez d’abord l’espace au client');
    if (!body && !files?.length) throw new BadRequestException('Écrivez un message ou joignez un fichier');
    const m = await this.projects.addMessage(p, { body, files: files ?? [], fromClient: false, authorName: await this.author(user) });
    void this.projects.tellClient(p, 'projectNews', this.projects.messageHtml(p.lead.locale, body, m.names));
    return { id: m.id };
  }

  @Get(':id/files/:file')
  async file(@Param('id') id: string, @Param('file') fileId: string, @Res({ passthrough: true }) res: Response) {
    return sendFile(res, await this.projects.file({ id: fileId, projectId: id }));
  }

  @Auth('ADMIN') @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.find(id);
    await this.projects.erase({ id });
    return { ok: true };
  }
}
