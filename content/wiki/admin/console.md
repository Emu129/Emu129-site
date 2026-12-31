---
title: Console des maîtres du jeu
order: 1
description: Toutes les commandes de la console, réservées aux comptes maîtres du jeu.
---
## L'ouvrir

Elle s'ouvre avec la touche **²** (sous le Échap), ou avec `!admin` (ou `!console`) dans le tchat
quand la touche ne marche pas (Mac, Linux, navigateur). Le [panel admin](/wiki/admin/panel/) donne accès à la plupart
de ces commandes sans les taper.

## Les commandes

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
| `FM <emplacement> <caractéristique> <points> [personnage]` | forgemagie réussie à coup sûr sur un objet porté : ajouter des points à une caractéristique, même au-delà du maximum de l'objet, ex. `FM COIFFE VITA 50`, `FM ANNEAU1 PA 1`. Emplacements : ARME, COIFFE, CAPE, AMULETTE, CEINTURE, BOTTES, ANNEAU1, ANNEAU2, BOUCLIER, FAMILIER, DOFUS1 à DOFUS6 ; caractéristiques : VITA, SAGESSE, FORCE, INTEL, CHANCE, AGI, PA, PM, PO, INVO, DO, %DO, SOINS, CC, INI, PP, PODS, RETERRE, %RETERRE… ou le numéro d'un effet |
| `FM ARME <TERRE\|FEU\|EAU\|AIR> [1\|25\|50] [personnage]` | rendre élémentaire l'arme portée, comme une potion de forgemagie de ce niveau (50 par défaut : 85 % des dégâts gardés) |
| `GUILD LIST` / `GUILD INFO [personnage]` | toutes les guildes / la fiche d'une guilde : niveau, membres, rangs et droits |
| `GUILD CREATE [personnage]` | ouvrir la création d'une guilde, sans temple ni guildalogemme : le joueur choisit nom et blason |
| `GUILD NEW <nom> [personnage]` | fonder la guilde d'office, avec un blason encore libre ; `_` pour une espace, ex. `GUILD NEW Les_Bouftous Bou-Tal` |
| `GUILD ADD <personnage>` / `GUILD JOIN <guilde> [personnage]` | le faire entrer sans invitation dans ta guilde / dans une autre, en jeu ou non |
| `GUILD KICK [personnage]` | le faire sortir de sa guilde ; un meneur est remplacé, et la guilde disparaît avec son dernier membre |
| `GUILD RANK <0 à 35> [personnage]` | changer son rang (0 à l'essai, 1 meneur, 2 bras droit, 3 trésorier…) ; au rang 1, l'ancien meneur devient bras droit |
| `GUILD RIGHTS <ALL\|NONE> [personnage]` | lui donner tous les droits de la guilde, ou les retirer |
| `GUILD LEVEL <niveau> [personnage]` | porter la guilde du personnage à un niveau, de 1 à 200 |
| `GUILD FREE [personnage]`, `GUILD STRICT [personnage]` | dispenser la guilde du minimum de membres, ou plus |
| `GUILD RENAME <nom> [personnage]` / `GUILD DISBAND [personnage]` | renommer sa guilde / la dissoudre |
| `KAMAS <montant> [personnage]` | donner des kamas (à toi par défaut) |
| `OGRINES <montant> <personnage> [motif]` | donner des ogrines au compte du personnage, en jeu ou non, ou en retirer avec un montant négatif (jamais sous zéro) ; le motif et ton compte restent dans l'historique, ex. `OGRINES 500 Bou-Tal Gagnant du concours` |
| `OGRINES <personnage>` | voir le solde de son compte |
| `LEVEL <niveau> [personnage]` | passer un personnage (toi par défaut, sinon par son nom, en jeu ou non) à un niveau. En montant, il gagne les points des niveaux passés et apprend ses sorts ; en baissant, tout son équipement retourne dans le sac, ses caractéristiques et ses sorts repartent de zéro avec tous les points de son nouveau niveau |
| `LIFE <points\|MAX> [personnage]` | fixer la vie actuelle d'un personnage (toi par défaut), pour essayer la régénération ou le pain, ex. `LIFE 10` |
| `ENERGY <points\|MAX> [personnage]` | fixer l'énergie d'un personnage (toi par défaut), ex. `ENERGY MAX` |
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
| `RESTAT [personnage]` | remettre à zéro les caractéristiques d'un personnage (toi par défaut, en jeu ou non) : il récupère tous les points de caractéristiques de son niveau. Les points des parchemins sont gardés |
| `SPELLRESTAT [personnage]` | remettre les sorts de sa classe au niveau 1 (ils gardent leur case) et rendre tous les points de sorts de son niveau ; les sorts hors de sa classe ne changent pas |
| `DDLEVEL <niveau> [personnage]` | placer la dragodinde équipée d'un personnage (toi par défaut) à un niveau, de 1 à 100, au début de son expérience ; si elle est chevauchée, ses bonus suivent aussitôt |
| `DDCHAMELEON [ON\|OFF] [personnage]` | rendre caméléone la dragodinde équipée d'un personnage (toi par défaut) : chevauchée, elle prend les couleurs du cavalier, vue par toute la carte et en combat ; `OFF` lui rend ses propres couleurs. Alias `CAMELEONE` |
| `FIGHTPOS [ADD <1\|2> [cellule] \| DEL [cellule] \| CLEAR]` | voir ou changer les cellules de placement des combats de la carte (équipe 1 rouge, 2 bleue ; ta cellule par défaut). Sans cellules, les combats se placent autour des combattants |
| `TRIGGER [ADD <carte> <cellule> \| DEL [cellule]]` | voir les sorties de la carte (cellules qui changent de carte), en poser une sur ta cellule ou retirer celle d'une cellule |
| `TITLE` | les titres du client (fichier lang `titles`), avec leur numéro |
| `TITLE <numéro>[:texte] [personnage]` | donner un titre à un personnage (toi par défaut, en jeu ou non), qui le porte aussitôt : toute la carte le voit au survol, ex. `TITLE 8 Bou-Tal` (Pourfendeur de Bworker). Les titres à « %1 » attendent un texte, ex. `TITLE 1:Bou-Tal` (Goule de Bou-Tal) |
| `TITLE OFF [personnage]` / `TITLE DEL <numéro> [personnage]` | ne plus porter de titre (il le garde) / lui retirer un titre |
| `TITLES [personnage]` | les titres d'un personnage et celui qu'il porte |
| `JOB [métier [niveau\|MAX] [personnage]]` | sans argument, la liste des métiers ; sinon apprendre un métier (par son numéro ou son nom, `_` pour les espaces) à un niveau (1 par défaut, `MAX` : 100), ou changer son niveau, ex. `JOB bucheron 30`, `JOB paysan MAX`, `JOB forgemage_de_dagues`. Sans niveau, un métier déjà exercé garde le sien. Les règles de la 1.29 s'appliquent : monte d'abord ses autres métiers |
| `JOBUP [niveau\|MAX] [personnage]` | passer tous les métiers d'un personnage à un niveau (100 par défaut), ex. `JOBUP`, `JOBUP 65 Bou-Tal` |
| `JOBXP <métier> <expérience> [personnage]` | donner de l'expérience dans un métier exercé, telle quelle (sans le taux du serveur) ; le joueur voit son niveau monter |
| `UNJOB <métier\|TOUS> [personnage]` | oublier un métier, ou tous ses métiers |
| `JOBS [personnage]` | les métiers d'un personnage, avec leur niveau et leur expérience |
| `QUESTS [personnage]` | les quêtes d'un personnage : étape en cours et objectifs remplis, ou terminée |
| `QUEST <quête> [personnage]` | commencer une quête par son numéro |
| `QUESTNEXT <quête> [personnage]` | finir l'étape en cours d'une quête, sans rien demander au joueur, et recevoir sa récompense |
| `UNQUEST <quête> [personnage]` | effacer une quête d'un personnage, qui peut la refaire depuis le début |
| `ALIGN INFO [personnage]` | son camp, son grade, son honneur, son déshonneur, son niveau d'alignement et sa spécialisation |
| `GRADE <1 à 10\|UP\|DOWN> [personnage]` | changer le grade d'un personnage aligné : il reçoit l'honneur auquel ce grade commence |
| `ALIGN <0\|1\|2\|3> [personnage]` | faire rejoindre un camp (0 neutre, 1 Bonta, 2 Brâkmar, 3 mercenaire), en jeu ou non : il y repart de zéro |
| `HONOUR <points> [personnage]` / `DISGRACE <points> [personnage]` | fixer l'honneur (0 à 18000, il fait le grade) ou le déshonneur (0 à 500) d'un personnage qui a un camp |
| `ALIGNLEVEL <niveau> [personnage]` / `SPECIALIZATION <numéro> [personnage]` | fixer son niveau d'alignement (0 à 100) ou sa place dans son camp (numéro du client, ex. 2 à 6 : Coeur Vaillant) |
| `ACHIEVEMENTS [personnage]` | ses succès : nombre, points et récompenses à réclamer |
| `ACHIEVEMENT <numéro> [personnage]` / `ACHIEVEMENT <mots du nom>` | lui donner un succès (la récompense reste à réclamer) / chercher un succès, ex. `ACHIEVEMENT niveau 100` |
| `UNACHIEVEMENT <numéro> [personnage]` | lui retirer un succès, qu'il peut refaire |
| `BOTS STATUS` | combien de bots sont en jeu, où et à quoi ils s'occupent |
| `BOTS ON` / `BOTS OFF` | allumer les bots, ou tous les retirer du jeu ; leurs réglages sont sur la page [Administration](/admin/#bots) |
| `UNMERCHANT <personnage>` | fermer l'étal d'un personnage en mode marchand ; ses objets et ses gains l'attendent |
| `RENAME [personnage] <nouveau nom>` | renommer un personnage (toi par défaut), en jeu ou non, pas pendant un combat. Le nom est libre, ex. `RENAME [Admin]Bou-Tal` : 2 à 20 caractères, sans espace ni `; \| , * < > " ' & ~ % # : ^ \` ; un nom qui suit les règles du jeu est mis en forme comme à la création. En jeu, le client du joueur recharge aussitôt son personnage (comme à la sélection) : le nouveau nom s'affiche partout |

> `MOBRULES`, `MOBPOOL ADD/DEL`, `NPCADD`, `NPCDEL`, `FIGHTPOS` et `TRIGGER` changent le monde pour de bon : ils
> s'appliquent tout de suite à la carte.
