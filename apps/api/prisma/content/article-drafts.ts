/**
 * Brouillons : invisibles sur le site tant qu'ils ne sont pas relus et publiés dans Admin › Contenus › Articles.
 * Modèle : réponse en trois phrases, avant / après, prix en euros et en FCFA, exemple marqué comme exemple, appel à l'action.
 * Toute affirmation réglementaire porte [SOURCE À AJOUTER] : la compléter avant de publier.
 */
export const articleDrafts = [
  {
    slug: 'facture-electronique-pme',
    titleFr: 'Facture électronique : ce que les PME doivent faire', titleEn: 'E-invoicing: what small businesses need to do',
    excerptFr: 'Qui est concerné, quoi vérifier et comment relier vos ventes à la facturation, sans tout changer.',
    excerptEn: 'Who is concerned, what to check and how to connect your sales to invoicing, without changing everything.',
    bodyFr: `
Les règles de la facture électronique changent d’un pays à l’autre : dates, entreprises concernées, format. La première chose à faire est de vérifier ce que demande votre administration fiscale [SOURCE À AJOUTER]. Une PME peut se préparer dès maintenant : savoir d’où partent ses factures, puis relier ses outils.

## Avant
- Les factures partent de plusieurs endroits : comptoir, carnet, tableau, logiciel.
- Une même vente est saisie deux fois.
- Personne ne sait dire vite combien de factures ont été émises dans le mois.

## Après
- Chaque vente est saisie une seule fois.
- La facture est préparée selon les règles en vigueur, puis envoyée au client.
- Les relances et le rapport du mois suivent sans ressaisie.

## Ce qu’il faut vérifier
- Votre entreprise est-elle concernée, et à partir de quelle date ? [SOURCE À AJOUTER]
- Quels dispositifs l’administration accepte-t-elle ? [SOURCE À AJOUTER]
- Quels avantages fiscaux et quelles sanctions sont prévus ? [SOURCE À AJOUTER]

## Combien prévoir
Relier une première tâche à vos outils démarre à 1 200 € (400 000 FCFA). Un ensemble de 3 à 5 tâches démarre à 4 000 € (1 500 000 FCFA). Les outils tiers sont à compter en plus.

## Exemple
Exemple fictif : un distributeur émet 200 factures par mois et passe 5 minutes à ressaisir chacune. Cela représente près de 17 heures par mois. Avec une seule saisie, ce temps disparaît.

## Et maintenant
Informations réglementaires à vérifier auprès de l’administration fiscale de votre pays. [Demandez le diagnostic facture électronique gratuit (15 min)](/rendez-vous?sujet=facture).
`,
    bodyEn: `
E-invoicing rules change from one country to another: dates, companies concerned, format. The first thing to do is check what your tax authority requires [SOURCE TO ADD]. A small business can get ready now: know where its invoices come from, then connect its tools.

## Before
- Invoices come from several places: counter, notebook, spreadsheet, software.
- The same sale is typed twice.
- Nobody can quickly say how many invoices were issued this month.

## After
- Each sale is typed once.
- The invoice is prepared under the rules in force, then sent to the customer.
- Reminders and the monthly report follow with no retyping.

## What to check
- Is your business concerned, and from what date? [SOURCE TO ADD]
- Which systems does the administration accept? [SOURCE TO ADD]
- Which tax benefits and which penalties are planned? [SOURCE TO ADD]

## What to budget
Connecting a first task to your tools starts at €1,200 (400,000 FCFA). A set of 3 to 5 tasks starts at €4,000 (1,500,000 FCFA). Third-party tools come on top.

## Example
Fictional example: a distributor issues 200 invoices a month and spends 5 minutes retyping each one. That is almost 17 hours a month. With a single entry, that time disappears.

## What next
Please check regulatory information with the tax authority of your country. [Ask for the free e-invoicing check (15 min)](/rendez-vous?sujet=facture).
`,
  },
  {
    slug: 'facture-electronique-connecter-logiciel',
    titleFr: 'Facture électronique : connecter son logiciel sans double saisie', titleEn: 'E-invoicing: connecting your software without double entry',
    excerptFr: 'Garder son logiciel, supprimer la double saisie et automatiser l’envoi.',
    excerptEn: 'Keep your software, remove double entry and automate sending.',
    bodyFr: `
Un logiciel de facturation peut souvent se relier au système demandé par l’administration fiscale, dans les conditions fixées par chaque pays [SOURCE À AJOUTER]. L’intérêt est simple : saisir la vente une seule fois.

## Avant
- La facture est faite dans le logiciel, puis ressaisie ailleurs.
- Une erreur de frappe oblige à tout reprendre.
- Le client attend sa facture.

## Après
- La vente est saisie une fois.
- La facture est préparée au format demandé, puis envoyée au client.
- L’impayé est relancé à la bonne date.

## Votre logiciel peut-il se relier ?
- Il permet d’exporter ses factures ou d’échanger avec un autre outil : c’est souvent possible.
- Il est fermé ou ancien : un intermédiaire peut être nécessaire.
- Vous travaillez sur un tableau ou un carnet : mieux vaut commencer par un outil simple.

## Combien prévoir
Relier une première tâche démarre à 1 200 € (400 000 FCFA). Les outils tiers sont à compter en plus.

## Exemple
Exemple fictif : une boutique émet 15 factures par jour et passe 4 minutes sur chaque double saisie. Cela représente 1 heure par jour.

## Et maintenant
Informations réglementaires à vérifier auprès de l’administration fiscale de votre pays. [Demandez le diagnostic facture électronique gratuit (15 min)](/rendez-vous?sujet=facture).
`,
    bodyEn: `
Invoicing software can often connect to the system required by the tax authority, under the conditions set by each country [SOURCE TO ADD]. The benefit is simple: type each sale once.

## Before
- The invoice is made in the software, then retyped elsewhere.
- One typing mistake means starting again.
- The customer waits for the invoice.

## After
- The sale is typed once.
- The invoice is prepared in the required format, then sent to the customer.
- Unpaid invoices are followed up on the right date.

## Can your software connect?
- It can export invoices or exchange with another tool: it is often possible.
- It is closed or old: a go-between may be needed.
- You work with a spreadsheet or a notebook: a simple tool is a better start.

## What to budget
Connecting a first task starts at €1,200 (400,000 FCFA). Third-party tools come on top.

## Example
Fictional example: a shop issues 15 invoices a day and spends 4 minutes on each double entry. That is 1 hour a day.

## What next
Please check regulatory information with the tax authority of your country. [Ask for the free e-invoicing check (15 min)](/rendez-vous?sujet=facture).
`,
  },
  {
    slug: 'relances-impayes-automatiques',
    titleFr: 'Automatiser les relances d’impayés : coût et gains', titleEn: 'Automating payment reminders: cost and gains',
    excerptFr: 'Des rappels polis qui partent à la bonne date, et vous gardez la main sur les cas délicats.',
    excerptEn: 'Polite reminders that go out on the right date, while you keep control of the delicate cases.',
    bodyFr: `
Une relance automatique envoie un rappel poli à une date fixée d’avance, par email ou WhatsApp. Vous choisissez le ton, le rythme et les clients à ne jamais relancer sans vous. Une première mise en place se fait en 30 jours, à partir de 1 200 € (400 000 FCFA).

## Avant
- Les relances partent quand quelqu’un y pense.
- Le ton change selon l’humeur et la personne.
- Il faut ouvrir plusieurs fichiers pour savoir qui doit quoi.

## Après
- Un premier rappel part à la date prévue.
- Un second suit s’il n’y a pas de réponse.
- Vous recevez la liste des cas à appeler vous-même.

## Combien prévoir
De 1 200 € (400 000 FCFA) pour cette seule tâche à 4 000 € (1 500 000 FCFA) pour la relier aux commandes, aux factures et au rapport du mois. Ce sont des prix de départ, hors outils tiers.

## Exemple
Exemple fictif : une société suit 60 factures par mois et relance 20 clients, à raison de 15 minutes par relance. Elle y passe 5 heures. Avec des rappels automatiques, elle garde 4 appels délicats, soit 1 heure.

## Et maintenant
[Faites le diagnostic gratuit](/diagnostic) pour voir si cette tâche est la bonne pour commencer.
`,
    bodyEn: `
An automatic reminder sends a polite message on a date set in advance, by email or WhatsApp. You choose the tone, the pace and the customers never to chase without you. A first setup takes 30 days, from €1,200 (400,000 FCFA).

## Before
- Reminders go out when someone remembers.
- The tone changes with the mood and the person.
- You open several files to know who owes what.

## After
- A first reminder goes out on the planned date.
- A second follows if there is no reply.
- You receive the list of cases to call yourself.

## What to budget
From €1,200 (400,000 FCFA) for this task alone to €4,000 (1,500,000 FCFA) to connect it to orders, invoices and the monthly report. These are starting prices, excluding third-party tools.

## Example
Fictional example: a company tracks 60 invoices a month and chases 20 customers, at 15 minutes each. That takes 5 hours. With automatic reminders, it keeps 4 delicate calls, or 1 hour.

## What next
[Take the free assessment](/diagnostic) to see whether this is the right task to start with.
`,
  },
  {
    slug: 'commandes-whatsapp-automatiques',
    titleFr: 'Commandes WhatsApp : passer du manuel à l’automatique', titleEn: 'WhatsApp orders: from manual to automatic',
    excerptFr: 'Garder WhatsApp, supprimer la recopie et ne plus perdre une commande dans une conversation.',
    excerptEn: 'Keep WhatsApp, stop copying things out and never lose an order in a conversation again.',
    bodyFr: `
Vos clients peuvent continuer à commander sur WhatsApp : c’est la recopie qui doit disparaître. Chaque commande entre dans une seule liste, la facture est préparée et le livreur est prévenu. Vous validez ce qui sort de l’ordinaire.

## Avant
- La commande se perd entre deux conversations.
- Le stock est vérifié après avoir dit oui.
- La facture est retapée le soir.

## Après
- Toutes les commandes sont dans une seule liste.
- Le stock est à jour au moment de répondre.
- La facture part au client, et le livreur reçoit l’adresse.

## Combien prévoir
À partir de 1 200 € (400 000 FCFA) pour une première tâche. À partir de 2 500 € (1 200 000 FCFA) pour une boutique où le client commande et paie lui-même. Hors outils tiers.

## Exemple
Exemple fictif : 20 commandes par jour, 6 minutes de saisie chacune, soit 2 heures par jour. Avec un simple contrôle d’une minute, il reste 20 minutes.

## Et maintenant
[Voir le parcours complet pour un commerce](/solutions/commerce), ou [faire le diagnostic gratuit](/diagnostic).
`,
    bodyEn: `
Your customers can keep ordering on WhatsApp: it is the copying out that must go. Every order enters a single list, the invoice is prepared and the courier is told. You approve anything out of the ordinary.

## Before
- The order gets lost between two conversations.
- Stock is checked after saying yes.
- The invoice is retyped in the evening.

## After
- All orders are in a single list.
- Stock is up to date when you reply.
- The invoice goes to the customer and the courier gets the address.

## What to budget
From €1,200 (400,000 FCFA) for a first task. From €2,500 (1,200,000 FCFA) for a shop where customers order and pay by themselves. Excluding third-party tools.

## Example
Fictional example: 20 orders a day at 6 minutes of typing each, or 2 hours a day. With a simple one-minute check, 20 minutes remain.

## What next
[See the full journey for a retailer](/solutions/commerce), or [take the free assessment](/diagnostic).
`,
  },
  {
    slug: 'ecole-privee-scolarite-en-ligne',
    titleFr: 'École privée : encaisser la scolarité en ligne sans retard', titleEn: 'Private schools: collecting fees online without delays',
    excerptFr: 'Le parent paie depuis son téléphone, le reçu part seul, et vous savez qui est à jour.',
    excerptEn: 'Parents pay from their phone, the receipt goes out by itself, and you know who is up to date.',
    bodyFr: `
Le parent paie la scolarité par carte ou par paiement mobile, en une fois ou en plusieurs versements. Le reçu part tout de suite et le paiement est noté au bon nom. Les rappels vont seulement aux familles en retard, avec un message que vous avez validé.

## Avant
- La file s’allonge devant la caisse.
- Les reçus papier se perdent.
- Il faut pointer un registre pour savoir qui a payé.

## Après
- Les parents paient sans se déplacer.
- Chaque paiement a son reçu.
- Le directeur voit les restes à payer, classe par classe.

## Points d’attention
- Prévoyez une solution pour les familles sans carte ni paiement mobile.
- Les données des élèves sont sensibles : limitez les accès.
- Les frais du service de paiement sont à compter à part.

## Combien prévoir
À partir de 1 200 € (400 000 FCFA) pour une première tâche. À partir de 4 000 € (1 500 000 FCFA) pour relier inscriptions, paiements, reçus et relances. Hors outils tiers.

## Exemple
Exemple fictif : 300 élèves et 3 versements par an donnent 900 paiements. À 5 minutes chacun, c’est 75 heures par an au guichet et au registre.

## Et maintenant
[Voir le parcours complet pour une école](/solutions/ecoles), ou [prendre rendez-vous](/rendez-vous).
`,
    bodyEn: `
Parents pay school fees by card or mobile payment, in one go or in instalments. The receipt goes out right away and the payment is recorded under the right name. Reminders only go to families who are late, with a message you approved.

## Before
- The queue at the cash desk grows.
- Paper receipts get lost.
- You go through a register to know who has paid.

## After
- Parents pay without travelling.
- Every payment has its receipt.
- The head sees balances due, class by class.

## Points of attention
- Plan a solution for families without a card or mobile payment.
- Student data is sensitive: restrict access.
- Payment service fees are counted separately.

## What to budget
From €1,200 (400,000 FCFA) for a first task. From €4,000 (1,500,000 FCFA) to connect enrolment, payments, receipts and reminders. Excluding third-party tools.

## Example
Fictional example: 300 students and 3 instalments a year make 900 payments. At 5 minutes each, that is 75 hours a year at the desk and in the register.

## What next
[See the full journey for a school](/solutions/ecoles), or [book a meeting](/rendez-vous).
`,
  },
  {
    slug: 'ia-au-travail-usages-pme',
    titleFr: 'IA au travail : 5 usages concrets pour une PME', titleEn: 'AI at work: 5 practical uses for a small business',
    excerptFr: 'Cinq usages à essayer cette semaine, et ce qu’il ne faut jamais partager.',
    excerptEn: 'Five uses to try this week, and what never to share.',
    bodyFr: `
L’IA est utile quand elle prépare un travail que vous relisez. Commencez par des tâches sans risque : un texte, un résumé, un tableau. Vous gardez la décision, et les données sensibles restent chez vous.

## Cinq usages
- **Répondre à un client** : l’IA propose une réponse, vous corrigez le ton et vous envoyez.
- **Préparer un devis** : elle met en forme vos notes, vous vérifiez les prix.
- **Résumer un long document** : elle en tire les points clés, vous relisez les passages importants.
- **Mettre un tableau au propre** : elle repère les doublons et les cases vides.
- **Rédiger une relance** : trois versions, de la plus douce à la plus ferme.

## Avant
Chacun essaie de son côté, sans règle, parfois avec des données de clients.

## Après
L’équipe utilise les mêmes modèles, relit toujours, et sait ce qui ne se partage pas : mots de passe, données personnelles, contrats, données bancaires.

## Combien prévoir
Une journée de formation pour votre équipe : à partir de [À COMPLÉTER : prix de la journée de formation].

## Exemple
Exemple fictif : une équipe écrit 10 réponses par jour, à 8 minutes chacune, soit 1 h 20. Avec un brouillon à relire en 3 minutes, elle y passe 30 minutes.

## Et maintenant
[Découvrir la formation IA au travail](/solutions/formation-suivi), ou lire [ce qu’il ne faut pas partager avec une IA](/ressources/articles/ia-au-travail-donnees-a-ne-pas-partager).
`,
    bodyEn: `
AI is useful when it prepares work that you review. Start with low-risk tasks: a text, a summary, a spreadsheet. You keep the decision, and sensitive data stays with you.

## Five uses
- **Replying to a customer**: AI suggests an answer, you adjust the tone and send it.
- **Preparing a quote**: it formats your notes, you check the prices.
- **Summarising a long document**: it pulls out the key points, you reread the important passages.
- **Tidying up a spreadsheet**: it spots duplicates and empty cells.
- **Writing a reminder**: three versions, from the softest to the firmest.

## Before
Everyone tries on their own, without rules, sometimes with customer data.

## After
The team uses the same templates, always reviews, and knows what is never shared: passwords, personal data, contracts, banking details.

## What to budget
A training day for your team: from [TO COMPLETE: price of the training day].

## Example
Fictional example: a team writes 10 replies a day at 8 minutes each, or 1 h 20. With a draft reviewed in 3 minutes, it takes 30 minutes.

## What next
[Discover the AI at work training](/solutions/formation-suivi), or read [what not to share with an AI](/ressources/articles/ia-au-travail-donnees-a-ne-pas-partager).
`,
  },
];
