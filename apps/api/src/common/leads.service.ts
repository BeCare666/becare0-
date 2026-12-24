import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { Transform } from 'class-transformer';
import { Equals, IsEmail, IsEnum, IsObject, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { randomUUID } from 'crypto';
import type { Request } from 'express';
import { escapeHtml, MailService } from '../mail/mail.service';
import { Locale } from './locale';
import { PrismaService } from './prisma.service';

export const Trim = () => Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));
/** À changer quand le texte de la page Confidentialité change. */
const PRIVACY_VERSION = '2026-12-24';

/** Champs communs aux trois formulaires publics : contact, rendez-vous, diagnostic. */
export class LeadDto {
  @Trim() @IsString() @MinLength(2) @MaxLength(120) name: string;
  @Trim() @IsEmail() @MaxLength(190) email: string;
  @IsOptional() @Trim() @IsString() @MaxLength(40) phone?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(160) company?: string;
  @IsEnum(Locale) locale: Locale;
  @Equals(true) consent: boolean;
  /** Publicité d'origine, lue dans l'adresse d'arrivée (voir readCampaign). */
  @IsOptional() @IsObject() campaign?: Record<string, unknown>;
  /** Champ invisible : seul un robot le remplit. */
  @IsOptional() @IsString() @MaxLength(500) website?: string;
}

const CAMPAIGN_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
/** Donnée fournie par le navigateur : seules les clés connues sont gardées, en texte court. */
function readCampaign(raw?: Record<string, unknown>): Record<string, string> | undefined {
  const kept = CAMPAIGN_KEYS.flatMap((k) => (typeof raw?.[k] === 'string' && raw[k] ? [[k, (raw[k] as string).slice(0, 100)]] : []));
  return kept.length ? Object.fromEntries(kept) : undefined;
}

export interface Intake {
  source: 'CONTACT' | 'RENDEZ_VOUS' | 'DIAGNOSTIC' | 'DIAGNOSTIC_APPROFONDI' | 'PROGRAMME';
  sector?: string;
  /** Écritures propres au formulaire, dans la même transaction que le prospect. */
  writes: (id: string, leadId: string) => Prisma.PrismaPromise<unknown>[];
  /** Notification dans l'admin et email à l'équipe. */
  team: { title: string; summary: string; href: string; lines?: [label: string, value?: string][]; text?: string };
  /** Accusé de réception. Jamais de texte saisi par le visiteur : le formulaire servirait à envoyer du courrier indésirable. */
  reply: { subject: string; title: string; body: string; cta?: { label: string; url: string } };
}

@Injectable()
export class LeadsService {
  constructor(private prisma: PrismaService, private mail: MailService, private cfg: ConfigService) {}

  /** Enregistre une demande publique : prospect (un seul par email), demande, consentement, notifications. Puis les emails. */
  async intake(dto: LeadDto, req: Request, o: Intake): Promise<void> {
    const email = dto.email.toLowerCase();
    const [known, team] = await Promise.all([
      this.prisma.lead.findFirst({ where: { email }, orderBy: { createdAt: 'desc' }, select: { id: true, phone: true, company: true, sector: true } }),
      this.prisma.user.findMany({ where: { active: true }, select: { id: true } }),
    ]);
    const id = randomUUID();
    const leadId = known?.id ?? randomUUID();
    // Prospect connu : on complète ce qui manque, on n'écrase jamais ce que l'équipe a déjà.
    const details = { phone: known?.phone || dto.phone || null, company: known?.company || dto.company || null, sector: known?.sector || o.sector || null };
    // Écritures groupées plutôt qu'une transaction interactive : celle-ci expire après 5 s si la base distante est lente.
    await this.prisma.$transaction([
      known
        ? this.prisma.lead.update({ where: { id: leadId }, data: details })
        : this.prisma.lead.create({ data: { id: leadId, name: dto.name, email, ...details, source: o.source, locale: dto.locale, campaign: readCampaign(dto.campaign) } }),
      ...o.writes(id, leadId),
      this.prisma.consentLog.create({ data: { kind: o.source, refId: id, version: PRIVACY_VERSION, ip: req.ip?.slice(0, 60), userAgent: req.headers['user-agent'] } }),
      this.prisma.notification.createMany({ data: team.map((u) => ({ userId: u.id, title: `${o.team.title} : ${dto.name}`, body: o.team.summary, href: o.team.href })) }),
    ]);

    // Sans attendre : la demande est déjà enregistrée, le visiteur n'a pas à patienter.
    void this.mail.send(email, o.reply.subject, this.mail.layout(o.reply.title, o.reply.body, o.reply.cta, dto.locale));
    const to = this.cfg.get<string>('MAIL_ADMIN_EMAIL');
    if (!to) return;
    const lines: [string, string?][] = [['Nom', dto.name], ['Entreprise', dto.company], ['Secteur', o.sector], ['Email', email], ['Téléphone', dto.phone], ...(o.team.lines ?? [])];
    void this.mail.send(to, `${o.team.title} : ${o.team.summary}`, this.mail.layout(
      o.team.title,
      lines.map(([k, v]) => (v ? `<p style="margin:0 0 8px"><b>${k} :</b> ${escapeHtml(v)}</p>` : '')).join('')
        + (o.team.text ? `<p style="margin-top:20px">${escapeHtml(o.team.text).replace(/\n/g, '<br>')}</p>` : ''),
      { label: 'Ouvrir l’administration', url: `${this.mail.web}${o.team.href}` },
    ));
  }
}
