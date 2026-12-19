import { Module } from '@nestjs/common';
import { ClientAuthService, ClientGuard } from './client-auth';
import { ClientAuthController, ClientController } from './client.controller';
import { FilesService } from './files.service';
import { ProjectsAdminController } from './projects.controller';
import { ProjectsService } from './projects.service';

/** Espace client : suivi de projet, messages, validations et fichiers. */
@Module({
  controllers: [ClientAuthController, ClientController, ProjectsAdminController],
  providers: [ProjectsService, FilesService, ClientAuthService, ClientGuard],
  exports: [ProjectsService],
})
export class ProjectsModule {}
