# RTMP Stream Manager

Plateforme de gestion de flux RTMP multi-live. Permet à une équipe de créer, gérer et distribuer des flux RTMP avec génération automatique des stream keys et des URLs OBS/VLC, contrôle d'accès par rôle et tableau de bord complet.

---

## Sommaire

1. [Architecture](#architecture)
2. [Prérequis](#prérequis)
3. [Installation](#installation)
4. [Configuration](#configuration)
5. [Démarrage](#démarrage)
6. [Seeder — Compte administrateur](#seeder--compte-administrateur)
7. [Utilisation](#utilisation)
8. [Endpoints API (tRPC)](#endpoints-api-trpc)
9. [Rôles et permissions](#rôles-et-permissions)
10. [Structure du projet](#structure-du-projet)
11. [Commandes disponibles](#commandes-disponibles)
12. [Serveur RTMP Nginx](#serveur-rtmp-nginx)
13. [Sécurité en production](#sécurité-en-production)

---

## Architecture

L'application repose sur une stack **Node.js / TypeScript** unifiée :

| Couche | Technologie |
|--------|-------------|
| Serveur HTTP | Express 4 |
| API | tRPC 11 (type-safe, sans REST classique) |
| Frontend | React 19 + Vite 7 |
| UI | Tailwind CSS 4 + shadcn/ui |
| Base de données | MySQL / TiDB (via Drizzle ORM) |
| Authentification | JWT (cookie signé) + OAuth Manus |
| Hachage mots de passe | bcryptjs (10 rounds) |

---

## Prérequis

Avant d'installer le projet, assurez-vous de disposer des éléments suivants :

| Outil | Version minimale | Vérification |
|-------|-----------------|--------------|
| Node.js | 20 LTS | `node --version` |
| pnpm | 10.x | `pnpm --version` |
| MySQL ou TiDB | 8.0+ | `mysql --version` |
| Git | 2.x | `git --version` |

> **Note :** pnpm peut être installé via `npm install -g pnpm` ou `corepack enable && corepack prepare pnpm@latest --activate`.

---

## Installation

### 1. Cloner le dépôt

```bash
git clone <url-du-depot> rtmp-stream-manager
cd rtmp-stream-manager
```

### 2. Installer les dépendances

```bash
pnpm install
```

### 3. Créer la base de données

Connectez-vous à votre serveur MySQL et créez la base :

```sql
CREATE DATABASE rtmp_manager CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'rtmp_user'@'localhost' IDENTIFIED BY 'votre_mot_de_passe';
GRANT ALL PRIVILEGES ON rtmp_manager.* TO 'rtmp_user'@'localhost';
FLUSH PRIVILEGES;
```

---

## Configuration

Créez un fichier `.env` à la racine du projet en vous basant sur le modèle ci-dessous :

```env
# ── Base de données ────────────────────────────────────────────────────────────
DATABASE_URL=mysql://rtmp_user:votre_mot_de_passe@localhost:3306/rtmp_manager

# ── Sécurité ──────────────────────────────────────────────────────────────────
# Clé secrète pour signer les cookies de session JWT (min. 32 caractères)
JWT_SECRET=changez-cette-valeur-en-production-avec-une-chaine-aleatoire-longue

# ── OAuth Manus (optionnel, pour la connexion via Manus) ──────────────────────
VITE_APP_ID=votre_app_id_manus
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://manus.im

# ── Informations propriétaire (optionnel) ─────────────────────────────────────
OWNER_OPEN_ID=votre_open_id
OWNER_NAME=Votre Nom

# ── API Forge Manus (optionnel, pour les notifications) ───────────────────────
BUILT_IN_FORGE_API_URL=https://forge.manus.ai
BUILT_IN_FORGE_API_KEY=votre_cle_api_forge

# ── Environnement ─────────────────────────────────────────────────────────────
NODE_ENV=development
```

> **Important :** Ne commitez jamais le fichier `.env` dans votre dépôt Git. Il est déjà inclus dans `.gitignore`.

---

## Démarrage

### 1. Appliquer les migrations de base de données

```bash
pnpm drizzle-kit generate
pnpm drizzle-kit migrate
```

Cette commande crée les tables suivantes :
- `users` — utilisateurs avec rôles (admin / moderator / user)
- `streams` — flux RTMP avec stream keys uniques
- `stream_history` — historique des événements par flux
- `invitations` — invitations par email avec tokens sécurisés

### 2. Créer le compte administrateur

```bash
pnpm seed:admin
```

Cette commande insère (ou met à jour) le compte administrateur par défaut :

| Champ | Valeur |
|-------|--------|
| Login | `admin` |
| Mot de passe | `admin` |
| Rôle | `admin` |
| Email | `admin@rtmp-manager.local` |

> **⚠️ Changez ce mot de passe immédiatement en production** (voir section [Sécurité en production](#sécurité-en-production)).

### 3. Lancer le serveur de développement

```bash
pnpm dev
```

L'application est accessible sur **http://localhost:3000**.

### 4. Build de production

```bash
pnpm build
pnpm start
```

---

## Seeder — Compte administrateur

Le script `scripts/seed-admin.mjs` peut être relancé à tout moment pour réinitialiser le compte admin (utile en cas d'oubli du mot de passe) :

```bash
pnpm seed:admin
```

Le script effectue les opérations suivantes :
1. Vérifie si un utilisateur avec `openId = "local-admin"` ou `email = "admin@rtmp-manager.local"` existe déjà.
2. Si oui, met à jour son mot de passe et son rôle (`admin`).
3. Si non, crée le compte avec le mot de passe haché (bcrypt, 10 rounds).

Pour créer d'autres comptes locaux, modifiez les constantes en tête du fichier `scripts/seed-admin.mjs`.

---

## Utilisation

### Connexion

Rendez-vous sur **http://localhost:3000/login**. Deux méthodes de connexion sont disponibles :

- **Connexion locale** (onglet par défaut) : saisissez `admin` / `admin` pour le compte administrateur.
- **OAuth Manus** : connexion via votre compte Manus (nécessite la configuration des variables `VITE_APP_ID` et `OAUTH_SERVER_URL`).

### Dashboard

Après connexion, vous accédez au tableau de bord sur `/dashboard` :

| Action | Description |
|--------|-------------|
| **Créer un flux** | Bouton en haut à droite → modal avec nom et description |
| **Copier l'URL RTMP** | Icône de copie sur chaque ligne du tableau |
| **Activer / Désactiver** | Bouton toggle sur chaque flux |
| **Modifier** | Icône crayon → modal d'édition |
| **Supprimer** | Icône poubelle → modal de confirmation |
| **Filtrer** | Boutons Tous / Actifs / Inactifs en haut du tableau |
| **Export CSV** | Bouton en haut du tableau → téléchargement immédiat |
| **Historique** | Icône horloge → modal avec tous les événements du flux |

### URL RTMP générée

Chaque flux reçoit automatiquement une URL au format :

```
rtmp://172.25.57.135/live/{stream_key}
```

Cette URL est directement utilisable dans **OBS Studio** (Paramètres → Diffusion → Serveur + Clé de diffusion) ou **VLC** (Média → Diffuser).

### Gestion des utilisateurs (admin uniquement)

Accessible via le bouton **"Utilisateurs"** dans le header du dashboard (visible uniquement pour les administrateurs). Permet de :
- Lister tous les utilisateurs avec leur rôle et date d'inscription.
- Modifier le rôle d'un utilisateur (admin / moderator / user).
- Supprimer un compte utilisateur.

---

## Endpoints API (tRPC)

Tous les appels passent par `/api/trpc`. Voici les procédures disponibles :

### Authentification

| Procédure | Type | Description |
|-----------|------|-------------|
| `auth.me` | Query | Retourne l'utilisateur connecté (ou `null`) |
| `auth.loginLocal` | Mutation | Connexion par login + mot de passe |
| `auth.logout` | Mutation | Déconnexion (supprime le cookie de session) |

### Flux RTMP

| Procédure | Type | Accès | Description |
|-----------|------|-------|-------------|
| `streams.list` | Query | Connecté | Liste tous les flux avec URL RTMP |
| `streams.getById` | Query | Connecté | Détails d'un flux par ID |
| `streams.create` | Mutation | Connecté | Créer un flux (stream_key auto-générée) |
| `streams.update` | Mutation | Connecté | Modifier nom, description ou status |
| `streams.delete` | Mutation | Connecté | Supprimer un flux |
| `streams.toggleStatus` | Mutation | Connecté | Basculer actif ↔ inactif |
| `streams.exportCsv` | Query | Connecté | Exporter la liste en CSV |
| `streams.getHistory` | Query | Connecté | Historique d'un flux |
| `streams.getAllHistory` | Query | Admin | Historique global de tous les flux |

### Utilisateurs

| Procédure | Type | Accès | Description |
|-----------|------|-------|-------------|
| `users.list` | Query | Admin | Liste tous les utilisateurs |
| `users.updateRole` | Mutation | Admin | Modifier le rôle d'un utilisateur |
| `users.delete` | Mutation | Admin | Supprimer un utilisateur |

---

## Rôles et permissions

| Permission | user | moderator | admin |
|-----------|:----:|:---------:|:-----:|
| Voir les flux | ✅ | ✅ | ✅ |
| Créer un flux | ✅ | ✅ | ✅ |
| Modifier ses flux | ✅ | ✅ | ✅ |
| Modifier tous les flux | ❌ | ✅ | ✅ |
| Supprimer ses flux | ✅ | ✅ | ✅ |
| Supprimer tous les flux | ❌ | ✅ | ✅ |
| Voir l'historique global | ❌ | ❌ | ✅ |
| Gérer les utilisateurs | ❌ | ❌ | ✅ |
| Accéder à la page /users | ❌ | ❌ | ✅ |

---

## Structure du projet

```
rtmp-stream-manager/
├── client/                     # Frontend React 19 + Vite
│   └── src/
│       ├── pages/
│       │   ├── Login.tsx       # Page de connexion (local + OAuth)
│       │   ├── Dashboard.tsx   # Tableau de bord principal
│       │   ├── UsersAdmin.tsx  # Gestion des utilisateurs (admin)
│       │   └── Home.tsx        # Redirection selon auth
│       └── components/
│           ├── StatusBadge.tsx      # Badge actif/inactif
│           ├── StreamModal.tsx      # Modal création/édition flux
│           ├── DeleteConfirmModal.tsx
│           └── HistoryModal.tsx     # Historique des publications
├── server/
│   ├── routers.ts              # Routeur tRPC principal
│   ├── db.ts                   # Helpers base de données (Drizzle)
│   ├── routers/
│   │   ├── streams.ts          # Procédures CRUD flux RTMP
│   │   └── users.ts            # Procédures gestion utilisateurs
│   ├── auth.logout.test.ts     # Tests logout
│   ├── auth.local.test.ts      # Tests loginLocal
│   ├── streams.test.ts         # Tests CRUD streams
│   └── users.test.ts           # Tests gestion utilisateurs
├── drizzle/
│   └── schema.ts               # Schéma base de données (Drizzle ORM)
├── scripts/
│   └── seed-admin.mjs          # Seeder compte administrateur
├── shared/
│   └── const.ts                # Constantes partagées
├── package.json
├── .env                        # Variables d'environnement (à créer)
└── README.md
```

---

## Commandes disponibles

| Commande | Description |
|----------|-------------|
| `pnpm dev` | Serveur de développement (port 3000) |
| `pnpm build` | Build de production |
| `pnpm start` | Lancer le build de production |
| `pnpm test` | Exécuter les tests Vitest (36 tests) |
| `pnpm seed:admin` | Créer / réinitialiser le compte admin |
| `pnpm drizzle-kit generate` | Générer les migrations SQL |
| `pnpm drizzle-kit migrate` | Appliquer les migrations |
| `pnpm check` | Vérification TypeScript |
| `pnpm format` | Formatage Prettier |

---

## Serveur RTMP Nginx

Pour recevoir les flux RTMP, configurez **nginx-rtmp-module** sur votre serveur `172.25.57.135` :

```nginx
rtmp {
    server {
        listen 1935;
        chunk_size 4096;

        application live {
            live on;
            record off;

            # Autoriser tous les flux (les stream keys sont gérées par l'application)
            allow publish all;
            allow play all;
        }
    }
}
```

Installez le module sur Ubuntu/Debian :

```bash
sudo apt update
sudo apt install libnginx-mod-rtmp
```

Puis rechargez nginx :

```bash
sudo nginx -t && sudo systemctl reload nginx
```

**Configuration OBS Studio :**

| Champ | Valeur |
|-------|--------|
| Service | Personnalisé |
| Serveur | `rtmp://172.25.57.135/live` |
| Clé de diffusion | `{stream_key}` (copiée depuis le dashboard) |

---

## Sécurité en production

Avant de déployer en production, effectuez les actions suivantes :

1. **Changer le mot de passe admin** — Connectez-vous, accédez au profil ou relancez le seeder avec un nouveau mot de passe modifié dans `scripts/seed-admin.mjs`.

2. **Générer un JWT_SECRET fort** — Utilisez une chaîne aléatoire d'au moins 64 caractères :
   ```bash
   node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
   ```

3. **Activer HTTPS** — Placez l'application derrière un reverse proxy (Nginx, Caddy) avec un certificat TLS valide.

4. **Restreindre l'accès RTMP** — Configurez nginx-rtmp pour n'accepter les publications que depuis des IPs autorisées ou implémenter une validation de stream key via le hook `on_publish`.

5. **Rate limiting** — Ajoutez un middleware de limitation de taux sur `auth.loginLocal` pour prévenir les attaques par force brute.

---

*RTMP Stream Manager — Développé avec React 19, Express 4, tRPC 11 et Drizzle ORM.*
