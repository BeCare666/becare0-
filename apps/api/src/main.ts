import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { createApp } from './app';

async function bootstrap() {
  const app = await createApp();
  const port = Number(process.env.PORT || 4000);
  await app.listen(port);
  new Logger('BeCare').log(`API prête sur le port ${port}`);
}
bootstrap().catch((e) => { console.error((e as Error).message); process.exit(1); });
