'use client';

import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { DataTable, Dialog, field, PageTitle, Panel, Pill, small, State, Tabs, useAction } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui/button';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { useApi } from '@/lib/use-api';

type Kind = 'FIRST' | 'FOLLOW_UP';
interface Item { key: string; label: string }
interface Template { id: string; name: string; kind: Kind; category: string | null; service: string | null; subjectFr: string; bodyFr: string; subjectEn: string; bodyEn: string; active: boolean; _count: { emails: number } }
interface Data { items: Template[]; variables: Record<string, string>; categories: Item[]; services: Item[]; sender: string | null; dailyLimit: number | null }
type Draft = Omit<Template, 'id' | '_count'> & { id?: string };

const KINDS: Record<Kind, string> = { FIRST: 'Premier contact', FOLLOW_UP: 'Relance' };
const EMPTY: Draft = { name: '', kind: 'FIRST', category: null, service: null, subjectFr: '', bodyFr: '', subjectEn: '', bodyEn: '', active: true };
const label = 'block text-[15px] font-medium';

function TemplateForm({ start, data, admin, done }: { start: Draft; data: Data; admin: boolean; done: () => Promise<void> }) {
  const { call } = useAuth();
  const { busy, run } = useAction();
  const [d, setD] = useState(start);
  const [lang, setLang] = useState<'fr' | 'en'>('fr');
  const on = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setD({ ...d, [k]: e.target.value });
  const { id, ...body } = d;
  const save = () => run(async () => { await call(id ? `/admin/email-templates/${id}` : '/admin/email-templates', { method: id ? 'PUT' : 'POST', body: { ...body, category: d.category || null, service: d.service || null } }); await done(); }, 'Modèle enregistré');
  const subject = lang === 'fr' ? 'subjectFr' : 'subjectEn';
  const text = lang === 'fr' ? 'bodyFr' : 'bodyEn';
  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <fieldset disabled={!admin} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={cn(label, 'sm:col-span-2')}>Nom du modèle (interne)<input required minLength={2} maxLength={120} value={d.name} onChange={on('name')} className={cn(field, 'mt-1.5')} /></label>
          <label className={label}>Type<select value={d.kind} onChange={on('kind')} className={cn(field, 'mt-1.5')}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label className="flex min-h-11 items-center gap-2 self-end text-[15px]"><input type="checkbox" checked={d.active} onChange={(e) => setD({ ...d, active: e.target.checked })} className="h-5 w-5 accent-night" />Modèle actif</label>
          <label className={label}>Catégorie<select value={d.category ?? ''} onChange={on('category')} className={cn(field, 'mt-1.5')}><option value="">Toutes</option>{data.categories.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select></label>
          <label className={label}>Service<select value={d.service ?? ''} onChange={on('service')} className={cn(field, 'mt-1.5')}><option value="">Tous</option>{data.services.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select></label>
        </div>
        <Tabs value={lang} set={setLang} label="Langue du texte" options={[['fr', 'Français'], ['en', 'Anglais']]} />
        <label className={label}>Objet<input key={`s-${lang}`} required minLength={2} maxLength={200} value={d[subject]} onChange={on(subject)} className={cn(field, 'mt-1.5')} /></label>
        <label className={label}>Texte<textarea key={`b-${lang}`} required minLength={10} maxLength={5000} rows={12} value={d[text]} onChange={on(text)} className={cn(field, 'mt-1.5 py-2.5 leading-relaxed')} /></label>
        <p className="text-[14px] text-steel">Les deux langues sont obligatoires. Remplissez aussi l’onglet {lang === 'fr' ? 'Anglais' : 'Français'}.</p>
      </fieldset>
      <div className="rounded-xl bg-fog p-4 text-[14.5px]">
        <p className="font-semibold">Champs variables</p>
        <ul className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">{Object.entries(data.variables).map(([k, v]) => <li key={k}><code className="font-semibold">{`{${k}}`}</code> <span className="text-steel">{v}</span></li>)}</ul>
        <p className="mt-3 text-steel">Si la fiche est incomplète, l’email ne se prépare pas. Pour prévoir un texte de remplacement : <code>{'{responsable|Madame, Monsieur}'}</code>. La signature d’identification de BeCare (mentions légales) et le lien de désinscription sont ajoutés automatiquement à la fin.</p>
      </div>
      {admin && <button type="submit" disabled={busy} className={buttonClass('dark')}>Enregistrer</button>}
    </form>
  );
}

function Settings({ data, reload }: { data: Data; reload: () => Promise<void> }) {
  const { call } = useAuth();
  const { busy, run } = useAction();
  const [s, setS] = useState({ categories: data.categories, services: data.services, sender: data.sender ?? '', dailyLimit: data.dailyLimit ? String(data.dailyLimit) : '' });
  const list = (name: 'categories' | 'services', title: string) => (
    <fieldset className="space-y-3">
      <legend className="mb-2 text-[16px] font-bold">{title}</legend>
      {s[name].map((x, i) => (
        <div key={i} className="grid grid-cols-[9rem_minmax(0,1fr)_auto] gap-2">
          <input required aria-label="Clé" pattern="[a-z0-9\-]{2,40}" title="Lettres minuscules, chiffres et tirets" value={x.key} onChange={(e) => setS({ ...s, [name]: s[name].map((y, j) => (j === i ? { ...y, key: e.target.value } : y)) })} className={cn(field, 'font-mono')} />
          <input required aria-label="Libellé" minLength={2} maxLength={120} value={x.label} onChange={(e) => setS({ ...s, [name]: s[name].map((y, j) => (j === i ? { ...y, label: e.target.value } : y)) })} className={field} />
          <button type="button" aria-label={`Retirer ${x.label}`} disabled={s[name].length < 2} onClick={() => setS({ ...s, [name]: s[name].filter((_, j) => j !== i) })} className="grid h-11 w-11 place-items-center rounded-lg text-steel hover:bg-fog hover:text-night"><Trash2 size={17} /></button>
        </div>
      ))}
      <button type="button" onClick={() => setS({ ...s, [name]: [...s[name], { key: '', label: '' }] })} className="inline-flex min-h-11 items-center gap-1.5 text-[14.5px] font-semibold text-ember"><Plus size={16} /> Ajouter</button>
    </fieldset>
  );
  return (
    <form className="space-y-6 p-5" onSubmit={(e) => { e.preventDefault(); void run(async () => { await call('/admin/email-templates/settings/all', { method: 'PUT', body: { categories: s.categories, services: s.services, sender: s.sender.trim() || null, dailyLimit: s.dailyLimit ? Number(s.dailyLimit) : null } }); await reload(); }, 'Réglages enregistrés'); }}>
      <div className="grid gap-6 lg:grid-cols-2">{list('categories', 'Catégories d’entreprises')}{list('services', 'Services proposés')}</div>
      <p className="text-[14px] text-steel">Changer une clé ne modifie pas les entreprises et modèles qui l’utilisent déjà.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>Compte Gmail d’envoi <span className="font-normal text-steel">(facultatif)</span><input type="email" maxLength={190} value={s.sender} onChange={(e) => setS({ ...s, sender: e.target.value })} className={cn(field, 'mt-1.5')} /><span className="mt-1 block text-[13.5px] font-normal text-steel">Si plusieurs comptes Gmail sont ouverts, l’email s’ouvre dans celui-ci.</span></label>
        <label className={label}>Emails préparés au plus par jour <span className="font-normal text-steel">(facultatif)</span><input type="number" min={1} max={1000} value={s.dailyLimit} onChange={(e) => setS({ ...s, dailyLimit: e.target.value })} className={cn(field, 'mt-1.5')} /><span className="mt-1 block text-[13.5px] font-normal text-steel">Vide : pas de limite. Compté depuis minuit, heure du Bénin.</span></label>
      </div>
      <button type="submit" disabled={busy} className={buttonClass('dark')}>Enregistrer les réglages</button>
    </form>
  );
}

export default function TemplatesPage() {
  const { user, call } = useAuth();
  const admin = user?.role === 'ADMIN';
  const { busy, run } = useAction();
  const { data, error, loading, reload } = useApi<Data>('/admin/email-templates');
  const [edit, setEdit] = useState<Draft | null>(null);
  const name = (list: Item[], key: string | null, all: string) => (key ? list.find((x) => x.key === key)?.label ?? key : all);
  return (
    <>
      <PageTitle title="Modèles d’emails" text="Textes de prospection en français et en anglais. Le modèle le plus précis (catégorie et service de l’entreprise) est proposé en premier.">
        {admin && <button type="button" onClick={() => setEdit(EMPTY)} className={buttonClass('dark', small)}><Plus size={16} /> Nouveau modèle</button>}
      </PageTitle>
      {!data ? <Panel><State error={error} loading={loading} retry={reload} /></Panel> : (
        <div className="space-y-6">
          <Panel>
            {data.items.length ? <DataTable rows={data.items} columns={[
              { label: 'Modèle', cell: (t) => <button type="button" onClick={() => setEdit(t)} className="text-left font-semibold text-ember underline-offset-4 hover:underline">{t.name}</button> },
              { label: 'Type', cell: (t) => KINDS[t.kind] },
              { label: 'Pour', cell: (t) => `${name(data.categories, t.category, 'Toutes catégories')} · ${name(data.services, t.service, 'Tous services')}` },
              { label: 'Utilisé', cell: (t) => `${t._count.emails} fois` },
              { label: 'État', cell: (t) => <Pill status={t.active ? 'VALID' : 'UNCHECKED'} label={t.active ? 'Actif' : 'Désactivé'} /> },
              ...(admin ? [{ label: '', cell: (t: Template) => !t._count.emails && <button type="button" aria-label={`Supprimer ${t.name}`} disabled={busy} onClick={() => void run(async () => { await call(`/admin/email-templates/${t.id}`, { method: 'DELETE' }); await reload(); }, 'Modèle supprimé')} className="grid h-11 w-11 place-items-center rounded-lg text-steel hover:bg-fog hover:text-night"><Trash2 size={16} /></button> }] : []),
            ]} /> : <p className="px-5 py-6 text-[15px] text-steel">Aucun modèle pour l’instant.{admin ? ' Écrivez un premier contact et une relance.' : ' Un administrateur doit les écrire.'}</p>}
          </Panel>
          {admin && <Panel title="Listes et réglages"><Settings key={JSON.stringify(data)} data={data} reload={reload} /></Panel>}
        </div>
      )}
      <Dialog wide locked open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? edit.name : 'Nouveau modèle'}>
        {edit && data && <TemplateForm start={edit} data={data} admin={admin} done={async () => { setEdit(null); await reload(); }} />}
      </Dialog>
    </>
  );
}
