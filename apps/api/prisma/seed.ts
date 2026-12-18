import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

/** Crée le premier administrateur. Ne modifie jamais un compte existant. */
async function main() {
  const email = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || password.length < 12) throw new Error('Renseigner ADMIN_EMAIL et ADMIN_PASSWORD (12 caractères au moins) dans apps/api/.env');
  const prisma = new PrismaClient();
  try {
    if (await prisma.user.findUnique({ where: { email } })) {
      console.log('Cet administrateur existe déjà : rien à faire.');
      return;
    }
    await prisma.user.create({
      data: { email, passwordHash: await bcrypt.hash(password, 12), firstName: process.env.ADMIN_FIRSTNAME || 'Admin', role: 'ADMIN' },
    });
    console.log('Administrateur créé.');
  } finally {
    await prisma.$disconnect();
  }
}
main().catch((e) => { console.error((e as Error).message); process.exit(1); });
