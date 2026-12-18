/**
 * Diagnostic digital : questions, réponses et pistes d'action. Le calcul suit des règles fixes, sans IA (voir scoring.ts).
 * Les quatre réponses vont toujours de la moins avancée (0 point) à la plus avancée (3 points).
 * Changer une question ou le barème : changer aussi DIAGNOSTIC_VERSION, enregistrée avec chaque résultat.
 */
export const DIAGNOSTIC_VERSION = '2026-12';

export type Axis = 'digital' | 'auto' | 'training';
interface Text { question: string; options: [string, string, string, string]; action: [title: string, text: string] }
export interface Question { id: string; axis: Axis; fr: Text; en: Text }

export const AXES: Record<Axis, { slug: string; fr: string; en: string }> = {
  digital: { slug: 'digitalisation', fr: 'Digitalisation', en: 'Going digital' },
  auto: { slug: 'automatisation-ia', fr: 'Automatisation', en: 'Automation' },
  training: { slug: 'formation-suivi', fr: 'Équipes et autonomie', en: 'Teams and autonomy' },
};

export const LEVELS = {
  start: {
    fr: ['Beaucoup de temps à récupérer', 'Une grande partie du travail repose encore sur le papier, les messages ou la mémoire. Un seul chantier bien choisi peut déjà changer vos journées.'],
    en: ['A lot of time to win back', 'Much of the work still relies on paper, messages or memory. One well-chosen project can already change your days.'],
  },
  progress: {
    fr: ['De bonnes bases, des liens à créer', 'Vous avez des outils, mais ils ne se parlent pas toujours. C’est souvent là que le temps se perd.'],
    en: ['Good foundations, gaps to close', 'You have tools, but they do not always talk to each other. That is often where time gets lost.'],
  },
  solid: {
    fr: ['Une organisation déjà solide', 'L’essentiel est en place. Il reste à automatiser les derniers gestes répétitifs et à garder vos équipes autonomes.'],
    en: ['An already solid organisation', 'The essentials are in place. What remains is to automate the last repetitive steps and keep your teams autonomous.'],
  },
} as const;

