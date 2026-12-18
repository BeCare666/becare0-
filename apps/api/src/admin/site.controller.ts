import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Param, Post, Put, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsEnum, IsObject, IsOptional, IsString, Matches, MaxLength, ValidateNested } from 'class-validator';
import { createHash } from 'node:crypto';
import { Auth } from '../common/auth';
import { Trim } from '../common/leads.service';
import { Locale } from '../common/locale';
import { PrismaService } from '../common/prisma.service';
import { LAYOUTS, PUBLIC_SETTINGS } from '../common/settings.service';
import { Audited } from './audit';
import { IMAGE } from './content.controllers';

class TextItem {
  /** Chemin dans le dictionnaire du site, par exemple « hero.title ». */
  @IsString() @MaxLength(80) @Matches(/^[a-zA-Z0-9]+(\.[a-zA-Z0-9]+)*$/) key: string;
  @IsEnum(Locale) locale: Locale;
  /** Vide : le texte d'origine revient. */
  @IsString() @MaxLength(20000) value: string;
}
class TextsDto { @IsArray() @ArrayMaxSize(300) @ValidateNested({ each: true }) @Type(() => TextItem) items: TextItem[] }
class SettingsDto { @IsObject() values: Record<string, unknown> }
class BlockDto { @IsString() @Matches(/^[a-zA-Z]{2,30}$/) key: string; @IsBoolean() on: boolean }
class LayoutDto { @IsArray() @ArrayMaxSize(40) @ValidateNested({ each: true }) @Type(() => BlockDto) blocks: BlockDto[] }
class ImageDto {
  @Matches(IMAGE, { message: 'Image non reconnue' }) @MaxLength(500) url: string;
  @IsOptional() @Trim() @IsString() @MaxLength(200) altFr?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(200) altEn?: string;
}

/** Emplacements d'image prévus dans le site. */
const IMAGE_KEYS = ['share', 'about', 'menu.solutions', 'menu.sectors', 'menu.company'];

const RULES: [RegExp, RegExp, string][] = [
  [/^social\./, /^https:\/\/\S+$/, 'Les réseaux sociaux doivent commencer par https://'],
  [/^contact\.email$/, /^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Adresse email incorrecte'],
  [/^contact\.(whatsapp|phone)$/, /^\+[\d\s]{8,25}$/, 'Écrivez le numéro avec son indicatif, par exemple +229'],
];

@Auth() @Audited('site')
@Controller('admin/site')
export class SiteAdminController {
  constructor(private prisma: PrismaService, private cfg: ConfigService) {}

  @Get('texts')
  texts() { return this.prisma.siteText.findMany(); }

  @Audited('textes du site') @Put('texts')
  async saveTexts(@Body() dto: TextsDto) {
    await this.prisma.$transaction(dto.items.map(({ key, locale, value }) => (value.trim()
      ? this.prisma.siteText.upsert({ where: { key_locale: { key, locale } }, update: { value }, create: { key, locale, value } })
      : this.prisma.siteText.deleteMany({ where: { key, locale } }))));
    return { ok: true };
  }

  @Get('settings')
  async settings() {
    const rows = await this.prisma.setting.findMany({ where: { key: { in: [...PUBLIC_SETTINGS, ...LAYOUTS] } } });
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  }

  @Auth('ADMIN') @Audited('coordonnées') @Put('settings')
  async saveSettings(@Body() dto: SettingsDto) {
    const entries = Object.entries(dto.values).map(([key, raw]) => {
      if (!(PUBLIC_SETTINGS as readonly string[]).includes(key) || typeof raw !== 'string' || raw.length > 300) throw new BadRequestException('Réglage inconnu');
      const value = raw.trim();
      const rule = RULES.find(([k]) => k.test(key));
      if (value && rule && !rule[1].test(value)) throw new BadRequestException(rule[2]);
      return [key, value] as const;
    });
    await this.prisma.$transaction(entries.map(([key, value]) => this.prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } })));
    return { ok: true };
  }

  /** Ordre et affichage des blocs de l'accueil ou des liens du menu. */
  @Audited('disposition') @Put('layouts/:name')
  async saveLayout(@Param('name') name: string, @Body() dto: LayoutDto) {
    const key = `layout.${name}`;
    if (!(LAYOUTS as readonly string[]).includes(key)) throw new BadRequestException('Disposition inconnue');
    const value = dto.blocks.map((b) => ({ key: b.key, on: b.on }));
    await this.prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
    return { ok: true };
  }

  @Get('images')
  images() { return this.prisma.siteImage.findMany(); }

  @Audited('image du site') @Put('images/:key')
  async saveImage(@Param('key') key: string, @Body() dto: ImageDto) {
    if (!IMAGE_KEYS.includes(key)) throw new BadRequestException('Emplacement inconnu');
    const data = { url: dto.url, altFr: dto.altFr ?? '', altEn: dto.altEn ?? '' };
    await this.prisma.siteImage.upsert({ where: { key }, update: data, create: { key, ...data } });
    return { ok: true };
  }
  @Audited('image du site') @Delete('images/:key')
  async removeImage(@Param('key') key: string) {
    await this.prisma.siteImage.deleteMany({ where: { key } });
    return { ok: true };
  }

  /** Envoi signé : l'API signe, le navigateur envoie le fichier directement à Cloudinary. Le secret ne quitte jamais le serveur. */
  @Audited('envoi d’image') @HttpCode(200) @Post('upload-signature')
  sign() {
    const [cloudName, apiKey, secret] = ['CLOUD_NAME', 'API_KEY', 'API_SECRET'].map((k) => this.cfg.get<string>(`CLOUDINARY_${k}`));
    if (!cloudName || !apiKey || !secret) throw new ServiceUnavailableException('L’envoi d’images n’est pas encore configuré : il manque les clés Cloudinary sur le serveur');
    const params = { allowed_formats: 'jpg,png,webp,avif', folder: 'becare', timestamp: String(Math.round(Date.now() / 1000)) };
    const signature = createHash('sha1').update(Object.entries(params).map(([k, v]) => `${k}=${v}`).join('&') + secret).digest('hex');
    return { url: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, fields: { ...params, api_key: apiKey, signature } };
  }
}
