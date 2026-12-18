'use client';

import { Plus } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Badge, DataTable, Dialog, field, PageTitle, Pager, Panel, small, State, Tabs, useAction } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui/button';
import { beninDay, campaignName, day, SOURCES, STATUSES, type LeadRow, type Paged, type Status } from '@/lib/admin';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { useApi } from '@/lib/use-api';

interface BoardColumn { status: Status; items: LeadRow[]; total: number }
const ENTRIES = Object.entries(STATUSES) as [Status, string][];

function Due({ at }: { at: string }) {
  const late = beninDay(at) <= beninDay();
  return <span className={cn('text-[13.5px]', late ? 'font-semibold text-ember' : 'text-steel')}>Rappel {day(at)}</span>;
}

/** Colonnes par étape : glisser une carte à la souris, ou changer l'étape avec la liste (clavier, téléphone). */
function Board({ query }: { query: string }) {
  const { call } = useAuth();
  const { data, setData, error, loading, reload } = useApi<BoardColumn[]>(`/admin/leads/board?${query}`);
  const { run } = useAction();
  const [over, setOver] = useState<Status | null>(null);
  if (!data) return <Panel><State error={error} loading={loading} retry={reload} /></Panel>;

  const move = async (id: string, to: Status) => {
    const lead = data.flatMap((c) => c.items).find((l) => l.id === id);
    if (!lead || lead.status === to) return;
    setData(data.map((c) => c.status === lead.status ? { ...c, total: c.total - 1, items: c.items.filter((l) => l.id !== id) } : c.status === to ? { ...c, total: c.total + 1, items: [{ ...lead, status: to }, ...c.items] } : c));
    if (!(await run(() => call(`/admin/leads/${id}`, { method: 'PATCH', body: { status: to } }), `${lead.name} : ${STATUSES[to]}`))) void reload();
  };
  return (
    <div className="-mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pb-4 sm:-mx-8 sm:scroll-px-8 sm:px-8">
      {data.map((c) => (
        <section key={c.status} aria-label={STATUSES[c.status]} onDragOver={(e) => { e.preventDefault(); setOver(c.status); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null); }}
          onDrop={(e) => { e.preventDefault(); setOver(null); void move(e.dataTransfer.getData('text/plain'), c.status); }}
          className={cn('w-[17.5rem] shrink-0 snap-start rounded-2xl p-3', over === c.status ? 'bg-line' : 'bg-fog')}>
          <h2 className="flex justify-between px-1.5 pb-3 pt-1 text-[16px] font-bold">{STATUSES[c.status]}<span className="font-sans font-medium tabular-nums text-steel">{c.total}</span></h2>
          <ul className="min-h-24 space-y-2.5">
            {c.items.map((l) => (
              <li key={l.id} draggable onDragStart={(e) => { e.dataTransfer.setData('text/plain', l.id); e.dataTransfer.effectAllowed = 'move'; }} className="cursor-grab rounded-xl border border-line bg-white p-3.5 active:cursor-grabbing">
                <Link href={`/admin/prospects/${l.id}`} draggable={false} className="block break-words text-[15.5px] font-semibold leading-snug hover:text-ember">{l.name}</Link>
                <p className="mt-0.5 break-words text-[14px] text-steel">{[l.company, l.sector].filter(Boolean).join(', ') || l.email}</p>
                <p className="mt-2 text-[13.5px] text-steel">{SOURCES[l.source] ?? l.source}{l.diagnostics[0] && `, score ${l.diagnostics[0].score}/100`}{l.owner && `, ${l.owner.firstName}`}</p>
                {l.tasks[0] && <Due at={l.tasks[0].dueAt} />}
                <select aria-label={`Étape de ${l.name}`} value={l.status} onChange={(e) => void move(l.id, e.target.value as Status)} className="mt-2.5 min-h-10 w-full rounded-lg border border-line bg-white px-2.5 text-[14px]">{ENTRIES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
              </li>
            ))}
          </ul>
          {c.total > c.items.length && <p className="px-1.5 pt-3 text-[13.5px] text-steel">{c.items.length} affichés sur {c.total}. La vue Liste les montre tous.</p>}
        </section>
      ))}
    </div>
  );
}

