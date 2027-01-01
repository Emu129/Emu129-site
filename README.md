# Site d'Alaxar

Le site du serveur de jeu **Alaxar**, qui tourne avec l'émulateur Emu129, dans l'esprit des sites de jeux de 2009 : news, wiki (dont les commandes), changelog, et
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
| Changelog | `content/changelog.md` | une section par version d'Alaxar, `## 1.2.0 - 29 décembre 2026`, la plus récente en haut |

Le flux `/news.xml`, repris par l'écran de connexion du jeu, contient les news et chaque section datée du changelog
(`## 1.2.0 - 29 décembre 2026`), avec un badge par catégorie : **NEWS**, **MAJ** ou **CHANGELOG**
(`static/img/news/*.png`). Le client les affiche tels quels dans un cadre de 60 x 26 px : pour les redessiner,
`python3 tools/generate_news_icons.py` (Pillow).

L'en-tête se place entre deux lignes `---` en haut du fichier :

```markdown
---
title: Les métiers arrivent
author: L'équipe Alaxar
---
Texte de la news, en Markdown.
```

Les adresses sont en anglais : nommer les fichiers en anglais (`content/wiki/commands.md` donne `/wiki/commands/`).

Les deux dernières sections du changelog et les quatre dernières news apparaissent sur l'accueil. La page
`content/wiki/commands.md` (commandes du tchat) et `content/wiki/admin/console.md` (console des maîtres du jeu) reprennent
les tableaux du README d'Emu129 : les mettre à jour quand une commande change.

## Mise en page

L'apparence est celle d'un site de 2009, l'usage celui d'aujourd'hui (`src/layout.mjs`, `static/css/style.css`) :

- **Menu** : seulement les rubriques. Une page qui a sa place dans une rubrique n'y est pas ajoutée : les commandes sont
  dans le wiki, le changelog est un onglet des news. **Télécharger** est dans la colonne et en pied de page.
- **Colonne** : Jouer, Télécharger, l'état des serveurs, et les pages du wiki quand on y est. Elle reste en vue.
- **Sous 860 px** : une barre fixe (nom, Menu) remplace le bandeau et la colonne passe sous le contenu. Jouer n'y est
  qu'un lien du menu, sans bouton mis en avant. Le menu s'ouvre avec l'attribut `popover`, sans script. Boutons et champs font au moins 44 px de haut, le ladder devient des fiches.

## Mon compte et administration

Le **wiki des maîtres du jeu** (`/wiki/admin/` : console, panel admin) n'est servi qu'à un maître du jeu connecté sur
le site : pour chaque page, nginx demande au serveur si le cookie de session est celui d'un maître du jeu
(`auth_request` vers `/api/session/game-master`). Sinon, il renvoie vers `/account/?next=…`, qui ramène à la page une
fois connecté. Les liens vers ces pages n'apparaissent qu'aux maîtres du jeu. En local (`npm run dev`), rien n'est
protégé.

- **`/account/`** : le joueur se connecte avec ses identifiants du jeu, voit ses personnages (classe, niveau), change son
  mot de passe et sa question secrète.
