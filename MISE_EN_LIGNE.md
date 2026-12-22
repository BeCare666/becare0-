# Mise en ligne de BeCare (étape 6)

Hébergement retenu le 2026-12-18, sur le modèle d'Ifaôladé :

- **API** : Render, région Francfort, fichier `render.yaml`.
- **Site** : Vercel, région Francfort, fichier `apps/web/vercel.json`.
- **Base** : TiDB Cloud, région eu-central-1.
- **Emails** : Brevo.
- **Images** : Cloudinary.
- **Paiements** : FeexPay.

Dans ce guide, `<domaine>` désigne le nom de domaine de BeCare, par exemple `becare.bj`. L'API est servie sur `api.<domaine>`.

Les secrets se saisissent uniquement dans les tableaux de bord de Render et de Vercel. Ils n'entrent jamais dans le dépôt Git.

## Étape A. Base de données : TiDB Cloud

1. Créez un cluster **Serverless** dans la région **eu-central-1 (Frankfurt)**, puis une base `becare`.
2. Dans *Connect*, copiez la chaîne de connexion Prisma et ajoutez-y `?sslaccept=strict` :
   `mysql://<utilisateur>:<mot de passe>@gateway01.eu-central-1.prod.aws.tidbcloud.com:4000/becare?sslaccept=strict`
3. Vérifiez que les sauvegardes automatiques sont actives.

**Réussi quand** vous avez la chaîne de connexion. Les tables seront créées par Render à l'étape E.

## Étape B. Emails : Brevo

1. Dans *Expéditeurs et domaines*, ajoutez `<domaine>`.
2. Ajoutez chez votre registraire les enregistrements DNS que Brevo affiche : SPF, DKIM et DMARC.
3. Créez une clé d'API (*SMTP et API › Clés API*).
4. Choisissez :
   - l'adresse d'envoi, par exemple `contact@<domaine>` (`MAIL_FROM_EMAIL`) ;
   - l'adresse qui reçoit les alertes de l'équipe (`MAIL_ADMIN_EMAIL`).

**Réussi quand** Brevo affiche le domaine comme authentifié. En production, l'API refuse de démarrer sans clé Brevo, pour ne jamais perdre un email.

## Étape C. Images et fichiers : Cloudinary

Reprenez les trois valeurs du compte : `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` et `CLOUDINARY_API_SECRET`.

Les fichiers échangés dans l'espace client y sont stockés en accès privé. L'offre gratuite limite chaque fichier à 10 Mo.

## Étape D. Paiements : FeexPay

- **Pour l'API** : la clé secrète, `FEEXPAY_API_KEY`. Le serveur vérifie chaque paiement auprès de FeexPay avec cette clé.
- **Pour le site** : la clé publique et l'identifiant de boutique, `NEXT_PUBLIC_FEEXPAY_PUBLIC_KEY` et `NEXT_PUBLIC_FEEXPAY_SHOP_ID`.
- Le mode est **LIVE** : tout paiement en ligne débite réellement.

### Facultatif : services d'adresses de la recherche automatique

- **Hunter** : créez un compte sur hunter.io (le plan gratuit donne 50 crédits par mois), puis copiez la clé API dans `HUNTER_API_KEY`, dans les variables de l'API sur Render.
- **Snov.io** : créez un compte sur snov.io, puis copiez l'identifiant (client ID) et le secret (client secret) de l'API, depuis les réglages du compte, dans `SNOV_CLIENT_ID` et `SNOV_CLIENT_SECRET`.
- **Apollo** : créez un compte sur apollo.io avec une adresse professionnelle (le plan gratuit l'exige pour l'API), créez une clé API depuis les réglages du compte, puis copiez-la dans `APOLLO_API_KEY`.
- **Anymail Finder** : créez un compte sur anymailfinder.com (essai de 7 jours avec 100 crédits ; la carte est vérifiée sans être débitée), activez l'API sur app.anymailfinder.com/settings/api (bouton « Enable API » si la clé est masquée), puis copiez la clé dans `ANYMAIL_FINDER_API_KEY`.
- Un service sans clé est simplement sauté. Sans aucune clé, la recherche automatique ajoute quand même les sociétés du registre, mais ne cherche leurs adresses que sur leur site, quand il est connu.
- Après avoir ajouté une clé, ouvrez Admin › Recherche automatique : le service doit afficher « Prêt ». Le premier passage confirme que l'accès fonctionne ; une erreur s'affiche dans le journal des passages.

## Étape E. Dépôt GitHub, puis API sur Render

1. Créez sur GitHub un dépôt **privé**, vide, sans README. Depuis `E:\ARCHIVE\becare` :
   ```bash
   git remote add origin https://github.com/<compte>/<depot>.git
   git push -u origin main
   ```
2. Sur Render, choisissez *New › Blueprint* et sélectionnez le dépôt. Render lit `render.yaml`.
3. Renseignez les variables marquées `sync: false` :
   - `DATABASE_URL` : celle de l'étape A ;
   - `WEB_URL` : `https://<domaine>,https://www.<domaine>` ;
   - les clés des étapes B, C et D.

   `JWT_SECRET` est généré automatiquement.
4. Chaque déploiement compile l'API et applique les migrations (`prisma migrate deploy`).

L'API **refuse de démarrer** si la configuration est dangereuse :

- secret trop court ;
- base sans TLS ;
- site sans https ;
- Brevo absent.

Lisez alors le message dans les journaux de Render.

