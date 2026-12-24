/** Textes propres aux pages intérieures. Même règle que fr.ts pour les espaces insécables. */
import { storiesFr } from './stories.fr';

export const pagesFr = {
  stories: storiesFr,
  story: {
    before: 'Avant', after: 'Après', example: 'Exemple', prices: 'Le prix', pricesText: 'Prix de départ. Le devis est fixé après un premier échange.', status: 'Statut',
    invoiceStatus: '[À CONFIRMER : statut d’agrément / partenaire homologué]', legal: 'Informations réglementaires à vérifier auprès de l’administration fiscale de votre pays.', trainingPrice: 'À partir de [À COMPLÉTER : prix de la journée de formation]',
  },
  pricing: {
    title: 'Des prix clairs, avant de commencer', text: 'Chaque prix est un point de départ. Vous recevez un devis détaillé et vous gardez la décision.',
    metaTitle: 'Tarifs : site web, application et automatisation', metaText: 'Prix de la création de site web, de la boutique en ligne, de l’application mobile et de l’automatisation des tâches pour PME, en euros et en FCFA.',
    currency: 'Devise', from: 'À partir de', free: 'Gratuit', month: 'par mois', start: 'Commencer', projects: 'Automatisation', tools: 'Outils web et mobiles', plans: 'Suivi après la livraison',
    items: {
      express: ['Diagnostic express', 'Un premier état des lieux et vos priorités.', '0', '0'],
      audit: ['Audit approfondi', 'Votre situation étudiée avec vous. Montant déduit si vous signez un projet.', '150000', '250'],
      sprint: ['Sprint automatisation', 'Une tâche automatisée en 30 jours.', '400000', '1200'],
      pack: ['Pack automatisation', 'De 3 à 5 tâches automatisées et reliées entre elles.', '1500000', '4000'],
      site: ['Site professionnel qui travaille', 'Il répond à vos clients et vous transmet leurs demandes.', '600000', '1200'],
      shop: ['Boutique ou plateforme de commande', 'Vos clients commandent et paient en ligne.', '1200000', '2500'],
      custom: ['Plateforme ou application sur mesure', 'Pour un besoin qu’aucun outil existant ne couvre. Sur devis.', '3000000', '5000'],
      essential: ['Essentiel', 'Pour garder vos outils en service. [À COMPLÉTER : contenu de la formule]', '50000', '200'],
      steering: ['Pilotage', 'Pour suivre les résultats et ajuster. [À COMPLÉTER : contenu de la formule]', '150000', '350'],
      partner: ['Partenaire', 'Pour continuer à automatiser, mois après mois. [À COMPLÉTER : contenu de la formule]', '400000', '800'],
    },
    termsTitle: 'Bon à savoir',
    terms: ['Un acompte de 50 % est demandé au démarrage.', 'Vous payez par carte, par virement ou par paiement mobile (Mobile Money).', 'Les prix ne comprennent pas les coûts des outils tiers, sauf mention contraire.', 'Les prix en FCFA et en euros correspondent à deux grilles distinctes : ce n’est pas une conversion.'],
  },
  topics: { invoice: 'Diagnostic facture électronique gratuit (15 min)', audit: 'Audit gratuit de votre présence en ligne' },
  back: 'Retour', otherSolutions: 'Les autres solutions', otherSectors: 'Les autres secteurs', unavailable: 'Ce contenu est momentanément indisponible. Réessayez dans un instant.',
  aside: { title: 'En parler avec nous', text: 'Décrivez votre situation en quelques lignes. C’est suffisant pour un premier échange.' },
  solutions: { title: 'Des solutions qui partent de votre quotidien', text: 'Plusieurs façons d’intervenir, selon l’endroit où vous en êtes. Vous pouvez commencer par n’importe laquelle.' },
  sectors: { title: 'Chaque métier a ses gestes répétitifs', text: 'Voici ce que nous regardons en premier, selon votre activité.' },
  method: {
    title: 'Cinq étapes, du terrain à l’autonomie', text: 'La même méthode pour une équipe de trois personnes ou pour une institution. Seule la taille des étapes change.',
    you: 'Votre part', result: 'Ce que vous avez à la fin',
    steps: [
      ['Écouter', 'Nous passons du temps avec les personnes qui font le travail. Nous regardons leurs gestes, leurs fichiers et leurs contournements, sans juger.', 'Nous ouvrir la porte et prévenir vos équipes.', 'Une description fidèle de la situation.'],
      ['Cartographier', 'Chaque étape est mise à plat : qui fait quoi, avec quel outil, et où l’information se perd ou se répète.', 'Relire et corriger ce que nous avons compris.', 'Un schéma que tout le monde peut lire.'],
      ['Prioriser', 'Nous classons les chantiers par gain et par effort. Certains ne valent pas la peine, et nous le disons.', 'Choisir par quoi commencer.', 'Une feuille de route et un devis.'],
      ['Mettre en place', 'Nous avançons par petites étapes. Chaque version est essayée par vos équipes avant de passer à la suivante.', 'Tester et dire ce qui ne va pas.', 'Un outil utilisé, pas seulement livré.'],
      ['Transmettre', 'Nous formons les équipes, laissons des guides courts et faisons le point après quelques semaines d’usage.', 'Désigner une personne référente.', 'Une équipe capable de continuer sans nous.'],
    ],
  },
  about: {
    title: 'Nous aidons les entreprises à tourner sans tout porter elles-mêmes',
    text: 'Nous construisons des outils web et mobiles et nous automatisons ce qui se répète. Vous gardez la décision.',
    metaTitle: 'À propos : qui est derrière BeCare', founderTitle: 'Le fondateur', founder: { name: '[À COMPLÉTER : nom du fondateur]', role: '[À COMPLÉTER : fonction]', bio: '[À COMPLÉTER : parcours, en quelques phrases]', photo: '[À COMPLÉTER : photo]' },
    missionTitle: 'Notre mission', mission: 'Rendre aux dirigeants et à leurs équipes le temps que prennent les tâches répétitives, avec des outils simples que chacun utilise vraiment.',
    whereTitle: 'Où et comment nous travaillons',
    where: [['Partout', 'Nous travaillons avec des entreprises de tous les pays, en français et en anglais.'], ['À distance', 'Des rendez-vous en visio et des échanges rapides sur WhatsApp.'], ['Nos heures', 'Nous travaillons en GMT+1. Lors d’une réservation, l’heure de votre pays s’affiche aussi.']],
    beliefsTitle: 'Ce qui guide notre travail',
    beliefs: [
      ['Le besoin avant l’outil', 'Nous ne vendons pas un logiciel. Nous cherchons ce qui vous fait gagner du temps, même si la réponse est de ne rien acheter.'],
      ['L’humain garde la main', 'Une automatisation prépare, trie et rappelle. Les décisions qui engagent votre entreprise restent les vôtres.'],
      ['Des mots simples', 'Si nous ne pouvons pas expliquer une solution sans jargon, c’est qu’elle n’est pas encore prête.'],
      ['L’autonomie comme but', 'Un projet réussi est un projet que vos équipes font vivre elles-mêmes.'],
    ],
    team: 'L’équipe',
  },
  trainings: { title: 'Formations', text: 'Des formations courtes et pratiques, pour avancer par vous-même.', empty: 'Aucune formation n’est ouverte pour le moment.', others: 'Les autres formations', join: 'Demander une place', joinText: 'Laissez vos coordonnées. Nous vous répondons avec les dates et les modalités.' },
  programs: {
    title: 'Programmes BeCare', text: 'Des aides de BeCare pour les entreprises qui veulent avancer, même avec un budget limité.', empty: 'Aucun programme n’est ouvert pour le moment.', others: 'Les autres programmes',
    status: { soon: 'Ouverture bientôt', open: 'Candidatures ouvertes', full: 'Complet', closed: 'Terminé' },
    price: 'Votre participation', month: 'par mois', during: 'Pendant {n} mois, soit {total} au total', once: 'En une seule fois', about: 'environ {eur}',
    dates: 'Dates du programme', datesText: 'Du {from} au {to}', datesSoon: 'Annoncées bientôt', places: 'Places', placesText: '{left} sur {n} disponibles',
    included: 'Ce que vous recevez', commitments: 'Ce que vous faites en échange',
    join: 'Participer au programme', joinText: 'Présentez votre entreprise et votre besoin. Nous étudions chaque candidature avant de vous répondre. Vous ne payez rien aujourd’hui.',
    message: 'Votre entreprise et votre besoin', hint: 'Par exemple : votre activité, votre ville, ce que vous voulez mettre en place et pourquoi.',
    terms: 'J’ai lu les conditions du programme et j’accepte les engagements demandés.', send: 'Envoyer ma candidature', conflict: 'Les candidatures viennent de fermer.',
    sentTitle: 'Candidature envoyée', sentText: 'Merci. Nous étudions votre demande et nous vous répondrons à l’adresse indiquée.',
    notOpen: { soon: 'Les candidatures ne sont pas encore ouvertes. Écrivez-nous pour être prévenu.', full: 'Toutes les places sont prises. Écrivez-nous pour être prévenu du prochain programme.', closed: 'Ce programme est terminé. Écrivez-nous pour connaître le prochain.' },
    write: 'Nous écrire', share: 'Partager ce programme', shareText: 'BeCare aide les entreprises à financer leur projet numérique :',
  },
  price: { label: 'Prix', from: 'À partir de', quote: 'Sur devis', duration: 'Durée' },
  landing: { diagnostic: 'Faire le diagnostic gratuit', booking: 'Prendre rendez-vous', contact: 'Nous écrire' },
  work: {
    title: 'Nos réalisations', text: 'Le problème, ce que nous avons mis en place et le résultat. Rien d’autre.', metaTitle: 'Réalisations : sites, plateformes et automatisations', empty: 'Aucune réalisation n’est encore publiée.', visit: 'Voir le projet', client: 'Client', all: 'Voir les réalisations',
    parts: ['Problème', 'Ce que nous avons mis en place', 'Résultat chiffré', 'Témoignage'],
    own: {
      name: 'La plateforme BeCare', sector: 'Services aux entreprises', country: 'International', result: '[À COMPLÉTER : résultat chiffré]',
      excerpt: 'Diagnostic, rendez-vous, devis, paiement et suivi de projet au même endroit.',
      study: ['Les demandes, les rendez-vous, les devis et les paiements devaient se suivre sans rien recopier d’un outil à l’autre.', 'Une plateforme complète, en français et en anglais : diagnostic en ligne, prise de rendez-vous, devis accepté et réglé en ligne, reçus, espace client et tableau de pilotage.', '[À COMPLÉTER : résultat chiffré, avant / après]', '[À COMPLÉTER : témoignage, nom et fonction]'],
    },
    next: { name: '[À COMPLÉTER : nom du projet]', sector: '[À COMPLÉTER : secteur]', country: '[À COMPLÉTER : pays]', result: '[À COMPLÉTER : résultat]', excerpt: '[À COMPLÉTER : capture et résumé du projet]', study: ['[À COMPLÉTER : le problème du client]', '[À COMPLÉTER : ce que nous avons mis en place]', '[À COMPLÉTER : résultat chiffré, avant / après]', '[À COMPLÉTER : témoignage, nom et fonction]'] },
  },
  resources: { title: 'Ressources', text: 'Des guides courts, à utiliser avec ou sans nous.', empty: 'Aucun article n’est encore publié.', read: 'Lire le guide', published: 'Publié le', others: 'À lire aussi' },
  faq: { title: 'Questions fréquentes', text: 'Il manque la vôtre ? Posez-la-nous directement.' },
  testimonials: 'Ils en parlent',
  figures: 'BeCare en chiffres',
  form: {
    name: 'Nom', email: 'Email', phone: 'Téléphone', company: 'Entreprise', optional: 'facultatif', subject: 'Sujet', choose: 'Choisir un sujet', other: 'Autre demande',
    consent: 'J’accepte que BeCare utilise ces informations pour me répondre.', privacy: 'Lire la politique de confidentialité', sending: 'Envoi en cours…',
    errors: { network: 'L’envoi n’a pas abouti : connexion impossible. Vos informations sont conservées, réessayez.', many: 'Trop d’envois en peu de temps. Patientez une minute, puis réessayez.', invalid: 'Vérifiez les champs : une information est incomplète ou incorrecte.', other: 'L’envoi n’a pas abouti. Vos informations sont conservées, réessayez.' },
  },
  contact: {
    title: 'Écrivez-nous', text: 'Décrivez ce qui vous ralentit. Inutile de connaître la solution, ni les termes techniques.',
    direct: 'Nous joindre directement', hoursTitle: 'Horaires', hours: '[À COMPLÉTER : jours et heures d’ouverture] (GMT+1)', gabonTitle: 'Autre numéro', gabon: '[À COMPLÉTER : autre numéro]', message: 'Message', hint: 'Par exemple : la tâche concernée, qui s’en occupe et à quelle fréquence.',
    send: 'Envoyer le message', sentTitle: 'Message envoyé', sentText: 'Merci. Votre message est bien arrivé, nous vous répondrons à l’adresse indiquée.', again: 'Envoyer un autre message',
  },
  diagnostic: {
    title: 'Où en est votre entreprise ?', meta: 'Diagnostic digital gratuit', text: 'Dix questions sur votre quotidien. À la fin, un score, vos priorités et une première piste d’action.',
    how: [
      ['Dix questions, une réponse par question', 'Choisissez ce qui ressemble le plus à votre situation. Il n’y a pas de mauvaise réponse.'],
      ['Vos coordonnées avant le résultat', 'Votre nom et votre email nous permettent de vous envoyer le résultat et d’en reparler avec vous.'],
      ['Un calcul transparent', 'Chaque réponse vaut de 0 à 3 points, selon des règles fixes et sans IA. C’est un point de départ, pas un audit.'],
    ],
    start: 'Commencer', progress: 'Question {n} sur {total}', last: 'Dernière étape', previous: 'Question précédente',
    contactTitle: 'Où envoyer votre résultat ?', contactText: 'Il s’affiche aussi ici, tout de suite après.', sector: 'Secteur', chooseSector: 'Choisir un secteur', otherSector: 'Autre secteur', submit: 'Voir mon résultat',
    score: 'Votre score', priorities: 'Par où commencer', solution: 'Voir la solution', none: 'Vous avez choisi la réponse la plus avancée partout. Un échange permettra de voir s’il reste des gestes à automatiser.',
    nextTitle: 'En parler de vive voix', nextText: 'Nous repartons de vos réponses pour choisir le premier chantier ensemble.', restart: 'Refaire le diagnostic',
  },
  booking: {
    title: 'Prenons le temps d’en parler', meta: 'Prendre rendez-vous', text: 'Un premier échange pour comprendre ce qui vous ralentit et voir si nous pouvons vous aider.',
    loading: 'Recherche des créneaux libres…', when: 'Quand ?', zoneNote: 'Les heures sont en GMT+1. Votre heure locale s’affiche dès que vous choisissez un créneau.', zone: 'GMT+1', local: 'Chez vous, il sera', day: 'Choisir un jour', time: 'Choisir une heure', moreDays: 'Voir plus de dates',
    noSlots: 'Aucun créneau n’est ouvert à la réservation pour le moment. Indiquez vos disponibilités : nous vous proposerons une date.',
    you: 'Vous', message: 'Ce dont vous aimeriez parler', messageHint: 'Quelques mots suffisent pour préparer l’échange.', availability: 'Vos disponibilités', availabilityHint: 'Par exemple : le mardi matin ou le jeudi après 15 h. Ajoutez ce dont vous aimeriez parler.',
    submit: 'Demander ce rendez-vous', pick: 'Choisissez un jour, puis une heure.', taken: 'Ce créneau vient d’être pris. Choisissez-en un autre, vos informations sont conservées.',
    sentTitle: 'Demande envoyée', sentText: 'Ce n’est pas encore une confirmation : nous vous écrivons à l’adresse indiquée pour confirmer.', home: 'Retour à l’accueil',
  },
  quote: {
    meta: 'Votre devis', title: 'Devis', for: 'Pour', sent: 'Envoyé le', valid: 'Valable jusqu’au',
    expired: 'Ce devis n’est plus valable. Contactez-nous pour le mettre à jour.', cancelled: 'Ce devis a été annulé. Contactez-nous si vous avez une question.',
    item: 'Désignation', amount: 'Montant', deduction: 'Diagnostic approfondi déjà réglé', support: 'Part prise en charge par BeCare', total: 'Total', notes: 'Conditions',
    plan: 'Échéancier', onAccept: 'À l’acceptation', due: 'Avant le', paid: 'Réglé', left: 'Reste à régler',
    acceptTitle: 'Votre accord', accept: 'J’ai lu ce devis et j’en accepte le contenu et les conditions.', acceptButton: 'Accepter le devis', accepted: 'Devis accepté le',
    payTitle: 'Régler', online: 'Payer {amount} en ligne', onlineNote: 'Mobile Money ou carte bancaire, avec FeexPay. Le paiement est vérifié auprès de FeexPay avant d’être enregistré.',
    transfer: 'Par virement', cash: 'En espèces', cashText: 'Écrivez-nous pour convenir d’un rendez-vous. Un reçu vous est envoyé dès l’enregistrement.',
    done: 'Tout est réglé. Merci pour votre confiance.', receipts: 'Vos reçus', receipt: 'Voir le reçu', print: 'Imprimer',
    loading: 'Chargement…', notFound: 'Ce lien ne correspond à aucun devis. Vérifiez qu’il est complet.',
    paying: 'Paiement en cours…', failed: 'Le paiement n’a pas été confirmé. Si votre compte a été débité, ne payez pas une seconde fois : écrivez-nous avec la référence FeexPay, nous vérifierons.',
    unavailable: 'Le paiement en ligne n’est pas encore disponible. Vous pouvez régler par virement ou en espèces.', error: 'L’opération n’a pas abouti. Réessayez dans un instant.',
    private: 'Ce lien vous est personnel : ne le partagez pas.',
    retry: 'Réessayer',
  },
  deep: {
    meta: 'Diagnostic approfondi', title: 'Diagnostic approfondi', text: 'Pour aller plus loin que le questionnaire gratuit : nous étudions votre situation avec vous.',
    price: 'Prix', deduction: 'Si vous poursuivez avec nous, {amount} sont déduits de votre premier devis.',
    formTitle: 'Commander', formText: 'Laissez vos coordonnées, puis réglez en ligne. Nous vous contactons pour fixer la suite.',
    message: 'Votre situation', hint: 'Quelques lignes sur votre activité et ce que vous aimeriez améliorer.', submit: 'Commander et payer',
    unavailable: 'Le diagnostic approfondi n’est pas proposé pour le moment. Vous pouvez faire le diagnostic gratuit ou nous écrire.',
    free: 'Faire le diagnostic gratuit',
    orderTitle: 'Votre commande', pending: 'Paiement en attente', pay: 'Payer {amount}', paidTitle: 'Commande réglée', paidText: 'Merci. Nous vous contactons à l’adresse indiquée pour fixer la suite.',
    doneTitle: 'Diagnostic réalisé', cancelledTitle: 'Commande annulée', notFound: 'Ce lien ne correspond à aucune commande. Vérifiez qu’il est complet.',
    teaserTitle: 'Aller plus loin', teaserText: 'Un diagnostic approfondi, mené avec vous.', teaserCta: 'Découvrir le diagnostic approfondi',
  },
  receipt: {
    meta: 'Reçu', title: 'Reçu', number: 'N°', date: 'Date du paiement', from: 'Émis par', to: 'Reçu de', object: 'Objet', amount: 'Montant reçu',
    method: 'Moyen de paiement', methods: { FEEXPAY: 'Paiement en ligne (FeexPay)', TRANSFER: 'Virement', CASH: 'Espèces' }, quote: 'Devis', deep: 'Diagnostic approfondi',
    print: 'Imprimer ou enregistrer en PDF', notFound: 'Ce lien ne correspond à aucun reçu. Vérifiez qu’il est complet.',
  },
  unsubscribe: {
    meta: 'Désinscription', title: 'Ne plus recevoir de message de BeCare',
    text: 'Confirmez pour que l’adresse {email} ne reçoive plus de message de prospection de BeCare.', confirm: 'Confirmer la désinscription',
    done: 'C’est fait : l’adresse {email} ne recevra plus de message de prospection de BeCare.',
    notFound: 'Ce lien ne correspond à aucune adresse. Vérifiez qu’il est complet.',
  },
  space: {
    title: 'Espace client', intro: 'Saisissez l’adresse email que vous utilisez avec BeCare. Nous vous envoyons un lien de connexion, sans mot de passe.', email: 'Votre email', ask: 'Recevoir mon lien',
    sent: 'Si un projet est suivi avec cette adresse, un email vient de partir. Le lien qu’il contient est valable 30 minutes et ne sert qu’une fois.',
    enter: 'Entrer dans mon espace', enterText: 'Votre lien est prêt. Vous resterez connecté 30 jours sur cet appareil.', used: 'Ce lien a expiré ou a déjà servi.', again: 'Demander un nouveau lien',
    loading: 'Chargement…', missing: 'Ce projet n’existe pas, ou il n’est pas lié à votre adresse.', retry: 'Réessayer', back: 'Tous mes projets', logout: 'Se déconnecter',
    projects: 'Vos projets', quotes: 'Vos devis', receipts: 'Vos reçus', see: 'Ouvrir', progress: 'Étapes terminées : {done} sur {total}', closed: 'Projet terminé', live: 'Cette page se met à jour toute seule.',
    quoteStatus: { SENT: 'à accepter', ACCEPTED: 'accepté', PAID: 'payé', CANCELLED: 'annulé' },
    steps: 'Étapes', due: 'prévu pour le', approved: 'Validée par vous le', status: { TODO: 'À venir', DOING: 'En cours', REVIEW: 'À valider par vous', DONE: 'Terminée' },
    approve: 'Valider cette étape', approveNote: 'Nous gardons la date de votre accord. L’étape ne pourra plus être modifiée.', approveConfirm: 'Je valide', change: 'Demander une correction', changeLabel: 'Que faut-il corriger ?', changeSend: 'Envoyer ma demande', cancel: 'Annuler',
    thread: {
      title: 'Échanges', label: 'Écrire à l’équipe', hint: 'JPG, PNG, WebP, PDF, Word, Excel ou PowerPoint. 5 fichiers au plus, 10 Mo chacun.', attach: 'Joindre un fichier', files: 'Fichiers à envoyer', remove: 'Retirer',
      send: 'Envoyer', sending: 'Envoi en cours…', empty: 'Aucun message pour le moment.', download: 'Télécharger', tooBig: '« {name} » dépasse 10 Mo.', tooMany: 'Vous pouvez joindre 5 fichiers au plus par message.',
    },
    errors: { many: 'Trop d’essais. Patientez une minute, puis réessayez.', size: 'Un des fichiers dépasse 10 Mo.', invalid: 'Vérifiez votre message ou le format de vos fichiers.', other: 'Cela n’a pas fonctionné. Vérifiez votre connexion, puis réessayez.' },
  },
  legal: {
    title: 'Mentions légales', metaText: 'Éditeur du site BeCare, hébergement et propriété intellectuelle.', publisher: 'Éditeur du site', hosting: 'Hébergement', rights: 'Propriété intellectuelle',
    fields: { name: 'Nom', form: 'Forme juridique', rccm: 'RCCM', ifu: 'IFU', address: 'Adresse', director: 'Responsable de la publication' },
    hostingText: 'Le site est hébergé par Vercel Inc. (vercel.com). Son interface de programmation est hébergée par Render (render.com) et sa base de données par TiDB Cloud (pingcap.com).',
    rightsText: 'Les textes, le logo et les éléments graphiques de ce site appartiennent à BeCare, sauf mention contraire. Toute reproduction demande un accord écrit.',
  },
  privacy: {
    title: 'Confidentialité', metaText: 'Les informations que BeCare reçoit par ce site, leur usage, leur durée de conservation et vos droits.', updated: 'Version du 24 décembre 2026',
    body: `
Cette page explique quelles informations nous recevons par ce site, pourquoi, et ce que vous pouvez demander.

## Ce que nous recevons
Quand vous nous écrivez, demandez un rendez-vous, faites le diagnostic ou candidatez à un programme : votre nom, votre email, votre message et, si vous les donnez, votre téléphone et votre entreprise. Nous gardons aussi la preuve de votre accord : date, adresse IP et navigateur utilisé.

Selon le formulaire, nous recevons aussi le créneau choisi, ou vos réponses au diagnostic, votre secteur et le résultat calculé. Si vous arrivez depuis une de nos publicités, nous notons laquelle.

Quand vous acceptez un devis, nous gardons la date, l’adresse IP et le navigateur utilisé, comme preuve de votre accord. Quand vous payez, nous enregistrons le montant, la date, le moyen de paiement et la référence de la transaction. Les numéros de carte et de Mobile Money sont saisis chez FeexPay : nous ne les recevons pas.

Si vous suivez un projet dans l’espace client, nous gardons vos messages, les fichiers que vous envoyez et vos validations d’étapes, avec leur date, l’adresse IP et le navigateur utilisé. Ces fichiers ne sont visibles que par vous et par l’équipe BeCare.

## Pourquoi
Pour répondre à votre demande et suivre nos échanges. Nous n’utilisons pas ces informations pour de la publicité, et nous ne les vendons pas.

## Combien de temps
Trois ans au plus après notre dernier échange, puis elles sont supprimées. Vous pouvez demander une suppression plus tôt. Les devis acceptés, les paiements et les reçus sont des pièces comptables : ils sont gardés aussi longtemps que la loi l’exige.

## Qui y a accès
L’équipe BeCare, et les services techniques nécessaires au fonctionnement du site : Vercel et Render (hébergement), TiDB Cloud (base de données), Brevo (envoi des emails), Cloudinary (stockage des fichiers) et FeexPay (paiements en ligne). Certains de ces services peuvent traiter des données hors de votre pays.

## Cookies
Les pages publiques ne déposent aucun cookie. Nous comptons seulement combien de fois par jour certaines actions ont lieu : clic sur WhatsApp, diagnostic commencé ou terminé, demande de rendez-vous ou d’audit. Ce compteur ne garde ni votre identité, ni votre adresse IP, ni votre parcours. Pendant le diagnostic, vos réponses restent dans l’onglet de votre navigateur jusqu’à l’envoi. Un cookie de connexion est déposé seulement si vous entrez dans l’espace client, pour 30 jours au plus, ou dans l’administration.

## Vos droits
Vous pouvez demander à consulter, corriger ou supprimer vos informations, ou retirer votre accord, depuis la [page contact](/contact). Si notre réponse ne vous convient pas, vous pouvez saisir l’autorité de protection des données de votre pays. Au Bénin, il s’agit de l’APDP (Autorité de Protection des Données à caractère Personnel).
`,
  },
};
