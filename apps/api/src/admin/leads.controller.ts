import { Body, ConflictException, Controller, Delete, Get, NotFoundException, Param, Patch, Post, Query } from '@nestjs/common';
import { LeadStatus, Prisma } from '@prisma/client';
import { IsBoolean, IsDateString, IsEmail, IsEnum, IsOptional, IsString, MaxLength, MinLength, ValidateIf } from 'class-validator';
import { Auth, CurrentUser, JwtUser } from '../common/auth';
import { Trim } from '../common/leads.service';
import { PrismaService } from '../common/prisma.service';
import { ProjectsService } from '../projects/projects.service';
import { Audited } from './audit';
import { paging } from './paging';

class CreateLeadDto {
  @Trim() @IsString() @MinLength(2) @MaxLength(120) name: string;
  @Trim() @IsEmail() @MaxLength(190) email: string;
  @IsOptional() @Trim() @IsString() @MaxLength(40) phone?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(160) company?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(80) sector?: string;
}
class UpdateLeadDto {
  @IsOptional() @Trim() @IsString() @MinLength(2) @MaxLength(120) name?: string;
  @IsOptional() @Trim() @IsEmail() @MaxLength(190) email?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(40) phone?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(160) company?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(80) sector?: string;
  @IsOptional() @IsEnum(LeadStatus) status?: LeadStatus;
  /** null : plus de responsable. */
  @ValidateIf((_, v) => v !== null && v !== undefined) @IsString() @MaxLength(40) ownerId?: string | null;
}
class NoteDto { @Trim() @IsString() @MinLength(1) @MaxLength(5000) body: string }
class TaskDto { @Trim() @IsString() @MinLength(2) @MaxLength(200) title: string; @IsDateString() dueAt: string }
class DoneDto { @IsBoolean() done: boolean }

const summary = {
  id: true, name: true, email: true, phone: true, company: true, sector: true, source: true, status: true, createdAt: true, campaign: true,
  owner: { select: { id: true, firstName: true } },
  diagnostics: { select: { score: true }, orderBy: { createdAt: 'desc' }, take: 1 },
  tasks: { where: { doneAt: null }, select: { dueAt: true }, orderBy: { dueAt: 'asc' }, take: 1 },
} satisfies Prisma.LeadSelect;
const COLUMN_SIZE = 50;

@Auth() @Audited('prospect', 'lead')
@Controller('admin/leads')
export class LeadsAdminController {
  constructor(private prisma: PrismaService, private projects: ProjectsService) {}

  private filter(q?: string, source?: string, owner?: string): Prisma.LeadWhereInput {
    const text = q?.trim().slice(0, 100);
    return {
      ...(text ? { OR: (['name', 'email', 'company', 'phone'] as const).map((k) => ({ [k]: { contains: text } })) } : {}),
      ...(source ? { source } : {}), ...(owner ? { ownerId: owner } : {}),
    };
  }

  @Get()
  async list(@Query('q') q?: string, @Query('status') status?: string, @Query('source') source?: string, @Query('owner') owner?: string, @Query('page') page?: string) {
    const where = { ...this.filter(q, source, owner), ...(status && status in LeadStatus ? { status: status as LeadStatus } : {}) };
    const [items, total] = await Promise.all([
      this.prisma.lead.findMany({ where, orderBy: { createdAt: 'desc' }, select: summary, ...paging(page) }),
      this.prisma.lead.count({ where }),
    ]);
    return { items, total };
  }

  /** Une colonne par étape, les plus récents d'abord. */
  @Get('board')
  async board(@Query('q') q?: string, @Query('source') source?: string, @Query('owner') owner?: string) {
    const where = this.filter(q, source, owner);
    return Promise.all(Object.values(LeadStatus).map(async (status) => {
      const [items, total] = await Promise.all([
        this.prisma.lead.findMany({ where: { ...where, status }, orderBy: { updatedAt: 'desc' }, select: summary, take: COLUMN_SIZE }),
        this.prisma.lead.count({ where: { ...where, status } }),
      ]);
      return { status, items, total };
    }));
  }

