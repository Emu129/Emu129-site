---
title: Commandes
order: 2
description: Les commandes du tchat pour tous les joueurs, et celles de la console des maîtres du jeu.
---
## Commandes du tchat

Elles s'écrivent dans le tchat et commencent par `!`. Une commande inconnue, ou réservée aux maîtres du jeu, part comme
un message ordinaire.

| Commande | Pour | Effet |
| --- | --- | --- |
| `!help` (`!commandes`, `!aide`) | tous | liste des commandes du tchat permises au joueur |
| `!admin` (`!console`) | maîtres du jeu | ouvrir la console, en secours quand la touche ² ne marche pas (Linux, Mac) |
| `!titre [numéro\|off]` (`!title`) | tous | voir ses titres, en porter un (`!titre 8`) ou plus aucun (`!titre off`) ; seul un maître du jeu en donne |

## Console des maîtres du jeu

Réservée aux comptes maîtres du jeu. Elle s'ouvre avec la touche **²** (sous le Échap), ou avec `!admin` dans le tchat
quand la touche ne marche pas (Mac, Linux, navigateur). Le [panel admin](/wiki/admin-panel/) donne accès à la plupart
de ces commandes sans les taper.

Entre `<chevrons>` : valeur obligatoire. Entre `[crochets]` : valeur facultative. `[personnage]` vaut toi par défaut.

