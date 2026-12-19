import {
  BadRequestException, Body, Controller, Get, Headers, HttpCode, Logger, NotFoundException, Param, Post, Req, Res, StreamableFile, UnauthorizedException, UploadedFiles, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { SkipThrottle, Throttle } from '@nestjs/throttler';
import { IsEmail, IsEnum, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import type { Request, Response } from 'express';
import { Trim } from '../common/leads.service';
import { Locale } from '../common/locale';
import { PrismaService } from '../common/prisma.service';
import { ClientAuthService, ClientGuard, CurrentClient } from './client-auth';
import type { ClientUser } from './client-auth';
import { MAX_BYTES, MAX_FILES } from './files.service';
import type { Upload } from './files.service';
import { ProjectsService, THREAD } from './projects.service';

class LinkDto { @Trim() @IsEmail() @MaxLength(190) email: string; @IsEnum(Locale) locale: Locale }
class TokenDto { @IsString() @MinLength(20) @MaxLength(100) token: string }
export class MessageDto { @IsOptional() @Trim() @IsString() @MaxLength(5000) body?: string }
class AnswerDto { @IsIn(['approve', 'change']) answer: 'approve' | 'change'; @IsOptional() @Trim() @IsString() @MaxLength(5000) body?: string }

/** Cinq fichiers de 10 Mo au plus par message. */
export const Files = () => UseInterceptors(FilesInterceptor('files', MAX_FILES, { limits: { fileSize: MAX_BYTES, files: MAX_FILES, fields: 5 } }));

/** Toujours en téléchargement, jamais affiché dans la page : un document piégé ne peut rien y exécuter. */
export function sendFile(res: Response, f: { name: string; mime: string; content: Buffer }) {
  res.setHeader('Cache-Control', 'private, no-store');
  return new StreamableFile(f.content, { type: f.mime, disposition: `attachment; filename*=UTF-8''${encodeURIComponent(f.name)}` });
}

const bearer = (h?: string) => {
  if (!h?.startsWith('Bearer ') || h.length > 200) throw new UnauthorizedException('Session expirée');
  return h.slice(7);
};

/** Connexion du client. Appelée par le site, qui garde la session dans son propre cookie. */
@Controller('client')
export class ClientAuthController {
  private log = new Logger('Espace client');
  constructor(private auth: ClientAuthService) {}

  /** Même réponse, tout de suite, que l'adresse soit connue ou non. */
  @Throttle({ default: { ttl: 60_000, limit: 4 } })
  @HttpCode(200) @Post('link')
  link(@Body() dto: LinkDto) {
    void this.auth.sendLink(dto.email, dto.locale).catch((e) => this.log.error((e as Error).message));
    return { ok: true };
  }

  // Appels faits par le serveur du site : tous les clients y partagent la même adresse IP. Les jetons font 256 bits, ils ne se devinent pas.
  @SkipThrottle() @HttpCode(200) @Post('session')
  open(@Body() dto: TokenDto) { return this.auth.open(dto.token); }

  @SkipThrottle() @HttpCode(200) @Post('access')
  access(@Headers('authorization') h?: string) { return this.auth.access(bearer(h)); }

  @SkipThrottle() @HttpCode(200) @Post('logout')
  logout(@Headers('authorization') h?: string) { return this.auth.close(bearer(h)); }
}

/** Chaque lecture vérifie que le projet est ouvert et que la fiche porte l'adresse du client connecté. */
@UseGuards(ClientGuard)
@Controller('client')
export class ClientController {
  constructor(private prisma: PrismaService, private projects: ProjectsService) {}

  private mine(c: ClientUser) {
    return { lead: { email: c.email }, openedAt: { not: null } };
  }
  private async find(id: string, c: ClientUser) {
    const p = await this.prisma.project.findFirst({ where: { id, ...this.mine(c) }, select: { id: true, title: true, lead: { select: { id: true, name: true, email: true, locale: true } } } });
    if (!p) throw new NotFoundException('Projet introuvable');
    return p;
  }

  @Get('home')
  async home(@CurrentClient() c: ClientUser) {
    const lead = { email: c.email };
    const [projects, quotes, receipts] = await Promise.all([
      this.prisma.project.findMany({ where: this.mine(c), orderBy: { openedAt: 'desc' }, select: { id: true, title: true, closedAt: true, updatedAt: true, steps: { orderBy: { order: 'asc' }, select: { title: true, status: true } } } }),
      this.prisma.quote.findMany({ where: { lead, status: { not: 'DRAFT' } }, orderBy: { createdAt: 'desc' }, select: { number: true, title: true, total: true, status: true, token: true } }),
      this.prisma.payment.findMany({ where: { lead, status: 'SUCCEEDED' }, orderBy: { paidAt: 'desc' }, select: { receiptNo: true, amount: true, paidAt: true, token: true } }),
    ]);
    return { email: c.email, projects, quotes, receipts };
  }

  @Get('projects/:id')
  async project(@Param('id') id: string, @CurrentClient() c: ClientUser) {
    const p = await this.prisma.project.findFirst({ where: { id, ...this.mine(c) }, include: THREAD });
    if (!p) throw new NotFoundException('Projet introuvable');
    return {
      id: p.id, title: p.title, version: p.version, openedAt: p.openedAt, closedAt: p.closedAt, entries: p.entries,
      steps: p.steps.map((s) => ({ id: s.id, title: s.title, text: s.text, dueAt: s.dueAt, status: s.status, approvedAt: s.approvedAt })),
    };
  }

  /** Interrogée toutes les quelques secondes par une page ouverte : une seule petite lecture. */
  @Get('projects/:id/version')
  async version(@Param('id') id: string, @CurrentClient() c: ClientUser) {
    const p = await this.prisma.project.findFirst({ where: { id, ...this.mine(c) }, select: { version: true } });
    if (!p) throw new NotFoundException('Projet introuvable');
    return p;
  }

  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @Files() @Post('projects/:id/messages')
  async message(@Param('id') id: string, @Body() dto: MessageDto, @UploadedFiles() files: Upload[] | undefined, @CurrentClient() c: ClientUser) {
    const p = await this.find(id, c);
    const body = dto.body ?? '';
    if (!body && !files?.length) throw new BadRequestException('Écrivez un message ou joignez un fichier');
    const m = await this.projects.addMessage(p, { body, files: files ?? [], fromClient: true, authorName: p.lead.name });
    await this.projects.tellTeam(p, files?.length ? 'Fichier reçu d’un client' : 'Message d’un client', this.projects.messageHtml('fr', body, m.names));
    return { id: m.id };
  }

  /** Accord du client, horodaté et gardé comme preuve, ou demande de correction. */
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @HttpCode(200) @Post('projects/:id/steps/:step/answer')
  async answer(@Param('id') id: string, @Param('step') stepId: string, @Body() dto: AnswerDto, @CurrentClient() c: ClientUser, @Req() req: Request) {
    const p = await this.find(id, c);
    const ok = dto.answer === 'approve';
    if (!ok && !dto.body) throw new BadRequestException('Dites ce qu’il faut corriger');
    const step = await this.prisma.projectStep.findFirst({ where: { id: stepId, projectId: id } });
    if (!step) throw new NotFoundException('Étape introuvable');
    // Seule une étape encore en attente reçoit une réponse : un double clic ne compte qu'une fois.
    const done = ok
      ? await this.prisma.$executeRaw`
          UPDATE ProjectStep SET status = 'DONE', approvedAt = ${new Date()}, approvedBy = ${c.email}, approvedIp = ${req.ip?.slice(0, 60) ?? null}, approvedAgent = ${req.headers['user-agent'] ?? null}
          WHERE id = ${stepId} AND status = 'REVIEW'`
      : await this.prisma.$executeRaw`UPDATE ProjectStep SET status = 'DOING' WHERE id = ${stepId} AND status = 'REVIEW'`;
    if (!done) throw new BadRequestException('Cette étape n’attend plus de réponse');
    const entry = { projectId: id, fromClient: true, authorName: p.lead.name };
    await this.prisma.$transaction([
      this.prisma.projectEntry.create({ data: { ...entry, kind: 'STEP', body: `${step.title}|REVIEW>${ok ? 'DONE' : 'DOING'}` } }),
      ...(dto.body ? [this.prisma.projectEntry.create({ data: { ...entry, body: dto.body, createdAt: new Date(Date.now() + 1) } })] : []),
      this.prisma.leadEvent.create({ data: { leadId: p.lead.id, kind: 'PROJET', body: `${p.title} : étape « ${step.title} » ${ok ? 'validée' : 'à corriger'}`, authorName: 'Client' } }),
      this.projects.touch(id),
    ]);
    await this.projects.tellTeam(p, ok ? 'Étape validée par un client' : 'Correction demandée par un client', this.projects.messageHtml('fr', [step.title, dto.body].filter(Boolean).join('\n\n')));
    return { ok: true };
  }

  @Get('projects/:id/files/:file')
  async file(@Param('id') id: string, @Param('file') fileId: string, @CurrentClient() c: ClientUser, @Res({ passthrough: true }) res: Response) {
    await this.find(id, c);
    return sendFile(res, await this.projects.file({ id: fileId, projectId: id }));
  }
}