**Réussi quand** `https://<service>.onrender.com/api/health` répond `{"ok":true,"db":"ok"}`.

## Étape F. Premier administrateur et contenus de départ

À faire une seule fois, depuis votre PC.

`apps/api/.env` contient toutes les variables de l'API, dont `DATABASE_URL` : la **vraie base en ligne**.

1. Dans ce fichier, renseignez `ADMIN_EMAIL`, `ADMIN_PASSWORD` (12 caractères au moins) et `ADMIN_FIRSTNAME`.
2. Lancez :
   ```bash
   npm run db:seed            # premier administrateur
   npm run db:seed-content    # contenus de départ ; ne remplace jamais ce qui existe déjà
   ```
3. Effacez ensuite `ADMIN_PASSWORD`.

Les autres membres de l'équipe s'ajoutent ensuite par invitation, dans *Admin › Utilisateurs*.

## Étape G. Site sur Vercel

1. Importez le dépôt et réglez *Root Directory* sur `apps/web`. `vercel.json` gère l'installation depuis la racine.
2. Variables d'environnement, pour *Production* :
   - `NEXT_PUBLIC_API_URL=https://api.<domaine>/api`
   - `NEXT_PUBLIC_SITE_URL=https://<domaine>`
   - `NEXT_PUBLIC_FEEXPAY_PUBLIC_KEY` et `NEXT_PUBLIC_FEEXPAY_SHOP_ID`
   - `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` : facultatif, voir l'étape I.
3. Les préversions de Vercel ne sont jamais indexées par Google. Seul le déploiement de production l'est, et seulement en https.

## Étape H. Nom de domaine

1. **Vercel**, *Domains* : ajoutez `<domaine>` et `www.<domaine>`, puis créez chez votre registraire les enregistrements DNS indiqués.
2. **Render**, *Settings › Custom Domains* : ajoutez `api.<domaine>`, puis créez l'enregistrement CNAME indiqué.
3. Une fois les certificats https actifs, redéployez le site sur Vercel, pour qu'il prenne `NEXT_PUBLIC_API_URL`.

**Réussi quand** `https://<domaine>` s'ouvre et que la page Diagnostic affiche ses 10 questions.

## Étape I. Google Search Console

1. Ajoutez la propriété :
   - de type *Domaine*, validée par un enregistrement TXT dans le DNS ;
   - ou de type *Préfixe d'URL*, avec la méthode *Balise HTML*. Collez alors le contenu de la balise dans `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`, puis redéployez.
2. Dans *Sitemaps*, soumettez `https://<domaine>/sitemap.xml`. Le plan du site se met à jour seul quand vous publiez un contenu.

## Étape J. À remplir dans l'admin avant l'ouverture

- **Coordonnées** : téléphone, WhatsApp, email, lieu, réseaux sociaux. Sans valeur, un bloc reste masqué.
- **Mentions légales** : raison sociale, forme, RCCM, IFU, adresse, directeur de la publication.
- **Réalisations et chiffres** : ajoutez vos projets réalisés, puis tenez à jour les chiffres (clients, projets, distinctions).
- **Diagnostics approfondis › Réglages** :
  - le prix ;
  - la déduction ;
  - les coordonnées de virement.

  Sans prix, la page n'est pas proposée.
- **Créneaux** : ouvrez des créneaux de rendez-vous.

## Étape K. Vérifications avant l'ouverture

- [ ] Tests de l'API :

  ```bash
  npm run build -w @becare/api && TEST_DATABASE_URL=… npm test
  ```

  Utilisez une base de test, jamais celle de production. Tous les tests doivent passer.
- [ ] Sur le vrai site, sur ordinateur et sur téléphone, en français et en anglais :
  - diagnostic gratuit ;
  - demande de rendez-vous ;
  - message de contact.

  Pour chacun, l'email de confirmation doit arriver.
- [ ] Dans l'admin : confirmer le rendez-vous, puis créer, envoyer et accepter un devis d'essai.
- [ ] Espace client : depuis ce devis accepté, créer le projet, écrire une étape, ouvrir l'espace, puis se connecter avec le lien reçu par email et envoyer un fichier.
- [ ] Paiement FeexPay : décidez si vous faites un vrai paiement de faible montant pour valider la clé. Elle n'a jamais été testée par un paiement réel.
- [ ] `https://<domaine>/robots.txt` doit donner le plan du site, et `https://<domaine>/sitemap.xml` lister les pages.
- [ ] Lighthouse supérieur à 90 (Chrome › Outils de développement › Lighthouse), sur l'accueil, Diagnostic et une Solution.

## Étape L. Conformité, sauvegardes et supervision

- [ ] Vérifier auprès de l'**APDP** (Bénin) les formalités à accomplir pour les données des prospects et des clients.
- [ ] TiDB Cloud : faire **une restauration test** d'une sauvegarde.
- [ ] Render : activer les alertes par email en cas d'échec de la sonde `/api/health`.
- [ ] Aucune mesure d'audience ni aucun cookie publicitaire : pas de bandeau cookies. Il faudra en ajouter un avant tout outil de ce type.

## Risque connu

`npm audit` signale 4 failles élevées dans les outils de Prisma (`deepmerge-ts` et `effect`, via `@prisma/config`). Ces outils ne servent qu'aux commandes de compilation et de migration, sur notre propre schéma : aucune donnée d'un visiteur ne les atteint. Leur correction impose Prisma 7, une migration majeure à planifier à part.
