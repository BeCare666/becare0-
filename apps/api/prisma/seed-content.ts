import { PrismaClient } from '@prisma/client';
import { articleDrafts } from './content/article-drafts';
import { articles } from './content/articles';
import { landings, trainings } from './content/drafts';
import { faq, faqAdded } from './content/faq';
import { sectors } from './content/sectors';
import { programs } from './content/programs';
import { solutions } from './content/solutions';

/** Chiffres donnés par BeCare le 22/12/2026. Ils se modifient dans Admin › Réalisations et chiffres. */
const figures = [
  { value: '+120', labelFr: 'Clients', labelEn: 'Clients' },
  { value: '25', labelFr: 'Projets réalisés', labelEn: 'Projects completed' },
  { value: '4', labelFr: 'Distinctions', labelEn: 'Awards' },
];

/** Espaces insécables du français devant ; : ? ! */
function typo<T extends object>(row: T): T {
  return Object.fromEntries(Object.entries(row).map(([k, v]) => [k, k.endsWith('Fr') && typeof v === 'string' ? v.replace(/ ([?!:;])/g, ' $1').trim() : typeof v === 'string' ? v.trim() : v])) as T;
}

/** Textes de départ. Ne crée que ce qui manque : une modification faite dans l'admin n'est jamais écrasée. */
async function main() {
  const prisma = new PrismaClient();
  try {
    for (const [i, s] of solutions.entries()) await prisma.solution.upsert({ where: { slug: s.slug }, update: {}, create: { ...typo(s), order: i, published: true } });
    for (const [i, s] of sectors.entries()) await prisma.sector.upsert({ where: { slug: s.slug }, update: {}, create: { ...typo(s), order: i, published: true } });
    // Champs ajoutés après la première installation : remplis seulement s'ils sont encore vides.
    for (const raw of solutions) { const { slug, shortFr, shortEn, tagsFr, tagsEn } = typo(raw); await prisma.solution.updateMany({ where: { slug, shortFr: '' }, data: { shortFr, shortEn, tagsFr, tagsEn } }); }
    for (const raw of sectors) { const { slug, shortFr, shortEn } = typo(raw); await prisma.sector.updateMany({ where: { slug, shortFr: '' }, data: { shortFr, shortEn } }); }
    for (const [i, t] of trainings.entries()) await prisma.training.upsert({ where: { slug: t.slug }, update: {}, create: { ...typo(t), order: i } });
    for (const [i, l] of landings.entries()) await prisma.landing.upsert({ where: { slug: l.slug }, update: {}, create: { ...typo(l), order: i } });
    for (const [i, p] of programs.entries()) await prisma.program.upsert({ where: { slug: p.slug }, update: {}, create: { ...typo(p), order: i } });
    for (const a of articles) await prisma.article.upsert({ where: { slug: a.slug }, update: {}, create: { ...typo(a), published: true, publishedAt: new Date() } });
    for (const a of articleDrafts) await prisma.article.upsert({ where: { slug: a.slug }, update: {}, create: typo(a) });
    if (!(await prisma.faqItem.count())) await prisma.faqItem.createMany({ data: faq.map((f, i) => ({ ...typo(f), order: i, published: true })) });
    // Questions ajoutées après la première installation.
    for (const [i, raw] of faqAdded.entries()) { const f = typo(raw); if (!(await prisma.faqItem.count({ where: { questionFr: f.questionFr } }))) await prisma.faqItem.create({ data: { ...f, order: faq.length + i, published: true } }); }
    if (!(await prisma.keyFigure.count())) await prisma.keyFigure.createMany({ data: figures.map((f, i) => ({ ...f, order: i, published: true })) });
    console.log(`Contenus prêts : ${solutions.length} solutions, ${sectors.length} secteurs, ${articles.length} articles, ${articleDrafts.length} brouillons, ${faq.length + faqAdded.length} questions.`);
  } finally {
    await prisma.$disconnect();
  }
}
main().catch((e) => { console.error((e as Error).message); process.exit(1); });
