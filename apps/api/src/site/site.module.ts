import { Controller, Get, Module, Param, ParseEnumPipe } from '@nestjs/common';
import { Locale, localize } from '../common/locale';
import { PrismaService } from '../common/prisma.service';
import { SettingsService } from '../common/settings.service';

/** Données publiques communes à toutes les pages : contacts, textes et images modifiables, langue par langue. */
@Controller('site')
export class SiteController {
  constructor(private prisma: PrismaService, private settings: SettingsService) {}

  @Get(':locale')
  async site(@Param('locale', new ParseEnumPipe(Locale)) locale: Locale) {
    const menu = { where: { published: true }, orderBy: [{ order: 'asc' as const }, { id: 'asc' as const }], select: { slug: true, icon: true, titleFr: true, titleEn: true, shortFr: true, shortEn: true } };
    const [settings, layouts, texts, images, cases, articles, trainings, solutions, sectors, deepPrice] = await Promise.all([
      this.settings.publicValues(),
      this.settings.layouts(),
      this.prisma.siteText.findMany({ where: { locale } }),
      this.prisma.siteImage.findMany(),
      this.prisma.caseStudy.count({ where: { published: true } }),
      this.prisma.article.count({ where: { published: true } }),
      this.prisma.training.count({ where: { published: true } }),
      this.prisma.solution.findMany(menu),
      this.prisma.sector.findMany(menu),
      this.prisma.setting.findUnique({ where: { key: 'deep.price' } }),
    ]);
    return {
      settings, layouts,
      menu: { solutions: localize(solutions, locale), sectors: localize(sectors, locale) },
      texts: Object.fromEntries(texts.filter((t) => t.value.trim()).map((t) => [t.key, t.value])),
      images: Object.fromEntries(images.map((i) => [i.key, { url: i.url, alt: (locale === 'fr' ? i.altFr : i.altEn) ?? '' }])),
      // Une rubrique vide n'apparaît pas dans les menus.
      has: { cases: cases > 0, articles: articles > 0, trainings: trainings > 0, deep: typeof deepPrice?.value === 'number' && deepPrice.value > 0 },
    };
  }
}

@Module({ controllers: [SiteController] })
export class SiteModule {}