  @Get(':id')
  async get(@Param('id') id: string) {
    const lead = await this.prisma.lead.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, firstName: true, lastName: true } },
        events: { orderBy: { createdAt: 'desc' }, take: 200 },
        tasks: { orderBy: [{ doneAt: 'asc' }, { dueAt: 'asc' }] },
        diagnostics: { select: { id: true, score: true, createdAt: true }, orderBy: { createdAt: 'desc' } },
        appointments: { include: { slot: true }, orderBy: { createdAt: 'desc' } },
        messages: { orderBy: { createdAt: 'desc' } },
        quotes: { select: { id: true, number: true, title: true, total: true, status: true, createdAt: true }, orderBy: { createdAt: 'desc' } },
        deepDiagnostics: { select: { id: true, amount: true, deductible: true, status: true, message: true, createdAt: true, quote: { select: { id: true } } }, orderBy: { createdAt: 'desc' } },
        payments: { where: { status: 'SUCCEEDED' }, select: { id: true, label: true, amount: true, method: true, receiptNo: true, paidAt: true, token: true }, orderBy: { paidAt: 'desc' } },
      },
    });
    if (!lead) throw new NotFoundException('Prospect introuvable');
    return lead;
  }

  @Post()
  create(@Body() dto: CreateLeadDto) {
    return this.prisma.lead.create({ data: { ...dto, email: dto.email.toLowerCase(), source: 'MANUEL' }, select: { id: true } });
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateLeadDto, @CurrentUser() user: JwtUser) {
    const lead = await this.prisma.lead.findUnique({ where: { id }, select: { status: true } });
    if (!lead) throw new NotFoundException('Prospect introuvable');
    const moved = dto.status && dto.status !== lead.status;
    await this.prisma.$transaction([
      this.prisma.lead.update({ where: { id }, data: { ...dto, ...(dto.email ? { email: dto.email.toLowerCase() } : {}) } }),
      ...(moved ? [this.prisma.leadEvent.create({ data: { leadId: id, kind: 'STATUS', body: `${lead.status}>${dto.status}`, authorName: await this.nameOf(user) } })] : []),
    ]);
    return { ok: true };
  }

  /** Droit à l'effacement : le prospect et tout ce qui le concerne, y compris dans le journal et les notifications. */
  @Auth('ADMIN') @Delete(':id')
  async remove(@Param('id') id: string) {
    const lead = await this.prisma.lead.findUnique({
      where: { id }, select: { name: true, email: true, diagnostics: { select: { id: true } }, appointments: { select: { id: true } }, messages: { select: { id: true } }, tasks: { select: { id: true } }, programApplications: { select: { id: true } } },
    });
    if (!lead) throw new NotFoundException('Prospect introuvable');
    // Les reçus sont des pièces comptables : un prospect qui a payé ne s'efface pas d'ici.
    if (await this.prisma.payment.count({ where: { leadId: id, status: 'SUCCEEDED' } })) throw new ConflictException('Ce prospect a des paiements enregistrés : ses reçus doivent être conservés, il ne peut pas être effacé');
    const deep = await this.prisma.deepDiagnostic.findMany({ where: { leadId: id }, select: { id: true } });
    // Les projets partent d'abord, avec leurs fichiers.
    await this.projects.erase({ leadId: id });
    const refs = [...lead.diagnostics, ...lead.appointments, ...lead.messages, ...lead.programApplications, ...deep].map((r) => r.id);
    await this.prisma.$transaction([
      this.prisma.payment.deleteMany({ where: { leadId: id } }),
      this.prisma.installment.deleteMany({ where: { quote: { leadId: id } } }),
      this.prisma.quote.deleteMany({ where: { leadId: id } }),
      this.prisma.deepDiagnostic.deleteMany({ where: { leadId: id } }),
      this.prisma.diagnostic.deleteMany({ where: { leadId: id } }),
      this.prisma.contactMessage.deleteMany({ where: { leadId: id } }),
      this.prisma.consentLog.deleteMany({ where: { refId: { in: refs } } }),
      this.prisma.notification.deleteMany({ where: { title: { endsWith: ` : ${lead.name}` } } }),
      this.prisma.auditLog.updateMany({ where: { entityId: { in: [id, ...refs, ...lead.tasks.map((t) => t.id)] } }, data: { before: Prisma.DbNull, after: Prisma.DbNull } }),
      this.prisma.clientLink.deleteMany({ where: { email: lead.email } }),
      this.prisma.clientSession.deleteMany({ where: { email: lead.email } }),
      this.prisma.lead.delete({ where: { id } }),
    ]);
    return { ok: true };
  }

  @Audited('note') @Post(':id/notes')
  async note(@Param('id') id: string, @Body() dto: NoteDto, @CurrentUser() user: JwtUser) {
    await this.exists(id);
    return this.prisma.leadEvent.create({ data: { leadId: id, kind: 'NOTE', body: dto.body, authorName: await this.nameOf(user) } });
  }

  @Audited('rappel') @Post(':id/tasks')
  async task(@Param('id') id: string, @Body() dto: TaskDto) {
    await this.exists(id);
    return this.prisma.leadTask.create({ data: { leadId: id, title: dto.title, dueAt: new Date(dto.dueAt) } });
  }

  private async exists(id: string) {
    if (!(await this.prisma.lead.count({ where: { id } }))) throw new NotFoundException('Prospect introuvable');
  }
  private async nameOf(user: JwtUser) {
    const u = await this.prisma.user.findUnique({ where: { id: user.sub }, select: { firstName: true, lastName: true } });
    return u ? `${u.firstName} ${u.lastName ?? ''}`.trim() : '?';
  }
}

@Auth() @Audited('rappel', 'leadTask')
@Controller('admin/tasks')
export class TasksController {
  constructor(private prisma: PrismaService) {}

  @Patch(':id')
  async done(@Param('id') id: string, @Body() dto: DoneDto) {
    await this.prisma.leadTask.updateMany({ where: { id }, data: { doneAt: dto.done ? new Date() : null } });
    return { ok: true };
  }
  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.prisma.leadTask.deleteMany({ where: { id } });
    return { ok: true };
  }
}