export const QUESTIONS: Question[] = [
  {
    id: 'demandes', axis: 'digital',
    fr: { question: 'Où notez-vous les demandes de vos clients ?', options: ['Dans les messages ou de mémoire', 'Dans un cahier', 'Dans un tableau partagé', 'Dans un outil de suivi'], action: ['Réunir les demandes au même endroit', 'Une seule liste partagée, quel que soit le canal : téléphone, WhatsApp, email ou comptoir.'] },
    en: { question: 'Where do you record customer requests?', options: ['In messages or from memory', 'In a notebook', 'In a shared spreadsheet', 'In a tracking tool'], action: ['Gather requests in one place', 'A single shared list, whatever the channel: phone, WhatsApp, email or front desk.'] },
  },
  {
    id: 'dossiers', axis: 'digital',
    fr: { question: 'Pour savoir où en est un dossier, que faites-vous ?', options: ['J’appelle la personne qui s’en occupe', 'Je cherche dans les messages ou les papiers', 'Je regarde un fichier partagé', 'Je consulte un outil toujours à jour'], action: ['Rendre l’avancement visible', 'Chaque dossier affiche son étape, son échéance et son responsable, sans avoir à appeler.'] },
    en: { question: 'How do you find out where a file stands?', options: ['I call the person in charge', 'I search through messages or papers', 'I check a shared file', 'I look at a tool that is always up to date'], action: ['Make progress visible', 'Each file shows its step, due date and owner, with no need to call anyone.'] },
  },
  {
    id: 'ressaisie', axis: 'auto',
    fr: { question: 'La même information est-elle écrite plusieurs fois ?', options: ['Souvent, dans trois endroits ou plus', 'Souvent, dans deux endroits', 'Rarement', 'Non, nos outils se la transmettent'], action: ['Supprimer la double saisie', 'Une information entrée une fois alimente les autres outils. C’est aussi moins d’erreurs.'] },
    en: { question: 'Is the same information written down several times?', options: ['Often, in three places or more', 'Often, in two places', 'Rarely', 'No, our tools pass it along'], action: ['Stop typing things twice', 'Information entered once feeds the other tools. It also means fewer mistakes.'] },
  },
  {
    id: 'impayes', axis: 'auto',
    fr: { question: 'Comment suivez-vous vos factures impayées ?', options: ['Sur papier ou de mémoire', 'Dans un tableau', 'Dans un logiciel', 'Les relances partent seules'], action: ['Automatiser les relances de paiement', 'Un rappel poli part à l’échéance, puis un second. Vous n’appelez que si c’est nécessaire.'] },
    en: { question: 'How do you track unpaid invoices?', options: ['On paper or from memory', 'In a spreadsheet', 'In software', 'Reminders go out on their own'], action: ['Automate payment reminders', 'A polite reminder goes out on the due date, then a second one. You only call if needed.'] },
  },
  {
    id: 'reponses', axis: 'auto',
    fr: { question: 'Comment répondez-vous aux questions qui reviennent souvent ?', options: ['Chacun répond à sa façon', 'On recopie une ancienne réponse', 'On a des réponses types', 'Les réponses courantes partent seules'], action: ['Préparer les réponses courantes', 'Prix, horaires, disponibilité : des réponses types d’abord, puis un envoi automatique là où c’est utile.'] },
    en: { question: 'How do you answer questions that keep coming back?', options: ['Everyone answers in their own way', 'We copy an old reply', 'We have standard replies', 'Common replies go out on their own'], action: ['Prepare common replies', 'Prices, opening hours, availability: standard replies first, then automatic sending where it helps.'] },
  },
  {
    id: 'rapports', axis: 'auto',
    fr: { question: 'Comment préparez-vous vos rapports ?', options: ['Nous n’en faisons pas', 'À la main, à partir de plusieurs sources', 'Dans un tableau avec des formules', 'Ils se préparent seuls'], action: ['Obtenir un rapport régulier sans effort', 'Choisir quelques chiffres utiles, puis les réunir automatiquement chaque semaine ou chaque mois.'] },
    en: { question: 'How do you prepare your reports?', options: ['We do not make any', 'By hand, from several sources', 'In a spreadsheet with formulas', 'They prepare themselves'], action: ['Get a regular report without the effort', 'Pick a few useful figures, then gather them automatically every week or month.'] },
  },
  {
    id: 'presence', axis: 'digital',
    fr: { question: 'Que trouve un nouveau client qui vous cherche en ligne ?', options: ['Rien, ou presque', 'Une page sur un réseau social', 'Un site qui nous présente', 'Un site où il peut commander, réserver ou écrire'], action: ['Être trouvé et joignable en ligne', 'Une présence simple et à jour, qui permet de vous écrire, de réserver ou de commander.'] },
    en: { question: 'What does a new customer find when looking for you online?', options: ['Nothing, or almost', 'A social media page', 'A website that presents us', 'A website where they can order, book or write'], action: ['Be easy to find and reach online', 'A simple, up-to-date presence that lets people write to you, book or order.'] },
  },
  {
    id: 'sauvegarde', axis: 'digital',
    fr: { question: 'Si un ordinateur tombe en panne, que deviennent vos documents ?', options: ['Ils sont perdus', 'On en retrouve une partie', 'Une copie est faite de temps en temps', 'Une copie se fait automatiquement'], action: ['Mettre vos documents à l’abri', 'Un espace commun avec une copie automatique et des accès définis pour chaque personne.'] },
    en: { question: 'If a computer breaks down, what happens to your documents?', options: ['They are lost', 'We recover some of them', 'A copy is made now and then', 'A copy is made automatically'], action: ['Keep your documents safe', 'A shared space with automatic backups and clear access rights for each person.'] },
  },
  {
    id: 'usage', axis: 'training',
    fr: { question: 'Vos équipes utilisent-elles les outils en place ?', options: ['Nous n’avons pas d’outil commun', 'Peu de personnes s’en servent', 'La plupart, avec des contournements', 'Tout le monde, au quotidien'], action: ['Faire adopter les outils', 'Comprendre pourquoi ils sont contournés, les simplifier, puis former à partir de cas réels.'] },
    en: { question: 'Do your teams use the tools in place?', options: ['We have no shared tool', 'Few people use them', 'Most do, with workarounds', 'Everyone, every day'], action: ['Get tools adopted', 'Understand why people work around them, simplify them, then train using real cases.'] },
  },
  {
    id: 'absence', axis: 'training',
    fr: { question: 'Quand une personne s’absente, que devient son travail ?', options: ['Il s’arrête', 'On l’appelle pour savoir quoi faire', 'Un collègue se débrouille', 'Un guide permet de prendre le relais'], action: ['Écrire les gestes essentiels', 'Des guides d’une page pour les tâches clés, afin que le travail continue pendant une absence.'] },
    en: { question: 'When someone is away, what happens to their work?', options: ['It stops', 'We call them to ask what to do', 'A colleague works it out', 'A guide lets someone else take over'], action: ['Write down the essential steps', 'One-page guides for key tasks, so that work carries on when someone is away.'] },
  },
];
