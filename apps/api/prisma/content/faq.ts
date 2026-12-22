const rows = (list: string[][]) => list.map(([questionFr, answerFr, questionEn, answerEn]) => ({ questionFr, answerFr, questionEn, answerEn }));

export const faq = rows([
  ['Faut-il être une grande entreprise ?', 'Non. Une équipe de trois personnes perd parfois plus de temps en ressaisie qu’une grande structure. Nous adaptons le chantier à votre taille.',
    'Do we need to be a large company?', 'No. A team of three can lose more time retyping data than a large organisation. We fit the project to your size.'],
  ['Doit-on changer tous nos outils ?', 'Le plus souvent, non. Nous partons de ce que vous utilisez déjà et nous ne remplaçons que ce qui bloque.',
    'Will we have to replace all our tools?', 'Usually not. We start from what you already use and only replace what gets in the way.'],
  ['L’automatisation va-t-elle remplacer nos équipes ?', 'Elle prend en charge les gestes répétitifs. Les décisions, la relation client et le contrôle restent entre les mains de vos équipes.',
    'Will automation replace our teams?', 'It takes over repetitive steps. Decisions, customer relationships and oversight stay with your teams.'],
  ['Créez-vous aussi des sites et des applications ?', 'Oui : site, boutique, réservation, espace client ou application. Nous les relions à votre façon de travailler, pour qu’une commande ou une demande arrive à la bonne personne sans être recopiée.',
    'Do you also build websites and apps?', 'Yes: websites, online shops, booking, customer areas or applications. We connect them to the way you work, so that an order or a request reaches the right person without being copied out.'],
  ['Combien cela coûte-t-il ?', 'Cela dépend du chantier. Après un premier échange, vous recevez un devis détaillé et vous décidez.',
    'How much does it cost?', 'It depends on the project. After a first conversation you receive a detailed quote, and you decide.'],
  ['Combien de temps dure un projet ?', 'Cela dépend du nombre de processus concernés et de la disponibilité de vos équipes. Nous avançons par petites étapes, pour que vous utilisiez un premier résultat sans attendre la fin.',
    'How long does a project take?', 'It depends on how many processes are involved and how available your teams are. We move in small steps so that you can use a first result without waiting for the end.'],
  ['Nos équipes ne sont pas à l’aise avec l’informatique. Est-ce un problème ?', 'Non. Un bon outil s’adapte aux personnes qui l’utilisent. Nous les associons dès le début et nous les formons sur leurs propres cas.',
    'Our teams are not comfortable with computers. Is that a problem?', 'No. A good tool adapts to the people who use it. We involve them from the start and train them on their own cases.'],
  ['Que deviennent nos données ?', 'Avant chaque mise en place, nous vous indiquons quelles données sont utilisées, où elles sont stockées et qui y accède. Vous décidez en connaissance de cause.',
    'What happens to our data?', 'Before each setup, we tell you which data is used, where it is stored and who can access it. You decide with full knowledge.'],
  ['Peut-on arrêter une automatisation ?', 'Oui. Chaque automatisation peut être suspendue, et la tâche reprise à la main.',
    'Can an automation be stopped?', 'Yes. Any automation can be paused, and the task done by hand again.'],
  ['Par quoi commencer ?', 'Par une seule tâche : fréquente, répétitive et simple à décrire. Le diagnostic en ligne vous aide à la trouver.',
    'Where should we start?', 'With a single task: frequent, repetitive and easy to describe. The online assessment helps you find it.'],
]);

export const faqAdded = rows([
  ['Travaillez-vous à distance ?', 'Oui. Nous travaillons avec des entreprises de tous les pays, en visio et sur WhatsApp. Vous suivez l’avancement depuis votre espace client.',
    'Do you work remotely?', 'Yes. We work with businesses in every country, by video call and on WhatsApp. You follow progress from your client area.'],
  ['Quels moyens de paiement acceptez-vous ?', 'Carte bancaire, virement et paiement mobile (Mobile Money). Un acompte de 50 % est demandé au démarrage, le reste suit l’échéancier de votre devis.',
    'Which payment methods do you accept?', 'Bank card, bank transfer and mobile payment (Mobile Money). A 50% deposit is due at the start, and the rest follows the schedule in your quote.'],
  ['Que se passe-t-il après la livraison ?', 'Votre équipe est formée, puis vous pouvez choisir un abonnement de suivi mensuel : nous gardons vos outils en service et nous les ajustons avec vous. Les formules sont sur la page Tarifs.',
    'What happens after delivery?', 'Your team is trained, then you can choose a monthly support plan: we keep your tools running and adjust them with you. The plans are on the Prices page.'],
]);
