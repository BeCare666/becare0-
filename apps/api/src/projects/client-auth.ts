import { CanActivate, createParamDecorator, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, createHmac, randomBytes } from 'crypto';
import type { Request } from 'express';
import { EmailTexts, paragraphs } from '../common/email-texts';
import { PrismaService } from '../common/prisma.service';
import { escapeHtml, MailService } from '../mail/mail.service';
import { publicPath } from '../payments/payments.service';

export interface ClientUser { email: string }
const LINK_MINUTES = 30;
const SESSION_DAYS = 30;
const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');
const newSecret = () => randomBytes(32).toString('base64url');
/** Clé propre aux clients : un jeton client n'est jamais valable pour l'administration, et inversement. */
const clientKey = () => createHmac('sha256', process.env.JWT_SECRET!).update('espace-client').digest('hex');
const expired = () => new UnauthorizedException('Session expirée');

@Injectable()
export class ClientAuthService {
  constructor(private prisma: PrismaService, private jwt: JwtService, private mail: MailService, private emails: EmailTexts) {}

  /** Envoie un lien seulement si un projet ouvert porte cette adresse. La réponse, elle, est toujours la même. */
  async sendLink(raw: string, locale: string) {
    const email = raw.toLowerCase();
    if (!(await this.prisma.project.count({ where: { lead: { email }, openedAt: { not: null } } }))) return;
    const secret = newSecret();
    await this.prisma.$transaction([
      this.prisma.clientLink.deleteMany({ where: { email, expiresAt: { lt: new Date() } } }),
      this.prisma.clientLink.create({ data: { email, tokenHash: sha256(secret), expiresAt: new Date(Date.now() + LINK_MINUTES * 60_000) } }),
    ]);
    const t = await this.emails.get('clientLogin', locale);
    await this.mail.send(email, t.subject, this.mail.layout(
      escapeHtml(t.title), paragraphs(t.body), { label: escapeHtml(t.cta), url: `${this.mail.web}${publicPath(locale, `/espace/connexion/${secret}`)}` }, locale,
    ));
  }

  /** Échange le lien contre une session. Le premier arrivé l'utilise ; il ne sert plus ensuite. */
  async open(token: string) {
    const tokenHash = sha256(token);
    const now = new Date();
    const claimed = await this.prisma.$executeRaw`UPDATE ClientLink SET usedAt = ${now} WHERE tokenHash = ${tokenHash} AND usedAt IS NULL AND expiresAt > ${now}`;
    const link = claimed ? await this.prisma.clientLink.findUnique({ where: { tokenHash } }) : null;
    if (!link) throw new UnauthorizedException('Ce lien a expiré ou a déjà servi. Demandez-en un nouveau.');
    const session = newSecret();
    await this.prisma.$transaction([
      this.prisma.clientSession.deleteMany({ where: { email: link.email, expiresAt: { lt: now } } }),
      this.prisma.clientSession.create({ data: { email: link.email, tokenHash: sha256(session), expiresAt: new Date(now.getTime() + SESSION_DAYS * 86_400_000) } }),
    ]);
    return { session, maxAge: SESSION_DAYS * 86_400 };
  }

  /** Jeton d'accès court, demandé par le site avec la session gardée dans son cookie. */
  async access(session: string) {
    const s = await this.prisma.clientSession.findUnique({ where: { tokenHash: sha256(session) } });
    if (!s || s.revokedAt || s.expiresAt < new Date()) throw expired();
    return { token: this.jwt.sign({ sub: s.email }, { secret: clientKey(), expiresIn: '15m' }), email: s.email };
  }

  async close(session: string) {
    await this.prisma.clientSession.updateMany({ where: { tokenHash: sha256(session), revokedAt: null }, data: { revokedAt: new Date() } });
    return { ok: true };
  }
}

@Injectable()
export class ClientGuard implements CanActivate {
  constructor(private jwt: JwtService) {}

  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest<Request & { client: ClientUser }>();
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) throw new UnauthorizedException('Connexion requise');
    try {
      req.client = { email: (await this.jwt.verifyAsync<{ sub: string }>(header.slice(7), { secret: clientKey() })).sub };
    } catch {
      throw expired();
    }
    return true;
  }
}
export const CurrentClient = createParamDecorator((_: unknown, ctx: ExecutionContext): ClientUser => ctx.switchToHttp().getRequest().client);
