import { Body, Controller, Delete, Get, NotFoundException, Param, Patch, Query } from '@nestjs/common';
import { IsBoolean } from 'class-validator';
import { Auth } from '../common/auth';
import { Locale } from '../common/locale';
import { PrismaService } from '../common/prisma.service';
import { DiagnosticTexts } from '../diagnostic/texts';
import { describe, Result } from '../diagnostic/scoring';
import { Audited } from './audit';
import { paging } from './paging';

class ReadDto { @IsBoolean() read: boolean }
const lead = { select: { id: true, name: true, email: true, phone: true, company: true, sector: true } };

@Auth() @Audited('message', 'contactMessage')
@Controller('admin/messages')
export class MessagesController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async list(@Query('page') page?: string, @Query('unread') unread?: string) {
    const where = unread ? { readAt: null } : {};
    const [items, total] = await Promise.all([
      this.prisma.contactMessage.findMany({ where, orderBy: { createdAt: 'desc' }, include: { lead }, ...paging(page) }),
      this.prisma.contactMessage.count({ where }),
    ]);
    return { items, total };
  }
  @Patch(':id')
  async read(@Param('id') id: string, @Body() dto: ReadDto) {
    await this.prisma.contactMessage.updateMany({ where: { id }, data: { readAt: dto.read ? new Date() : null } });
    return { ok: true };
  }
  @Auth('ADMIN') @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.prisma.contactMessage.deleteMany({ where: { id } });
    return { ok: true };
  }
}

@Auth()
@Controller('admin/diagnostics')
export class DiagnosticsController {
  constructor(private prisma: PrismaService, private texts: DiagnosticTexts) {}

  @Get()
  async list(@Query('page') page?: string) {
    const [items, total] = await Promise.all([
      this.prisma.diagnostic.findMany({ orderBy: { createdAt: 'desc' }, select: { id: true, score: true, createdAt: true, locale: true, lead }, ...paging(page) }),
      this.prisma.diagnostic.count(),
    ]);
    return { items, total };
  }
  /** Résultat et réponses, toujours en français pour l'équipe. */
  @Get(':id')
  async get(@Param('id') id: string) {
    const row = await this.prisma.diagnostic.findUnique({ where: { id }, include: { lead } });
    if (!row) throw new NotFoundException('Diagnostic introuvable');
    const answers = row.answers as Record<string, number>;
    const questions = await this.texts.questions();
    return {
      id: row.id, createdAt: row.createdAt, version: row.version, locale: row.locale, lead: row.lead,
      result: describe(row.result as unknown as Result, Locale.fr, questions),
      answers: questions.filter((q) => q.id in answers).map((q) => ({ question: q.fr.question, answer: q.fr.options[answers[q.id]], points: answers[q.id] })),
    };
  }
}
