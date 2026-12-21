/**
 * Pages d'offre, de métier, de pays et de réglementation. Une rubrique absente ne s'affiche pas.
 * Les emplacements entre crochets ([À COMPLÉTER : …], [À CONFIRMER : …], [SOURCE À AJOUTER]) ne sont jamais montrés aux visiteurs (voir publicText).
 */
type Pair = [title: string, text: string];
export interface Story {
  meta: { title: string; text: string };
  title: string;
  text: string;
  problem?: { title: string; items: string[] };
  steps?: { title: string; items: Pair[] };
  cards?: { title: string; items: Pair[] };
  delivered?: { title: string; items: string[] };
  compare?: { title: string; before: string[]; after: string[] };
  weeks?: { title: string; items: Pair[] };
  example?: { title: string; text: string; items: Pair[] };
  more?: { title: string; items: string[] };
  audit?: { title: string; text: string; cta: string };
}
export type StoryKey = 'plateformes' | 'application' | 'automatisation' | 'formation' | 'commerce' | 'ecoles' | 'cabinets' | 'facture' | 'factureGabon' | 'factureBenin' | 'gabon' | 'benin';

/** Espaces insécables du français devant ? ! : ; » */
export function typo<T>(node: T): T {
  if (typeof node === 'string') return node.replace(/ ([?!:;»])/g, '\u00a0$1') as T;
  if (Array.isArray(node)) return node.map(typo) as T;
  return Object.fromEntries(Object.entries(node as object).map(([k, v]) => [k, typo(v)])) as T;
}

