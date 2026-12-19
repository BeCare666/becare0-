import { pagesFr } from './pages.fr';

/** Textes français. \u00a0 : espace insécable devant « : ; ? ! ». \u2060 : pas de coupure après le trait d'union. Le type Dict en découle\u00a0: en.ts doit avoir exactement les mêmes clés. */
export const fr = {
  pages: pagesFr,
  meta: {
    title: 'BeCare · Digitalisation et automatisation des entreprises',
    description: 'BeCare accompagne les entreprises dans leur digitalisation, leur transition numérique et l’automatisation de leurs tâches répétitives.',
  },
  a11y: { skip: 'Aller au contenu', main: 'Navigation principale', mobile: 'Navigation mobile', openMenu: 'Ouvrir le menu', closeMenu: 'Fermer le menu', language: 'Langue', home: 'BeCare, accueil' },
  cta: { book: 'Prendre rendez-\u2060vous', diagnostic: 'Faire le diagnostic gratuit', bar: 'Diagnostic digital gratuit', all: 'Voir toutes les solutions' },
  nav: {
    home: 'Accueil', menu: 'Menu', book: 'Rendez-vous', diagnostic: 'Diagnostic',
    groups: {
      solutions: {
        title: 'Solutions', feature: ['Par où commencer\u00a0?', 'Une dizaine de questions pour repérer vos priorités.', 'Faire le diagnostic'],
      },
      sectors: {
        title: 'Secteurs', feature: ['Votre métier n’est pas dans la liste\u00a0?', 'Racontez-nous une journée type, nous partons de là.', 'Nous écrire'],
      },
      company: {
        title: 'BeCare', feature: ['Parlons de votre entreprise', 'Un premier échange pour comprendre ce qui vous ralentit.', 'Prendre rendez-\u2060vous'],
        items: {
          about: ['À propos', 'Qui nous sommes'],
          method: ['Notre méthode', 'Cinq étapes, du terrain à l’autonomie'],
          work: ['Réalisations', 'Ce que nous avons mis en place'],
          trainings: ['Formations', 'Apprendre avec nous'],
          resources: ['Ressources', 'Guides et conseils pratiques'],
          faq: ['Questions fréquentes', 'Les réponses avant de se lancer'],
          contact: ['Contact', 'Nous écrire'],
        },
      },
    },
  },
  hero: {
    title: 'Votre entreprise avance.\nVos tâches répétitives, on s’en charge.',
    text: 'BeCare aide les entreprises à passer au numérique et à automatiser ce qui leur prend du temps\u00a0: factures, relances, rapports, réponses aux clients.',
  },
  flow: {
    label: 'Exemples d’automatisations', trigger: 'Déclencheur', auto: 'Automatique', human: 'Vous décidez',
    items: [
      { tab: 'Facture', steps: ['Une facture arrive par email', 'Le montant et l’échéance sont lus', 'La dépense est classée en comptabilité', 'Vous validez le paiement'] },
      { tab: 'Relance', steps: ['Un paiement dépasse son échéance', 'Un rappel poli part au client', 'Sans réponse, un second rappel suit', 'Vous appelez seulement si besoin'] },
      { tab: 'Rapport', steps: ['Vendredi, 17 h', 'Les ventes de la semaine sont réunies', 'Le rapport est mis en page', 'Vous le lisez, il est prêt'] },
    ],
  },
  problems: {
    title: 'Vous vous reconnaissez\u00a0?',
    text: 'Si l’une de ces phrases vous parle, il y a du temps à récupérer.',
    items: [
      ['On ressaisit les mêmes chiffres dans trois fichiers.', 'Automatisation'],
      ['Pour savoir où en est un dossier, il faut appeler quelqu’un.', 'Digitalisation'],
      ['Les relances clients partent quand on y pense.', 'Automatisation'],
      ['On a acheté un logiciel que personne n’utilise.', 'Formation et suivi'],
      ['Le rapport du mois nous prend deux jours.', 'Automatisation'],
      ['On veut se digitaliser, mais par où commencer\u00a0?', 'Diagnostic digital'],
    ],
  },
  offers: {
    title: 'Comment nous vous accompagnons',
    text: 'Chacune se suffit à elle-même. Ensemble, elles forment un parcours complet.',
    more: 'En savoir plus',
  },
  automation: {
    title: 'Ce qui peut se faire sans vous',
    text: 'L’IA sait maintenant lire un document, résumer un message et préparer une réponse. Voici où cela aide, service par service.',
    items: [
      ['Ventes', 'Un devis sans réponse est relancé. Chaque demande est classée et confiée à la bonne personne.'],
      ['Service client', 'Les questions simples reçoivent une réponse tout de suite. Les autres arrivent à votre équipe, déjà résumées.'],
      ['Comptabilité', 'Les factures sont lues et classées. Les impayés reçoivent un rappel poli.'],
      ['Stocks', 'Un produit bientôt épuisé déclenche une alerte et une commande à valider.'],
      ['Ressources humaines', 'Les demandes de congé suivent leur circuit. Le dossier d’un nouvel arrivant se prépare seul.'],
      ['Direction', 'Les chiffres de la semaine sont réunis et mis en page, prêts à lire.'],
    ],
    more: 'Voir comment nous automatisons',
  },
  whatsapp: { label: 'Écrire sur WhatsApp', message: 'Bonjour BeCare, je vous écris depuis votre site.' },
  before: {
    title: 'Une même commande, deux journées',
    text: 'Exemple d’un commerce qui reçoit une commande par WhatsApp. Changez de mode pour voir ce qui reste à faire à la main.',
    manual: 'À la main', automated: 'Automatisé', you: 'À faire', done: 'Se fait seul', left: 'gestes à faire', leftOne: 'geste à faire',
    steps: ['Lire le message du client', 'Vérifier le stock', 'Recopier la commande', 'Préparer la facture', 'Envoyer la facture', 'Prévenir le livreur', 'Valider la commande'],
  },
  method: {
    title: 'Du terrain à l’autonomie',
    text: 'Nous partons de votre quotidien, pas d’un catalogue de logiciels.',
    steps: [
      ['Écouter', 'Nous passons du temps avec les personnes qui font le travail.'],
      ['Cartographier', 'Chaque étape est mise à plat\u00a0: qui fait quoi, avec quel outil.'],
      ['Prioriser', 'Vous choisissez les chantiers, en commençant par le plus utile.'],
      ['Mettre en place', 'Nous avançons par petites étapes que vos équipes testent.'],
      ['Transmettre', 'Formation, guides et suivi, jusqu’à ce que vous soyez autonomes.'],
    ],
  },
  diagnostic: {
    title: 'Où en est votre entreprise\u00a0?',
    text: 'Répondez à une dizaine de questions. Vous obtenez un score, vos priorités et une première piste d’action.',
    sample: 'Exemple de question', question: 'Comment suivez-vous vos factures impayées\u00a0?',
    options: ['Sur papier ou de mémoire', 'Dans un tableau', 'Dans un logiciel', 'Les relances partent seules'],
    note: 'Gratuit. Le calcul suit des règles fixes, sans IA.',
  },
  faq: {
    title: 'Avant de se lancer',
  },
  final: { title: 'Quelle tâche aimeriez-\u2060vous ne plus jamais faire\u00a0?', text: 'Racontez-la-nous. C’est souvent le meilleur point de départ.' },
  footer: { tagline: 'Digitalisation, transition numérique et automatisation pour les entreprises.', rights: 'Tous droits réservés.', space: 'Espace client', legal: 'Mentions légales', privacy: 'Confidentialité' },
  notFound: { title: 'Page introuvable', text: 'L’adresse est peut-être incomplète, ou la page a changé de place.', back: 'Retour à l’accueil' },
};

type Widen<T> = T extends string ? string : { [K in keyof T]: Widen<T[K]> };
export type Dict = Widen<typeof fr>;
export type PagesDict = Dict['pages'];
