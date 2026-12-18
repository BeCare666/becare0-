import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { DiagnosticTexts } from '../diagnostic/texts';
import { AuthGuard } from './auth';
import { EmailTexts } from './email-texts';
import { LeadsService } from './leads.service';
import { PrismaService } from './prisma.service';
import { SettingsService } from './settings.service';

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      // Jeton d'accès court ; le renouvellement passe par le cookie httpOnly.
      useFactory: (c: ConfigService) => ({ secret: c.getOrThrow<string>('JWT_SECRET'), signOptions: { expiresIn: c.get('JWT_EXPIRES', '15m') } }),
    }),
  ],
  providers: [PrismaService, AuthGuard, SettingsService, LeadsService, EmailTexts, DiagnosticTexts],
  exports: [PrismaService, AuthGuard, SettingsService, LeadsService, EmailTexts, DiagnosticTexts],
})
export class CommonModule {}
