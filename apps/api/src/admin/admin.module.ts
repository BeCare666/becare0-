import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PaymentsModule } from '../payments/payments.module';
import { ProjectsModule } from '../projects/projects.module';
import { PROSPECTING_EMAIL_CONTROLLERS } from '../prospecting/emails.controller';
import { PROSPECTING_CONTROLLERS } from '../prospecting/prospecting.controller';
import { ProspectingStatsController } from '../prospecting/stats.controller';
import { FinderController } from '../prospecting/finder/finder.controller';
import { FinderService } from '../prospecting/finder/finder.service';
import { AppointmentsAdminController, SlotsAdminController } from './agenda.controller';
import { BILLING_CONTROLLERS } from './billing.controller';
import { CONTENT_CONTROLLERS } from './content.controllers';
import { DiagnosticsController, MessagesController } from './inbox.controller';
import { LeadsAdminController, TasksController } from './leads.controller';
import { OverviewController } from './overview.controller';
import { SiteAdminController } from './site.controller';
import { SYSTEM_CONTROLLERS } from './system.controller';

/** Administration. Chaque contrôleur exige une session (@Auth) et inscrit ses écritures au journal (@Audited). */
@Module({ imports: [PaymentsModule, AuthModule, ProjectsModule], controllers: [OverviewController, LeadsAdminController, TasksController, AppointmentsAdminController, SlotsAdminController, MessagesController, DiagnosticsController, SiteAdminController, ...CONTENT_CONTROLLERS, ...BILLING_CONTROLLERS, ...SYSTEM_CONTROLLERS, ...PROSPECTING_CONTROLLERS, ...PROSPECTING_EMAIL_CONTROLLERS, ProspectingStatsController, FinderController], providers: [FinderService] })
export class AdminModule {}
