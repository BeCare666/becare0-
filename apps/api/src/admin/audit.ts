import { applyDecorators, CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor, SetMetadata, UseInterceptors } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Prisma } from '@prisma/client';
import type { Request } from 'express';
import { concatMap, Observable } from 'rxjs';
import type { JwtUser } from '../common/auth';
import { PrismaService } from '../common/prisma.service';

const KEY = 'audit';
const ACTIONS: Record<string, string> = { POST: 'CREATE', PUT: 'UPDATE', PATCH: 'UPDATE', DELETE: 'DELETE' };
const SECRET = /password|hash|token|secret/i;

/** Retire les secrets et coupe les textes très longs. */
function clean(v: unknown, depth = 0): unknown {
  if (v === null || v === undefined || depth > 4) return null;
  if (typeof v === 'string') return v.length > 4000 ? `${v.slice(0, 4000)}…` : v;
  if (v instanceof Date) return v.toISOString();
  if (Array.isArray(v)) return v.slice(0, 100).map((x) => clean(x, depth + 1));
  if (typeof v === 'object') return Object.fromEntries(Object.entries(v).filter(([k]) => !SECRET.test(k)).map(([k, x]) => [k, clean(x, depth + 1)]));
  return v;
}
const json = (v: unknown) => (v === null || v === undefined ? Prisma.DbNull : (clean(v) as Prisma.InputJsonValue));

/** Inscrit chaque écriture de l'admin au journal. Un échec du journal ne bloque jamais l'action. */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private log = new Logger('Audit');
  constructor(private prisma: PrismaService, private reflector: Reflector) {}

  async intercept(ctx: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
    const req = ctx.switchToHttp().getRequest<Request & { user: JwtUser }>();
    const rule = this.reflector.getAllAndOverride<{ entity: string; model?: string }>(KEY, [ctx.getHandler(), ctx.getClass()]);
    const action = ACTIONS[req.method];
    if (!action || !rule) return next.handle();
    const id = req.params.id as string | undefined;
    const table = rule.model ? (this.prisma as unknown as Record<string, { findUnique(a: object): Promise<unknown> }>)[rule.model] : null;
    // Suppression : on garde qui et quand, pas les données effacées (droit à l'effacement).
    const before = table && id && action === 'UPDATE' ? await table.findUnique({ where: { id } }).catch(() => null) : null;
    // Écrit avant la réponse : un effacement demandé juste après ne peut pas être suivi d'une ligne contenant les données effacées.
    return next.handle().pipe(concatMap(async (result) => {
      await this.write(req, action, rule.entity, id ?? (result as { id?: string } | null)?.id, before, action === 'DELETE' ? null : req.body);
      return result;
    }));
  }

  private async write(req: Request & { user: JwtUser }, action: string, entity: string, entityId: string | undefined, before: unknown, after: unknown) {
    try {
      await writeAudit(this.prisma, { userId: req.user.sub, ip: req.ip }, { action, entity, entityId, before, after });
    } catch (e) {
      this.log.error(`Journal : ${(e as Error).message}`);
    }
  }
}

/** Écriture directe au journal, quand l'état précédent ne se lit pas par un identifiant (paramètres). */
export async function writeAudit(prisma: PrismaService, by: { userId: string; ip?: string }, e: { action: string; entity: string; entityId?: string; before: unknown; after: unknown }) {
  const u = await prisma.user.findUnique({ where: { id: by.userId }, select: { firstName: true, lastName: true } });
  await prisma.auditLog.create({
    data: { actorId: by.userId, actorName: u ? `${u.firstName} ${u.lastName ?? ''}`.trim() : '?', action: e.action, entity: e.entity, entityId: e.entityId, before: json(e.before), after: json(e.after), ip: by.ip?.slice(0, 60) },
  });
}

/** `model` : table Prisma dont l'état précédent est conservé lors d'une modification (paramètre de route « id »). */
export const Audited = (entity: string, model?: string) => applyDecorators(SetMetadata(KEY, { entity, model }), UseInterceptors(AuditInterceptor));
