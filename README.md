# Site Emu129

Le site du serveur Emu129, dans l'esprit des sites de jeux de 2009 : news, wiki (dont les commandes), changelog, et
la page **Jouer** (`/play`) qui ouvre le client navigateur.

Les news écrites ici s'affichent aussi **en jeu**, sur l'écran de connexion : le serveur
[Emu129](https://github.com/Emu129/Emu129) lit le flux `/news.xml` du site (réglage `emu.server.news-feed`).

## Écrire

Tout le contenu est en Markdown, dans `content/`. Un push sur `main` reconstruit et redéploie le site.

| Quoi | Où | En-tête |
| --- | --- | --- |
| News | `content/news/AAAA-MM-JJ-titre.md` | `title` (obligatoire), `category` (`news` ou `maj`, `news` par défaut), `author`, `summary` (résumé, sinon le premier paragraphe), `icon` (image à côté du titre sur l'écran de connexion, sinon le badge de la catégorie) |
| Page du wiki | `content/wiki/nom.md` | `title` (obligatoire), `order` (rang dans les menus), `description` |
| Page du wiki des maîtres du jeu | `content/wiki/admin/nom.md`, servie sur `/wiki/admin/nom/` | les mêmes |
| Changelog | `content/changelog.md` | une section `## …` par date ou version, la plus récente en haut |

Le flux `/news.xml`, repris par l'écran de connexion du jeu, contient les news et chaque section datée du changelog
(`## 19 décembre 2026`), avec un badge par catégorie : **NEWS**, **MAJ** ou **CHANGELOG**
(`static/img/news/*.png`). Le client les affiche tels quels dans un cadre de 60 x 26 px : pour les redessiner,
`python3 tools/generate_news_icons.py` (Pillow).

L'en-tête se place entre deux lignes `---` en haut du fichier :

```markdown
---
title: Les métiers arrivent
author: L'équipe Emu129
---
Texte de la news, en Markdown.
```

Les adresses sont en anglais : nommer les fichiers en anglais (`content/wiki/commands.md` donne `/wiki/commands/`).

Les deux dernières sections du changelog et les quatre dernières news apparaissent sur l'accueil. La page
`content/wiki/commands.md` (commandes du tchat) et `content/wiki/admin/console.md` (console des maîtres du jeu) reprennent
les tableaux du README d'Emu129 : les mettre à jour quand une commande change.

## Mon compte et administration

Le **wiki des maîtres du jeu** (`/wiki/admin/` : console, panel admin) n'est servi qu'à un maître du jeu connecté sur
le site : pour chaque page, nginx demande au serveur si le cookie de session est celui d'un maître du jeu
(`auth_request` vers `/api/session/game-master`). Sinon, il renvoie vers `/account/?next=…`, qui ramène à la page une
fois connecté. Les liens vers ces pages n'apparaissent qu'aux maîtres du jeu. En local (`npm run dev`), rien n'est
protégé.

- **`/account/`** : le joueur se connecte avec ses identifiants du jeu, voit ses personnages (classe, niveau), change son
  mot de passe et sa question secrète.
- **`/admin/`** : réservé aux comptes maîtres du jeu. Créer un compte (nom, mot de passe, pseudo, niveau de maître du
  jeu, question secrète), chercher dans la liste, bannir ou débannir (un compte banni est aussitôt déconnecté du jeu),
  changer le niveau de maître du jeu, réinitialiser un mot de passe. Un maître du jeu ne peut ni se bannir ni se retirer
  ses propres droits.

Ces pages sont statiques : `static/js/account.js` parle à l'API des comptes du serveur
[Emu129](https://github.com/Emu129/Emu129), sur `/api/`, que l'image Docker relaie vers `SERVER_URL`. La session tient
dans un cookie `HttpOnly`, `SameSite=Strict`, et `Secure` en https. En local (`npm run dev`), `/api/` n'existe pas : ces
pages affichent alors « Le serveur de jeu ne répond pas ».

## Construire et prévisualiser

Node 20 ou plus récent.

```
npm ci
npm run dev      # construit dans dist/ puis sert http://localhost:4000
npm test
```

`npm run build` accepte `SITE_URL` (adresse publique, pour les liens absolus du flux RSS, `https://dofus.rawz06.fr`
par défaut), `SITE_NAME`, `PLAY_PATH` et `CLIENT_RELEASES_REPO` (dépôt dont les Releases portent les clients de bureau,
`Emu129/Emu129-client-ruffle` par défaut).

La page **Télécharger** (`/download/`) prend les fichiers `.exe`, `.dmg` et `Linux….tar.gz` de la dernière release
de ce dépôt : à la construction, puis à nouveau dans le navigateur, pour suivre les releases publiées entre deux
déploiements. Sans réseau, ses boutons mènent à la page des Releases. En local, `/play` n'existe pas : c'est l'image Docker qui le relie au client.

## Image Docker et déploiement

Chaque push sur `main` publie `ghcr.io/emu129/emu129-site` (`latest` et `sha-<commit>`) puis appelle le webhook Dokploy
du secret `DOKPLOY_DEPLOY_URL`, s'il existe. La variable de dépôt `SITE_URL` change l'adresse publique.

L'image sert le site avec nginx, et **relaie le client navigateur**
([Emu129-client-ruffle](https://github.com/Emu129/Emu129-client-ruffle)) :

- `/play` affiche la page du jeu (la racine du client) ;
- `/dofus/news.xml`, que le client demande pour l'écran de connexion, est servi par le site lui-même : les news du
  site s'affichent en jeu sans rien régler sur le serveur (les encarts, `/dofus/banners.txt`, restent au serveur) ;
- les anciennes adresses en français (`/telecharger/`, `/wiki/commandes/`…) renvoient vers les nouvelles ;
- tout chemin que le site n'a pas (`ruffle/`, `client/`, `v/`, `ws/` en WebSocket, `dofus/`, `settings.js`,
  `client-manifest.txt`…) part au client. Les versions de bureau réglées sur `https://…` continuent donc de marcher.

| Variable | Rôle | Défaut |
| --- | --- | --- |
| `CLIENT_URL` | adresse du conteneur du client navigateur, vue depuis celui du site | `http://emu129-client:8000` |
| `SERVER_URL` | adresse HTTP du serveur Emu129 (son port 8080, sans `/` final), vue depuis le conteneur du site : `/api/` y est relayé | `http://emu129:8080` |

Le serveur de jeu peut être arrêté ou absent : le site démarre quand même (l'adresse est résolue à chaque requête), et
seules les pages **Mon compte** et **Administration** en souffrent.

Mise en place sur Dokploy, une fois :

1. Créer une application à partir de l'image `ghcr.io/emu129/emu129-site:latest`, port **8080**, avec `CLIENT_URL`
   pointant vers le conteneur du client (même réseau Docker).
2. Déplacer le domaine public (`dofus.rawz06.fr`) du client vers cette application. Le client n'a plus besoin de
   domaine à lui.
3. Copier l'URL du webhook de déploiement dans le secret `DOKPLOY_DEPLOY_URL` de ce dépôt.
4. Pour **Mon compte** et **Administration** : mettre le conteneur du serveur Emu129 sur le même réseau Docker et régler
   `SERVER_URL` sur son nom (par exemple `http://emu129:8080`).

Sans Docker, n'importe quel hébergement statique sert `dist/` ; il faut alors relayer `/play` et les chemins du client
soi-même (et `/api/` vers le serveur), comme dans `docker/default.conf.template`.

## Contenu et droits

Les illustrations (`static/img/`) sont originales. Le site ne contient aucun fichier d'Ankama : ne pas y ajouter
d'images, de logos ou de textes du jeu officiel. Dofus est une marque d'Ankama.
