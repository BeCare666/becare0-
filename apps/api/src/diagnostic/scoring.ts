import type { Locale } from '../common/locale';
import { AXES, Axis, LEVELS, Question, QUESTIONS } from './questions';

export type Answers = Record<string, number>;
/** Ce qui est enregistré : des clés et des nombres, jamais des textes, pour pouvoir l'afficher dans les deux langues. */
export interface Result { score: number; level: keyof typeof LEVELS; axes: Record<Axis, number>; priorities: string[] }

const MAX = 3;
const percent = (points: number[]) => Math.round((points.reduce((a, b) => a + b, 0) / (points.length * MAX)) * 100);

/** Ne garde que les questions connues. null si une réponse manque ou n'est pas 0, 1, 2 ou 3. */
export function readAnswers(raw: unknown): Answers | null {
  const given = (raw ?? {}) as Record<string, unknown>;
  const ok = QUESTIONS.every(({ id }) => Number.isInteger(given[id]) && (given[id] as number) >= 0 && (given[id] as number) <= MAX);
  return ok ? Object.fromEntries(QUESTIONS.map(({ id }) => [id, given[id] as number])) : null;
}

/**
 * Score : points obtenus sur points possibles, en pourcentage. Moins de 35 : début ; moins de 70 : en chemin ; sinon solide.
 * Priorités : les trois réponses les plus basses, hors réponses au maximum ; à égalité, l'ordre des questions.
 */
export function compute(answers: Answers): Result {
  const score = percent(QUESTIONS.map((q) => answers[q.id]));
  const axis = (a: Axis) => percent(QUESTIONS.filter((q) => q.axis === a).map((q) => answers[q.id]));
  return {
    score,
    level: score < 35 ? 'start' : score < 70 ? 'progress' : 'solid',
    axes: { digital: axis('digital'), auto: axis('auto'), training: axis('training') },
    priorities: QUESTIONS.filter((q) => answers[q.id] < MAX).sort((a, b) => answers[a.id] - answers[b.id]).slice(0, 3).map((q) => q.id),
  };
}

/** Le résultat en toutes lettres, dans une langue. */
export function describe(r: Result, l: Locale, questions: Question[] = QUESTIONS) {
  return {
    score: r.score,
    title: LEVELS[r.level][l][0],
    text: LEVELS[r.level][l][1],
    axes: (Object.keys(AXES) as Axis[]).map((key) => ({ key, label: AXES[key][l], score: r.axes[key] })),
    priorities: r.priorities.flatMap((id) => {
      const q = questions.find((x) => x.id === id);
      return q ? [{ id, title: q[l].action[0], text: q[l].action[1], slug: AXES[q.axis].slug }] : [];
    }),
  };
}
