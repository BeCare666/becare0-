import { Body, Controller, HttpCode, Module, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { IsIn } from 'class-validator';
import { PrismaService } from '../common/prisma.service';

export const CONVERSIONS = ['whatsapp', 'diagnostic_start', 'diagnostic_done', 'booking', 'audit'] as const;
class ConversionDto { @IsIn(CONVERSIONS) event: (typeof CONVERSIONS)[number] }

/** Jour au Bénin, AAAA-MM-JJ. */
export const beninDay = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Porto-Novo' }).format(d);

/** Ajoute 1 au compteur du jour. Rien n'est enregistré sur le visiteur. */
@Controller('conversions')
export class ConversionsController {
  constructor(private prisma: PrismaService) {}

  @Throttle({ default: { ttl: 60_000, limit: 20 } })
  @HttpCode(200) @Post()
  async count(@Body() { event }: ConversionDto) {
    // Une seule requête : deux clics au même instant comptent bien pour deux.
    await this.prisma.$executeRaw`INSERT INTO \`Conversion\` (\`day\`, \`event\`, \`count\`) VALUES (${beninDay(new Date())}, ${event}, 1) ON DUPLICATE KEY UPDATE \`count\` = \`count\` + 1`;
    return { ok: true };
  }
}

@Module({ controllers: [ConversionsController] })
export class ConversionsModule {}
