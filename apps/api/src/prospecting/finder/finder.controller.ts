import { BadRequestException, Body, Controller, Delete, Get, HttpCode, NotFoundException, Param, Post, Put } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ArrayMinSize, IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength, ValidateIf } from 'class-validator';
import { Audited } from '../../admin/audit';
import { Auth } from '../../common/auth';
import { Trim } from '../../common/leads.service';
import { PrismaService } from '../../common/prisma.service';
import { prospectSettings } from '../compose';
import { EXCLUSIONS, FinderService, PROVIDERS, ProviderKey, SETTINGS_KEY } from './finder.service';
import { companyPage, REGISTRY_SOURCE, searchFrance, SIZES } from './registry-fr';

const KEYS = Object.keys(PROVIDERS) as ProviderKey[];

class AutoSettingsDto {
  @IsBoolean() enabled: boolean;
  @IsInt() @Min(0) @Max(23) hour: number;
  @IsInt() @Min(1) @Max(5000) dailyTarget: number;
  @IsInt() @Min(0) @Max(1000) enrichPerRun: number;
  @IsArray() @ArrayMinSize(1) @IsIn(KEYS, { each: true }) providers: ProviderKey[];
}
/** Codes NAF (46.90Z), départements (69, 2A, 971) et tranches d'effectif de l'Insee, séparés par des virgules. */
class SearchDto {
  @Trim() @IsString() @MinLength(2) @MaxLength(120) name: string;
  @Trim() @Matches(/^(\d{2}\.\d{2}[A-Z])(\s*,\s*\d{2}\.\d{2}[A-Z])*$/, { message: 'Codes NAF invalides : par exemple 46.90Z, 47.11B' }) @MaxLength(400) naf: string;
  @Trim() @Matches(/^$|^(\d{2,3}|2[AB])(\s*,\s*(\d{2,3}|2[AB]))*$/, { message: 'Départements invalides : par exemple 69, 75, 2A' }) @MaxLength(400) departments: string;
  @IsArray() @IsIn(Object.keys(SIZES), { each: true }) sizes: string[];
  @IsOptional() @ValidateIf((o) => o.category !== null && o.category !== '') @IsString() @MaxLength(40) category?: string | null;
  @IsOptional() @ValidateIf((o) => o.service !== null && o.service !== '') @IsString() @MaxLength(40) service?: string | null;
  @IsBoolean() active: boolean;
}

@Auth() @Audited('recherche automatique')
@Controller('admin/prospect-finder')
export class FinderController {
  constructor(private prisma: PrismaService, private finder: FinderService) {}

  @Get()
  async status() {
    const [settings, state, searches, runs, toComplete, lists] = await Promise.all([
      this.finder.settings(), this.finder.state(),
      this.prisma.prospectSearch.findMany({ orderBy: { createdAt: 'asc' }, include: { _count: { select: { companies: true } } } }),
      this.prisma.prospectRun.findMany({ orderBy: { startedAt: 'desc' }, take: 15 }),
      this.prisma.company.count({ where: { toComplete: true, email: null } }),
      prospectSettings(this.prisma),
    ]);
    const providers = KEYS.map((k) => {
      const pause = state[k] && new Date(state[k]!.until) > new Date() ? state[k] : null;
      return { key: k, label: PROVIDERS[k].label, note: PROVIDERS[k].note, ready: PROVIDERS[k].ready, env: PROVIDERS[k].env, configured: this.finder.configured(k), pause };
    });
    return { settings, providers, searches, runs, running: this.finder.running, toComplete, sizes: SIZES, exclusions: EXCLUSIONS, categories: lists.categories, services: lists.services, source: REGISTRY_SOURCE };
  }

  @Auth('ADMIN') @Put('settings')
  async settings(@Body() dto: AutoSettingsDto) {
    if (new Set(dto.providers).size !== dto.providers.length) throw new BadRequestException('Un service apparaît deux fois');
    const value = dto as unknown as Prisma.InputJsonValue;
    await this.prisma.setting.upsert({ where: { key: SETTINGS_KEY }, update: { value }, create: { key: SETTINGS_KEY, value } });
    return { ok: true };
  }

  /** Aperçu d'une recherche : nombre de résultats du registre et premières sociétés retenues, sans rien enregistrer. */
  @Auth('ADMIN') @HttpCode(200) @Post('preview')
  async preview(@Body() dto: SearchDto) {
    try {
      const p = await searchFrance({ naf: dto.naf, departments: dto.departments, sizes: dto.sizes.join(',') }, 1);
      return { total: p.total, sample: p.found.slice(0, 8).map((f) => ({ ...f, url: companyPage(f.siren) })), excluded: p.excluded };
    } catch (e) { throw new BadRequestException((e as Error).message); }
  }

  @Auth('ADMIN') @Post('searches')
  async create(@Body() dto: SearchDto) {
    await this.checkLists(dto);
    return this.prisma.prospectSearch.create({ data: this.data(dto), select: { id: true } });
  }

  /** Changer les critères repart de la première page du registre. */
  @Auth('ADMIN') @Put('searches/:id')
  async update(@Param('id') id: string, @Body() dto: SearchDto) {
    const s = await this.prisma.prospectSearch.findUnique({ where: { id } });
    if (!s) throw new NotFoundException('Recherche introuvable');
    await this.checkLists(dto);
    const data = this.data(dto);
    const changed = data.naf !== s.naf || data.departments !== s.departments || data.sizes !== s.sizes;
    await this.prisma.prospectSearch.update({ where: { id }, data: { ...data, ...(changed ? { nextPage: 1, exhausted: false, totalFound: null } : {}) } });
    return { ok: true };
  }

  @Auth('ADMIN') @Delete('searches/:id')
  async remove(@Param('id') id: string) {
    await this.prisma.prospectSearch.deleteMany({ where: { id } });
    return { ok: true };
  }

  @Auth('ADMIN') @HttpCode(202) @Post('run')
  async run() {
    return { id: await this.finder.start('MANUAL') };
  }

  /** Chercher l'adresse d'une entreprise tout de suite (bouton de la fiche). */
  @HttpCode(200) @Post('companies/:id/enrich')
  async enrich(@Param('id') id: string) {
    const c = await this.prisma.company.findUnique({ where: { id } });
    if (!c) throw new NotFoundException('Entreprise introuvable');
    if (c.email) throw new BadRequestException('Cette entreprise a déjà une adresse');
    const log: string[] = [];
    const found = await this.finder.enrich(c, undefined, log);
    return { found, log };
  }

  private data(dto: SearchDto) {
    const clean = (s: string) => s.split(',').map((x) => x.trim().toUpperCase()).filter(Boolean).join(',');
    return { name: dto.name, naf: clean(dto.naf), departments: clean(dto.departments), sizes: dto.sizes.join(','), category: dto.category || null, service: dto.service || null, active: dto.active };
  }

  private async checkLists(dto: SearchDto) {
    const s = await prospectSettings(this.prisma);
    if (dto.category && !s.categories.some((x) => x.key === dto.category)) throw new BadRequestException('Catégorie inconnue');
    if (dto.service && !s.services.some((x) => x.key === dto.service)) throw new BadRequestException('Service inconnu');
  }
}
