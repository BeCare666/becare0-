import { Controller, Get, Module, NotFoundException, Param, ParseEnumPipe } from '@nestjs/common';
import { Locale, localize } from '../common/locale';
import { PrismaService } from '../common/prisma.service';

const published = { published: true };
const byOrder = [{ order: 'asc' as const }, { id: 'asc' as const }];
/** Les listes n'envoient pas le texte complet : il n'est utile que sur la page de détail. */
const noBody = { bodyFr: true, bodyEn: true } as const;

/** Un prix masqué ne sort jamais de l'API. */
const hidePrice = <T extends { price: number | null; priceVisible: boolean }>({ priceVisible, ...row }: T) => ({ ...row, price: priceVisible ? row.price : null });

/** Contenus publics, dans une seule langue. Seul ce qui est publié sort d'ici. */
@Controller('content/:locale')
export class ContentController {
  constructor(private prisma: PrismaService) {}

  @Get('solutions')
  async solutions(@Param('locale', new ParseEnumPipe(Locale)) l: Locale) {
    return localize((await this.prisma.solution.findMany({ where: published, orderBy: byOrder, omit: noBody })).map(hidePrice), l);
  }
  @Get('solutions/:slug')
  async solution(@Param('locale', new ParseEnumPipe(Locale)) l: Locale, @Param('slug') slug: string) {
    const row = await this.prisma.solution.findFirst({ where: { slug, ...published } });
    return this.one(row && hidePrice(row), l);
  }

  @Get('sectors')
  async sectors(@Param('locale', new ParseEnumPipe(Locale)) l: Locale) {
    return localize(await this.prisma.sector.findMany({ where: published, orderBy: byOrder, omit: noBody }), l);
  }
  @Get('sectors/:slug')
  async sector(@Param('locale', new ParseEnumPipe(Locale)) l: Locale, @Param('slug') slug: string) {
    return this.one(await this.prisma.sector.findFirst({ where: { slug, ...published } }), l);
  }

  @Get('trainings')
  async trainings(@Param('locale', new ParseEnumPipe(Locale)) l: Locale) {
    return localize((await this.prisma.training.findMany({ where: published, orderBy: byOrder, omit: noBody })).map(hidePrice), l);
  }
  @Get('trainings/:slug')
  async training(@Param('locale', new ParseEnumPipe(Locale)) l: Locale, @Param('slug') slug: string) {
    const row = await this.prisma.training.findFirst({ where: { slug, ...published } });
    return this.one(row && hidePrice(row), l);
  }
  /** Pas de liste publique : une page de campagne ne s'ouvre que par son lien. */
  @Get('landings/:slug')
  async landing(@Param('locale', new ParseEnumPipe(Locale)) l: Locale, @Param('slug') slug: string) {
    return this.one(await this.prisma.landing.findFirst({ where: { slug, ...published } }), l);
  }

  @Get('cases')
  async cases(@Param('locale', new ParseEnumPipe(Locale)) l: Locale) {
    return localize(await this.prisma.caseStudy.findMany({ where: published, orderBy: byOrder, omit: noBody }), l);
  }
  @Get('cases/:slug')
  async caseStudy(@Param('locale', new ParseEnumPipe(Locale)) l: Locale, @Param('slug') slug: string) {
    return this.one(await this.prisma.caseStudy.findFirst({ where: { slug, ...published } }), l);
  }

  @Get('articles')
  async articles(@Param('locale', new ParseEnumPipe(Locale)) l: Locale) {
    return localize(await this.prisma.article.findMany({ where: published, orderBy: [{ publishedAt: 'desc' }, { id: 'asc' }], omit: noBody }), l);
  }
  @Get('articles/:slug')
  async article(@Param('locale', new ParseEnumPipe(Locale)) l: Locale, @Param('slug') slug: string) {
    return this.one(await this.prisma.article.findFirst({ where: { slug, ...published } }), l);
  }

  @Get('faq')
  async faq(@Param('locale', new ParseEnumPipe(Locale)) l: Locale) {
    return localize(await this.prisma.faqItem.findMany({ where: published, orderBy: byOrder }), l);
  }
  @Get('figures')
  async figures(@Param('locale', new ParseEnumPipe(Locale)) l: Locale) {
    return localize(await this.prisma.keyFigure.findMany({ where: published, orderBy: byOrder }), l);
  }
  @Get('testimonials')
  async testimonials(@Param('locale', new ParseEnumPipe(Locale)) l: Locale) {
    return localize(await this.prisma.testimonial.findMany({ where: published, orderBy: byOrder }), l);
  }
  @Get('team')
  async team(@Param('locale', new ParseEnumPipe(Locale)) l: Locale) {
    return localize(await this.prisma.teamMember.findMany({ where: published, orderBy: byOrder }), l);
  }

  private one<T extends object>(row: T | null, l: Locale) {
    if (!row) throw new NotFoundException('Contenu introuvable');
    return localize([row], l)[0];
  }
}

@Module({ controllers: [ContentController] })
export class ContentModule {}
