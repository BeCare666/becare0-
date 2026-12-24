import { BadRequestException, Body, Controller, Delete, Get, Inject, NotFoundException, Param, Post, Put, Type, ValidationPipe } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ArrayMaxSize, IsArray, IsString } from 'class-validator';
import { Auth, CurrentUser, JwtUser } from '../common/auth';
import { PrismaService } from '../common/prisma.service';
import { Audited } from './audit';

class OrderDto { @IsArray() @ArrayMaxSize(500) @IsString({ each: true }) ids: string[] }
type Row = Record<string, unknown>;
interface Table {
  findMany(a: object): Promise<Row[]>; findUnique(a: { where: Row }): Promise<Row | null>; create(a: { data: Row }): Promise<Row>; count(a?: object): Promise<number>;
  update(a: { where: { id: string }; data: Row }): Promise<Row>; updateMany(a: { where: { id: string }; data: Row }): Promise<unknown>; deleteMany(a: { where: { id: string } }): Promise<unknown>;
}
interface Options {
  path: string; entity: string; dto: Type;
  model: 'keyFigure' | 'caseStudy' | 'testimonial' | 'solution' | 'sector' | 'article' | 'faqItem' | 'teamMember' | 'training' | 'landing' | 'program';
  /** Champs exigés pour publier. Un brouillon peut rester incomplet. */
  needs: string[];
  /** Contrôle entre plusieurs champs : renvoie le message d'erreur. */
  verify?: (dto: Row) => string | undefined;
  /** Adresse de la page, tirée du titre français à la création. Elle ne change plus ensuite : les liens partagés restent valables. */
  slug?: true;
  /** Articles : classés par date, sans ordre manuel. */
  dated?: true;
}

/** « Boutique en ligne à Cotonou » → « boutique-en-ligne-a-cotonou ». */
const slugify = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+/, '').slice(0, 80).replace(/-+$/, '') || 'page';

/** Lire, ajouter, modifier, ordonner, supprimer, retrouver une version : même fonctionnement pour tous les contenus de l'admin. */
export function contentController({ path, entity, model, dto: Dto, needs, verify, slug, dated }: Options): Type {
  const body = new ValidationPipe({ expectedType: Dto, whitelist: true, transform: true });

  @Auth() @Audited(entity, model)
  @Controller(`admin/${path}`)
  class ContentCrudController {
    constructor(@Inject(PrismaService) private prisma: PrismaService) {}
    private get table() { return this.prisma[model] as unknown as Table; }

    private check(dto: Row, before?: Row): Row {
      if (dto.published && needs.some((k) => !String(dto[k] ?? '').trim())) throw new BadRequestException('Complétez le français et l’anglais avant de publier');
      const wrong = verify?.(dto);
      if (wrong) throw new BadRequestException(wrong);
      return { ...dto, ...(dated && dto.published && !before?.publishedAt ? { publishedAt: new Date() } : {}) };
    }
    private async freeSlug(title: string) {
      const base = slugify(title);
      let s = base;
      for (let n = 2; await this.table.count({ where: { slug: s } }); n++) s = `${base}-${n}`;
      return s;
    }

    @Get()
    list() { return this.table.findMany({ orderBy: dated ? [{ createdAt: 'desc' }] : [{ order: 'asc' }, { id: 'asc' }] }); }

    @Get(':id/revisions')
    revisions(@Param('id') id: string) { return this.prisma.revision.findMany({ where: { entityId: id }, orderBy: { createdAt: 'desc' }, take: 20 }); }

    @Post()
    async create(@Body(body) dto: object) {
      const data = this.check(dto as Row);
      return this.table.create({ data: { ...data, ...(slug ? { slug: await this.freeSlug(String(data.titleFr)) } : {}), ...(dated ? {} : { order: await this.table.count() }) } });
    }

    @Put('order')
    async sort(@Body() dto: OrderDto) {
      if (!dated) await Promise.all(dto.ids.map((id, order) => this.table.updateMany({ where: { id }, data: { order } })));
      return { ok: true };
    }

    @Put(':id')
    async update(@Param('id') id: string, @Body(body) dto: object, @CurrentUser() user: JwtUser) {
      const before = await this.table.findUnique({ where: { id } });
      if (!before) throw new NotFoundException('Contenu introuvable');
      const data = this.check(dto as Row, before);
      const changed = Object.keys(data).some((k) => k !== 'published' && (data[k] ?? null) !== (before[k] ?? null));
      if (changed) {
        const u = await this.prisma.user.findUnique({ where: { id: user.sub }, select: { firstName: true, lastName: true } });
        await this.prisma.revision.create({ data: { entityId: id, data: JSON.parse(JSON.stringify(before)) as Prisma.InputJsonValue, authorName: u ? `${u.firstName} ${u.lastName ?? ''}`.trim() : '?' } });
      }
      await this.table.update({ where: { id }, data });
      return { ok: true };
    }

    @Auth('ADMIN') @Delete(':id')
    async remove(@Param('id') id: string) {
      await this.table.deleteMany({ where: { id } });
      await this.prisma.revision.deleteMany({ where: { entityId: id } });
      return { ok: true };
    }
  }
  return ContentCrudController;
}
