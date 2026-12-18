import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma.service';

/**
 * Contacts et réseaux publics. Vide = l'élément n'apparaît pas sur le site :
 * aucune coordonnée n'est inventée. La modification se fera dans Admin › Réseaux et contacts.
 */
export const PUBLIC_SETTINGS = [
  'contact.whatsapp', 'contact.phone', 'contact.email', 'contact.place',
  'social.facebook', 'social.instagram', 'social.linkedin', 'social.youtube', 'social.tiktok', 'social.x',
  // Mentions légales : la page n'affiche que ce qui est renseigné.
  'legal.name', 'legal.form', 'legal.rccm', 'legal.ifu', 'legal.address', 'legal.director',
] as const;

/** Ordre et affichage : [{ key, on }]. Absent : l'ordre d'origine du site. */
export const LAYOUTS = ['layout.home', 'layout.company'] as const;

/** Délai minimum avant un rendez-vous, en heures. Modifiable plus tard dans Admin › Paramètres (clé booking.minLeadHours). */
const DEFAULT_LEAD_HOURS = 24;

@Injectable()
export class SettingsService {
  constructor(private prisma: PrismaService) {}

  async minLeadHours(): Promise<number> {
    const value = (await this.prisma.setting.findUnique({ where: { key: 'booking.minLeadHours' } }))?.value;
    return typeof value === 'number' && value >= 0 ? value : DEFAULT_LEAD_HOURS;
  }

  async layouts() {
    const rows = await this.prisma.setting.findMany({ where: { key: { in: [...LAYOUTS] } } });
    return Object.fromEntries(rows.map((r) => [r.key.slice('layout.'.length), r.value]));
  }

  async publicValues(): Promise<Record<string, string>> {
    const rows = await this.prisma.setting.findMany({ where: { key: { in: [...PUBLIC_SETTINGS] } } });
    return Object.fromEntries(rows.filter((r) => typeof r.value === 'string' && r.value !== '').map((r) => [r.key, r.value as string]));
  }
}
