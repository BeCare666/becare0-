# BeCare

Site et administration de BeCare : digitalisation, transition numérique et automatisation des entreprises.

| Dossier | Rôle |
|---|---|
| `apps/web` | Next.js 15, Tailwind 4 : site public FR (`/`) et EN (`/en`), administration (`/admin`) |
| `apps/api` | NestJS 11, Prisma, TiDB Cloud, Brevo, Cloudinary |
| `legacy` | Ancien site, en local seulement (ignoré par Git) |

## Démarrer

```bash
npm install
cp apps/api/.env.example apps/api/.env          # remplir DATABASE_URL, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
cp apps/web/.env.example apps/web/.env
npm run db:migrate                              # crée les tables
npm run build -w @becare/api
npm run db:seed                                 # crée le premier administrateur
npm run dev:api                                 # http://localhost:4000/api/health
npm run dev:web                                 # http://localhost:3000 ; administration : /admin
```

Sans clé Brevo, hors production, les emails ne partent pas : leur lien s'affiche dans la console de l'API.

Paiements FeexPay : clé secrète `FEEXPAY_API_KEY` dans l'API (chaque paiement est vérifié par le serveur), clé publique et identifiant de boutique dans le site (`NEXT_PUBLIC_FEEXPAY_PUBLIC_KEY`, `NEXT_PUBLIC_FEEXPAY_SHOP_ID`). Sans clé, hors production, le paiement en ligne est simulé ; en production, il n'est pas proposé (virement et espèces restent possibles).

## Mise en ligne

Render (API), Vercel (site), TiDB Cloud, Brevo, Cloudinary, FeexPay : guide pas à pas dans [`MISE_EN_LIGNE.md`](MISE_EN_LIGNE.md).

## Règles

- Tout texte public existe en français **et** en anglais : `src/i18n/fr.ts` et `en.ts`, ou champs `xxxFr` / `xxxEn` en base.
- Aucun chiffre, client ou contact inventé : un bloc sans donnée réelle reste masqué.
- La base évolue seulement par migrations versionnées (`apps/api/prisma/migrations`).
- `updateMany` n'empêche pas deux requêtes simultanées de réussir. Quand une seule doit gagner (paiement, accord, lien à usage unique), utiliser `$executeRaw` et lire le nombre de lignes modifiées.
- Orange `flame` : toujours avec un texte `night`. Orange en texte sur fond clair : `ember`.

## Tests

Sur une base de test ayant reçu les migrations :

```bash
npm run build -w @becare/api
TEST_DATABASE_URL="mysql://…/becare_test" npm test
```
