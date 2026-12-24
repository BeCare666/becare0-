import { pagesFr } from './pages.fr';

/** Textes français. \u00a0 : espace insécable devant « : ; ? ! ». \u2060 : pas de coupure après le trait d'union. Le type Dict en découle\u00a0: en.ts doit avoir exactement les mêmes clés. */
export const fr = {
  pages: pagesFr,
  meta: {
    title: 'BeCare · Outils web et mobiles, automatisation des tâches pour PME',
    description: 'Création de site web, boutique en ligne, application mobile et automatisation des tâches pour les entreprises de tous les pays, à distance. Vous gardez la décision.',
  },
  a11y: { skip: 'Aller au contenu', main: 'Navigation principale', mobile: 'Navigation mobile', openMenu: 'Ouvrir le menu', closeMenu: 'Fermer le menu', language: 'Langue', home: 'BeCare, accueil' },
  cta: {
    book: 'Prendre rendez-\u2060vous', diagnostic: 'Faire le diagnostic gratuit', bar: 'Diagnostic digital gratuit', all: 'Voir toutes les solutions',
    needTool: 'J’ai besoin d’un outil web ou mobile', needAuto: 'Je veux automatiser mes tâches', quick: 'Faire le diagnostic gratuit (3 min)',
    program: 'Programme BeCare', whatsapp: 'Écrire sur WhatsApp', invoice: 'Diagnostic facture électronique gratuit (15 min)', pricing: 'Voir les tarifs',
  },
  nav: {
    links: { home: 'Accueil', work: 'Réalisations', pricing: 'Tarifs', resources: 'Ressources' },
    more: 'Aussi',
    offers: {
      invoice: ['Facture électronique', 'Se préparer sans tout changer'],
      commerce: ['Commerce', 'De la commande au rapport du lundi'],
      schools: ['Écoles', 'Inscriptions, scolarité, reçus'],
      firms: ['Cabinets', 'Rendez-vous, devis, factures'],
      automation: ['Automatisation', 'Les tâches répétitives se font sans vous'],
      platforms: ['Plateformes web et mobiles', 'Site, boutique ou outil sur mesure'],
      training: ['Formation', 'L’IA au travail, en une journée'],
      app: ['Application mobile', 'Pour vos clients et vos équipes'],
    },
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
    title: 'Votre entreprise tourne.\nMême quand vous n’êtes pas là.',
    text: 'Nous construisons vos outils web et mobiles et automatisons ce qui se répète\u00a0: commandes, factures, relances, rapports. Vous gardez la décision.',
    scene: 'Illustration animée\u00a0: emails, factures, messages et commandes entrent dans un réseau numérique et en ressortent traités.',
  },
  flow: {
    label: 'Exemples d’automatisations', trigger: 'Déclencheur', auto: 'Automatique', human: 'Vous décidez',
    items: [
      { tab: 'Facture', steps: ['Une facture arrive par email', 'Le montant et l’échéance sont lus', 'La dépense est classée en comptabilité', 'Vous validez le paiement'] },
      { tab: 'Relance', steps: ['Un paiement dépasse son échéance', 'Un rappel poli part au client', 'Sans réponse, un second rappel suit', 'Vous appelez seulement si besoin'] },
      { tab: 'Rapport', steps: ['Vendredi, 17 h', 'Les ventes de la semaine sont réunies', 'Le rapport est mis en page', 'Vous le lisez, il est prêt'] },
      { tab: 'Commande en ligne', steps: ['Un client commande sur le site', 'Il paie par carte ou par paiement mobile', 'La facture lui est envoyée', 'Le livreur est prévenu'] },
    ],
  },
  invoice: {
    title: 'Facture électronique : soyez prêts sans changer toute votre organisation.',
    text: 'BeCare relie vos commandes, votre caisse ou votre logiciel à la facturation exigée, puis automatise la suite\u00a0: envoi au client, relances, rapports.',
    guide: 'Comprendre et se préparer',
    legal: 'Informations réglementaires à vérifier auprès de l’administration fiscale de votre pays.',
  },
  build: {
    title: 'Ce que nous construisons',
    items: [
      ['Un site professionnel qui répond aux clients', 'Ils trouvent la réponse sans attendre l’ouverture.'],
      ['Une boutique en ligne avec paiement intégré', 'Carte ou paiement mobile : la commande est payée avant que vous la prépariez.'],
      ['Une plateforme ou une application sur mesure', 'Votre équipe travaille au même endroit, même sur téléphone.'],
      ['L’automatisation de vos outils existants', 'Vous gardez vos habitudes, sans rien recopier.'],
    ],
  },
  trades: {
    title: 'Votre métier, de bout en bout',
    items: [
      ['Commerce et distribution', 'De la commande WhatsApp au rapport du lundi.'],
      ['Écoles privées', 'De l’inscription en ligne au tableau de bord du directeur.'],
      ['Cabinets et services', 'Du rendez-\u2060vous au rapport mensuel.'],
    ],
  },
  commitments: {
    title: 'Nos engagements',
    items: ['Premier échange sous 24\u00a0h', 'Première automatisation en 30\u00a0jours', 'Résultat mesuré avant\u00a0/\u00a0après'],
  },
  training: {
    title: 'Formation IA au travail', text: 'Une journée, des usages concrets pour votre équipe, et les règles de sécurité des données.', more: 'Découvrir la formation',
  },
  platform: {
    title: 'La plateforme, en marche', pause: 'Mettre l’animation en pause', play: 'Lancer l’animation',
    note: 'Écrans réels de la plateforme BeCare, avec des données d’exemple.',
    items: [
      ['Diagnostic', 'Une dizaine de questions, un score, vos priorités.'],
      ['Devis', 'Accepté et réglé en ligne.'],
      ['Espace client', 'Chaque étape suivie en direct.'],
      ['Pilotage', 'Demandes, rendez-vous et projets au même endroit.'],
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
    more: 'En savoir plus',
  },
  automation: {
    title: 'Ce qui peut se faire sans vous',
    items: [
      ['Ventes', 'Devis relancés'],
      ['Service client', 'Réponses simples envoyées'],
      ['Comptabilité', 'Factures lues et classées'],
      ['Stocks', 'Alertes avant la rupture'],
      ['Ressources humaines', 'Congés validés en ligne'],
      ['Direction', 'Rapport prêt chaque semaine'],
    ],
    more: 'Voir comment nous automatisons',
  },
  whatsapp: { label: 'Écrire sur WhatsApp', message: 'Bonjour BeCare, je souhaite automatiser / créer un outil pour mon entreprise.' },
  before: {
    title: 'Une même commande, deux journées',
    text: 'Une commande arrive par WhatsApp. Changez de mode.',
    manual: 'À la main', automated: 'Automatisé', you: 'À faire', done: 'Se fait seul', left: 'gestes à faire', leftNone: 'geste à faire',
    steps: ['Lire le message du client', 'Vérifier le stock', 'Recopier la commande', 'Préparer la facture', 'Envoyer la facture', 'Prévenir le livreur', 'Valider la commande'],
    autoSteps: ['Commande passée sur le site ou l’application du client', 'Stock vérifié', 'Commande enregistrée', 'Facture préparée', 'Facture envoyée', 'Livreur prévenu', 'Commande validée selon vos règles'],
  },
  method: {
    title: 'Du terrain à l’autonomie',
    receive: 'Vous recevez',
    steps: [
      ['Écouter', 'Nous regardons une vraie journée de travail, avec vos équipes.', 'Le compte rendu de ce qui vous ralentit'],
      ['Cartographier', 'Chaque étape est dessinée\u00a0: qui fait quoi, et où l’on recopie.', 'La carte de vos processus'],
      ['Prioriser', 'Nous classons les tâches par temps gagné et par effort.', 'La liste des priorités et un devis'],
      ['Mettre en place', 'Vos équipes essaient chaque version avant la suivante.', 'Vos outils en service et testés'],
      ['Transmettre', 'Nous formons les personnes qui utiliseront l’outil.', 'La formation de l’équipe et le rapport avant\u00a0/\u00a0après'],
    ],
  },
  diagnostic: {
    title: 'Où en est votre entreprise\u00a0?',
    text: 'Une dizaine de questions, un score, vos priorités.',
    sample: 'Exemple de question', question: 'Comment suivez-vous vos factures impayées\u00a0?',
    options: ['Sur papier ou de mémoire', 'Dans un tableau', 'Dans un logiciel', 'Les relances partent seules'],
    note: 'Gratuit. Le calcul suit des règles fixes, sans IA.',
  },
  faq: {
    title: 'Avant de se lancer',
  },
  final: { title: 'Quelle tâche aimeriez-\u2060vous ne plus jamais faire\u00a0?', text: 'Racontez-la-nous. C’est souvent le meilleur point de départ.' },
  footer: { tagline: 'Outils web et mobiles, automatisation des tâches répétitives. Vous gardez la décision.', countries: 'International', where: 'Nous travaillons avec des entreprises de tous les pays.', remote: 'En visio et sur WhatsApp, en français et en anglais.', rights: 'Tous droits réservés.', space: 'Espace client', legal: 'Mentions légales', privacy: 'Confidentialité' },
  notFound: { title: 'Page introuvable', text: 'L’adresse est peut-être incomplète, ou la page a changé de place.', back: 'Retour à l’accueil' },
};

type Widen<T> = T extends string ? string : { [K in keyof T]: Widen<T[K]> };
export type Dict = Widen<typeof fr>;
export type PagesDict = Dict['pages'];
