'use client';

import { ExternalLink, Mail, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { CompanyForm, type CompanyFields, type ProspectLists } from '@/components/admin/company-form';
import { ProspectEmail } from '@/components/admin/prospect-email';
import { Dialog, field, PageTitle, Panel, Pill, small, State, useAction } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui/button';
import { beninDay, beninIso, COMPANY_STATUSES, COUNTRIES, dayTime, EMAIL_CHECKS, EMAIL_KINDS, STATUSES, type CompanyStatus, type Country, type EmailCheck, type LegalBasis, type Status } from '@/lib/admin';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { useApi } from '@/lib/use-api';

interface Company {
  id: string; name: string; country: Country; city: string | null; website: string | null; activity: string | null;
  email: string | null; emailKind: 'GENERIC' | 'NAMED' | null; emailCheck: EmailCheck; emailCheckedAt: string | null;
  contactName: string | null; contactRole: string | null; source: string; sourceUrl: string | null;
  legalBasis: string | null; legalNote: string | null; status: CompanyStatus; locale: 'fr' | 'en'; category: string | null; service: string | null;
  siren: string | null; naf: string | null; toComplete: boolean; emailSource: string | null; enrichTries: number; nextEnrichAt: string | null; notes: string | null; createdBy: string; createdAt: string;
  unsubscribed: boolean; blockers: string[];
  lead: { id: string; name: string; status: Status } | null;
  events: { id: string; kind: string; body: string; authorName: string; createdAt: string }[];
  tasks: { id: string; title: string; dueAt: string; doneAt: string | null }[];
}

const moved = (body: string) => body.split('>').map((s) => COMPANY_STATUSES[s as CompanyStatus] ?? s).join(' → ');
const toForm = (c: Company): CompanyFields => ({
  name: c.name, country: c.country, city: c.city ?? '', website: c.website ?? '', activity: c.activity ?? '', email: c.email ?? '', emailKind: c.emailKind ?? '',
  contactName: c.contactName ?? '', contactRole: c.contactRole ?? '', sourceUrl: c.sourceUrl ?? '', legalBasis: c.legalBasis ?? '', legalNote: c.legalNote ?? '', notes: c.notes ?? '',
  locale: c.locale, category: c.category ?? '', service: c.service ?? '',
});

export default function CompanyPage() {
  const { id } = useParams<{ id: string }>();
  const { call, user } = useAuth();
  const router = useRouter();
  const { busy, run } = useAction();
  const { data: c, error, loading, reload } = useApi<Company>(`/admin/companies/${id}`);
  const rules = useApi<{ bases: LegalBasis[] } & ProspectLists>('/admin/prospecting/rules');
  const [form, setForm] = useState<CompanyFields | null>(null);
  const [note, setNote] = useState('');
  const [task, setTask] = useState({ title: '', date: beninDay(Date.now() + 3 * 86_400_000), time: '09:00' });
  const [lead, setLead] = useState(false);
  const [erasing, setErasing] = useState(false);
  const back = { href: '/admin/prospection', label: 'Entreprises' };
  if (!c || !rules.data) return <><PageTitle title="Entreprise" back={back} /><Panel><State error={error || rules.error} loading={loading || rules.loading} retry={() => { void reload(); void rules.reload(); }} /></Panel></>;

  const patch = (body: object, done: string) => run(async () => { await call(`/admin/companies/${id}`, { method: 'PATCH', body }); await reload(); }, done);
  const basis = rules.data.bases.find((b) => b.key === c.legalBasis);

  return (
    <>
      <PageTitle title={c.name} text={[c.activity, c.city, COUNTRIES[c.country]].filter(Boolean).join(', ')} back={back}>
        <label className="flex items-center gap-2.5 text-[15px] font-medium">Étape
          <select value={c.status} disabled={busy} onChange={(e) => void patch({ status: e.target.value }, 'Étape modifiée')} className={cn(field, 'w-auto font-semibold')}>{Object.entries(COMPANY_STATUSES).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
        </label>
      </PageTitle>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <ProspectEmail key={`${c.status}-${c.blockers.length}`} company={c} blockers={c.blockers} onChange={reload} />

          <Panel title="Ajouter une note">
            <form className="p-5" onSubmit={(e) => { e.preventDefault(); void run(async () => { await call(`/admin/companies/${id}/notes`, { body: { body: note } }); setNote(''); await reload(); }, 'Note ajoutée'); }}>
              <textarea required rows={3} maxLength={5000} value={note} onChange={(e) => setNote(e.target.value)} aria-label="Note" placeholder="Réponse reçue, appel, information utile. Visible par l’équipe seulement." className={cn(field, 'py-2.5')} />
              <button type="submit" disabled={busy || !note.trim()} className={buttonClass('dark', cn(small, 'mt-3'))}>Ajouter la note</button>
            </form>
          </Panel>

          <Panel title="Historique">
            <ol className="divide-y divide-line">
              {c.events.map((e) => (
                <li key={e.id} className="px-5 py-4">
                  <p className="break-words text-[15.5px] font-medium">{e.kind === 'NOTE' ? `Note de ${e.authorName}` : e.kind === 'STATUS' ? `${moved(e.body)}, par ${e.authorName}` : e.kind === 'CHECK' ? `Vérification de l’adresse, par ${e.authorName}` : e.body}</p>
                  <p className="text-[14px] text-steel">{dayTime(e.createdAt)}</p>
                  {(e.kind === 'NOTE' || e.kind === 'CHECK') && <p className="mt-2 whitespace-pre-line break-words text-[15.5px] leading-relaxed">{e.body}</p>}
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Contact" aside={<button type="button" onClick={() => setForm(toForm(c))} className="min-h-11 text-[14.5px] font-semibold text-ember">Modifier</button>}>
            <div className="space-y-3 px-5 py-4 text-[15px]">
              {c.email ? (
                <>
                  <p className="flex items-start gap-2.5 break-all font-medium"><Mail size={17} className="mt-0.5 shrink-0 text-steel" />{c.email}</p>
                  <p className="flex flex-wrap items-center gap-2"><Pill status={c.emailCheck} label={EMAIL_CHECKS[c.emailCheck]} />{c.emailKind && <span className="text-steel">{EMAIL_KINDS[c.emailKind]}</span>}{c.emailSource && <span className="text-steel">· trouvée par {({ site: 'le site de l’entreprise', hunter: 'Hunter', snov: 'Snov.io', apollo: 'Apollo' } as Record<string, string>)[c.emailSource] ?? c.emailSource}</span>}</p>
                  {c.unsubscribed && <p className="font-semibold text-ember">Désinscrite : ne plus solliciter cette adresse.</p>}
                  <button type="button" disabled={busy} onClick={() => void run(async () => { const r = await call<{ detail: string }>(`/admin/companies/${id}/check`, { body: {} }); await reload(); return r; }, 'Vérification terminée')} className={buttonClass('outline', cn(small, 'w-full'))}>{c.emailCheckedAt ? 'Vérifier à nouveau' : 'Vérifier l’adresse'}</button>
                  {c.emailCheckedAt && <p className="text-[13.5px] text-steel">Dernière vérification : {dayTime(c.emailCheckedAt)}. Elle contrôle l’écriture de l’adresse et le serveur de messagerie du domaine, pas l’existence de la boîte.</p>}
                </>
              ) : (
                <>
                  <p className="text-steel">Aucune adresse email.{c.toComplete && c.nextEnrichAt && ` Recherche automatique : ${c.enrichTries} essai${c.enrichTries > 1 ? 's' : ''}, prochain le ${dayTime(c.nextEnrichAt)}.`}</p>
                  <button type="button" disabled={busy} onClick={() => void run(async () => { const r = await call<{ found: boolean; log: string[] }>(`/admin/prospect-finder/companies/${id}/enrich`, { body: {} }); await reload(); if (!r.found) throw new Error(r.log[0] ?? 'Aucune adresse trouvée pour l’instant'); }, 'Adresse trouvée : vérifiez-la et confirmez la base légale')} className={buttonClass('outline', cn(small, 'w-full'))}>Chercher l’adresse</button>
                </>
              )}
            </div>
            <dl className="space-y-2.5 border-t border-line px-5 py-4 text-[15px]">
              {c.contactName && <div className="flex justify-between gap-4"><dt className="text-steel">Responsable</dt><dd className="text-right">{c.contactName}{c.contactRole && <span className="block text-steel">{c.contactRole}</span>}</dd></div>}
              {c.website && <div className="flex justify-between gap-4"><dt className="text-steel">Site</dt><dd className="min-w-0 text-right"><a href={/^https?:\/\//.test(c.website) ? c.website : `https://${c.website}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 break-all font-medium text-ember">{c.website.replace(/^https?:\/\//, '')} <ExternalLink size={13} /></a></dd></div>}
              <div className="flex justify-between gap-4"><dt className="text-steel">Emails</dt><dd className="text-right">{c.locale === 'en' ? 'En anglais' : 'En français'}{(c.category || c.service) && <span className="block text-steel">{[rules.data.categories.find((x) => x.key === c.category)?.label ?? c.category, rules.data.services.find((x) => x.key === c.service)?.label ?? c.service].filter(Boolean).join(' · ')}</span>}</dd></div>
              {c.siren && <div className="flex justify-between gap-4"><dt className="text-steel">Registre</dt><dd className="text-right"><a href={`https://annuaire-entreprises.data.gouv.fr/entreprise/${c.siren}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-ember">SIREN {c.siren} <ExternalLink size={13} /></a>{c.naf && <span className="block text-steel">NAF {c.naf}</span>}</dd></div>}
              <div className="flex justify-between gap-4"><dt className="text-steel">Origine</dt><dd className="text-right">{c.source}<span className="block text-steel">{c.createdBy}, {dayTime(c.createdAt)}</span></dd></div>
            </dl>
            <dl className="space-y-2 border-t border-line px-5 py-4 text-[15px]">
              <dt className="text-steel">Base légale</dt>
              <dd className="font-medium">{basis?.label ?? 'À choisir'}</dd>
              {c.legalNote && <dd className="text-steel">{c.legalNote}</dd>}
              {c.sourceUrl && <dd><a href={c.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 break-all text-ember">Page où l’adresse a été trouvée <ExternalLink size={13} /></a></dd>}
            </dl>
            {c.notes && <p className="whitespace-pre-line border-t border-line px-5 py-4 text-[15px]">{c.notes}</p>}
          </Panel>

          <Panel title="Fiche prospect">
            <div className="px-5 py-4 text-[15px]">
              {c.lead
                ? <p>Devis, rendez-vous et paiements se gèrent sur la fiche <Link href={`/admin/prospects/${c.lead.id}`} className="font-semibold text-ember underline underline-offset-4">{c.lead.name}</Link> ({STATUSES[c.lead.status]}).</p>
                : <><p className="text-steel">Quand l’entreprise répond, créez sa fiche prospect : devis, rendez-vous et paiements s’y appliquent.</p><button type="button" disabled={busy || !c.email} onClick={() => setLead(true)} className={buttonClass('dark', cn(small, 'mt-3 w-full'))}>Créer la fiche prospect</button></>}
            </div>
          </Panel>

          <Panel title="Rappels">
            {!!c.tasks.length && <ul className="divide-y divide-line border-b border-line">{c.tasks.map((t) => (
              <li key={t.id} className="flex items-start gap-3 px-5 py-3">
                <input type="checkbox" id={t.id} checked={!!t.doneAt} disabled={busy} onChange={() => void run(async () => { await call(`/admin/company-tasks/${t.id}`, { method: 'PATCH', body: { done: !t.doneAt } }); await reload(); })} className="mt-1 h-5 w-5 shrink-0 accent-night" />
                <label htmlFor={t.id} className="min-w-0 flex-1 text-[15px]"><span className={cn('break-words font-medium', t.doneAt && 'text-steel line-through')}>{t.title}</span><span className={cn('block text-[14px]', !t.doneAt && new Date(t.dueAt) < new Date() ? 'font-semibold text-ember' : 'text-steel')}>{dayTime(t.dueAt)}</span></label>
                <button type="button" aria-label={`Supprimer le rappel ${t.title}`} disabled={busy} onClick={() => void run(async () => { await call(`/admin/company-tasks/${t.id}`, { method: 'DELETE' }); await reload(); }, 'Rappel supprimé')} className="-mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-lg text-steel hover:bg-fog hover:text-night"><Trash2 size={16} /></button>
              </li>))}</ul>}
            <form className="space-y-3 p-5" onSubmit={(e) => { e.preventDefault(); void run(async () => { await call(`/admin/companies/${id}/tasks`, { body: { title: task.title, dueAt: beninIso(task.date, task.time) } }); setTask({ ...task, title: '' }); await reload(); }, 'Rappel ajouté'); }}>
              <input required minLength={2} maxLength={200} value={task.title} onChange={(e) => setTask({ ...task, title: e.target.value })} aria-label="À faire" placeholder="À faire, par exemple : relancer" className={field} />
              <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-3"><input type="date" required value={task.date} onChange={(e) => setTask({ ...task, date: e.target.value })} aria-label="Date du rappel" className={field} /><input type="time" required value={task.time} onChange={(e) => setTask({ ...task, time: e.target.value })} aria-label="Heure du rappel" className={field} /></div>
              <button type="submit" disabled={busy} className={buttonClass('dark', cn(small, 'w-full'))}>Ajouter le rappel</button>
            </form>
          </Panel>

          {user?.role === 'ADMIN' && <button type="button" onClick={() => setErasing(true)} className="min-h-11 px-1 text-[14.5px] font-semibold text-ember">Effacer cette entreprise</button>}
        </div>
      </div>

      <Dialog wide locked open={!!form} onClose={() => setForm(null)} title="Modifier l’entreprise">
        {form && <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); void patch(form, 'Entreprise modifiée').then((ok) => { if (ok) setForm(null); }); }}>
          <CompanyForm value={form} set={setForm} bases={rules.data.bases} lists={rules.data} />
          <p className="text-[14.5px] text-steel">Une nouvelle adresse email devra être vérifiée à nouveau.</p>
          <button type="submit" disabled={busy} className={buttonClass('dark')}>Enregistrer</button>
        </form>}
      </Dialog>

      <Dialog open={lead} onClose={() => setLead(false)} title="Créer la fiche prospect">
        <p className="text-[15px]">La fiche reprend le nom, l’adresse et l’entreprise. Dans quelle langue lui écrire ensuite (devis, emails) ?</p>
        <div className="mt-5 flex flex-wrap gap-3">
          {(['fr', 'en'] as const).map((l) => <button key={l} type="button" disabled={busy} onClick={() => void run(async () => { const r = await call<{ id: string }>(`/admin/companies/${id}/lead`, { body: { locale: l } }); router.push(`/admin/prospects/${r.id}`); }, 'Fiche prospect créée')} className={buttonClass(l === 'fr' ? 'dark' : 'outline')}>{l === 'fr' ? 'Français' : 'Anglais'}</button>)}
        </div>
      </Dialog>

      <Dialog open={erasing} onClose={() => setErasing(false)} title="Effacer cette entreprise ?">
        <p className="text-[15px]">La fiche, son historique et ses rappels sont supprimés définitivement. Si l’adresse est désinscrite, elle reste dans la liste des désinscrits.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" disabled={busy} onClick={() => void run(async () => { await call(`/admin/companies/${id}`, { method: 'DELETE' }); router.push('/admin/prospection'); }, 'Entreprise effacée')} className={buttonClass('dark')}>Effacer</button>
          <button type="button" onClick={() => setErasing(false)} className={buttonClass('outline')}>Annuler</button>
        </div>
      </Dialog>
    </>
  );
}
