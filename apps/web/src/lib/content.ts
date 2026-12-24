import { notFound } from 'next/navigation';
import type { Lang } from '@/i18n/config';
import { API_URL } from './api';

export interface Brief { id: string; slug: string; title: string; excerpt: string; icon?: string; coverUrl: string | null; client?: string; tags?: string; duration?: string; price?: number | null; url?: string | null; publishedAt?: string | null }
export interface Full extends Brief { body: string; action?: 'diagnostic' | 'booking' | 'whatsapp' | 'contact' }
export interface Program extends Brief {
  included: string; commitments: string; months: number | null; startsOn: string | null; endsOn: string | null; places: number | null; placesLeft: number | null;
  status: 'soon' | 'open' | 'full' | 'closed'; image2Url: string | null; image3Url: string | null; body?: string;
}
export interface Question { id: string; question: string; answer: string }
export interface Quote { id: string; author: string; role: string | null; quote: string; photoUrl: string | null }
export interface Figure { id: string; value: string; label: string }
export interface Member { id: string; name: string; role: string; bio: string | null; photoUrl: string | null }
export interface DiagnosticQuestion { id: string; question: string; options: string[] }
export interface DiagnosticResult { score: number; title: string; text: string; axes: { key: string; label: string; score: number }[]; priorities: { id: string; title: string; text: string; slug: string }[] }
export type Kind = 'solutions' | 'sectors' | 'cases' | 'articles' | 'trainings' | 'programs';

const get = (lang: Lang, path: string) => fetch(`${API_URL}/content/${lang}/${path}`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(8000) });

/** null = API injoignable, à distinguer d'une liste vide. */
export async function getList<T = Brief>(lang: Lang, kind: Kind | 'faq' | 'figures' | 'testimonials' | 'team'): Promise<T[] | null> {
  try {
    const res = await get(lang, kind);
    return res.ok ? ((await res.json()) as T[]) : null;
  } catch {
    return null;
  }
}

export async function getQuestions(lang: Lang): Promise<DiagnosticQuestion[] | null> {
  try {
    const res = await fetch(`${API_URL}/diagnostic/${lang}`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(8000) });
    return res.ok ? ((await res.json()) as DiagnosticQuestion[]) : null;
  } catch {
    return null;
  }
}

/** Contenu absent → page 404. API en panne → erreur, pour ne jamais mettre une fausse 404 en cache. */
export async function getItem<T = Full>(lang: Lang, kind: Kind | 'landings', slug: string): Promise<T> {
  const res = await get(lang, `${kind}/${encodeURIComponent(slug)}`);
  if (res.status === 404) notFound();
  if (!res.ok) throw new Error(`Contenu indisponible (${res.status})`);
  return (await res.json()) as T;
}
