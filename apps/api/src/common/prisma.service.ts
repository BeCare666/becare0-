import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

/**
 * Attention : `updateMany` lit puis écrit (relationMode « prisma »). Deux requêtes simultanées peuvent donc réussir toutes les deux.
 * Quand une seule doit gagner (jeton à usage unique, paiement, accord), écrire la condition avec `$executeRaw`, qui renvoie le nombre de lignes modifiées.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() { await this.$connect(); }
  async onModuleDestroy() { await this.$disconnect(); }
}
