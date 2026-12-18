import { LogLevel, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { AppModule } from './app.module';

/** Refuse de démarrer avec une configuration dangereuse. Le secret est exigé partout, le reste en production. */
export function checkConfig() {
  const problems: string[] = [];
  if ((process.env.JWT_SECRET ?? '').length < 32) problems.push('JWT_SECRET doit faire au moins 32 caractères aléatoires');
  if (process.env.NODE_ENV === 'production') {
    if (!process.env.DATABASE_URL?.includes('sslaccept=strict')) problems.push('DATABASE_URL doit imposer TLS (sslaccept=strict)');
    if (!process.env.WEB_URL?.split(',').every((u) => u.startsWith('https://'))) problems.push('WEB_URL doit être en https');
    if (!process.env.BREVO_API_KEY || !process.env.MAIL_FROM_EMAIL) problems.push('BREVO_API_KEY et MAIL_FROM_EMAIL sont nécessaires : aucun email ne partirait');
  }
  if (problems.length) throw new Error(`Configuration invalide :\n- ${problems.join('\n- ')}`);
}

export async function createApp(logger?: LogLevel[]) {
  // AppModule a déjà chargé le fichier .env (ConfigModule.forRoot) au moment de son import.
  checkConfig();
  const app = await NestFactory.create<NestExpressApplication>(AppModule, logger ? { logger } : {});
  app.set('trust proxy', 1); // derrière le proxy de Render : bonne adresse IP pour la limitation de débit
  app.use(helmet());
  app.enableCors({ origin: (process.env.WEB_URL || 'http://localhost:3000').split(','), credentials: true });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.enableShutdownHooks();
  return app;
}
