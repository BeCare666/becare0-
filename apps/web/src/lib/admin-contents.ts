import type { ContentConfig, Field } from '@/components/admin/content-manager';
import { CONTENT_ICONS } from './nav';
import { fcfa } from './price';

/** Description des contenus gérés dans l'admin. Ajouter un type = une entrée ici et une côté API (content.controllers.ts). */
const PAGE_HELP = 'Commencez une ligne par ## pour un sous-titre, par - pour une liste. **mot** met en gras, [texte](/contact) crée un lien.';
const title: Field = { key: 'title', label: 'Titre', max: 180 };
const excerpt: Field = { key: 'excerpt', label: 'Résumé', type: 'long', max: 500 };
const body: Field = { key: 'body', label: 'Texte de la page', type: 'page', max: 20000, help: PAGE_HELP };
const cover: Field = { key: 'coverUrl', label: 'Image', type: 'image' };
const icon: Field = { key: 'icon', label: 'Icône', type: 'select', options: Object.entries(CONTENT_ICONS).map(([k, [, name]]) => [k, name]) };
const short: Field = { key: 'short', label: 'Ligne du menu', max: 160, help: 'Quelques mots, affichés sous le titre dans le menu.' };
const price: Field[] = [
  { key: 'price', label: 'Prix en FCFA', type: 'number', optional: true },
  { key: 'priceVisible', label: 'Afficher le prix', type: 'check' },
];
const priceText = (r: Record<string, unknown>) => (typeof r.price === 'number' ? `${fcfa(r.price)}${r.priceVisible ? '' : ', masqué sur le site'}` : 'Sans prix');
const titled = (r: Record<string, unknown>) => String(r.titleFr);
const summed = (r: Record<string, unknown>) => String(r.excerptFr || 'Résumé à compléter');

export const CONTENTS = {
  solutions: {
    path: 'solutions', title: 'Solutions', text: 'Vos offres. Publiées, elles apparaissent dans le menu, sur l’accueil et dans les formulaires.', add: 'Ajouter une solution', edit: 'Modifier la solution', empty: 'Aucune solution.',
    common: [icon, ...price], translated: [title, short, excerpt, { key: 'tags', label: 'Mots-clés', optional: true, max: 200, help: 'Séparés par des virgules. Affichés sur l’accueil.' }, body],
    headline: titled, detail: (r) => `${priceText(r)}. ${summed(r)}`, publicPath: '/solutions/',
  },
  secteurs: {
    path: 'sectors', title: 'Secteurs', text: 'Les métiers que vous accompagnez. Publiés, ils apparaissent dans le menu et dans le diagnostic.', add: 'Ajouter un secteur', edit: 'Modifier le secteur', empty: 'Aucun secteur.',
    common: [icon], translated: [title, short, excerpt, body], headline: titled, detail: summed, publicPath: '/secteurs/',
  },
  formations: {
    path: 'trainings', title: 'Formations', text: 'La rubrique apparaît dans le menu du site dès qu’une formation est publiée.', add: 'Ajouter une formation', edit: 'Modifier la formation', empty: 'Aucune formation.',
    common: [cover, ...price], translated: [title, excerpt, { key: 'duration', label: 'Durée', optional: true, max: 80, help: 'Par exemple : 2 jours, ou 6 séances de 2 heures.' }, body],
    headline: titled, detail: (r) => `${priceText(r)}. ${summed(r)}`, publicPath: '/formations/',
  },
  campagnes: {
    path: 'landings', title: 'Pages de campagne', text: 'Une page par publicité : un seul problème, un seul bouton. Elle n’apparaît ni dans le menu ni sur Google.', add: 'Ajouter une page de campagne', edit: 'Modifier la page de campagne', empty: 'Aucune page de campagne.',
    common: [{ key: 'action', label: 'Bouton de la page', type: 'select', options: [['diagnostic', 'Faire le diagnostic gratuit'], ['booking', 'Prendre rendez-vous'], ['whatsapp', 'Écrire sur WhatsApp'], ['contact', 'Remplir le formulaire de contact']] }, cover],
    translated: [{ ...title, help: 'Le problème de votre client, dans ses mots.' }, excerpt, body], headline: titled, detail: summed, publicPath: '/c/', adLink: true,
  },
  articles: {
    path: 'articles', title: 'Articles', text: 'Les guides de la page Ressources, du plus récent au plus ancien.', add: 'Ajouter un article', edit: 'Modifier l’article', empty: 'Aucun article.',
    common: [cover], translated: [title, excerpt, body], headline: titled, detail: summed, publicPath: '/ressources/articles/', dated: true,
  },
  questions: {
    path: 'faq', title: 'Questions fréquentes', text: 'Elles s’affichent aussi sur l’accueil.', add: 'Ajouter une question', edit: 'Modifier la question', empty: 'Aucune question.',
    common: [], translated: [{ key: 'question', label: 'Question', max: 300 }, { key: 'answer', label: 'Réponse', type: 'long', rows: 5, max: 5000 }], headline: (r) => String(r.questionFr), detail: (r) => String(r.answerFr),
  },
  equipe: {
    path: 'members', title: 'Équipe', text: 'Les personnes présentées sur la page À propos.', add: 'Ajouter une personne', edit: 'Modifier la personne', empty: 'Personne pour le moment. Le bloc Équipe reste caché sur le site.',
    common: [{ key: 'name', label: 'Nom', max: 120 }, { key: 'photoUrl', label: 'Photo', type: 'image' }], translated: [{ key: 'role', label: 'Fonction', max: 160 }, { key: 'bio', label: 'Présentation', type: 'long', rows: 4, optional: true, max: 2000 }],
    headline: (r) => String(r.name), detail: (r) => String(r.roleFr),
  },
} satisfies Record<string, ContentConfig>;