function List({ query }: { query: string }) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<Status | ''>('');
  useEffect(() => setPage(1), [query, status]);
  const { data, error, loading, reload } = useApi<Paged<LeadRow>>(`/admin/leads?${query}&status=${status}&page=${page}`);
  return (
    <>
      <div className="mb-4"><Tabs label="Étape" value={status} set={setStatus} options={[['', 'Toutes'], ...ENTRIES]} /></div>
      <Panel>
        {data?.items.length && !error ? (
          <>
            <DataTable rows={data.items} columns={[
              { label: 'Prospect', cell: (l) => <><Link href={`/admin/prospects/${l.id}`} className="break-words font-semibold hover:text-ember">{l.name}</Link><span className="block break-all text-[14px] text-steel">{l.company || l.email}</span></> },
              { label: 'Étape', cell: (l) => <Badge status={l.status} /> },
              { label: 'Arrivé par', cell: (l) => <span className="text-right md:text-left">{SOURCES[l.source] ?? l.source}{l.campaign && <span className="block break-words text-[14px] text-steel">{campaignName(l.campaign)}</span>}</span> },
              { label: 'Responsable', cell: (l) => l.owner?.firstName ?? <span className="text-steel">Personne</span> },
              { label: 'Rappel', cell: (l) => (l.tasks[0] ? <Due at={l.tasks[0].dueAt} /> : <span className="text-steel">Aucun</span>) },
              { label: 'Arrivé le', cell: (l) => <span className="whitespace-nowrap tabular-nums">{day(l.createdAt)}</span> },
            ]} />
            <Pager page={page} total={data.total} go={setPage} />
          </>
        ) : <State error={error} loading={loading} empty="Aucun prospect ne correspond." retry={reload} />}
      </Panel>
    </>
  );
}

const BLANK = { name: '', email: '', phone: '', company: '', sector: '' };
const LABELS: [keyof typeof BLANK, string, string][] = [['name', 'Nom', 'text'], ['email', 'Email', 'email'], ['phone', 'Téléphone (facultatif)', 'tel'], ['company', 'Entreprise (facultatif)', 'text'], ['sector', 'Secteur (facultatif)', 'text']];

export default function LeadsPage() {
  const { call } = useAuth();
  const router = useRouter();
  const { busy, run } = useAction();
  const [view, setView] = useState<'board' | 'list'>('board');
  const [typed, setTyped] = useState('');
  const [q, setQ] = useState('');
  const [source, setSource] = useState('');
  const [owner, setOwner] = useState('');
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(BLANK);
  const team = useApi<{ id: string; firstName: string; lastName: string | null }[]>('/admin/team');
  useEffect(() => { const t = setTimeout(() => setQ(typed.trim()), 300); return () => clearTimeout(t); }, [typed]);
  const query = new URLSearchParams({ q, source, owner }).toString();

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => { const r = await call<{ id: string }>('/admin/leads', { body: form }); router.push(`/admin/prospects/${r.id}`); }, 'Prospect ajouté');
  };
  return (
    <>
      <PageTitle title="Prospects" text="Toutes les personnes qui ont rempli un formulaire, et celles que vous ajoutez."><button type="button" onClick={() => { setForm(BLANK); setAdding(true); }} className={buttonClass('primary', small)}><Plus size={17} /> Ajouter un prospect</button></PageTitle>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Tabs label="Affichage" value={view} set={setView} options={[['board', 'Colonnes'], ['list', 'Liste']]} />
        <input type="search" value={typed} onChange={(e) => setTyped(e.target.value)} aria-label="Filtrer par nom, entreprise, email ou téléphone" placeholder="Nom, entreprise, téléphone…" className={cn(field, 'sm:w-72')} />
        <select aria-label="Origine" value={source} onChange={(e) => setSource(e.target.value)} className={cn(field, 'sm:w-auto')}><option value="">Toutes les origines</option>{Object.entries(SOURCES).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
        <select aria-label="Responsable" value={owner} onChange={(e) => setOwner(e.target.value)} className={cn(field, 'sm:w-auto')}><option value="">Tous les responsables</option>{team.data?.map((u) => <option key={u.id} value={u.id}>{u.firstName} {u.lastName}</option>)}</select>
      </div>
      {view === 'board' ? <Board query={query} /> : <List query={query} />}
      <Dialog open={adding} onClose={() => setAdding(false)} title="Ajouter un prospect">
        <form onSubmit={add} className="space-y-4">
          {LABELS.map(([k, label, type]) => <label key={k} className="block text-[15px] font-medium">{label}<input type={type} required={k === 'name' || k === 'email'} minLength={k === 'name' ? 2 : undefined} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} className={cn(field, 'mt-1.5 font-normal')} /></label>)}
          <button type="submit" disabled={busy} className={buttonClass('primary', 'w-full')}>Ajouter</button>
        </form>
      </Dialog>
    </>
  );
}