| Commande | Effet |
| --- | --- |
| `HELP` | liste des commandes |
| `WHERE` | carte, coordonnées, zone et cellule où tu te trouves |
| `TP <carte> [cellule]` | aller sur une carte par son numéro |
| `TPPOS <x> <y> [zone]` | aller à des coordonnées ; la zone départage, ex. `TPPOS 0 0 incarnam` |
| `ITEM <numéro> [quantité] [MAX] [personnage]` | donner un objet par son numéro (à toi par défaut) ; `MAX` pour un jet parfait, ex. `ITEM 2411 MAX` (Coiffe du Bouftou) |
| `ITEMSET <numéro> [MAX] [personnage]` | donner un exemplaire de chaque objet d'une panoplie (140 panoplies du client) ; `ITEMSET <nom>` cherche une panoplie, ex. `ITEMSET bouftou` |
| `ITEMSETOF <objet> [exemplaires] [MAX] [personnage]` | donner la panoplie dont fait partie un objet ; dans le panel, l'objet se choisit dans la liste du client |
| `KAMAS <montant> [personnage]` | donner des kamas (à toi par défaut) |
| `LEVEL <niveau> [personnage]` | passer un personnage (toi par défaut, sinon par son nom, en jeu ou non) à un niveau. En montant, il gagne les points des niveaux passés et apprend ses sorts ; en baissant, tout son équipement retourne dans le sac, ses caractéristiques et ses sorts repartent de zéro avec tous les points de son nouveau niveau |
| `LIFE <points\|MAX> [personnage]` | fixer la vie actuelle d'un personnage (toi par défaut), pour essayer la régénération ou le pain, ex. `LIFE 10` |
| `SPELL <sort> [niveau]` | coût, portée, taux et effets d'un niveau de sort (1 par défaut), ex. `SPELL 141 6` (Pression) |
| `MOBINFO <monstre> [grade]` | les grades d'un monstre (vie, PA, PM, XP), ou le détail d'un grade : caractéristiques, résistances, sorts, ex. `MOBINFO 36 2` |
| `MOBSPAWN <monstre>[:niveau] …` | poser sur ta cellule un groupe temporaire (1 à 8 monstres, niveau au hasard parmi ses grades si absent), ex. `MOBSPAWN 31 31:4 34` ; il disparaît au prochain `MOBRELOAD` ou redémarrage et ne réapparaît jamais |
| `MOBRELOAD` | replacer les monstres et PNJ de la carte d'après la base monde (les groupes temporaires disparaissent) |
| `MOBRULES [groupes taille]` | voir, ou changer, le nombre de groupes de la carte et leur taille maximale, ex. `MOBRULES 4 6` |
| `MOBPOOL` | lister les monstres qui peuvent apparaître sur la carte, avec leurs niveaux |
| `MOBPOOL ADD <monstre> [niveau]` / `MOBPOOL DEL <monstre> [niveau]` | ajouter ou retirer un monstre du pool de la carte ; sans niveau, tous ses grades |
| `NPCADD <pnj> [orientation]` | poser un PNJ sur ta cellule, tourné comme toi ou selon l'orientation (0 à 7) |
| `DUNGEON [numéro\|nom]` | lister les donjons, ou entrer dans la première salle de l'un d'eux, ex. `DUNGEON bouftou` |
| `WIN` | gagner tout de suite le combat en cours : tous les monstres tombent |
| `NPCDEL [cellule]` | retirer le PNJ sur ta cellule ou juste à côté, ou celui de la cellule donnée |
| `WHO` | les joueurs en jeu, avec leur niveau et leur carte |
| `GONAME <personnage>` / `NAMEGO <personnage>` | rejoindre un joueur en jeu sur sa carte / le faire venir sur la tienne |
| `ANNOUNCE <message>` | message affiché à tous les joueurs en jeu |
| `MORPH <apparence> [personnage]` / `DEMORPH [personnage]` | prendre le dessin d'un monstre ou d'un PNJ par son numéro de gfx, ex. `MORPH 1563` (Larve Bleue), puis retrouver le sien ; vu par toute la carte, jusqu'à la déconnexion |
| `SIZE <10 à 500> [personnage]` | taille du personnage en pourcentage (100 : normale), jusqu'à la déconnexion |
| `CAPITAL <points> [personnage]` / `SPELLPOINT <points> [personnage]` | donner des points de caractéristiques / de sorts ; un nombre négatif en retire (sans descendre sous zéro) |
| `LEARNSPELL <sort> [niveau] [personnage]` | apprendre un sort, de sa classe ou non, à un niveau (1 par défaut) ; un sort déjà connu change de niveau |
| `RESTAT [personnage]` | remettre à zéro les caractéristiques d'un personnage (toi par défaut, en jeu ou non) : il récupère tous les points de caractéristiques de son niveau. Les points des parchemins sont perdus aussi |
| `SPELLRESTAT [personnage]` | remettre les sorts de sa classe au niveau 1 (ils gardent leur case) et rendre tous les points de sorts de son niveau ; les sorts hors de sa classe ne changent pas |
| `DDLEVEL <niveau> [personnage]` | placer la dragodinde équipée d'un personnage (toi par défaut) à un niveau, de 1 à 100, au début de son expérience ; si elle est chevauchée, ses bonus suivent aussitôt |
| `FIGHTPOS [ADD <1\|2> [cellule] \| DEL [cellule] \| CLEAR]` | voir ou changer les cellules de placement des combats de la carte (équipe 1 rouge, 2 bleue ; ta cellule par défaut). Sans cellules, les combats se placent autour des combattants |
| `TRIGGER [ADD <carte> <cellule> \| DEL [cellule]]` | voir les sorties de la carte (cellules qui changent de carte), en poser une sur ta cellule ou retirer celle d'une cellule |
| `TITLE` | les titres du client (fichier lang `titles`), avec leur numéro |
| `TITLE <numéro>[:texte] [personnage]` | donner un titre à un personnage (toi par défaut, en jeu ou non), qui le porte aussitôt : toute la carte le voit au survol, ex. `TITLE 8 Bou-Tal` (Pourfendeur de Bworker). Les titres à « %1 » attendent un texte, ex. `TITLE 1:Bou-Tal` (Goule de Bou-Tal) |
| `TITLE OFF [personnage]` / `TITLE DEL <numéro> [personnage]` | ne plus porter de titre (il le garde) / lui retirer un titre |
| `TITLES [personnage]` | les titres d'un personnage et celui qu'il porte |
| `JOB [métier [niveau] [personnage]]` | sans argument, la liste des métiers ; sinon apprendre un métier (par son numéro ou son nom, `_` pour les espaces) à un niveau (1 par défaut), ou changer son niveau, ex. `JOB bucheron 30`, `JOB forgemage_de_dagues`. Les règles de la 1.29 s'appliquent : monte d'abord ses autres métiers |
| `UNJOB <métier> [personnage]` | oublier un métier |
| `JOBS [personnage]` | les métiers d'un personnage, avec leur niveau et leur expérience |
| `RENAME [personnage] <nouveau nom>` | renommer un personnage (toi par défaut), en jeu ou non, pas pendant un combat. Le nom est libre, ex. `RENAME [Admin]Bou-Tal` : 2 à 20 caractères, sans espace ni `; \| , * < > " ' & ~ % # : ^ \` ; un nom qui suit les règles du jeu est mis en forme comme à la création. En jeu, le client du joueur recharge aussitôt son personnage (comme à la sélection) : le nouveau nom s'affiche partout |

> `MOBRULES`, `MOBPOOL ADD/DEL`, `NPCADD`, `NPCDEL`, `FIGHTPOS` et `TRIGGER` changent le monde pour de bon : ils
> s'appliquent tout de suite à la carte.
