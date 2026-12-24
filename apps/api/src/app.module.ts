import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AdminModule } from './admin/admin.module';
import { AppointmentsModule } from './appointments/appointments.module';
import { AuthModule } from './auth/auth.module';
import { CommonModule } from './common/common.module';
import { HealthController } from './common/health.controller';
import { ContactModule } from './contact/contact.module';
import { ContentModule } from './content/content.module';
import { ConversionsModule } from './conversions/conversions.module';
import { DiagnosticModule } from './diagnostic/diagnostic.module';
import { MailModule } from './mail/mail.module';
import { PaymentsModule } from './payments/payments.module';
import { ProgramsModule } from './programs/programs.module';
import { ProjectsModule } from './projects/projects.module';
import { ProspectingPublicModule } from './prospecting/emails.controller';
import { SiteModule } from './site/site.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    CommonModule, MailModule, AuthModule, SiteModule, ContentModule, ContactModule, ConversionsModule, DiagnosticModule, AppointmentsModule, PaymentsModule, ProgramsModule, ProjectsModule, ProspectingPublicModule, AdminModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
