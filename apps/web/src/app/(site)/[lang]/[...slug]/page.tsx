import { notFound } from 'next/navigation';

/** Adresse inconnue : page 404 dans la langue du visiteur, avec le menu du site. */
export default function UnknownPage() {
  notFound();
}
