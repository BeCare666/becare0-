'use client';

import { useState } from 'react';
import { AuthForm, AuthFrame } from '@/components/ui/auth-form';
import { ButtonLink } from '@/components/ui/button';
import { api } from '@/lib/api';

export default function ResetPage() {
  const [done, setDone] = useState(false);
  if (done) return <AuthFrame title="Mot de passe enregistré" text="Vous pouvez vous connecter. Toute autre session ouverte a été fermée."><ButtonLink href="/admin/connexion" variant="dark" className="mt-8">Se connecter</ButtonLink></AuthFrame>;
  return (
    <AuthForm title="Choisir votre mot de passe" submit="Enregistrer"
      fields={[{ name: 'password', label: 'Nouveau mot de passe', type: 'password', autoComplete: 'new-password', minLength: 12, hint: '12 caractères au moins.' }]}
      onSubmit={async (v) => {
        const token = new URLSearchParams(window.location.search).get('token') ?? '';
        await api('/auth/reset', { body: { token, password: v.password } });
        setDone(true);
      }} link={{ href: '/admin/mot-de-passe-oublie', label: 'Demander un nouveau lien' }} />
  );
}
