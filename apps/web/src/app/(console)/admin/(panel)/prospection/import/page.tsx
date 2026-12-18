'use client';

import { useState } from 'react';
import { field, PageTitle, Panel, useAction } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui/button';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';

/** Colonnes reconnues (titre de la première ligne, sans accent ni majuscule) → champ de l'API. */
const COLUMNS: [string, string, string][] = [
  ['nom', 'name', 'obligatoire'],
  ['pays', 'country', 'FR, BE ou CA, obligatoire'],
  ['ville', 'city', ''],
  ['site', 'website', ''],
  ['secteur', 'activity', ''],
  ['email', 'email', ''],
  ['type', 'emailKind', 'GENERIC ou NAMED ; vide : déduit de l’adresse'],
  ['responsable', 'contactName', ''],
  ['fonction', 'contactRole', ''],
  ['page_source', 'sourceUrl', 'page où l’adresse a été trouvée'],
  ['base_legale', 'legalBasis', 'clé de la base, voir Règles par pays'],
  ['precision', 'legalNote', ''],
  ['langue', 'locale', 'fr ou en ; vide : fr'],
  ['categorie', 'category', 'clé de la catégorie, voir Modèles d’emails'],
  ['service', 'service', 'clé du service, voir Modèles d’emails'],
];
const LIMIT = 1000;
const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/[\s-]+/g, '_');

/** Lecture CSV : séparateur « ; » ou « , » (celui de la première ligne), guillemets doubles, retours à la ligne dans les guillemets. */
function parseCsv(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, '');
  const firstLine = src.split(/\r?\n/, 1)[0];
  const sep = (firstLine.match(/;/g)?.length ?? 0) >= (firstLine.match(/,/g)?.length ?? 0) ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') quoted = false; else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((c) => c.trim())) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim())) rows.push(row);
  return rows;
}

interface Report { created: number; duplicates: { line: number; reason: string }[] }

export default function ImportPage() {
  const { call } = useAuth();
  const { busy, run } = useAction();
  const [rows, setRows] = useState<Record<string, string>[] | null>(null);
  const [problem, setProblem] = useState('');
  const [source, setSource] = useState('');
  const [report, setReport] = useState<Report | null>(null);

  const read = async (file: File | undefined) => {
    setRows(null); setProblem(''); setReport(null);
    if (!file) return;
    const table = parseCsv(await file.text());
    if (table.length < 2) return setProblem('Le fichier est vide ou ne contient que la ligne des titres.');
    const heads = table[0].map(norm);
    const known = new Map(COLUMNS.map(([h, k]) => [h, k]));
    if (!heads.includes('nom') || !heads.includes('pays')) return setProblem('Les colonnes « nom » et « pays » sont obligatoires. Téléchargez le modèle pour voir les titres attendus.');
    const ignored = heads.filter((h) => h && !known.has(h));
    if (table.length - 1 > LIMIT) return setProblem(`Le fichier contient ${table.length - 1} lignes : importez-le en plusieurs fois, ${LIMIT} lignes au plus.`);
    setRows(table.slice(1).map((r) => Object.fromEntries(heads.flatMap((h, i) => (known.has(h) && r[i]?.trim() ? [[known.get(h)!, h === 'pays' || h === 'type' ? r[i].trim().toUpperCase() : h === 'langue' ? r[i].trim().toLowerCase() : r[i].trim()]] : [])))));
    if (ignored.length) setProblem(`Colonnes ignorées : ${ignored.join(', ')}.`);
  };

  const model = `data:text/csv;charset=utf-8,${encodeURIComponent(`\uFEFF${COLUMNS.map(([h]) => h).join(';')}\n`)}`;

  return (
    <>
      <PageTitle title="Importer des entreprises" back={{ href: '/admin/prospection', label: 'Entreprises' }} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <Panel title="Fichier CSV">
          <div className="space-y-5 p-5">
            <label className="block text-[15px] font-medium">Fichier<input type="file" accept=".csv,text/csv" onChange={(e) => void read(e.target.files?.[0])} className={cn(field, 'mt-1.5 py-2')} /></label>
            <label className="block text-[15px] font-medium">Origine des données <span className="font-normal text-steel">(facultatif)</span><input maxLength={60} value={source} onChange={(e) => setSource(e.target.value)} placeholder="Import CSV" className={cn(field, 'mt-1.5')} /></label>
            {problem && <p role="status" className="text-[15px] font-medium text-ember">{problem}</p>}
            {rows && <p className="text-[15px]">{rows.length} ligne{rows.length > 1 ? 's' : ''} prête{rows.length > 1 ? 's' : ''} à importer.</p>}
            <button type="button" disabled={busy || !rows?.length} onClick={() => void run(async () => { setReport(await call<Report>('/admin/companies/import', { body: { rows, source: source || undefined } })); setRows(null); }, 'Import terminé')} className={buttonClass('dark')}>Importer</button>
            {report && (
              <div role="status" className="rounded-xl border border-line p-4 text-[15px]">
                <p className="font-semibold">{report.created} entreprise{report.created > 1 ? 's' : ''} ajoutée{report.created > 1 ? 's' : ''}, {report.duplicates.length} ligne{report.duplicates.length > 1 ? 's' : ''} écartée{report.duplicates.length > 1 ? 's' : ''}.</p>
                {!!report.duplicates.length && <ul className="mt-2 max-h-72 space-y-1 overflow-y-auto text-steel">{report.duplicates.map((d) => <li key={d.line}>Ligne {d.line} : {d.reason}</li>)}</ul>}
              </div>
            )}
          </div>
        </Panel>
        <Panel title="Colonnes reconnues">
          <div className="p-5 text-[15px]">
            <p className="text-steel">Première ligne : les titres. Séparateur « ; » ou « , ». {LIMIT} lignes au plus par import. Les doublons (même adresse, même site, ou même nom dans le même pays) sont écartés.</p>
            <ul className="mt-4 space-y-1.5">{COLUMNS.map(([h, , note]) => <li key={h}><code className="font-semibold">{h}</code>{note && <span className="text-steel"> : {note}</span>}</li>)}</ul>
            <a href={model} download="modele-prospection.csv" className={buttonClass('outline', cn('mt-5 min-h-10 px-4 text-[14.5px]'))}>Télécharger le modèle</a>
          </div>
        </Panel>
      </div>
    </>
  );
}
