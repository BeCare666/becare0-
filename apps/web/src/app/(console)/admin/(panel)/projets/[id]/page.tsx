'use client';

import { ArrowDown, ArrowUp, ExternalLink, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Dialog, field, PageTitle, Panel, Pill, small, State, useAction, useToast } from '@/components/admin/ui';
import { Composer, Thread, type ThreadText } from '@/components/project/thread';
import { buttonClass } from '@/components/ui/button';
import { day, dayTime, STEP_STATUSES } from '@/lib/admin';
import { useAuth } from '@/lib/auth';
import { saveFile, useLive, type Entry, type Step, type StepStatus } from '@/lib/project';
import { useApi } from '@/lib/use-api';

interface AdminStep extends Step { approvedBy: string | null; approvedIp: string | null }
interface Project {
  id: string; title: string; version: number; openedAt: string | null; closedAt: string | null; createdAt: string; steps: AdminStep[]; entries: Entry[];
  lead: { id: string; name: string; company: string | null; email: string; locale: string }; quote: { id: string; number: string };
}
const TEXT: ThreadText = {
  label: 'Écrire au client', hint: 'JPG, PNG, WebP, PDF, Word, Excel ou PowerPoint. 5 fichiers au plus, 10 Mo chacun.', attach: 'Joindre un fichier', files: 'Fichiers à envoyer', remove: 'Retirer', send: 'Envoyer', sending: 'Envoi en cours…',
  empty: 'Aucun échange pour le moment.', download: 'Télécharger', tooBig: '« {name} » dépasse 10 Mo.', tooMany: 'Vous pouvez joindre 5 fichiers au plus par message.', status: STEP_STATUSES,
};

type Draft = { key: string; id?: string; title: string; text: string; dueAt: string; locked: boolean };
const toDraft = (s: AdminStep): Draft => ({ key: s.id, id: s.id, title: s.title, text: s.text ?? '', dueAt: s.dueAt?.slice(0, 10) ?? '', locked: !!s.approvedAt });
let seq = 0;
const blank = (): Draft => ({ key: `n${++seq}`, title: '', text: '', dueAt: '', locked: false });

