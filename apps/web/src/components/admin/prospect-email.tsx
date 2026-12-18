'use client';

import { ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { field, Panel, small, State, useAction } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui/button';
import { dayTime, type CompanyStatus } from '@/lib/admin';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { useApi } from '@/lib/use-api';

interface Pending { id: string; to: string; subject: string; body: string; kind: Kind; preparedBy: string; createdAt: string; gmail: string }
type Kind = 'FIRST' | 'FOLLOW_UP';
interface Templates { kind: Kind; items: { id: string; name: string; category: string | null; service: string | null }[]; pending: Pending | null }
interface Sent { id: string; kind: Kind; subject: string; status: 'PREPARED' | 'SENT' | 'CANCELLED'; preparedBy: string; sentBy: string | null; sentAt: string | null; createdAt: string }

const CLOSED: CompanyStatus[] = ['REPLIED', 'MEETING', 'PROPOSAL', 'SIGNED', 'NOT_INTERESTED'];
const KIND = { FIRST: 'Premier contact', FOLLOW_UP: 'Relance' };

/**
 * Préparation de l'email : rien ne part de BeCare. Le texte s'ouvre dans Gmail, la personne relit et envoie,
 * puis confirme ici l'envoi (ou annule).
 */
export function ProspectEmail({ company, blockers, onChange }: { company: { id: string; status: CompanyStatus }; blockers: string[]; onChange: () => Promise<unknown> }) {
  const { call } = useAuth();
  const router = useRouter();
  const { busy, run } = useAction();
  const t = useApi<Templates>(`/admin/companies/${company.id}/templates`);
  const history = useApi<Sent[]>(`/admin/companies/${company.id}/emails`);
  const [choice, setChoice] = useState('');
  const [preview, setPreview] = useState<{ subject: string; body: string; problems: string[] } | null>(null);
  const reload = async () => { await Promise.all([t.reload(), history.reload(), onChange()]); };

  if (!t.data) return <Panel title="Email"><State error={t.error} loading={t.loading} retry={t.reload} /></Panel>;
  const { kind, items, pending } = t.data;
  const template = choice && items.some((i) => i.id === choice) ? choice : items[0]?.id ?? '';
  const next = () => run(async () => {
    const r = await call<{ id: string | null }>(`/admin/companies-next?kind=${kind}&after=${company.id}`);
    if (r.id) router.push(`/admin/prospection/${r.id}`);
    else throw new Error(kind === 'FIRST' ? 'Aucune autre entreprise en « Contact vérifié » sans email en attente' : 'Aucune autre entreprise en « Relance à effectuer » sans email en attente');
  });

  let content: React.ReactNode;
  if (pending) {
    content = (
      <div className="space-y-4 px-5 py-4 text-[15px]">
        <p className="text-steel">{KIND[pending.kind]} préparé par {pending.preparedBy}, {dayTime(pending.createdAt)}. Ouvrez-le dans Gmail, relisez-le, envoyez-le, puis confirmez ici.</p>
        <div className="rounded-xl border border-line">
          <p className="border-b border-line px-4 py-2.5"><span className="text-steel">À : </span>{pending.to}</p>
          <p className="border-b border-line px-4 py-2.5 font-semibold">{pending.subject}</p>
          <p className="max-h-80 overflow-auto whitespace-pre-line break-words px-4 py-3 leading-relaxed">{pending.body}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <a href={pending.gmail} target="_blank" rel="noopener noreferrer" className={buttonClass('primary', small)}>Ouvrir dans Gmail <ExternalLink size={15} /></a>
          <button type="button" disabled={busy} onClick={() => void run(async () => { await call(`/admin/company-emails/${pending.id}/sent`, { body: {} }); await reload(); }, 'Envoi enregistré')} className={buttonClass('dark', small)}>Marquer comme envoyé</button>
          <button type="button" disabled={busy} onClick={() => void run(async () => { await call(`/admin/company-emails/${pending.id}/cancel`, { body: {} }); await reload(); }, 'Email annulé')} className={buttonClass('outline', small)}>Annuler, pas envoyé</button>
        </div>
      </div>
    );
  } else if (blockers.length) {
    content = <><p className="px-5 pt-4 text-[15px] font-semibold">À régler avant de préparer un email :</p><ul className="list-disc space-y-1.5 py-3 pl-10 pr-5 text-[15px]">{blockers.map((b) => <li key={b}>{b}</li>)}</ul></>;
  } else if (CLOSED.includes(company.status)) {
    content = <p className="px-5 py-4 text-[15px]">L’entreprise a répondu ou ne souhaite plus être sollicitée : poursuivez l’échange à la main.</p>;
  } else if (kind === 'FIRST' && !['VERIFIED', 'PREPARED'].includes(company.status)) {
    content = <p className="px-5 py-4 text-[15px]">Contact prêt. Passez l’entreprise à « Contact vérifié » pour préparer le premier email.</p>;
  } else if (!items.length) {
    content = <p className="px-5 py-4 text-[15px]">Aucun modèle actif de type « {KIND[kind]} » ne convient à cette entreprise. <Link href="/admin/modeles-emails" className="font-semibold text-ember underline underline-offset-4">Écrire un modèle</Link></p>;
  } else {
    content = (
      <div className="space-y-4 px-5 py-4 text-[15px]">
        <label className="block font-medium">Modèle ({KIND[kind].toLowerCase()})
          <select value={template} onChange={(e) => { setChoice(e.target.value); setPreview(null); }} className={cn(field, 'mt-1.5')}>{items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select>
        </label>
        {preview && (
          <div className="rounded-xl border border-line">
            <p className="border-b border-line px-4 py-2.5 font-semibold">{preview.subject}</p>
            <p className="max-h-80 overflow-auto whitespace-pre-line break-words px-4 py-3 leading-relaxed">{preview.body}</p>
            {!!preview.problems.length && <ul role="alert" className="list-disc space-y-1 border-t border-line py-3 pl-9 pr-4 font-medium text-ember">{preview.problems.map((p) => <li key={p}>{p}</li>)}</ul>}
          </div>
        )}
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={busy} onClick={() => void run(async () => setPreview(await call(`/admin/email-templates/preview`, { body: { companyId: company.id, templateId: template } }))) } className={buttonClass('outline', small)}>Aperçu</button>
          <button type="button" disabled={busy} onClick={() => void run(async () => { await call(`/admin/companies/${company.id}/prepare`, { body: { templateId: template } }); setPreview(null); await reload(); }, 'Email préparé : ouvrez-le dans Gmail')} className={buttonClass('dark', small)}>Préparer l’email</button>
        </div>
        <p className="text-[14px] text-steel">L’identification de BeCare et le lien de désinscription sont ajoutés à la fin. Rien n’est envoyé automatiquement.</p>
      </div>
    );
  }

  return (
    <Panel title={pending ? 'Email à envoyer' : 'Email'} aside={!pending && <button type="button" disabled={busy} onClick={() => void next()} className="min-h-11 text-[14.5px] font-semibold text-ember">Entreprise suivante</button>}>
      {content}
      {!!history.data?.length && (
        <ul className="divide-y divide-line border-t border-line text-[14.5px]">
          {history.data.filter((e) => e.status !== 'PREPARED').map((e) => (
            <li key={e.id} className="px-5 py-3">
              <p className="break-words font-medium">{KIND[e.kind]} : {e.subject}</p>
              <p className="text-steel">{e.status === 'SENT' ? `Envoyé par ${e.sentBy}, ${dayTime(e.sentAt!)}` : `Annulé, préparé par ${e.preparedBy} le ${dayTime(e.createdAt)}`}</p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
