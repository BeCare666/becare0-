'use client';

import { field } from '@/components/admin/ui';
import { COUNTRIES, EMAIL_KINDS, type Country, type LegalBasis } from '@/lib/admin';
import { cn } from '@/lib/cn';

export interface CompanyFields {
  name: string; country: Country; city: string; website: string; activity: string;
  email: string; emailKind: string; contactName: string; contactRole: string;
  sourceUrl: string; legalBasis: string; legalNote: string; notes: string;
  locale: 'fr' | 'en'; category: string; service: string;
}
export interface ProspectLists { categories: { key: string; label: string }[]; services: { key: string; label: string }[] }
export const EMPTY_COMPANY: CompanyFields = { name: '', country: 'FR', city: '', website: '', activity: '', email: '', emailKind: '', contactName: '', contactRole: '', sourceUrl: '', legalBasis: '', legalNote: '', notes: '', locale: 'fr', category: '', service: '' };

const label = 'block text-[15px] font-medium';
const optional = <span className="font-normal text-steel"> (facultatif)</span>;

/** Champs d'une entreprise prospectée. La base légale proposée dépend du pays ; ses exigences s'affichent sous la liste. */
export function CompanyForm({ value: f, set, bases, lists }: { value: CompanyFields; set: (f: CompanyFields) => void; bases: LegalBasis[]; lists: ProspectLists }) {
  const on = (k: keyof CompanyFields) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => set({ ...f, [k]: e.target.value });
  const forCountry = bases.filter((b) => b.country === f.country);
  const basis = bases.find((b) => b.key === f.legalBasis);
  return (
    <div className="space-y-6">
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-[17px] font-bold">Entreprise</legend>
        <label className={cn(label, 'sm:col-span-2')}>Nom<input required maxLength={160} value={f.name} onChange={on('name')} className={cn(field, 'mt-1.5')} /></label>
        <label className={label}>Pays<select value={f.country} onChange={(e) => set({ ...f, country: e.target.value as Country, legalBasis: '' })} className={cn(field, 'mt-1.5')}>{Object.entries(COUNTRIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className={label}>Ville{optional}<input maxLength={120} value={f.city} onChange={on('city')} className={cn(field, 'mt-1.5')} /></label>
        <label className={label}>Site Internet{optional}<input maxLength={300} value={f.website} onChange={on('website')} placeholder="exemple.fr" className={cn(field, 'mt-1.5')} /></label>
        <label className={label}>Secteur d’activité{optional}<input maxLength={160} value={f.activity} onChange={on('activity')} placeholder="Grossiste alimentaire" className={cn(field, 'mt-1.5')} /></label>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-[17px] font-bold">Contact</legend>
        <label className={label}>Adresse email{optional}<input type="email" maxLength={190} value={f.email} onChange={on('email')} className={cn(field, 'mt-1.5')} /></label>
        <label className={label}>Type d’adresse<select value={f.emailKind} onChange={on('emailKind')} className={cn(field, 'mt-1.5')}><option value="">Déduit de l’adresse</option>{Object.entries(EMAIL_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className={label}>Nom du responsable{optional}<input maxLength={120} value={f.contactName} onChange={on('contactName')} className={cn(field, 'mt-1.5')} /></label>
        <label className={label}>Fonction{optional}<input maxLength={120} value={f.contactRole} onChange={on('contactRole')} className={cn(field, 'mt-1.5')} /></label>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="mb-1 text-[17px] font-bold">Emails de prospection</legend>
        <p className="text-[14.5px] text-steel sm:col-span-3">La catégorie et le service choisissent le modèle d’email le plus adapté. La langue est celle des emails et de la page de désinscription.</p>
        <label className={label}>Langue<select value={f.locale} onChange={on('locale')} className={cn(field, 'mt-1.5')}><option value="fr">Français</option><option value="en">Anglais</option></select></label>
        <label className={label}>Catégorie{optional}<select value={f.category} onChange={on('category')} className={cn(field, 'mt-1.5')}><option value="">Aucune</option>{lists.categories.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select></label>
        <label className={label}>Service proposé{optional}<select value={f.service} onChange={on('service')} className={cn(field, 'mt-1.5')}><option value="">Aucun</option>{lists.services.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select></label>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-3 text-[17px] font-bold">Base légale de la prospection</legend>
        <label className={label}>Base légale<select value={f.legalBasis} onChange={on('legalBasis')} className={cn(field, 'mt-1.5')}><option value="">À choisir</option>{forCountry.map((b) => <option key={b.key} value={b.key}>{b.label}</option>)}</select></label>
        {basis && (
          <p className="text-[14.5px] text-steel">
            Adresse {basis.kinds.map((k) => (k === 'GENERIC' ? 'générique' : 'nominative')).join(' ou ')} acceptée.
            {basis.needsSourceUrl && ' La page où la personne a publié son adresse est obligatoire.'}
            {basis.needsNote && ' Précisez comment le consentement a été obtenu.'}
          </p>
        )}
        <label className={label}>Page où l’adresse a été trouvée{basis?.needsSourceUrl ? '' : <span className="font-normal text-steel"> (facultatif)</span>}<input type="url" maxLength={500} required={!!basis?.needsSourceUrl} value={f.sourceUrl} onChange={on('sourceUrl')} placeholder="https://" className={cn(field, 'mt-1.5')} /></label>
        <label className={label}>Précision{basis?.needsNote ? '' : <span className="font-normal text-steel"> (facultatif)</span>}<input maxLength={500} required={!!basis?.needsNote} value={f.legalNote} onChange={on('legalNote')} placeholder="Par exemple : accord écrit reçu le…" className={cn(field, 'mt-1.5')} /></label>
      </fieldset>

      <label className={label}>Notes internes{optional}<textarea rows={3} maxLength={5000} value={f.notes} onChange={on('notes')} className={cn(field, 'mt-1.5 py-2.5')} /></label>
    </div>
  );
}
