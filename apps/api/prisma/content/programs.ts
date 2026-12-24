/** Premier programme. Sans dates : la page affiche « Ouverture bientôt » jusqu'à ce que l'admin les choisisse. */
export const programs = [
  {
    slug: 'programme-de-co-financement', price: 10000, months: 3, places: 5, published: true,
    titleFr: 'Programme de co-financement', titleEn: 'Co-funding programme',
    excerptFr: 'Votre budget ne suffit pas pour un site professionnel ? BeCare prend en charge une partie du prix et vous payez le reste en trois mois.',
    excerptEn: 'Is your budget too small for a professional website? BeCare covers part of the price and you pay the rest over three months.',
    includedFr: ['Un site professionnel d’une page', 'Un bouton WhatsApp pour que vos clients vous écrivent', 'Un formulaire de contact', 'Un affichage adapté au téléphone et à l’ordinateur'].join('\n'),
    includedEn: ['A professional one-page website', 'A WhatsApp button so your customers can write to you', 'A contact form', 'A layout that works on phones and computers'].join('\n'),
    commitmentsFr: ['Partager BeCare une fois par mois pendant le programme, en disant que vous en bénéficiez', 'Parler de BeCare autour de vous', 'Afficher « Réalisé avec BeCare » sur votre site', 'Nous autoriser à présenter votre projet dans nos réalisations', 'Donner un avis sincère à la fin, même s’il n’est pas parfait'].join('\n'),
    commitmentsEn: ['Share BeCare once a month during the programme, saying that you benefit from it', 'Tell the people around you about BeCare', 'Display “Made with BeCare” on your website', 'Allow us to present your project among our work', 'Give an honest review at the end, even if it is not perfect'].join('\n'),
    bodyFr: `
## Comment ça se passe
- Vous envoyez votre candidature depuis cette page. Elle ne vous engage à rien et ne coûte rien.
- Nous l’étudions et nous vous répondons par email.
- Si elle est retenue, vous recevez un devis. Il montre le prix normal, la part prise en charge par BeCare et vos trois paiements.
- Le travail commence après votre premier paiement. Le site est mis en ligne après le troisième.

## Ce qui n’est pas compris
Le nom de domaine et les modifications demandées après la mise en ligne se paient à part. Nous vous donnons leur prix avant de commencer.

## Bon à savoir
Votre prix ne dépend pas du nombre de personnes que vous nous présentez : personne n’a à recruter pour participer. L’aide de BeCare n’est pas un prêt, vous n’avez rien à rembourser.

Votre projet est plus grand ? [Écrivez-nous](/contact) : nous vous dirons ce qui est possible.
`,
    bodyEn: `
## How it works
- You send your application from this page. It is free and commits you to nothing.
- We review it and reply by email.
- If it is accepted, you receive a quote. It shows the normal price, the share covered by BeCare and your three payments.
- Work starts after your first payment. The website goes live after the third.

## What is not included
The domain name and any changes requested after launch are paid separately. We give you their price before we start.

## Good to know
Your price does not depend on how many people you introduce to us: nobody has to recruit to take part. BeCare’s support is not a loan, there is nothing to pay back.

Is your project bigger? [Write to us](/contact) and we will tell you what is possible.
`,
  },
];
