# Exploitation

## Bases

- Local : Neon `family-hub-backup`, branche `dev` (`ep-spring-truth-b9vjj7sz`), dans `.env`.
- Production : Neon `ep-aged-flower-b9sgwq8t`, en secret Fly, copie dans `.env.production`.
- Variables : `DATABASE_URL`, `PORT`, `SECRET_KEY`. Jamais dans le dépôt.
- Avant d'écrire en base, vérifier que `.env` vise bien la dev.

## Lancer en local

```bash
npm install
npm start
```

Pas de watcher : relancer le serveur après chaque changement.

## Comptes

Pas d'inscription. Créer un compte ou changer son mot de passe :

```bash
node scripts/creer-utilisateur.js email@example.com mot-de-passe
```

## Production

- App Fly `ch-ow`, région `cdg`, une petite machine qui s'éteint au repos.
- Sessions et photos dans PostgreSQL (le disque de Fly s'efface).
- Mettre en ligne : `fly deploy -a ch-ow`. Les migrations tournent au démarrage, donc chaque déploiement peut changer la base.
- Une migration doit pouvoir tourner deux fois sans erreur.

## Tickets de caisse

Tout est dans `tickets/` (hors Git).

1. Ajouter le reçu dans le JSON du magasin (`tickets/<magasin>/`). La somme des lignes doit donner le total.
2. `node tickets/extraire.cjs` puis `node tickets/correspondances.cjs`.
3. Importer en dev puis en production :

```bash
node scripts/importer-tickets.js
DATABASE_URL="$(grep '^DATABASE_URL=' .env.production | cut -d= -f2-)" node scripts/importer-tickets.js --prod
```

Un produit mal rangé : corriger sa règle dans `tickets/correspondances.cjs`, relancer, puis appliquer les lignes changées sur les deux bases :

```bash
node scripts/corriger-libelles.js fichier.txt
DATABASE_URL="$(grep '^DATABASE_URL=' .env.production | cut -d= -f2-)" node scripts/corriger-libelles.js fichier.txt --prod
```

Les corrections sont gardées dans `tickets/corrections/`, nommées `AAAA-MM-JJ-<type>-<sujet>`.

Dans les règles, la première qui correspond gagne : une marque passe avant le mot qu'elle contient.

## Sauvegarde

Après chaque import, et au moins chaque semaine :

```bash
DATABASE_URL="$(grep '^DATABASE_URL=' .env.production | cut -d= -f2-)" node scripts/exporter-donnees.js
```

Les CSV vont dans `family-hub-data/`, la sauvegarde complète dans `sauvegardes/`.

## IP bloquée

```sql
DELETE FROM ip_bloquees WHERE ip = '<adresse>';
```

## Vérifier

- Tests de l'interface : `npx jest` dans `frontend/`.
- Routes : `node scripts/verifier-api.js` (dev seulement).
- Olumide valide sur son téléphone.

## Leçons

- Rien ne doit garder la base Neon éveillée : sinon le calcul gratuit s'épuise et l'app tombe.
- Dev et production partagent le même calcul gratuit : arrêter les serveurs de test.
- Toute donnée ajoutée ou corrigée passe par une migration, pour arriver aussi en production.
- Un contrôle de migration vérifie une règle, jamais un nombre relevé sur la dev.
- Machine arrêtée après une panne DNS chez Fly : `fly machine restart -a ch-ow`.
