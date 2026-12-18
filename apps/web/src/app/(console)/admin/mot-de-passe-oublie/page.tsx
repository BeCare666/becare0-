'use client';

import { useState } from 'react';
import { AuthForm, AuthFrame } from '@/components/ui/auth-form';
import { ButtonLink } from '@/components/ui/button';
import { api } from '@/lib/api';

export default function ForgotPage() {
  const [sent, setSent] = useState(false);
  if (sent) return <AuthFrame title="Vérifiez vos emails" text="Si un compte existe avec cette adresse, un lien valable 1 heure vient d’être envoyé."><ButtonLink href="/admin/connexion" variant="dark" className="mt-8">Retour à la connexion</ButtonLink></AuthFrame>;
  return (
    <AuthForm title="Mot de passe oublié" text="Indiquez votre email : nous vous envoyons un lien pour en choisir un nouveau." submit="Envoyer le lien"
      fields={[{ name: 'email', label: 'Email', type: 'email', autoComplete: 'username' }]}
      onSubmit={async (v) => { await api('/auth/forgot', { body: v }); setSent(true); }} link={{ href: '/admin/connexion', label: 'Retour à la connexion' }} />
  );
}
