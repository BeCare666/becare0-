import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, StepStatus } from '@prisma/client';
import { EmailKey, EmailTexts, paragraphs } from '../common/email-texts';
import { PrismaService } from '../common/prisma.service';
import { escapeHtml, MailService } from '../mail/mail.service';
import { publicPath } from '../payments/payments.service';
import { checkFiles, FilesService, Upload } from './files.service';

/** État d'une étape, dit au client dans l'email. */
const STEP_WORDS: Record<StepStatus, [fr: string, en: string]> = {
  TODO: ['à venir', 'coming up'], DOING: ['en cours', 'in progress'], REVIEW: ['à valider par vous', 'waiting for your approval'], DONE: ['terminée', 'completed'],
};
const FILE_VIEW = { id: true, name: true, mime: true, size: true } as const;
export const THREAD = {
  steps: { orderBy: { order: 'asc' } },
  entries: { orderBy: { createdAt: 'desc' }, take: 200, include: { files: { select: FILE_VIEW } } },
} satisfies Prisma.ProjectInclude;

type Ref = { id: string; title: string; lead: { id: string; name: string; email: string; locale: string } };

@Injectable()
export class ProjectsService {
  constructor(private prisma: PrismaService, private mail: MailService, private emails: EmailTexts, private cfg: ConfigService, private files: FilesService) {}

  /** Toute écriture visible fait avancer la version, que les pages ouvertes surveillent. */
  touch(id: string) {
    return this.prisma.project.update({ where: { id }, data: { version: { increment: 1 } } });
  }

  async addMessage(p: Ref, o: { body: string; files: Upload[]; fromClient: boolean; authorName: string }) {
    const checked = checkFiles(o.files);
    const stored = checked.length ? await this.files.store(checked, p.id) : [];
    try {
      const [entry] = await this.prisma.$transaction([
        this.prisma.projectEntry.create({
          data: { projectId: p.id, fromClient: o.fromClient, authorName: o.authorName, body: o.body, files: { create: stored.map((f) => ({ ...f, projectId: p.id })) } },
        }),
        this.touch(p.id),
      ]);
      return { id: entry.id, names: stored.map((f) => f.name) };
    } catch (e) {
      await this.files.remove(stored);
      throw e;
    }
  }

  async file(where: { id: string; projectId: string }) {
    const f = await this.prisma.projectFile.findFirst({ where });
    if (!f) throw new NotFoundException('Fichier introuvable');
    return { name: f.name, mime: f.mime, content: await this.files.read(f) };
  }

  /** Email au client, dans sa langue. `html` : déjà échappé. */
  async tellClient(p: Ref, key: Extract<EmailKey, 'projectOpened' | 'projectNews'>, html = '') {
    const { locale, email, name } = p.lead;
    const t = await this.emails.get(key, locale);
    return this.mail.send(email, `${t.subject} : ${p.title}`, this.mail.layout(
      escapeHtml(t.title), `<p><b>${escapeHtml(p.title)}</b></p>${html}${t.body ? paragraphs(t.body) : ''}`,
      { label: escapeHtml(t.cta), url: `${this.mail.web}${publicPath(locale, `/espace/projets/${p.id}`)}` }, locale,
    ), name);
  }
  stepHtml(locale: string, title: string, status: StepStatus) {
    const en = locale === 'en';
    return `<p>${escapeHtml(title)}${en ? ':' : ' :'} <b>${STEP_WORDS[status][en ? 1 : 0]}</b></p>`;
  }
  messageHtml(locale: string, body: string, names: string[] = []) {
    return `${body ? paragraphs(body) : ''}${names.length ? `<p>${locale === 'en' ? 'Files:' : 'Fichiers :'} ${names.map(escapeHtml).join(', ')}</p>` : ''}`;
  }

  /** Notification à toute l'équipe et email à l'adresse d'alerte. Le titre finit par le nom du client : il est effacé avec sa fiche. */
  async tellTeam(p: Ref, what: string, html: string) {
    const href = `/admin/projets/${p.id}`;
    const title = `${what} : ${p.lead.name}`;
    const team = await this.prisma.user.findMany({ where: { active: true }, select: { id: true } });
    await this.prisma.notification.createMany({ data: team.map((u) => ({ userId: u.id, title, body: p.title, href })) });
    const to = this.cfg.get<string>('MAIL_ADMIN_EMAIL');
    if (to) void this.mail.send(to, title, this.mail.layout(what, `<p><b>${escapeHtml(p.title)}</b></p>${html}`, { label: 'Ouvrir l’administration', url: `${this.mail.web}${href}` }));
  }

  /** Supprime des projets et leurs fichiers. Les lignes partent d'abord : plus personne ne peut ouvrir un fichier en cours d'effacement. */
  async erase(where: { id: string } | { leadId: string }) {
    const files = await this.prisma.projectFile.findMany({ where: { project: where }, select: { publicId: true, resourceType: true } });
    await this.prisma.$transaction([
      this.prisma.projectFile.deleteMany({ where: { project: where } }),
      this.prisma.projectEntry.deleteMany({ where: { project: where } }),
      this.prisma.projectStep.deleteMany({ where: { project: where } }),
      this.prisma.project.deleteMany({ where }),
    ]);
    if (files.length) await this.files.remove(files);
  }
}
