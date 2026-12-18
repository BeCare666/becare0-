import { BadRequestException, Body, Controller, Get, HttpCode, Module, Param, ParseEnumPipe, Post, Req } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { IsObject, IsOptional, IsString, MaxLength } from 'class-validator';
import { Request } from 'express';
import { LeadDto, LeadsService, Trim } from '../common/leads.service';
import { Locale } from '../common/locale';
import { EmailTexts } from '../common/email-texts';
import { PrismaService } from '../common/prisma.service';
import { escapeHtml, MailService } from '../mail/mail.service';
import { DIAGNOSTIC_VERSION } from './questions';
import { compute, describe, readAnswers } from './scoring';
import { DiagnosticTexts } from './texts';

export class DiagnosticDto extends LeadDto {
  @IsOptional() @Trim() @IsString() @MaxLength(80) sector?: string;
  @IsObject() answers: Record<string, number>;
}

const REPLY = {
  fr: { score: 'Votre score ', first: 'Par où commencer', path: '/rendez-vous' },
  en: { score: 'Your score', first: 'Where to start', path: '/en/rendez-vous' },
};

@Controller('diagnostic')
export class DiagnosticController {
  constructor(private prisma: PrismaService, private leads: LeadsService, private mail: MailService, private texts: DiagnosticTexts, private emails: EmailTexts) {}

  /** Les questions dans une langue. Le barème reste côté serveur. */
  @Get(':locale')
  async questions(@Param('locale', new ParseEnumPipe(Locale)) l: Locale) {
    return (await this.texts.questions()).map((q) => ({ id: q.id, question: q[l].question, options: q[l].options }));
  }

  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  @HttpCode(200) @Post()
  async submit(@Body() dto: DiagnosticDto, @Req() req: Request) {
    const answers = readAnswers(dto.answers);
    if (!answers) throw new BadRequestException('Une réponse manque');
    const result = compute(answers);
    const questions = await this.texts.questions();
    const text = describe(result, dto.locale, questions);
    if (dto.website) return text;
    const t = REPLY[dto.locale];
    const e = await this.emails.get('diagnostic', dto.locale);
    await this.leads.intake(dto, req, {
      source: 'DIAGNOSTIC', sector: dto.sector,
      writes: (id, leadId) => [this.prisma.diagnostic.create({ data: { id, leadId, version: DIAGNOSTIC_VERSION, answers, result: { ...result }, score: result.score, locale: dto.locale } })],
      team: {
        title: 'Nouveau diagnostic', summary: `${result.score} / 100`, href: '/admin/diagnostics',
        lines: [['Score', `${result.score} / 100`], ['Priorités', describe(result, Locale.fr, questions).priorities.map((p) => p.title).join(', ')]],
      },
      reply: {
        subject: e.subject, title: escapeHtml(text.title),
        body: `<p><b>${t.score}: ${text.score} / 100</b></p><p>${text.text}</p>`
          + (text.priorities.length ? `<p><b>${t.first}</b></p><ol>${text.priorities.map((p) => `<li style="margin-bottom:12px"><b>${p.title}</b><br>${p.text}</li>`).join('')}</ol>` : ''),
        cta: { label: escapeHtml(e.cta), url: `${this.mail.web}${t.path}` },
      },
    });
    return text;
  }
}

@Module({ controllers: [DiagnosticController] })
export class DiagnosticModule {}