const ymd = (v: unknown) => String(v).split('-').reverse().join('/');
const LINES = 'Une ligne par élément.';
export const PROGRAMS: ContentConfig = {
  path: 'programs', title: 'Programmes BeCare', text: 'Chaque programme a sa page, avec son prix, ses dates et ses images. Le bouton « Programme BeCare » apparaît sur l’accueil dès qu’un programme publié n’est pas terminé.', add: 'Ajouter un programme', edit: 'Modifier le programme', empty: 'Aucun programme.',
  common: [
    { key: 'startsOn', label: 'Début du programme', type: 'date', optional: true, help: 'Sans les deux dates, la page affiche « Ouverture bientôt » et personne ne peut candidater.' },
    { key: 'endsOn', label: 'Fin du programme', type: 'date', optional: true, help: 'Les candidatures se ferment seules à la fin de ce jour.' },
    { key: 'price', label: 'Prix payé par le client, en FCFA', type: 'number', optional: true, help: 'Par mois si vous indiquez un nombre de mois, sinon en une fois. Vide : aucun prix affiché.' },
    { key: 'months', label: 'Nombre de mois', type: 'number', min: 1, optional: true },
    { key: 'places', label: 'Nombre de places', type: 'number', min: 1, optional: true, help: 'Une candidature acceptée prend une place. Vide : pas de limite.' },
    { key: 'closed', label: 'Fermer le programme maintenant', type: 'check' },
    { ...cover, label: 'Image principale' }, { key: 'image2Url', label: 'Deuxième image', type: 'image' }, { key: 'image3Url', label: 'Troisième image', type: 'image' },
  ],
  translated: [title, excerpt, { key: 'included', label: 'Ce que le client reçoit', type: 'long', rows: 5, max: 3000, help: LINES }, { key: 'commitments', label: 'Ce que le client fait en échange', type: 'long', rows: 5, max: 3000, help: LINES }, { ...body, label: 'Présentation et conditions' }],
  headline: titled, publicPath: '/programmes/',
  detail: (r) => [r.closed ? 'Fermé' : r.startsOn && r.endsOn ? `Du ${ymd(r.startsOn)} au ${ymd(r.endsOn)}` : 'Dates à choisir', typeof r.price === 'number' && `${fcfa(r.price)}${r.months ? ` par mois pendant ${r.months} mois` : ''}`, r.places && `${r.places} places`].filter(Boolean).join('. '),
};

export const EXPERIENCES = {
  cases: {
    path: 'cases', title: 'Réalisations', text: '', add: 'Ajouter une réalisation', edit: 'Modifier la réalisation', empty: 'Aucune réalisation. Ajoutez un projet mené pour un client : la page Réalisations s’ouvrira dans le menu du site.',
    common: [{ key: 'client', label: 'Client', max: 160, help: 'Demandez son accord avant de publier son nom.' }, { key: 'url', label: 'Lien vers le projet', type: 'url', optional: true, max: 500, help: 'Commence par https://' }, cover],
    translated: [title, excerpt, { ...body, label: 'Récit du projet', help: `Le problème, ce qui a été fait, le résultat. ${PAGE_HELP}` }], headline: titled, detail: (r) => String(r.client), publicPath: '/realisations/',
  },
  figures: {
    path: 'figures', title: 'Chiffres clés', text: '', add: 'Ajouter un chiffre', edit: 'Modifier le chiffre', empty: 'Aucun chiffre. Ajoutez par exemple le nombre de projets menés.',
    common: [{ key: 'value', label: 'Chiffre', max: 20 }], translated: [{ key: 'label', label: 'Ce qu’il compte', max: 80 }],
    headline: (r) => `${r.value} ${r.labelFr}`, detail: (r) => (r.labelEn ? `Anglais : ${r.labelEn}` : 'Anglais à compléter'),
  },
  testimonials: {
    path: 'testimonials', title: 'Témoignages', text: '', add: 'Ajouter un témoignage', edit: 'Modifier le témoignage', empty: 'Aucun témoignage. Recopiez les mots exacts d’un client, avec son accord.',
    common: [{ key: 'author', label: 'Nom', max: 120 }], translated: [{ key: 'role', label: 'Fonction et entreprise', optional: true, max: 160 }, { key: 'quote', label: 'Témoignage', type: 'long', rows: 5, max: 2000 }],
    headline: (r) => String(r.author), detail: (r) => String(r.quoteFr),
  },
} satisfies Record<string, ContentConfig>;