export const storiesFr: Record<StoryKey, Story> = typo<Record<StoryKey, Story>>({
  plateformes: {
    meta: { title: 'Création de site web, boutique en ligne et application', text: 'Création de site web, boutique en ligne, plateforme et application mobile pour les entreprises de tous les pays. Une automatisation incluse.' },
    title: 'Un site qui travaille, même quand vous fermez',
    text: 'Un site BeCare reçoit la commande, envoie la facture et prévient le livreur. Vous gardez la décision.',
    cards: { title: 'Ce que nous construisons', items: [
      ['Site professionnel', 'Vos clients trouvent la réponse, demandent un devis ou prennent rendez-vous. Votre équipe reçoit une demande complète.'],
      ['Boutique en ligne', 'Le client choisit, commande et paie par Mobile Money ou par carte. La facture part sans que vous la prépariez.'],
      ['Plateforme sur mesure', 'Commandes, dossiers, réservations ou espace client : un seul endroit, avec les bons accès pour chacun.'],
      ['Accès sur téléphone', 'Vos clients et vos équipes utilisent l’outil depuis leur téléphone, au bureau comme en déplacement.'],
    ] },
    steps: { title: 'Ce qui se passe après une commande', items: [
      ['Le client commande', 'Sur le site ou depuis son téléphone, à toute heure.'],
      ['Il paie', 'Par Mobile Money ou par carte, selon ce que vous acceptez.'],
      ['La facture part', 'Elle est préparée et envoyée au client.'],
      ['Le livreur est prévenu', 'Il reçoit l’adresse et le contenu de la commande.'],
      ['Vous suivez', 'Tout est au même endroit. Vous intervenez quand vous le décidez.'],
    ] },
    delivered: { title: 'Inclus dans chaque projet', items: ['Au moins une automatisation, en service dès la livraison.', 'Un espace pour modifier vous-même vos textes, vos images et vos prix.', 'Un site lisible sur téléphone et pensé pour les connexions lentes.', 'La prise en main par votre équipe.'] },
    more: { title: 'Pour quels besoins ?', items: [
      '**Création de site web** pour une entreprise qui veut être trouvée et contactée, dans sa ville ou à l’étranger.',
      '**Boutique en ligne** pour un commerce qui reçoit déjà des commandes par message et passe ses soirées à les recopier.',
      '**Application mobile** quand vos équipes ou vos clients ont besoin d’un outil dans la poche : [voir la page dédiée](/solutions/application-mobile).',
      '**Logiciel de gestion pour PME** quand les tableaux ne suffisent plus : stocks, commandes, paiements et rapports réunis.',
    ] },
    audit: { title: 'Audit gratuit de votre présence en ligne', text: 'Envoyez-nous l’adresse de votre site ou de votre page. Nous vous disons ce qui marche, ce qui fait fuir et par quoi commencer.', cta: 'Demander mon audit gratuit' },
  },
  application: {
    meta: { title: 'Application mobile pour PME', text: 'Application mobile pour vos clients et vos équipes, reliée à vos commandes, vos paiements et vos factures. Partout, à distance.' },
    title: 'Votre outil dans la poche de vos clients et de vos équipes',
    text: 'Une application n’a d’intérêt que reliée à votre travail. La nôtre reçoit, prévient et enregistre, sans rien à recopier.',
    problem: { title: 'Quand est-ce utile ?', items: ['Vos équipes sont sur le terrain et rappellent le bureau pour chaque information.', 'Vos clients reviennent souvent : commande, réservation, suivi de dossier.', 'La connexion est instable et le travail doit continuer quand même.'] },
    cards: { title: 'Ce qu’elle peut faire', items: [
      ['Pour vos clients', 'Commander, payer, suivre une livraison ou un dossier.'],
      ['Pour vos équipes', 'Voir les tâches du jour, mettre à jour un stock, confirmer une livraison.'],
      ['Pour vous', 'Suivre l’activité et valider ce qui engage l’entreprise.'],
    ] },
    more: { title: 'Application ou site ?', items: ['Un site bien fait suffit souvent, et coûte moins cher : il s’ouvre sur tous les téléphones, sans installation.', 'Nous conseillons une **application mobile** quand l’usage est quotidien, ou quand il faut travailler sans connexion. Sinon, nous vous le disons.'] },
  },
  automatisation: {
    meta: { title: 'Automatisation des tâches et IA pour PME', text: 'Automatisation des tâches répétitives : commandes, factures, relances et rapports. Une première tâche automatisée en 30 jours, avec un résultat mesuré.' },
    title: 'Automatisation et IA', text: 'Vos tâches répétitives se font seules. Vous gardez la décision.',
    steps: { title: 'Comment se passe une mission', items: [
      ['Nous mesurons', 'Combien de fois la tâche revient, combien de temps elle prend, où elle se bloque.'],
      ['Nous écrivons la règle', 'Ce qui se fait seul, ce qui attend votre accord, et ce qui se passe en cas d’erreur.'],
      ['Nous mettons en place', 'Sur vos outils actuels chaque fois que c’est possible.'],
      ['Nous essayons', 'Sur de vrais cas, à côté de l’ancienne méthode, avant de basculer.'],
      ['Nous mesurons encore', 'Vous recevez la comparaison avant / après.'],
    ] },
    compare: { title: 'Exemple fictif : un grossiste qui reçoit ses commandes sur WhatsApp', before: ['Les commandes se perdent entre les conversations.', 'Le stock est vérifié par téléphone au dépôt.', 'Chaque facture est retapée le soir.', 'Les impayés sont relancés quand quelqu’un y pense.'], after: ['Chaque commande arrive dans une seule liste.', 'Le stock se met à jour à chaque vente.', 'La facture est préparée et envoyée au client.', 'Les relances partent à date fixe. Le patron valide les cas délicats.'] },
    weeks: { title: 'Dans cet exemple, ce qui est livré semaine par semaine', items: [
      ['Semaine 1', 'La carte du parcours d’une commande et le temps passé à chaque étape.'],
      ['Semaine 2', 'La liste unique des commandes, alimentée depuis WhatsApp et essayée par l’équipe.'],
      ['Semaine 3', 'La facture préparée automatiquement, et le stock mis à jour.'],
      ['Semaine 4', 'Le passage en service, la formation de l’équipe et le rapport avant / après.'],
    ] },
  },
  formation: {
    meta: { title: 'Formation IA au travail et suivi', text: 'Formation IA au travail : une journée, des usages concrets pour vos ventes, votre service client et votre administration, et les règles de sécurité des données.' },
    title: 'Formation IA au travail', text: 'Une journée, des usages concrets pour votre équipe, et les règles de sécurité des données.',
    cards: { title: 'Formation IA au travail : une journée, trois usages', items: [
      ['Ventes', 'Préparer un devis, une offre ou une relance, puis la relire et l’envoyer.'],
      ['Service client', 'Répondre plus vite aux questions fréquentes, sans perdre le ton de la maison.'],
      ['Tâches administratives', 'Résumer un document, mettre un tableau au propre, préparer un compte rendu.'],
    ] },
    delivered: { title: 'Votre équipe repart avec', items: ['Des exemples construits sur vos propres documents.', 'Une page de règles : ce que l’on peut partager avec une IA, et ce que l’on ne partage jamais.', 'Un guide court pour les nouveaux arrivants.'] },
  },
  commerce: {
    meta: { title: 'Logiciel de gestion et commandes pour commerces', text: 'Commerces et distributeurs : commandes WhatsApp ou en ligne, factures, stock, relances d’impayés et rapport du lundi, reliés entre eux.' },
    title: 'De la commande au rapport du lundi, sans rien recopier',
    text: 'Pour les commerces, grossistes et distributeurs. Accessible sur téléphone pour vos clients et vos équipes.',
    problem: { title: 'Votre quotidien aujourd’hui', items: ['Les commandes arrivent par WhatsApp, par téléphone et au comptoir.', 'Une rupture se découvre devant le client.', 'Les factures attendent la fin de journée.', 'Personne ne sait exactement qui doit combien.'] },
    steps: { title: 'Le parcours, une fois automatisé', items: [
      ['La commande arrive', 'Par WhatsApp ou en ligne, elle entre dans une seule liste.'],
      ['La facture normalisée est préparée', 'Selon les règles de facturation de votre pays, puis envoyée au client.'],
      ['Le stock se met à jour', 'Vous êtes prévenu avant la rupture.'],
      ['Les impayés sont relancés', 'Un rappel poli part à la bonne date. Vous pouvez l’arrêter.'],
      ['Le rapport du lundi est prêt', 'Ventes, encaissements, impayés et produits à recommander.'],
    ] },
    delivered: { title: 'Ce que vous recevez', items: ['Une liste unique des commandes, sur ordinateur et sur téléphone.', 'Le lien entre commandes, factures et stock.', 'Des relances que vous réglez et arrêtez vous-même.', 'Le rapport du lundi, envoyé par email ou WhatsApp.', 'La formation de l’équipe et la comparaison avant / après.'] },
    example: { title: 'Ce que cela peut changer', text: 'Exemple fictif : un commerce traite 20 commandes par jour.', items: [['À la main', '6 minutes de saisie par commande, soit 2 heures par jour.'], ['Automatisé', '1 minute de contrôle par commande, soit 20 minutes par jour.'], ['Écart', '1 h 40 rendue à l’équipe chaque jour, dans cet exemple.']] },
  },
  ecoles: {
    meta: { title: 'Gestion d’école privée et paiement de la scolarité', text: 'Écoles privées : inscription en ligne, scolarité payée par Mobile Money, reçus automatiques, relances des parents et tableau de bord du directeur.' },
    title: 'La scolarité encaissée, sans courir après les reçus',
    text: 'Pour les écoles privées et les centres de formation. Accessible sur téléphone pour les parents et vos équipes.',
    problem: { title: 'Votre quotidien aujourd’hui', items: ['Les fiches d’inscription sont recopiées à la rentrée.', 'La file s’allonge devant la caisse les jours de paiement.', 'Il faut pointer les reçus pour savoir qui a payé.', 'Prévenir les parents prend des journées.'] },
    steps: { title: 'Le parcours, une fois automatisé', items: [
      ['Le parent inscrit son enfant en ligne', 'Avec les pièces demandées, depuis son téléphone.'],
      ['Il paie la scolarité par Mobile Money', 'En une fois ou en plusieurs versements, selon vos règles.'],
      ['Le reçu part tout seul', 'Le parent le reçoit, l’école en garde une copie.'],
      ['Les parents en retard sont relancés', 'Avec un message que vous avez écrit et validé.'],
      ['Le directeur voit où il en est', 'Inscriptions, paiements reçus et restes à payer, par classe.'],
    ] },
    delivered: { title: 'Ce que vous recevez', items: ['Un formulaire d’inscription en ligne, avec les pièces jointes.', 'Le paiement de la scolarité par Mobile Money.', 'Les reçus et les relances automatiques.', 'Le tableau de bord du directeur.', 'Des accès limités : les données des élèves sont sensibles.'] },
    example: { title: 'Ce que cela peut changer', text: 'Exemple fictif : une école de 300 élèves, avec 3 versements par an, soit 900 paiements.', items: [['À la main', '5 minutes par paiement (reçu et registre), soit 75 heures par an.'], ['Automatisé', 'Seuls 45 paiements sur 900 demandent une vérification de 5 minutes, soit moins de 4 heures par an.'], ['Écart', 'Environ 71 heures rendues à l’administration, dans cet exemple.']] },
  },
  cabinets: {
    meta: { title: 'Gestion de cabinet : rendez-vous, devis et factures', text: 'Cabinets et sociétés de services : rendez-vous en ligne, devis, factures, relances et rapport mensuel qui s’enchaînent.' },
    title: 'Vos heures vont au conseil, pas aux papiers',
    text: 'Pour les cabinets et les sociétés de services. Accessible sur téléphone pour vos clients et vos équipes.',
    problem: { title: 'Votre quotidien aujourd’hui', items: ['Trouver un rendez-vous demande cinq messages.', 'Chaque devis repart du précédent, erreurs comprises.', 'Les factures partent en retard, donc les paiements aussi.', 'Relancer un client met tout le monde mal à l’aise.'] },
    steps: { title: 'Le parcours, une fois automatisé', items: [
      ['Le client prend rendez-vous', 'Il choisit un créneau libre et reçoit un rappel.'],
      ['Le devis est prêt', 'Rempli à partir de sa fiche. Vous le relisez avant l’envoi.'],
      ['La facture suit', 'Préparée selon les règles de facturation de votre pays dès que le devis est accepté.'],
      ['Les relances partent', 'Progressives et polies. Vous pouvez les suspendre.'],
      ['Le rapport mensuel arrive', 'Dossiers ouverts, montants facturés, montants reçus.'],
    ] },
    delivered: { title: 'Ce que vous recevez', items: ['La prise de rendez-vous en ligne, avec rappels.', 'Vos modèles de devis et de factures, remplis automatiquement.', 'Des relances que vous contrôlez.', 'Le rapport mensuel.', 'La formation de l’équipe et la comparaison avant / après.'] },
    example: { title: 'Ce que cela peut changer', text: 'Exemple fictif : un cabinet prépare 15 devis et 15 factures par mois.', items: [['À la main', '20 minutes par document, soit 10 heures par mois.'], ['Automatisé', '4 minutes de relecture par document, soit 2 heures par mois.'], ['Écart', '8 heures rendues au conseil chaque mois, dans cet exemple.']] },
  },
  facture: {
    meta: { title: 'Facture électronique : se préparer sans tout changer', text: 'Facture électronique pour les entreprises : ce qui change d’un pays à l’autre, comment relier vos ventes à la facturation et automatiser la suite.' },
    title: 'Facture électronique : soyez prêts, quel que soit votre pays',
    text: 'BeCare relie vos commandes, votre caisse ou votre logiciel à la facturation exigée, puis automatise la suite : envoi au client, relances, rapports.',
    cards: { title: 'Ce qui change d’un pays à l’autre', items: [
      ['Le calendrier', 'Chaque pays décide de ses dates et des entreprises concernées en premier.'],
      ['Le format', 'Les mentions et la façon de transmettre une facture dépendent de l’administration fiscale.'],
      ['Vos outils', 'Ce que vous utilisez déjà peut parfois suffire. C’est la première chose à vérifier.'],
    ] },
    steps: { title: 'Comment nous vous préparons', items: [
      ['Nous regardons vos ventes', 'Comptoir, téléphone, WhatsApp, site : d’où part chaque facture aujourd’hui.'],
      ['Nous vérifions les règles de votre pays', 'Avec les textes en vigueur et votre comptable.'],
      ['Nous relions vos outils', 'Commandes, caisse ou logiciel, sans ressaisie.'],
      ['Nous automatisons la suite', 'Envoi au client, relances d’impayés, rapports.'],
    ] },
    delivered: { title: 'Ce que vous gardez', items: ['Vos outils actuels, chaque fois que c’est possible.', 'Votre comptable et vos habitudes.', 'La décision, à chaque étape.'] },
    more: { title: 'Guides par pays', items: ['[Facture électronique au Gabon](/facture-electronique-gabon)', '[Facture normalisée au Bénin](/facture-normalisee-benin)', 'Votre pays n’est pas encore dans la liste ? [Écrivez-nous](/contact) : nous étudions ses règles avec vous et votre comptable avant de proposer quoi que ce soit.'] },
  },
  factureGabon: {
    meta: { title: 'Facture électronique au Gabon (FEN) : se préparer', text: 'Facture électronique normalisée (FEN) au Gabon : ce que prévoit la loi de finances 2026, qui est concerné et comment relier vos ventes à la facturation.' },
    title: 'Facture électronique au Gabon : soyez prêts sans tout changer',
    text: 'BeCare relie vos commandes, votre caisse ou votre logiciel à la facturation exigée, puis automatise la suite : envoi au client, relances, rapports.',
    cards: { title: 'Ce qu’il faut savoir', items: [
      ['Une obligation nouvelle', 'La loi de finances 2026 introduit la facture électronique normalisée (FEN). [SOURCE À AJOUTER]'],
      ['Un déploiement progressif', 'La Direction générale des impôts (DGI) commence par les grandes et moyennes entreprises. [SOURCE À AJOUTER]'],
      ['Un crédit d’impôt', 'Un avantage fiscal est prévu pour les dispositifs reconnus par l’administration. [SOURCE À AJOUTER]'],
      ['Un risque de pénalités', 'Une entreprise concernée qui ne s’équipe pas s’expose à des sanctions. [SOURCE À AJOUTER]'],
    ] },
    steps: { title: 'Comment nous vous préparons', items: [
      ['Nous regardons vos ventes', 'Comptoir, téléphone, WhatsApp, site : d’où part chaque facture aujourd’hui.'],
      ['Nous vérifions ce qui vous concerne', 'Avec les textes en vigueur et votre comptable.'],
      ['Nous relions vos outils', 'Commandes, caisse ou logiciel, sans ressaisie. [À CONFIRMER : statut d’agrément / partenaire homologué]'],
      ['Nous automatisons la suite', 'Envoi au client, relances d’impayés, rapports.'],
    ] },
    delivered: { title: 'Ce que vous gardez', items: ['Vos outils actuels, chaque fois que c’est possible.', 'Votre comptable et vos habitudes.', 'La décision, à chaque étape.'] },
    more: { title: 'Par où commencer ?', items: ['Quinze minutes suffisent pour savoir si vous êtes concerné, ce que vos outils permettent déjà et ce qui manque. Vous repartez avec une liste claire, même sans travailler avec nous.'] },
  },
  factureBenin: {
    meta: { title: 'Facture normalisée au Bénin (e-MECeF) : relier vos outils', text: 'Facture normalisée au Bénin : comprendre le système e-MECeF de la DGI et y relier votre caisse ou votre logiciel de facturation, sans double saisie.' },
    title: 'Facture normalisée au Bénin : une seule saisie suffit',
    text: 'BeCare relie vos commandes, votre caisse ou votre logiciel à la facturation exigée, puis automatise la suite : envoi au client, relances, rapports.',
    cards: { title: 'Ce qu’il faut savoir', items: [
      ['Le système e-MECeF', 'La Direction générale des impôts (DGI) met à disposition un système en ligne pour normaliser les factures. [SOURCE À AJOUTER]'],
      ['Vos outils peuvent s’y relier', 'Un logiciel de facturation existant peut transmettre ses factures, dans les conditions fixées par la DGI. [SOURCE À AJOUTER]'],
      ['La double saisie coûte cher', 'Taper une facture dans votre logiciel, puis une seconde fois ailleurs : c’est du temps perdu et un risque d’erreur.'],
    ] },
    steps: { title: 'Comment nous relions vos outils', items: [
      ['Nous regardons vos ventes', 'Caisse, logiciel, tableau ou carnet : d’où part chaque facture aujourd’hui.'],
      ['Nous vérifions ce qui est possible', 'Certains logiciels se relient directement, d’autres demandent un intermédiaire.'],
      ['Nous faisons le lien', 'La vente est saisie une fois, la facture normalisée suit. [À CONFIRMER : statut d’agrément / partenaire homologué]'],
      ['Nous automatisons la suite', 'Envoi au client, relances d’impayés, rapports.'],
    ] },
    delivered: { title: 'Ce que vous gardez', items: ['Votre logiciel actuel, chaque fois que c’est possible.', 'Votre comptable et vos habitudes.', 'La décision, à chaque étape.'] },
    more: { title: 'Par où commencer ?', items: ['Quinze minutes suffisent pour regarder votre outil actuel et vous dire s’il peut être relié. Vous repartez avec une réponse claire, même sans travailler avec nous.'] },
  },
  gabon: {
    meta: { title: 'Création de site web et automatisation à Libreville, Gabon', text: 'BeCare au Gabon : création de site web, boutique en ligne avec Airtel Money et Moov Money, automatisation des tâches et facture électronique. Prix en FCFA.' },
    title: 'Au Gabon, votre entreprise tourne. Même quand vous n’êtes pas là.',
    text: 'Sites, boutiques, plateformes et automatisation pour les entreprises de Libreville, Port-Gentil, Franceville et du reste du pays.',
    cards: { title: 'Des exemples de ce que nous pouvons mettre en place', items: [
      ['Pour un distributeur à Libreville', 'Les commandes WhatsApp arrivent dans une seule liste, et la facture part au client.'],
      ['Pour une école privée à Owendo', 'Les parents paient la scolarité par Airtel Money ou Moov Money et reçoivent leur reçu.'],
      ['Pour un cabinet à Port-Gentil', 'Le client réserve en ligne, le devis est prêt, les relances partent à temps.'],
    ] },
    more: { title: 'Travailler ensemble, à distance', items: [
      '**Paiements de vos clients** : Airtel Money et Moov Money, ou carte bancaire.',
      '**Échanges** : visio et WhatsApp, aux heures de Libreville. Le Gabon et le Bénin partagent le même fuseau, GMT+1.',
      '**Facture électronique** : [ce que les entreprises gabonaises doivent préparer](/facture-electronique-gabon).',
    ] },
  },
  benin: {
    meta: { title: 'Création de site web et automatisation à Cotonou, Bénin', text: 'BeCare au Bénin : création de site web, boutique en ligne avec MTN MoMo et Moov Money, automatisation des tâches et facture normalisée. Prix en FCFA.' },
    title: 'Au Bénin, votre entreprise tourne. Même quand vous n’êtes pas là.',
    text: 'Sites, boutiques, plateformes et automatisation pour les entreprises de Cotonou, Porto-Novo, Parakou et du reste du pays.',
    cards: { title: 'Des exemples de ce que nous pouvons mettre en place', items: [
      ['Pour un grossiste à Cotonou', 'Les commandes WhatsApp arrivent dans une seule liste, et le stock se met à jour.'],
      ['Pour une école privée à Abomey-Calavi', 'Les parents paient la scolarité par MTN MoMo ou Moov Money et reçoivent leur reçu.'],
      ['Pour un cabinet à Porto-Novo', 'Le client réserve en ligne, le devis est prêt, les relances partent à temps.'],
    ] },
    more: { title: 'Travailler ensemble', items: [
      '**Paiements de vos clients** : MTN MoMo et Moov Money, ou carte bancaire.',
      '**Échanges** : visio et WhatsApp, aux heures de Cotonou (GMT+1).',
      '**Facture normalisée** : [relier votre logiciel à e-MECeF](/facture-normalisee-benin).',
    ] },
  },
});