- **Se connecter avec Authelia** : si le serveur a la connexion OpenID Connect (`emu.web.oidc.enabled`, voir le README
  d'Emu129), `/account/` propose ce bouton. Le joueur s'identifie chez Authelia et revient connecté sur le compte du jeu
  qui porte son nom d'utilisateur ; `/play` le fait alors entrer en jeu sans mot de passe. Les erreurs reviennent sur
  `/account/?oidc_error=<code>`, que la page traduit. Rien à changer dans nginx : tout passe par `/api/oidc/`.
- **Rester connecté** : `static/js/session.js`, chargé sur toutes les pages, demande au serveur qui est connecté ; le
  cookie repart alors pour trente jours. Sans session, il tente une connexion silencieuse par Authelia dans un cadre caché
  (`/api/oidc/login?silent=true`) : un joueur déjà connecté à Authelia l'est aussitôt sur le site, sinon rien ne se voit.
  Une seule tentative par visite, et aucune après « Se déconnecter » tant que le joueur ne s'est pas reconnecté. Les
  autres scripts attendent `AlaxarSession.ready` (le compte connecté, ou `null`).
- **`/desktop-login/`** : page ouverte par le client de bureau quand le joueur choisit Authelia au lancement
  (`?port=<port>&state=<state>`). Elle obtient un jeton de jeu avec la session du site, en passant par Authelia si
  besoin, puis le renvoie au relais du client sur `http://127.0.0.1:<port>/callback`. Voir Emu129-client-ruffle.
- **`/admin/`** : réservé aux comptes maîtres du jeu. Créer un compte (nom, mot de passe, pseudo, niveau de maître du
  jeu, question secrète), chercher dans la liste, bannir ou débannir (un compte banni est aussitôt déconnecté du jeu),
  changer le niveau de maître du jeu, réinitialiser un mot de passe. Un maître du jeu ne peut ni se bannir ni se retirer
  ses propres droits.
  Il y gère aussi les **guildes** (fonder, faire entrer, exclure, rang, droits, niveau, nom, dispense du nombre de
  membres, dissoudre) et les **personnages** (niveau, camp, grade), en jeu ou non.

Ces pages sont statiques : `static/js/account.js` parle à l'API des comptes du serveur
[Emu129](https://github.com/Emu129/Emu129), sur `/api/`, que l'image Docker relaie vers `SERVER_URL`. La session tient
dans un cookie `HttpOnly`, `SameSite=Strict`, et `Secure` en https. En local (`npm run dev`), `/api/` n'existe pas sans `API_URL` (voir plus bas) :
ces pages affichent alors « Le serveur de jeu ne répond pas ».

## Encyclopédie

**`/encyclopedia/`** : le bestiaire (`/encyclopedia/monsters/`), les objets (`/encyclopedia/items/`) et les panoplies
(`/encyclopedia/sets/`) du serveur, avec recherche, filtres (famille de monstre, type et niveau d'objet) et une fiche par
monstre, objet ou panoplie (`/encyclopedia/items/2411/`) : grades, résistances, butin et zones des monstres ; effets,
conditions, recette, panoplie et monstres qui laissent chaque objet ; bonus des panoplies.

Le site ne contient aucune donnée du jeu : `static/js/encyclopedia.js` lit l'API publique de l'encyclopédie du serveur
[Emu129](https://github.com/Emu129/Emu129) (`/api/encyclopedia/`, sans connexion, relayée comme `/api/`). Les fiches
n'existent pas en fichier : nginx sert la page de la rubrique, que le script remplit. Si le serveur de jeu est arrêté,
l'encyclopédie le dit et revient avec lui.

Les **images** (objets, monstres, et plus tard blasons et classes) ne sont pas non plus dans ce dépôt : l'image Docker du
client ([Emu129-client-ruffle](https://github.com/Emu129/Emu129-client-ruffle), `tools/ExportImages.java`) les tire des
fichiers du jeu et le site relaie `/images/` vers elle. L'API dit laquelle montrer ; s'il en manque une, c'est
`static/img/no-picture.svg`. En local, `IMAGES_DIR=<dossier>` les donne à `npm run dev`.

## Ladder

**`/ladder/`** : classements des personnages (avec un choix de classe), des guildes, des métiers et des succès, lus par
`static/js/ladder.js` sur l'API publique du serveur (`/api/ladder/`). Le serveur en retire les
comptes bannis (et les maîtres du jeu avec `emu.community.show-game-masters: false`), et n'y donne jamais un nom de compte.

## Boutique

**`/shop/`** (`src/shop.mjs`) : les durées de l'abonnement VIP et les services. Tout y est « Non dispo » dans la page
construite ; `static/js/ogrines.js` lit ensuite les offres et leurs prix sur le serveur (`/api/shop`) et pose les boutons.
Un serveur sans ogrines laisse donc la boutique fermée, et une offre qu'il ne vend pas reste « Non dispo ». Un achat demande une
confirmation sur la carte. « Abonne-toi », au choix du serveur ou du personnage dans le jeu, ouvre cette page.

**Services** (`static/js/services.js`) : nom, sexe, couleurs et pack Nouvelle vie. Chaque serveur de jeu donne ses prix et les
personnages du compte (`/api/servers/{id}/account/characters/services`) ; un formulaire choisit le personnage et paie.
Les couleurs se choisissent dans `static/js/color-picker.js` (palette ou code hexa), et `static/js/character-preview.js` montre le
personnage avec elles : Ruffle (`/ruffle/`) joue `static/swf/character-preview.swf`, qui charge les dessins du client (`/client/`), tous
deux relayés par le site. Ce film est à nous ; après un changement de son code, `tools/character-preview/build.sh` le reconstruit. En
local, sans client relayé, la boutique dit que l'aperçu ne peut pas s'afficher et le reste marche.
Les autres services sont dans `static/js/server-offers.js` : chacun a sa propre adresse et dit ce qu'il propose sur chaque serveur.

**Ogrines** : la monnaie du compte, commune à tous les serveurs de jeu. « Mon compte » montre le solde, la fin de l'abonnement
et l'historique (`/api/account/ogrines`). `static/img/ogrine.svg` est un dessin original.

**`/wheel/`** (`src/wheel.mjs`, `static/js/wheel.js`) : un tour de roue par jour. Les lots et leurs chances viennent du serveur
(`/api/wheel`), qui tire le lot et le crédite (`POST /api/account/wheel`) ; la page ne fait que tourner jusqu'à lui. Les parts sont
égales pour rester lisibles, les vraies chances sont écrites à côté.

## État des serveurs

`static/js/servers.js`, chargé sur toutes les pages avec `common.js`, montre dans la colonne (et sur l'accueil d'un téléphone)
si chaque serveur de jeu est en ligne et combien de joueurs y sont. Il le relit chaque minute, et dit « hors ligne »
quand rien ne répond.

## Profils

**`/characters/<serveur>/<nom>/`** : la page publique d'un personnage, ouverte depuis le ladder et remplie par
`static/js/community.js`. Son joueur la masque ou la montre dans « Mon compte » ; un profil masqué et un nom inconnu
donnent la même page, qui ne dit pas lequel des deux.

## Plusieurs serveurs de jeu

Le serveur annonce ses serveurs de jeu sur `/api/servers`. S'il y en a plusieurs, l'encyclopédie, le ladder et
l'administration proposent de choisir (`static/js/common.js`) : le choix passe par `?server=<identifiant>` dans l'adresse, puis est retenu
dans le navigateur, et les pages lisent `/api/servers/<identifiant>/…`. Avec un seul serveur, rien ne change à l'écran.

## Construire et prévisualiser

Node 20 ou plus récent.

```
npm ci
npm run dev      # construit dans dist/ puis sert http://localhost:4000
npm test
```

Avec un serveur Emu129 lancé en local, `API_URL=http://127.0.0.1:8080 npm run dev` relaie `/api/` vers lui : **Mon
compte**, **Administration** et l'**Encyclopédie** marchent alors aussi en local.

`npm run build` accepte `SITE_URL` (adresse publique, pour les liens absolus du flux RSS, `https://dofus.rawz06.fr`
par défaut), `SITE_NAME` (`Alaxar` par défaut), `PLAY_PATH` et `CLIENT_RELEASES_REPO` (dépôt dont les Releases portent l'Uplauncher,
`Emu129/Emu129-Uplauncher` par défaut).

La page **Télécharger** (`/download/`) prend les fichiers `.exe`, `.dmg` et `.AppImage` de la dernière release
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
seules les pages **Mon compte**, **Administration** et **Encyclopédie** en souffrent.

Mise en place sur Dokploy, une fois :

1. Créer une application à partir de l'image `ghcr.io/emu129/emu129-site:latest`, port **8080**, avec `CLIENT_URL`
   pointant vers le conteneur du client (même réseau Docker).
2. Déplacer le domaine public (`dofus.rawz06.fr`) du client vers cette application. Sur le client, garder ce même domaine
   avec le chemin `/ws` seulement (port **8000**, sans retirer le chemin, HTTPS) : les parties vont alors droit au client.
   Sinon elles passent par nginx, et chaque mise en ligne du site déconnecte tous les joueurs (EMU129-420).
3. Copier l'URL du webhook de déploiement dans le secret `DOKPLOY_DEPLOY_URL` de ce dépôt.
4. Pour **Mon compte**, **Administration** et **Encyclopédie** : mettre le conteneur du serveur Emu129 sur le même réseau Docker et régler
   `SERVER_URL` sur son nom (par exemple `http://emu129:8080`).

Sans Docker, n'importe quel hébergement statique sert `dist/` ; il faut alors relayer `/play` et les chemins du client
soi-même (et `/api/` vers le serveur), comme dans `docker/default.conf.template`.

## Contenu et droits

Les illustrations (`static/img/`) sont originales. Le site ne contient aucun fichier d'Ankama : ne pas y ajouter
d'images, de logos ou de textes du jeu officiel. Dofus est une marque d'Ankama.
