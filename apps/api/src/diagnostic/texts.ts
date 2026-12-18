import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { Question, QUESTIONS } from './questions';

/** Textes d'une question modifiés dans Admin › Paramètres. Le barème (0 à 3 points, dans l'ordre des réponses) et l'axe restent fixes. */
export interface QuestionTexts { question?: string; options?: string[]; action?: string[] }
export const QUESTIONS_KEY = 'diagnostic.questions';

/** Questions du diagnostic : textes de l'admin, sinon ceux d'origine, champ par champ. */
@Injectable()
export class DiagnosticTexts {
  constructor(private prisma: PrismaService) {}

  async questions(): Promise<Question[]> {
    const saved = ((await this.prisma.setting.findUnique({ where: { key: QUESTIONS_KEY } }))?.value ?? {}) as unknown as Record<string, Record<'fr' | 'en', QuestionTexts>>;
    const text = (s: unknown, base: string) => (typeof s === 'string' && s.trim() ? s : base);
    return QUESTIONS.map((q) => {
      const merge = (l: 'fr' | 'en') => {
        const own = saved[q.id]?.[l] ?? {};
        return {
          question: text(own.question, q[l].question),
          options: q[l].options.map((o, i) => text(own.options?.[i], o)) as Question['fr']['options'],
          action: q[l].action.map((a, i) => text(own.action?.[i], a)) as Question['fr']['action'],
        };
      };
      return { ...q, fr: merge('fr'), en: merge('en') };
    });
  }
}
