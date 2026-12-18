'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { AuthForm } from '@/components/ui/auth-form';
import { useAuth } from '@/lib/auth';

export default function LoginPage() {
  const { login, user } = useAuth();
  const router = useRouter();
  useEffect(() => { if (user) router.replace('/admin'); }, [user, router]);
  return (
    <AuthForm title="Administration" text="Accès réservé à l’équipe BeCare." submit="Se connecter"
      fields={[{ name: 'email', label: 'Email', type: 'email', autoComplete: 'username' }, { name: 'password', label: 'Mot de passe', type: 'password', autoComplete: 'current-password' }]}
      onSubmit={(v) => login(v.email, v.password)} link={{ href: '/admin/mot-de-passe-oublie', label: 'Mot de passe oublié ?' }} />
  );
}
