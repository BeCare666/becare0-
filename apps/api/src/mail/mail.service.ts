import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** À utiliser pour toute valeur saisie par un visiteur et placée dans un email. */
export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ENTITIES[c]);

/** Emails transactionnels via l'API Brevo v3. */
@Injectable()
export class MailService {
  private log = new Logger('Mail');
  constructor(private cfg: ConfigService) {}

  get web(): string {
    return this.cfg.get<string>('WEB_URL', 'http://localhost:3000').split(',')[0];
  }

  /** `title` et `body` sont du HTML : échapper les valeurs saisies avec escapeHtml. */
  layout(title: string, body: string, cta?: { label: string; url: string }, lang = 'fr'): string {
    const button = cta
      ? `<p style="margin:32px 0"><a href="${cta.url}" style="display:inline-block;background:#FF4A17;color:#15222B;padding:14px 24px;border-radius:10px;text-decoration:none;font-weight:700">${cta.label}</a></p>`
      : '';
    return `<!doctype html><html lang="${lang}"><body style="margin:0;background:#F4F7F8;font-family:Arial,sans-serif;color:#15222B">
<div style="max-width:560px;margin:0 auto;padding:40px 24px">
<p style="font-size:20px;font-weight:700;margin:0 0 32px">BeCare</p>
<h1 style="font-size:26px;line-height:1.2;margin:0 0 20px">${title}</h1>
<div style="font-size:15px;line-height:1.7;color:#4A5C66">${body}</div>
${button}
</div></body></html>`;
  }

  /** N'échoue jamais : une panne d'email ne doit pas bloquer une demande. Renvoie false si rien n'est parti. */
  async send(to: string, subject: string, html: string, name?: string): Promise<boolean> {
    const key = this.cfg.get<string>('BREVO_API_KEY');
    if (!key) {
      const link = html.match(/href="([^"]+)"/)?.[1];
      this.log.warn(`[DEV] Email non envoyé (BREVO_API_KEY absente) : ${subject}${link ? ` → ${link}` : ''}`);
      return false;
    }
    try {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': key, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({
          sender: { email: this.cfg.get('MAIL_FROM_EMAIL'), name: this.cfg.get('MAIL_FROM_NAME', 'BeCare') },
          to: [{ email: to, name }], subject, htmlContent: html,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) this.log.error(`Brevo ${res.status} : ${await res.text()}`);
      return res.ok;
    } catch (e) {
      this.log.error(`Brevo injoignable : ${(e as Error).message}`);
      return false;
    }
  }
}