/** Titre et étapes du projet, écrits par l'équipe. */
function Plan({ project, busy, save, cancel }: { project: Project; busy: boolean; save: (body: object) => void; cancel?: () => void }) {
  const [title, setTitle] = useState(project.title);
  const [steps, setSteps] = useState<Draft[]>(project.steps.length ? project.steps.map(toDraft) : [blank()]);
  const set = (key: string, patch: Partial<Draft>) => setSteps((l) => l.map((s) => (s.key === key ? { ...s, ...patch } : s)));
  const move = (i: number, by: number) => setSteps((l) => { const n = [...l]; [n[i], n[i + by]] = [n[i + by], n[i]]; return n; });
  const icon = 'grid h-11 w-11 place-items-center rounded-lg border border-line hover:border-night disabled:opacity-40 disabled:hover:border-line';
  return (
    <form className="max-w-4xl space-y-6" onSubmit={(e) => { e.preventDefault(); save({ title, steps: steps.map((s) => ({ id: s.id, title: s.title, text: s.text, dueAt: s.dueAt || null })) }); }}>
      <Panel><label className="block p-5 text-[15px] font-semibold">Titre du projet<input value={title} onChange={(e) => setTitle(e.target.value)} required minLength={2} maxLength={200} className={`${field} mt-1.5 font-normal`} /></label></Panel>
      <Panel title="Étapes">
        <ol className="divide-y divide-line">
          {steps.map((s, i) => (
            <li key={s.key} className="space-y-3 p-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-[16px] font-bold">Étape {i + 1}</h3>
                <span className="flex gap-2">
                  <button type="button" aria-label={`Monter l’étape ${i + 1}`} disabled={i === 0} onClick={() => move(i, -1)} className={icon}><ArrowUp size={17} /></button>
                  <button type="button" aria-label={`Descendre l’étape ${i + 1}`} disabled={i === steps.length - 1} onClick={() => move(i, 1)} className={icon}><ArrowDown size={17} /></button>
                  <button type="button" aria-label={`Retirer l’étape ${i + 1}`} disabled={s.locked} onClick={() => setSteps(steps.filter((x) => x.key !== s.key))} className={icon}><Trash2 size={17} /></button>
                </span>
              </div>
              {s.locked && <p className="text-[14.5px] text-steel">Validée par le client : le titre et le texte ne changent plus.</p>}
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
                <label className="text-[14.5px] font-medium">Titre<input value={s.title} readOnly={s.locked} onChange={(e) => set(s.key, { title: e.target.value })} required minLength={2} maxLength={160} className={`${field} mt-1 font-normal read-only:bg-mist`} /></label>
                <label className="text-[14.5px] font-medium">Date prévue (facultatif)<input type="date" value={s.dueAt} onChange={(e) => set(s.key, { dueAt: e.target.value })} className={`${field} mt-1 font-normal`} /></label>
              </div>
              <label className="block text-[14.5px] font-medium">Ce que le client doit savoir (facultatif)<textarea value={s.text} readOnly={s.locked} onChange={(e) => set(s.key, { text: e.target.value })} maxLength={3000} rows={3} className={`${field} mt-1 py-2 font-normal leading-relaxed read-only:bg-mist`} /></label>
            </li>
          ))}
        </ol>
        <div className="border-t border-line p-5"><button type="button" disabled={steps.length >= 40} onClick={() => setSteps([...steps, blank()])} className={buttonClass('outline', small)}><Plus size={16} /> Ajouter une étape</button></div>
      </Panel>
      <div className="flex flex-wrap gap-3">
        <button disabled={busy || !steps.length} className={buttonClass('primary')}>Enregistrer</button>
        {cancel && <button type="button" onClick={cancel} className={buttonClass('outline')}>Annuler les modifications</button>}
      </div>
    </form>
  );
}

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const { call, user } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const { busy, run } = useAction();
  const { data: p, error, loading, reload } = useApi<Project>(`/admin/projects/${id}`);
  const [editing, setEditing] = useState(false);
  const [change, setChange] = useState<{ step: AdminStep; to: StepStatus } | null>(null);
  const [ask, setAsk] = useState<'open' | 'remove' | null>(null);
  useLive(p?.version, () => call(`/admin/projects/${id}/version`), reload);

  const back = { href: '/admin/projets', label: 'Projets' };
  if (!p) return <><PageTitle title="Projet" back={back} /><Panel><State error={error} loading={loading} retry={reload} /></Panel></>;

  const save = (body: object) => void run(async () => { await call(`/admin/projects/${id}`, { method: 'PUT', body }); await reload(); setEditing(false); }, 'Projet enregistré');
  if (editing || !p.steps.length) return <><PageTitle title={p.title} text={p.openedAt ? 'Le client voit les étapes dès l’enregistrement. Aucun email ne part pour une correction de texte ou de date.' : 'Écrivez les étapes de ce projet. Le client ne voit rien tant que vous n’avez pas ouvert son espace.'} back={back} /><Plan project={p} busy={busy} save={save} cancel={p.steps.length ? () => setEditing(false) : undefined} /></>;

  const setStep = (step: AdminStep, status: StepStatus) => run(async () => { await call(`/admin/projects/${id}/steps/${step.id}`, { method: 'PATCH', body: { status } }); await reload(); }, 'Étape mise à jour');
  const open = () => run(async () => {
    const r = await call<{ emailed: boolean }>(`/admin/projects/${id}/open`, { body: {} });
    await reload();
    setAsk(null);
    toast(r.emailed ? `Email envoyé à ${p.lead.email}.` : 'L’espace est ouvert, mais l’email n’est pas parti. Prévenez le client vous-même.', !r.emailed);
  });
  const send = async (form: FormData) => {
    try { await call(`/admin/projects/${id}/messages`, { body: form }); } catch (e) { return (e as Error).message; }
    await reload();
    return null;
  };

  return (
    <>
      <PageTitle title={p.title} text={`${p.lead.name}${p.lead.company ? `, ${p.lead.company}` : ''} · créé le ${day(p.createdAt)}`} back={back}>
        {p.closedAt ? <Pill status="DONE" label="Terminé" /> : p.openedAt ? <Pill status="ACCEPTED" label="Suivi par le client" /> : <Pill status="DRAFT" label="En préparation" />}
        <button type="button" onClick={() => setEditing(true)} className={buttonClass('outline', small)}>Modifier les étapes</button>
        {!p.openedAt && <button type="button" onClick={() => setAsk('open')} className={buttonClass('primary', small)}>Ouvrir l’espace au client</button>}
        {p.openedAt && <button type="button" disabled={busy} onClick={() => void run(async () => { await call(`/admin/projects/${id}/closed`, { method: 'PATCH', body: { closed: !p.closedAt } }); await reload(); }, p.closedAt ? 'Projet repris' : 'Projet terminé')} className={buttonClass('outline', small)}>{p.closedAt ? 'Reprendre le projet' : 'Marquer comme terminé'}</button>}
      </PageTitle>

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <div className="space-y-6">
          <Panel title="Étapes">
            <ol className="divide-y divide-line">
              {p.steps.map((s, i) => (
                <li key={s.id} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 px-5 py-4">
                  <div className="min-w-0 flex-1 basis-56">
                    <p className="text-[16px] font-semibold"><span className="tabular-nums">{i + 1}.</span> {s.title}</p>
                    {s.dueAt && <p className="text-[14px] text-steel">Prévu pour le {day(s.dueAt)}</p>}
                    {s.text && <p className="mt-1 whitespace-pre-line break-words text-[15px] leading-relaxed">{s.text}</p>}
                    {s.approvedAt && <p className="mt-1 text-[14px] text-steel">Validée par {s.approvedBy}, {dayTime(s.approvedAt)}{s.approvedIp && `, depuis ${s.approvedIp}`}</p>}
                  </div>
                  {s.approvedAt ? <Pill status="DONE" label="Validée par le client" /> : (
                    <select aria-label={`État de l’étape ${s.title}`} value={s.status} disabled={busy} className={`${field} !w-auto`}
                      onChange={(e) => { const to = e.target.value as StepStatus; if (p.openedAt) setChange({ step: s, to }); else void setStep(s, to); }}>
                      {(Object.entries(STEP_STATUSES) as [StepStatus, string][]).map(([v, label]) => <option key={v} value={v}>{label}</option>)}
                    </select>
                  )}
                </li>
              ))}
            </ol>
          </Panel>
          <Panel title="Dossier">
            <dl className="space-y-2.5 px-5 py-4 text-[15px]">
              <div className="flex justify-between gap-4"><dt className="text-steel">Client</dt><dd><Link href={`/admin/prospects/${p.lead.id}`} className="font-medium text-ember underline underline-offset-4">{p.lead.name}</Link></dd></div>
              <div className="flex justify-between gap-4"><dt className="text-steel">Email de connexion</dt><dd className="break-all text-right">{p.lead.email}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-steel">Devis</dt><dd><Link href={`/admin/devis/${p.quote.id}`} className="inline-flex items-center gap-1.5 font-medium tabular-nums text-ember underline underline-offset-4">{p.quote.number} <ExternalLink size={14} /></Link></dd></div>
              {p.openedAt && <div className="flex justify-between gap-4"><dt className="text-steel">Espace ouvert</dt><dd>{dayTime(p.openedAt)}</dd></div>}
            </dl>
            {p.openedAt && <div className="border-t border-line p-5"><button type="button" disabled={busy} onClick={() => void open()} className={buttonClass('outline', small)}>Renvoyer l’email d’ouverture</button></div>}
          </Panel>
          {user?.role === 'ADMIN' && <button type="button" onClick={() => setAsk('remove')} className="min-h-11 px-1 text-[14.5px] font-medium text-steel hover:text-ember">Supprimer ce projet</button>}
        </div>

        <Panel title="Échanges">
          <div className="space-y-7 p-5">
            {p.openedAt ? <Composer t={TEXT} lang="fr" send={send} /> : <p className="text-[15px] leading-relaxed text-steel">Les échanges commencent quand l’espace est ouvert au client.</p>}
            {p.openedAt && <Thread entries={p.entries} t={TEXT} lang="fr" mine="team" when={dayTime} download={async (f) => { await run(async () => saveFile(await call<Blob>(`/admin/projects/${id}/files/${f.id}`, { blob: true }), f.name)); }} />}
          </div>
        </Panel>
      </div>

      <Dialog open={!!change} onClose={() => setChange(null)} title="Annoncer ce changement au client ?">
        {change && <>
          <p className="text-[15.5px] leading-relaxed">« {change.step.title} » passe à « {STEP_STATUSES[change.to]} ». {p.lead.name} reçoit un email tout de suite.</p>
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button type="button" onClick={() => setChange(null)} className={buttonClass('outline', small)}>Ne rien changer</button>
            <button type="button" disabled={busy} onClick={async () => { if (await setStep(change.step, change.to)) setChange(null); }} className={buttonClass('primary', small)}>Changer et annoncer</button>
          </div>
        </>}
      </Dialog>
      <Dialog open={ask === 'open'} onClose={() => setAsk(null)} title="Ouvrir l’espace au client ?">
        <p className="text-[15.5px] leading-relaxed">{p.lead.name} reçoit un email à l’adresse {p.lead.email} et peut suivre les étapes, vous écrire et envoyer des fichiers.</p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" onClick={() => setAsk(null)} className={buttonClass('outline', small)}>Pas encore</button>
          <button type="button" disabled={busy} onClick={() => void open()} className={buttonClass('primary', small)}>Ouvrir et prévenir</button>
        </div>
      </Dialog>
      <Dialog open={ask === 'remove'} onClose={() => setAsk(null)} title="Supprimer ce projet ?">
        <p className="text-[15.5px] leading-relaxed">Les étapes, les messages, les validations et les fichiers sont effacés pour de bon, aussi pour le client. Le devis et les paiements restent.</p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" onClick={() => setAsk(null)} className={buttonClass('outline', small)}>Garder</button>
          <button type="button" disabled={busy} onClick={() => void run(async () => { await call(`/admin/projects/${id}`, { method: 'DELETE' }); router.push('/admin/projets'); }, 'Projet supprimé')} className={buttonClass('primary', small)}>Supprimer</button>
        </div>
      </Dialog>
    </>
  );
}
