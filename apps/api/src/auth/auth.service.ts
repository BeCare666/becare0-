import { BadRequestException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { User } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { Request, Response } from 'express';
import { PrismaService } from '../common/prisma.service';
import { escapeHtml, MailService } from '../mail/mail.service';
import { ForgotDto, LoginDto, ResetDto } from './auth.dto';

const COOKIE = 'becare_rt';
const REFRESH_DAYS = 30;
/** Deux onglets peuvent présenter le même jeton presque en même temps : courte tolérance après rotation. */
const GRACE_MS = 30_000;
const ROUNDS = 12;
/** Comparé quand le compte n'existe pas, pour que la réponse prenne le même temps. */
const DUMMY_HASH = bcrypt.hashSync(randomBytes(16).toString('hex'), ROUNDS);

const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');
const newToken = () => randomBytes(48).toString('hex');
const publicUser = (u: User) => ({ id: u.id, email: u.email, firstName: u.firstName, lastName: u.lastName, avatarUrl: u.avatarUrl, role: u.role });

function cookieOptions() {
  const sameSite = (process.env.COOKIE_SAMESITE || 'lax').toLowerCase() as 'lax' | 'strict' | 'none';
  return { httpOnly: true, secure: process.env.NODE_ENV === 'production' || sameSite === 'none', sameSite, path: '/api/auth' };
}

function readCookie(req: Request): string | null {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [k, v] = part.trim().split('=');
    if (k === COOKIE && v) return v;
  }
  return null;
}

@Injectable()
export class AuthService {
  private log = new Logger('Auth');
  constructor(private prisma: PrismaService, private jwt: JwtService, private mail: MailService) {}

  /** Ouvre une session : jeton de renouvellement en cookie, jeton d'accès dans la réponse. */
  private async session(u: User, res: Response, at = new Date()) {
    const raw = newToken();
    const maxAge = REFRESH_DAYS * 86400_000;
    await this.prisma.refreshToken.create({ data: { userId: u.id, tokenHash: sha256(raw), createdAt: at, expiresAt: new Date(at.getTime() + maxAge) } });
    res.cookie(COOKIE, raw, { ...cookieOptions(), maxAge });
    return { token: this.jwt.sign({ sub: u.id, role: u.role }), user: publicUser(u) };
  }

  private expired(res: Response): never {
    res.clearCookie(COOKIE, cookieOptions());
    throw new UnauthorizedException('Session expirée');
  }

  async login(dto: LoginDto, res: Response) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase().trim() } });
    const valid = await bcrypt.compare(dto.password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !valid || !user.active) throw new UnauthorizedException('Email ou mot de passe incorrect');
    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    return this.session(user, res);
  }

  /** Rotation : l'ancien jeton est révoqué, un nouveau est émis. Un jeton révoqué réutilisé = vol probable, tout est fermé. */
  async refresh(req: Request, res: Response) {
    const raw = readCookie(req);
    if (!raw) throw new UnauthorizedException('Session expirée');
    const row = await this.prisma.refreshToken.findUnique({ where: { tokenHash: sha256(raw) }, include: { user: true } });
    if (!row || !row.user.active || row.expiresAt < new Date()) return this.expired(res);

    if (row.revokedAt) {
      if (await this.justRotated(row.userId, row.revokedAt)) return this.session(row.user, res);
      await this.revokeAll(row.userId);
      return this.expired(res);
    }

    // Même heure exacte pour la révocation et le remplaçant : c'est ce qui les relie (voir justRotated).
    const at = new Date();
    const claimed = await this.prisma.refreshToken.updateMany({ where: { id: row.id, revokedAt: null }, data: { revokedAt: at } });
    // Révoqué entre-temps (autre onglet ou déconnexion) : le navigateur réessaiera avec le cookie à jour.
    if (!claimed.count) throw new UnauthorizedException('Session expirée');
    return this.session(row.user, res, at);
  }

  /** Une déconnexion ou un nouveau mot de passe ne crée pas de remplaçant : aucune tolérance dans ces cas. */
  private async justRotated(userId: string, revokedAt: Date): Promise<boolean> {
    if (Date.now() - revokedAt.getTime() > GRACE_MS) return false;
    return !!(await this.prisma.refreshToken.findFirst({ where: { userId, createdAt: revokedAt, revokedAt: null } }));
  }

  revokeAll(userId: string) {
    return this.prisma.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
  }

  async logout(req: Request, res: Response) {
    const raw = readCookie(req);
    if (raw) await this.prisma.refreshToken.updateMany({ where: { tokenHash: sha256(raw), revokedAt: null }, data: { revokedAt: new Date() } });
    res.clearCookie(COOKIE, cookieOptions());
    return { ok: true };
  }

  async me(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user?.active) throw new UnauthorizedException('Session expirée');
    return publicUser(user);
  }

  /** Réponse immédiate et identique, que le compte existe ou non. */
  forgot(dto: ForgotDto) {
    void this.sendReset(dto.email.toLowerCase().trim()).catch((e) => this.log.error((e as Error).message));
    return { ok: true };
  }

  private async sendReset(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user?.active) return;
    const raw = newToken();
    await this.prisma.user.update({ where: { id: user.id }, data: { resetTokenHash: sha256(raw), resetExpires: new Date(Date.now() + 3600_000) } });
    await this.mail.send(user.email, 'Réinitialiser votre mot de passe BeCare', this.mail.layout(
      'Choisissez un nouveau mot de passe',
      "<p>Ce lien est valable 1 heure. Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.</p>",
      { label: 'Nouveau mot de passe', url: `${this.mail.web}/admin/reinitialiser?token=${raw}` },
    ));
  }

  /** Invitation d'un membre de l'équipe : lien valable 7 jours pour choisir son mot de passe (même page que la réinitialisation). */
  async invite(userId: string, by: string): Promise<boolean> {
    const raw = newToken();
    const user = await this.prisma.user.update({ where: { id: userId }, data: { resetTokenHash: sha256(raw), resetExpires: new Date(Date.now() + 7 * 86_400_000) } });
    return this.mail.send(user.email, 'Votre accès à l’administration BeCare', this.mail.layout(
      'Bienvenue dans l’équipe BeCare',
      `<p>${escapeHtml(by)} vous a ouvert un accès à l’administration du site. Choisissez votre mot de passe pour l’activer.</p><p>Ce lien est valable 7 jours.</p>`,
      { label: 'Choisir mon mot de passe', url: `${this.mail.web}/admin/reinitialiser?token=${raw}` },
    ), user.firstName);
  }

  /** Nouveau mot de passe : toutes les sessions ouvertes sont fermées. */
  async reset(dto: ResetDto) {
    const passwordHash = await bcrypt.hash(dto.password, ROUNDS);
    const user = await this.prisma.user.findUnique({ where: { resetTokenHash: sha256(dto.token) } });
    if (!user?.active || !user.resetExpires || user.resetExpires < new Date()) throw new BadRequestException('Ce lien a expiré. Demandez-en un nouveau.');
    await this.prisma.user.update({ where: { id: user.id }, data: { passwordHash, resetTokenHash: null, resetExpires: null } });
    await this.revokeAll(user.id);
    return { ok: true };
  }
}
