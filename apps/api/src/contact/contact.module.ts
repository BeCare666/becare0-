import { Body, Controller, HttpCode, Module, Post, Req } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { Request } from 'express';
import { LeadDto, LeadsService, Trim } from '../common/leads.service';
import { EmailTexts, paragraphs } from '../common/email-texts';
import { PrismaService } from '../common/prisma.service';
import { escapeHtml } from '../mail/mail.service';

export class ContactDto extends LeadDto {
  @Trim() @IsString() @MinLength(2) @MaxLength(200) subject: string;
  @Trim() @IsString() @MinLength(10) @MaxLength(5000) message: string;
}

@Controller('contact')
export class ContactController {
  constructor(private prisma: PrismaService, private leads: LeadsService, private emails: EmailTexts) {}

  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  @HttpCode(200) @Post()
  async send(@Body() dto: ContactDto, @Req() req: Request) {
    if (dto.website) return { ok: true };
    const t = await this.emails.get('contact', dto.locale);
    await this.leads.intake(dto, req, {
      source: 'CONTACT',
      writes: (id, leadId) => [this.prisma.contactMessage.create({ data: { id, leadId, name: dto.name, email: dto.email.toLowerCase(), subject: dto.subject, message: dto.message } })],
      team: { title: 'Nouveau message', summary: dto.subject, href: '/admin/messages', text: dto.message },
      reply: { subject: t.subject, title: escapeHtml(t.title), body: paragraphs(t.body) },
    });
    return { ok: true };
  }
}

@Module({ controllers: [ContactController] })
export class ContactModule {}
