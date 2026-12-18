'use client';

import { useState } from 'react';
import { DataTable, Dialog, field, PageTitle, Panel, Pill, small, State, useAction } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui/button';
import { day, dayTime } from '@/lib/admin';
import { useAuth } from '@/lib/auth';
import { useApi } from '@/lib/use-api';

type Role = 'ADMIN' | 'EDITOR';
interface Row { id: string; email: string; firstName: string; lastName: string | null; role: Role; active: boolean; invited: boolean; lastLoginAt: string | null; createdAt: string }
const ROLES: Record<Role, [string, string]> = {
  ADMIN: ['Administrateur', 'Tout l’admin, plus les utilisateurs, le journal et la modification des paramètres.'],
  EDITOR: ['Éditeur', 'Prospects, rendez-vous, ventes et contenus du site. Ne gère pas les utilisateurs et ne voit pas le journal.'],
};

function Invite({ done }: { done: () => void }) {
  const { call } = useAuth();
  const { busy, run } = useAction();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ firstName: '', lastName: '', email: '', role: 'EDITOR' as Role });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <>
      <button type="button" className={buttonClass('dark', small)} onClick={() => setOpen(true)}>Inviter une personne</button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Inviter une personne">
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void run(async () => {
          const r = await call<{ emailed: boolean }>('/admin/users', { body: f });
          if (!r.emailed) throw new Error('Compte créé, mais l’email n’est pas parti. Renvoyez l’invitation depuis la liste.');
          setOpen(false); setF({ firstName: '', lastName: '', email: '', role: 'EDITOR' }); done();
        }, 'Invitation envoyée').then((ok) => { if (!ok) done(); }); }}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-[15px] font-medium">Prénom<input required maxLength={80} value={f.firstName} onChange={set('firstName')} className={`${field} mt-1.5`} /></label>
            <label className="block text-[15px] font-medium">Nom <span className="font-normal text-steel">(facultatif)</span><input maxLength={80} value={f.lastName} onChange={set('lastName')} className={`${field} mt-1.5`} /></label>
          </div>
          <label className="block text-[15px] font-medium">Email<input required type="email" maxLength={190} value={f.email} onChange={set('email')} className={`${field} mt-1.5`} /></label>
          <fieldset><legend className="text-[15px] font-medium">Rôle</legend>
            {(Object.keys(ROLES) as Role[]).map((r) => (
              <label key={r} className="mt-2 flex gap-3 rounded-lg border border-line p-3 text-[15px]"><input type="radio" name="role" value={r} checked={f.role === r} onChange={set('role')} className="mt-1" /><span><b>{ROLES[r][0]}</b><span className="block text-steel">{ROLES[r][1]}</span></span></label>
            ))}
          </fieldset>
          <p className="text-[14.5px] text-steel">La personne reçoit un lien, valable 7 jours, pour choisir son mot de passe.</p>
          <button type="submit" className={buttonClass('dark')} disabled={busy}>Envoyer l’invitation</button>
        </form>
      </Dialog>
    </>
  );
}

export default function UsersPage() {
  const { call, user } = useAuth();
  const { busy, run } = useAction();
  const { data, error, loading, reload } = useApi<Row[]>('/admin/users');
  const patch = (u: Row, body: object, done: string) => run(async () => { await call(`/admin/users/${u.id}`, { method: 'PATCH', body }); await reload(); }, done);
  if (user && user.role !== 'ADMIN') return <><PageTitle title="Utilisateurs" /><Panel><p className="px-5 py-6 text-[15px] text-steel">Cette page est réservée aux administrateurs.</p></Panel></>;
  return (
    <>
      <PageTitle title="Utilisateurs" text="Un compte n’est jamais supprimé : désactivé, il ne peut plus se connecter et le journal garde son historique."><Invite done={() => void reload()} /></PageTitle>
      <Panel>
        {data?.length && !error ? (
          <DataTable rows={data} columns={[
            { label: 'Personne', cell: (u) => <span className={u.active ? '' : 'text-steel'}><b className="font-semibold">{u.firstName} {u.lastName}</b>{u.id === user?.id && ' (vous)'}<span className="block break-all text-[14px] text-steel">{u.email}</span></span> },
            { label: 'Rôle', cell: (u) => u.id === user?.id || !u.active ? ROLES[u.role][0] : (
              <select aria-label={`Rôle de ${u.firstName}`} value={u.role} disabled={busy} onChange={(e) => void patch(u, { role: e.target.value }, 'Rôle modifié')} className={`${field} w-auto`}>
                {(Object.keys(ROLES) as Role[]).map((r) => <option key={r} value={r}>{ROLES[r][0]}</option>)}
              </select>) },
            { label: 'État', cell: (u) => !u.active ? <Pill status="CANCELLED" label="Désactivé" /> : u.invited ? <Pill status="PENDING" label="Invitation envoyée" /> : !u.lastLoginAt ? <Pill status="FAILED" label="Invitation expirée" /> : <Pill status="SUCCEEDED" label="Actif" /> },
            { label: 'Dernière connexion', cell: (u) => (u.lastLoginAt ? dayTime(u.lastLoginAt) : `Jamais, ajouté le ${day(u.createdAt)}`) },
            { label: '', cell: (u) => u.id === user?.id ? null : (
              <span className="flex flex-wrap gap-2">
                {u.active && !u.lastLoginAt && <button type="button" disabled={busy} onClick={() => void run(async () => { const r = await call<{ emailed: boolean }>(`/admin/users/${u.id}/invite`, { body: {} }); if (!r.emailed) throw new Error('L’email n’est pas parti. Réessayez plus tard.'); await reload(); }, 'Invitation renvoyée')} className={buttonClass('outline', small)}>Renvoyer l’invitation</button>}
                <button type="button" disabled={busy} onClick={() => void patch(u, { active: !u.active }, u.active ? 'Compte désactivé' : 'Compte réactivé')} className={buttonClass('outline', small)}>{u.active ? 'Désactiver' : 'Réactiver'}</button>
              </span>) },
          ]} />
        ) : <State error={error} loading={loading} empty="Aucun compte." retry={reload} />}
      </Panel>
    </>
  );
}
