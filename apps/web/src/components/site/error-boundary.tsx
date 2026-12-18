'use client';

import { usePathname } from 'next/navigation';
import { Component, type ReactNode } from 'react';
import { buttonClass } from '@/components/ui/button';
import { useSite } from '@/lib/site-context';

const TEXT = {
  fr: ['Le contenu n’a pas pu être chargé', 'Le problème vient de notre côté. Réessayez dans un instant.', 'Réessayer'],
  en: ['The content could not be loaded', 'The problem is on our side. Please try again in a moment.', 'Try again'],
};

/**
 * Remplace error.tsx : Next charge ce fichier à part et, s'il arrive en retard (connexion lente), React échoue à reprendre
 * la page (erreur 418). Ici, l'écran d'erreur fait partie du script de la mise en page. Un <Suspense> réglerait aussi
 * l'erreur, mais les pages introuvables répondraient 200 au lieu de 404.
 */
export function ErrorBoundary({ children }: { children: ReactNode }) {
  return <Boundary path={usePathname()}>{children}</Boundary>;
}

class Boundary extends Component<{ path: string | null; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError(error: { digest?: unknown }) {
    // notFound() et redirect() passent par des erreurs internes : elles appartiennent à Next.
    if (typeof error?.digest === 'string' && error.digest.startsWith('NEXT_')) throw error;
    return { failed: true };
  }

  componentDidUpdate(prev: { path: string | null }) {
    if (this.state.failed && prev.path !== this.props.path) this.setState({ failed: false });
  }

  render() { return this.state.failed ? <Failed /> : this.props.children; }
}

function Failed() {
  const [title, text, retry] = TEXT[useSite().lang];
  return (
    <section className="wrap py-24 lg:py-36">
      <h1 className="title-section max-w-3xl">{title}</h1>
      <p className="mt-5 max-w-xl text-[18px] text-steel">{text}</p>
      <button type="button" onClick={() => window.location.reload()} className={buttonClass('dark', 'mt-9')}>{retry}</button>
    </section>
  );
}
