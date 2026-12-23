# Baston Club, L'Arène de Fer : note d'équilibrage

Mise à jour du 23 décembre 2026. Cette note décrit tout ce qui règle la force des combattants : progression, classement, caractéristiques, classes, voies, objets, règles de combat, ordinateur, bots et champions. Elle donne aussi les mesures actuelles et la façon de les refaire.

Chaque section indique le fichier où changer les valeurs. **Les tableaux placés entre deux commentaires `table` et `fin` sont écrits par le code du jeu** : après un changement, `npx tsx tools/equilibrage/fiches.ts note` les remet à jour.

---

## 1. Principes

1. **Le cœur du jeu est le combat entre joueurs**, en manuel ou en automatique. L'équilibre se règle donc entre personnages construits comme des joueurs. Les bots servent de doublures en attendant.
2. **Chaque choix compte** : caractéristiques, voie, arme, talents, pièces, ensembles, gemmes, runes, techniques, familier, posture. Aucun n'est obligatoire, aucun n'est inutile (mesures en section 10).
3. **Un bon combat garde du suspense** : ni expédié en trois coups, ni interminable, et souvent renversé.
4. **Tout se mesure par de vrais combats**, avec le moteur du jeu, par milliers de duels, en alternant les côtés. Les outils sont dans `tools/` (mode d'emploi : `tools/README.md`).
5. **Cibles** :
   - chaque classe et chacune des 20 voies, à moyens égaux : 45 à 55 % de victoires ;
   - un face-à-face entre deux classes : jamais au-delà de 60 contre 40, ou presque ;
   - une construction optimisée contre des adversaires ordinaires de mêmes moyens : 80 % au plus ;
   - la durée : 6,5 à 8 actions par camp à partir du niveau 10 ;
   - Gorgon, le champion d'accueil : au moins une chance sur deux en automatique. Les huit autres se méritent.

---

## 2. Progression

Fichiers : `src/game/bruteGenerator.ts` (expérience, montée de niveau), `src/game/combatEngine.ts` (récompenses de combat), `src/game/respec.ts` (tout redistribuer).

### Niveaux et expérience

- **Niveau maximum** : 75.
- **Expérience pour le niveau suivant** : `5 + 2,2 × niv + 0,28 × niv² + 0,14 × (niv − 8)^2,02`.

<!-- table : xp -->
| Niveau | 1 | 5 | 10 | 20 | 30 | 40 | 50 | 60 | 70 | 74 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| XP | 8 | 23 | 56 | 182 | 395 | 695 | 1 081 | 1 555 | 2 115 | 2 364 |
<!-- fin -->

- **Or à chaque montée de niveau** : `35 + 4 × niveau`.

### Gains d'un combat : l'écart de niveau compte

Fichier : `src/game/balance.ts` (`LEVEL_GAP_REWARD`, `computeFightRewards`).

**Gain de base**, calculé sur le niveau N du joueur ; c'est ce que rapporte un adversaire de son niveau :
- **victoire** : `4 + 0,7 × N` XP ; `22 + 2,1 × N` or, plus 3 or par victoire de la série en cours (5 victoires au plus) ;
- **défaite** : `1 + 0,25 × N` XP (au moins 2) ; `9 + 0,8 × N` or ;
- **au-delà du niveau 12** : un supplément d'XP, `0,16 × (N − 12)^1,32` en victoire, 30 % de ce montant en défaite.

**Ce gain, et la maîtrise d'arme, sont multipliés selon l'écart de niveau**, en victoire comme en défaite :

| Adversaire | −5 et moins | −4 | −3 | −2 | −1 | même niveau | +1 | +2 | +3 | +4 | +5 et plus |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Gains | rien | ×0,2 | ×0,4 | ×0,6 | ×0,8 | ×1 | ×1,2 | ×1,4 | ×1,6 | ×1,8 | ×2 |

- **But** : empêcher de progresser en battant plus faible que soi.
- **Champions** : la première victoire donne leurs récompenses propres (section 9), quel que soit l'écart. Un champion déjà vaincu suit la règle ordinaire.
- **À l'écran** : l'Arène affiche, sur chaque adversaire, ce qu'une victoire rapporte et l'écart en pourcentage.

### Classement

Fichier : `src/game/elo.ts`.

**Le principe** : un adversaire vaut un nombre de points fixé par son niveau, par le soin de son équipement (bots) et par son bilan (vrais joueurs). Battre un petit niveau aux points gonflés ne rapporte donc presque rien.

**Points attendus d'un combattant moyen**, une victoire sur deux :

<!-- table : elo -->
| Niveau | 1 | 10 | 20 | 30 | 40 | 50 | 60 | 70 | 75 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Points | 950 | 1 040 | 1 195 | 1 370 | 1 550 | 1 730 | 1 905 | 2 060 | 2 130 |

Soin : -125 / 50 / 105 points.
<!-- fin -->

Le soin d'un bot est dit en section 8 : peu soigneux, ordinaire ou appliqué.

**Rangs** : Fer, puis Bronze à 950, Argent à 1 100, Or à 1 300, Platine à 1 550, Diamant à 1 800, Légende à 2 100.

**Combats nécessaires pour chaque rang** (`npx tsx tools/equilibrage/elo.ts`) :

| Victoires | Argent | Or | Platine | Diamant | Légende |
|---|---|---|---|---|---|
| 50 % | 135 | 295 | 558 | 928 | 1 629 |
| 65 % | 59 | 178 | 379 | 657 | 1 127 |
| 80 % | 28 | 112 | 257 | 480 | 856 |
| 90 % | 20 | 74 | 192 | 363 | 672 |

- **Points en jeu** : 24 au plus sous 1 550 points, 20 jusqu'à 1 800, 16 ensuite. Une défaite coûte un peu plus qu'une victoire ne rapporte, parce que l'attaquant choisit son adversaire.
- **Limite** : les points perdus quand un autre joueur vous bat en votre absence ne sont pas retirés. Il faudrait d'abord des règles Firestore plus strictes.

### Montée de niveau

Fichier : `src/game/bruteGenerator.ts` (`LEVEL_UP_TUNING`).

À chaque niveau, le combattant reçoit un **socle**, puis choisit **une carte** :
- **socle** : 8 PV (10 pour l'arcaniste) et 1 point dans la caractéristique la plus en retard sur sa voie ; 2 points de plus jusqu'au niveau 15 ;
- **Entraînement** : 3 points dans la caractéristique de son choix, plus 1 tous les 20 niveaux. Un point mis en Vie vaut 4 PV ;
- **Talent** : aux niveaux 1, 10, 22, 38 et 55 ;
- **Arsenal** : une arme, une technique ou une pièce.

Des niveaux gagnés d'affilée ne sont jamais perdus : la fenêtre les propose tous, l'un après l'autre.

**Se reconstruire** :
- **Camp d'entraînement** : des séances payantes, 4 au départ puis 2 par niveau. Prix : 60 or, plus 20 par point déjà au-dessus de 4 ; pour la Vie, 35 or plus les PV au-dessus de 75.
- **Redistribution** : tous les points d'entraînement repris et replacés. La première est offerte, puis 120 + 10 × niveau or.
- **Changer un talent** : 60 + 10 × niveau or.

---

## 3. Caractéristiques

Fichiers : `src/game/attributes.ts` (`ATTRIBUTES`), `src/game/points.ts`.

**Toutes les caractéristiques servent à toutes les classes.** La fiche du combattant, le camp d'entraînement et le moteur de combat lisent les mêmes fonctions : ce que l'écran annonce est ce qui se passe.

| Caractéristique | Ce qu'elle apporte à tous |
|---|---|
| **Force** | L'impact de tous les coups d'arme, les dégâts critiques, les dégâts de Posture, une parade plus solide |
| **Agilité** | Critique, esquive, contre et précision (elle réduit l'esquive, la parade et les résistances d'en face) |
| **Rapidité** | Des tours plus fréquents, les enchaînements, l'avance au premier tour |
| **Intelligence** | Les dégâts des techniques et du pouvoir de classe, l'énergie ou le mana, les brûlures, poisons et saignements, les soins et barrières, les résistances |
| **Vie** | 4 PV par point d'entraînement |

**L'affinité de l'arme** dit quelle caractéristique nourrit ses dégâts, notée de D à S. Une arme S en Agilité dans les mains d'un combattant agile bat une arme plus chère qui lit la Force. Techniques, pouvoir de classe et Furie passent par l'arme tenue : ses dégâts, sa forge, sa qualité et ses affinités comptent donc aussi pour eux.

**Rendements décroissants** : l'effet d'une caractéristique suit `maximum × norme / (norme + demi-valeur)`, où la norme est la caractéristique divisée par `8 + 1,6 × niveau`. Une deuxième ou une troisième caractéristique vaut donc la peine.

**La règle des points** : critique, esquive, contre, parade, enchaînement, dégâts critiques, vol de vie, renvoi, armure et puissance des sorts s'additionnent en points, puis :

<!-- table : points -->
| Points | 25 | 50 | 100 | 150 | 200 | 300 |
| --- | --- | --- | --- | --- | --- | --- |
| Donnent | 20 % | 33 % | 50 % | 60 % | 67 % | 75 % |
<!-- fin -->

Il n'y a **aucun plafond** : chaque point compte, toujours un peu moins que le précédent.

**Au départ** :

<!-- table : depart -->
| Classe | PV | FOR | AGI | RAP | INT |
| --- | --- | --- | --- | --- | --- |
| Gladiateur | 92 | 8 | 7 | 7 | 4 |
| Berserker | 98 | 10 | 5 | 6 | 3 |
| Rôdeur | 94 | 6 | 10 | 9 | 5 |
| Arcaniste | 98 | 4 | 8 | 9 | 12 |
| Assassin | 96 | 8 | 11 | 11 | 5 |
<!-- fin -->

**Au niveau 70**, pour la voie classique de chaque classe (caractéristiques propres, sans l'équipement) :

<!-- table : niveau70 -->
| Classe | PV | FOR | AGI | RAP | INT |
| --- | --- | --- | --- | --- | --- |
| Gladiateur | 873 | 133 | 87 | 79 | 41 |
| Berserker | 876 | 150 | 73 | 80 | 37 |
| Rôdeur | 843 | 75 | 141 | 98 | 42 |
| Arcaniste | 970 | 38 | 81 | 86 | 156 |
| Assassin | 834 | 79 | 133 | 105 | 44 |
<!-- fin -->

---

## 4. Les cinq classes et leurs 20 voies

Fichiers : `src/game/balance.ts` (`COMBAT_CLASSES`), `src/game/builds.ts` (voies), `src/game/spells.ts` (techniques), `src/game/talents.ts`.

<!-- table : classes -->
| Classe | Passif | Jauge | Spécial |
| --- | --- | --- | --- |
| **Gladiateur** | Rempart d’Arène : +20 Parade, 16 % de dégâts de sorts en moins, contres 32 % plus forts. Chaque Bastion ajoute 5 Armure et charge l’Assaut. | Bastion, 3 au plus | Assaut du Bastion, dès 2 : Charge au bouclier : peut étourdir, rend 10 % des PV et 28 Posture, et lève la Garde. |
| **Berserker** | Frénésie Sanguinaire : +18 % de dégâts en mêlée. Chaque coup ajoute 1 Frénésie (+5 % de dégâts, +5 Vol de vie). | Frénésie, 5 au plus | Fureur Sanguinaire, dès 3 : Frappe qui brise la garde, fait saigner et rend 30 % des PV perdus. |
| **Rôdeur** | Marques du Chasseur : +10 % de dégâts à distance, +6 Esquive, +6 Critique au tir, perce 16 % des parades. Chaque tir ou esquive pose 1 Marque sur la cible. | Marques, 3 au plus | Salve Perforante, dès 2 : Volée de flèches qui traverse la garde et fait saigner, puis un bond en arrière pour esquiver. |
| **Arcaniste** | Orbes Arcaniques : +8 % de dégâts aux sorts et aux tirs arcaniques. Chaque sort ou tir arcanique charge 1 Orbe (+4 % aux sorts par Orbe). | Orbes, 3 au plus | Surcharge Cosmique, dès 2 : Météore qui brûle la cible, et barrière de mana de 12 % des PV. |
| **Assassin** | Arts de l’Ombre : +10 Critique, +20 Dégâts critiques, +12 Combo, +6 Esquive. Une frappe rapide, un critique, une feinte ou une esquive donne 1 Point d’Ombre. | Ombre, 3 au plus | Éviscération Fantôme, dès 2 : Frappe dans le dos qui fait saigner 3 tours, puis se dérobe pour esquiver. |
<!-- fin -->

### Les voies

Une voie est une façon de jouer sa classe : des caractéristiques, des armes qui n'appartiennent qu'à elle, des ensembles et des propriétés qui lui vont. Elle se choisit à la création et se change ensuite ; rien n'interdit d'en mélanger deux. Les armes d'une voie arrivent vers les niveaux 8, 22, 40 et 58.

<!-- table : voies -->
| Classe | Voie | Mise sur | Ses armes (niveau) | Ensembles conseillés | Propriétés à chercher |
| --- | --- | --- | --- | --- | --- |
| Gladiateur | **Rempart** | Force et PV | celles de la classe | Titan, Immortel | Représailles, Briseur, Dernier rempart |
| Gladiateur | **Duelliste** | Agilité et contres | Rapière d’Arène 7, Rapière du Maître d’Armes 21, Estoc Royal 39, Fleuret de l’Aurore 57 | Danse-Lame | Riposte, Contretemps, Point faible |
| Gladiateur | **Paladin** | Intelligence et techniques | Masse Bénie 8, Lame Consacrée 23, Marteau de la Foi 41, Lame de l’Aube 58 | Lame-sort | Lame-sort, Résonance, Surcharge |
| Gladiateur | **Colosse** | PV avant tout | Masse de Fonte 9, Bélier de Poing 22, Masse de la Montagne 40, Enclume du Titan 60 | Immortel, Titan | Masse, Dernier rempart, Récupération |
| Berserker | **Ravageur** | Force et Furie | celles de la classe | Bourreau, Titan | Cogneur, Sang bouillant, Déchaînement |
| Berserker | **Écorcheur** | Agilité et enchaînements | Hachettes Jumelles 7, Serpes de Guerre 21, Griffes du Tigre 39, Haches de la Tempête 57 | Tempête, Danse-Lame | Rafale, Acharnement, Élan |
| Berserker | **Chaman** | Intelligence et états | Masse d’Os Gravés 8, Hache Rituelle 23, Totem des Ancêtres 41, Hache des Esprits 58 | Fléau, Lame-sort | Contagion, Siphon, Surcharge |
| Berserker | **Ogre** | PV et rage | Fémur de Géant 9, Gourdin de l’Ogre 22, Ancre du Naufrage 40, Colonne Brisée 60 | Titan, Immortel | Masse, Sang bouillant, Cogneur |
| Rôdeur | **Tireur** | Agilité et Rapidité | celles de la classe | Tempête, Danse-Lame | Élan, Premier sang, Contretemps |
| Rôdeur | **Arbalétrier** | Force et perce-armure | Arc de l’Ours 7, Arbalète à Treuil 21, Grand Arc d’If 39, Baliste de Poing 57 | Bourreau, Titan | Point faible, Cogneur, Exécution |
| Rôdeur | **Chasseur arcanique** | Intelligence et pièges | Arc Gravé de Runes 8, Arc des Esprits 23, Arc des Constellations 41, Arc de l’Éclipse 58 | Fléau, Lame-sort | Contagion, Lame-sort, Acharnement |
| Rôdeur | **Meneur de meute** | Familier et PV | Arc de la Meute 9, Épieu du Veneur 22, Arc à Crocs 40, Arc de la Chasse Sauvage 60 | Dompteur | Dompteur, Acharnement, Regain |
| Arcaniste | **Élémentaliste** | Intelligence pure | celles de la classe | Fléau, Lame-sort | Surcharge, Économie, Contagion |
| Arcaniste | **Mage de guerre** | Force et Intelligence | Lame Gravée 7, Marteau d’Arcanes 21, Espadon des Sortilèges 39, Hallebarde Astrale 57 | Lame-sort, Bourreau | Lame-sort, Canalisation, Résonance |
| Arcaniste | **Chronomage** | Rapidité et Intelligence | Bâton au Sablier 8, Bâton-Pendule 23, Aiguilles du Temps 41, Sceptre des Heures 58 | Tempête | Économie, Élan, Canalisation |
| Arcaniste | **Mage de sang** | PV et Intelligence | Bâton Veineux 9, Grimoire de Chair 22, Faux du Sang 40, Sceptre du Cœur Noir 60 | Fléau, Immortel | Siphon, Barrière, Regain |
| Assassin | **Ombre** | Agilité et Rapidité | celles de la classe | Danse-Lame, Tempête | Contretemps, Rafale, Point faible |
| Assassin | **Boucher** | Force et exécution | Couperet 7, Hachoir de l’Abattoir 21, Tranchoir Noir 39, Lame du Dernier Souffle 57 | Bourreau | Exécution, Cogneur, Point faible |
| Assassin | **Empoisonneur** | Intelligence et poisons | Stylet de Fiel 8, Dague Rituelle 23, Dards du Scorpion 41, Kriss des Âmes 58 | Fléau | Contagion, Siphon, Acharnement |
| Assassin | **Lame de vent** | Rapidité pure | Lames de Brise 9, Aiguille du Vent 22, Éventails d’Ouragan 40, Sabre du Zéphyr 60 | Tempête | Élan, Rafale, Canalisation |
<!-- fin -->

`BUILD_POWER` (`src/game/builds.ts`) règle l'affinité des armes de chaque voie pour qu'elle vaille la voie classique.

### Mana et énergie

| | Départ | Regain par tour | Par Intelligence | Autres gains |
|---|---|---|---|---|
| **Mana** (arcaniste) | 90 | 6 | +3 | +8 par coup de bâton, +10 en Garde |
| **Énergie** (autres classes) | 45 | 12 | +2,5 | +10 en Garde |

**La réserve compte** : une technique lancée à sec frappe 20 % moins fort, réserve pleine 20 % plus fort. L'équipement et les passifs ajoutent 12 au plus au regain.

### Techniques

Le niveau est celui où elle s'apprend. La puissance multiplie ses dégâts, par-dessus celle de la classe (`SPELL_CLASS_SCALE` : gladiateur 1,85, berserker 1,44, rôdeur 1,01, arcaniste 0,54, assassin 1,35).

<!-- table : sorts -->
| Classe | Technique | Niveau | Coût | Recharge | Puissance | Effets |
| --- | --- | --- | --- | --- | --- | --- |
| **Gladiateur** | Charge de Bouclier | 1 | 40 | 3 tours | ×1,1 | Étourdit · Ignore la Garde |
|  | Filet du Rétiaire | 4 | 25 | 5 tours | ×2 | Immobilise · Vulnérable |
|  | Coup de Pommeau | 7 | 30 |  | ×1,7 | Désarme · −30 Posture |
|  | Javelot Impérial | 11 | 40 |  | ×1,15 | Ignore la Garde · Saignement |
|  | Égide de Fer | 15 | 40 | 4 tours |  | Dôme 2 t |
|  | Cri de Ralliement | 20 | 40 | 4 tours |  | Soin 24 % · Purifie |
|  | Sentence de l’Arène | 27 | 45 |  | ×1,2 | Dégâts |
|  | Lancer de Bouclier | 35 | 45 | 4 tours | ×1 | Étourdit · Ignore la Garde |
| **Berserker** | Tourbillon Sanguinaire | 1 | 40 |  | ×1,45 | 2 coups · Saignement |
|  | Pacte de Sang | 4 | 15 |  |  | Coup +35 % · +30 Furie |
|  | Cri de Guerre | 7 | 35 | 5 tours |  | Étourdit · Vulnérable |
|  | Hache Volante | 11 | 35 |  | ×1,75 | Saignement · −20 Posture |
|  | Brise-Crâne | 15 | 50 |  | ×1,55 | Brise la Garde · Vulnérable |
|  | Séisme du Colosse | 20 | 50 | 4 tours | ×1,3 | Étourdit · Brise la Garde |
|  | Décapitation | 27 | 50 |  | ×1,45 | Achève |
|  | Indomptable | 35 | 35 | 5 tours |  | Soin 16 % · Purifie |
| **Rôdeur** | Volée de Flèches | 1 | 35 |  | ×2 | 3 coups · Esquive |
|  | Piège à Mâchoires | 4 | 35 | 5 tours | ×1,4 | Immobilise · Saignement |
|  | Flèche Empoisonnée | 7 | 30 |  | ×2,3 | Poison |
|  | Roulade | 11 | 25 |  |  | Esquive |
|  | Tir Perforant | 15 | 45 |  | ×1,9 | Ignore la Garde · Saignement |
|  | Flèche de Givre | 20 | 35 |  | ×1,75 | Givre · −20 Posture |
|  | Marque du Prédateur | 27 | 30 | 5 tours |  | Marque +28 % |
|  | Déluge de Flèches | 35 | 60 |  | ×2 | 5 coups · Saignement |
| **Arcaniste** | Boule de Feu | 1 | 25 |  | ×1,45 | Brûlure |
|  | Barrière Arcanique | 4 | 30 | 3 tours |  | Barrière 29 % |
|  | Nova de Givre | 7 | 32 | 2 tours | ×1,65 | Givre · −20 Posture |
|  | Traits Arcaniques | 11 | 18 |  | ×2 | Ignore la Garde · 3 coups |
|  | Météore Arcanique | 15 | 45 | 2 tours | ×1,65 | Ignore la Garde · Brûlure |
|  | Siphon de Vie | 20 | 35 |  | ×1,65 | Vol de vie |
|  | Éclair Céleste | 27 | 45 | 5 tours | ×1 | Étourdit · Ignore la Garde |
|  | Distorsion du Temps | 35 | 55 | 8 tours |  | Deux tours |
|  | Sceau de Silence | 42 | 30 | 5 tours | ×3,4 | Silence 3 t |
| **Assassin** | Pas de l’Ombre | 1 | 35 |  | ×1,25 | Expose · Esquive |
|  | Éventail de Dagues | 4 | 30 |  | ×1,7 | 3 coups · Saignement |
|  | Bombe Fumigène | 7 | 30 | 4 tours |  | Esquive |
|  | Entaille Empoisonnée | 11 | 40 |  | ×0,85 | 2 coups · Saignement |
|  | Pluie de Lames | 15 | 45 |  | ×1,45 | Ignore la Garde · 3 coups |
|  | Coup Bas | 20 | 40 | 5 tours | ×0,9 | Étourdit |
|  | Marque de Mort | 27 | 35 | 5 tours |  | Marque +28 % · Expose |
|  | Danse des Ombres | 35 | 60 |  | ×1,1 | 4 coups · Esquive |
<!-- fin -->

**Comment elles sont réglées** : pour chaque technique, on compare un combattant qui l'a apprise au même sans elle. Les 41 techniques tiennent dans environ 6 points d'écart.

### Passifs

<!-- table : passifs -->
| Classe | Passifs à apprendre (niveau) |
| --- | --- |
| Gladiateur | Instinct de Riposte 1, Peau de Bronze 8, Mur d’Acier 16, Fine Lame 24, Second Souffle 34 |
| Berserker | Force du Colosse 1, Soif de Sang 8, Cuir Tanné 16, Lame Sanguine 24, Rage du Berserker 34 |
| Rôdeur | Instinct du Chasseur 1, Maître des Bêtes 8, Pas de Velours 16, Œil de Lynx 24, Tir Jumelé 34 |
| Arcaniste | Maîtrise des Arcanes 1, Esprit Vif 8, Orbe Gardien 16, Embrasement 24, Écho Arcanique 34 |
| Assassin | Frappe Vive 1, Ombre Mortelle 8, Venin Persistant 16, Rafale de Coups 24, Ombre Fuyante 34 |
<!-- fin -->

### Talents

Deux branches par classe, cinq paliers. À chaque palier, on prend l'une ou l'autre.

<!-- table : talents -->
| **Gladiateur** | Bastion Impérial | Duelliste d’Arène |
| --- | --- | --- |
| Niveau 1 | Peau de Bronze : +24 PV · +9 Parade · +10 Posture | Estocade Vive : +2 Force · +2 Rapidité · +7 Contre |
| Niveau 10 | Bouclier d’Épines : +26 PV · +4 Armure · +8 Renvoi | Fente Critique : +6 % de dégâts en mêlée · +7 Critique · +10 % Brise-Garde |
| Niveau 22 | Rempart Anti-Magie : +34 PV · 8 % de dégâts de sorts en moins · +14 Posture | Maître de la Riposte : +4 Agilité · +13 Contre · +17 Dégâts critiques |
| Niveau 38 | Forteresse Vivante : +50 PV · +9 Parade · +5 Armure | Sang du Champion : +5 Force · +8 Vol de vie · +14 Furie au départ |
| Niveau 55 | Garde Prétorienne : Débute en Garde · +1 Bastion au départ · +90 PV | Fureur du Colisée : +1 Bastion au départ · +10 % de dégâts en mêlée · +11 Critique |

| **Berserker** | Colosse Sanguinaire | Destructeur |
| --- | --- | --- |
| Niveau 1 | Soif Vitale : +14 PV · +6 Vol de vie · +8 Furie au départ | Brise-Bouclier : +3 Force · +12 % Brise-Garde |
| Niveau 10 | Rage Déchaînée : +24 PV · +8 % de dégâts sous 50 % de ses PV · +15 % gain de Furie | Lame Saignante : +6 % de dégâts en mêlée · +20 % de dégâts pour brûlures, poisons et saignements |
| Niveau 22 | Cœur Indomptable : +42 PV · +8 Vol de vie · 6 % de dégâts de sorts en moins | Impact Sismique : +5 Force · +9 Critique · +20 Dégâts critiques |
| Niveau 38 | Bain de Sang : +48 PV · +12 % de dégâts sous 50 % de ses PV · +10 Vol de vie | Cataclysme : +8 Force · +10 % de dégâts en mêlée · +15 % Brise-Garde |
| Niveau 55 | Avatar de Frénésie : +2 Frénésie au départ · +45 PV · +15 Furie au départ | Bourreau des Titans : +1 Frénésie au départ · +12 % de dégâts en mêlée · +14 Critique |

| **Rôdeur** | Tireur d’Élite | Trappeur Sylvestre |
| --- | --- | --- |
| Niveau 1 | Œil Perçant : +3 Agilité · +11 Critique · perce 10 % des parades au tir | Pas du Vent : +12 PV · +2 Rapidité · +6 Esquive |
| Niveau 10 | Pointes Barbelées : +7 % de dégâts à distance · +14 Dégâts critiques | Flèches Empoisonnées : +3 Agilité · +20 % de dégâts pour brûlures, poisons et saignements · +6 Esquive |
| Niveau 22 | Tir Chirurgical : +16 PV · +6 Agilité · +13 Critique · perce 14 % des parades au tir | Réflexes de Lynx : +28 PV · +4 Rapidité · +11 Contre |
| Niveau 38 | Arc des Cimes : +6 Agilité · +9 % de dégâts à distance · +17 Dégâts critiques | Ombre de la Forêt : +5 Rapidité · +8 Esquive · +8 Vol de vie |
| Niveau 55 | Marque du Prédateur : Pose 1 Marque au premier tour · +10 % de dégâts à distance · +9 Critique | Tempête Sylvestre : +1 Marque au départ · lames empoisonnées 2 tours · +40 PV · +10 Esquive |

| **Arcaniste** | Pyromancien | Chronomancien |
| --- | --- | --- |
| Niveau 1 | Étincelle Vive : +2 Rapidité · +13 Puissance des sorts · +15 Furie au départ | Voile Astral : Barrière de 8 % des PV au départ · +18 PV · 5 % de dégâts de sorts en moins |
| Niveau 10 | Brasier Persistant : +30 % de dégâts pour brûlures, poisons et saignements · +11 Critique | Distorsion Temporelle : +4 Rapidité · +6 Esquive · +10 Posture |
| Niveau 22 | Supernova : +20 Dégâts critiques · +17 Puissance des sorts · +20 Furie au départ | Égide du Savoir : +36 PV · +5 Armure · +10 Vol de vie |
| Niveau 38 | Cœur Solaire : +6 Rapidité · +12 Puissance des sorts · +16 % gain de Furie | Paradoxe Astral : +46 PV · +8 Renvoi · 8 % de dégâts de sorts en moins |
| Niveau 55 | Cataclysme Cosmique : +1 Orbe au départ · +11 Critique · +21 Puissance des sorts | Maître du Temps : +1 Orbe au départ · barrière de 12 % des PV au départ · +45 PV |

| **Assassin** | Lame de la Vipère | Fantôme d’Éclipse |
| --- | --- | --- |
| Niveau 1 | Lames Enduites : Lames empoisonnées 2 tours · +2 Agilité · +15 % de dégâts pour brûlures, poisons et saignements | Pas Fantôme : +3 Rapidité · +8 Esquive · +11 Critique |
| Niveau 10 | Venin Corrosif : +6 % de dégâts en mêlée · +20 % de dégâts pour brûlures, poisons et saignements · +17 Dégâts critiques | Danse des Lames : +4 Agilité · +11 Contre · +6 Esquive |
| Niveau 22 | Sang Noir : +30 PV · +9 Critique · +10 Vol de vie | Mirage Nocturne : +5 Rapidité · +8 Esquive · 8 % de dégâts de sorts en moins |
| Niveau 38 | Coup de Grâce : +6 Agilité · +22 Dégâts critiques · +10 % Brise-Garde | Vitesse d’Éclipse : +6 Rapidité · +8 % de dégâts en mêlée · +14 Furie au départ |
| Niveau 55 | Seigneur des Poisons : +1 Ombre au départ · lames empoisonnées 3 tours · +25 % de dégâts pour brûlures, poisons et saignements | Spectre Suprême : +1 Ombre au départ · +38 PV · +8 Esquive · +11 Critique |
<!-- fin -->

### Armes

Armes de classe, ouvertes à toutes les voies de la classe :

<!-- table : armes -->
| Classe | Armes de la classe (niveau d’accès) |
| --- | --- |
| Gladiateur | Épée Large 1, Glaive de Bronze 2, Lance d’Arène 3, Glaive du Légionnaire 4, Pique de la Milice 6, Cimeterre du Désert 8, Pilum Impérial 10, Sabre des Sables 11, Pavois à Pointes 12, Trident du Gladiateur 14, Glaive Prétorien 16, Spatha du Centurion 18, Hallebarde Royale 20, Morgenstern de Légion 22, Lance du Dragon 24, Trident des Marées 30, Lame Runique du Rempart 30, Hallebarde Impériale 36, Hallebarde du Phénix 38, Glaive d’Hélios 48, Lance Solaire du Triomphe 52, Lame de l’Immortel 56, Lance de l’Olympe 65, Sceptre-Lame de l’Olympe 70, Épée Runique de l’Olympe 72 |
| Berserker | Massue Cloutée 1, Gourdin Ferré 2, Hache Barbare 4, Hachette des Fjords 5, Fléau à Chaîne 6, Étoile du Pillard 9, Broyeur d’Os 10, Hache du Bourreau 12, Marteau de Forge 14, Hache Double de Guerre 15, Gantelets de Titan 16, Hache du Carnage 18, Espadon Runique 20, Marteau de Forge Ardente 22, Fléau de Météore 24, Marteau du Tonnerre 26, Claymore des Glaciers 30, Espadon Magmatique 32, Cestes du Fauve 36, Hache de l’Orage 42, Découpeuse Écarlate 44, Marteau de Ragnarök 50, Masse des Abysses 58, Enclume de Muspelheim 62, Fendeur de Titans 66, Lame du Ragnarök 74 |
| Rôdeur | Arc Court 1, Dards de Chasse 2, Arc d’Orme 2, Arc Composite 4, Arbalète de Pisteur 5, Arc de Chasse 6, Javelots de Traque 8, Arc en Bois-de-Fer 10, Chakram Solaire 12, Arbalète à Deux Carreaux 14, Arc Composite des Steppes 16, Arc de la Vipère 18, Canon à Mitraille 20, Arbalète d’Acier 22, Arc de Givre 24, Arc de Cristal Polaire 30, Arc des Tempêtes 32, Arc Long de Guerre 40, Arc du Faucon Doré 46, Arc du Phénix 48, Arbalète de Siège 56, Arc Lunaire d’Artémis 60, Arc Astral d’Artémis 65, Arbalète des Astres 73 |
| Arcaniste | Bâton de Braise 1, Baguette de Givre 2, Baguette d’Étincelle 2, Baguette de Braise 4, Carnet Runique 5, Orbe Incandescent 6, Orbe des Marais 8, Bâton de Foudre 10, Bâton de Jade 10, Orbe d’Orage 14, Grimoire Astral 16, Orbe du Néant 18, Sceptre Boréal 20, Bâton de l’Aube 22, Sceptre de Sang 26, Bâton de l’Archimage 32, Bâton du Crépuscule 32, Bâton des Ombres 40, Codex de l’Éclipse 46, Sceptre Supernova 48, Orbe Stellaire 56, Sceptre du Zénith 62, Codex de l’Éternité 65, Prisme de l’Infini 72, Bâton du Néant Éternel 74 |
| Assassin | Étoiles Shuriken 1, Surin de Fosse 2, Fouet Claque-Os 3, Dague de Minuit 4, Kusarigama de Fer 5, Dagues de Vipère 6, Éventail de Fer 8, Katars de l’Ombre 10, Griffes d’Acier 10, Lames Jumelles 12, Katana du Vent 14, Faux de l’Ombre 16, Sabre de Nuit 16, Sabre d’Éclipse 18, Lame de Givre 22, Kusarigama Vipère 24, Kunaïs de Brume 26, Griffes du Spectre 32, Faux de Brume Glacée 32, Wakizashi de Sang 40, Serres du Crépuscule 46, Lames du Crépuscule 48, Dagues de Lune 56, Faucheuse de l’Éclipse 62, Crocs du Néant 65, Griffes du Néant 74 |

Total : 187 armes, dont 60 armes de voie.
<!-- fin -->

### Affinités

<!-- table : affinites -->
| Classe | Voie | Affinités de ses armes, de la première à la dernière |
| --- | --- | --- |
| Gladiateur | Duelliste | Agilité S, Force D · Agilité S, Force D · Agilité S, Force D · Agilité S, Force D |
| Gladiateur | Paladin | Intelligence S, Force D · Intelligence S, Force D · Intelligence S, Force D · Intelligence B, Force D |
| Gladiateur | Colosse | Force A, PV C · Force A, PV B · Force A, PV B · Force B, PV C |
| Berserker | Écorcheur | Agilité S, Rapidité A, Force D · Agilité S, Rapidité A, Force D · Agilité S, Rapidité A, Force D · Agilité S, Rapidité B, Force D |
| Berserker | Chaman | Intelligence S, Force D · Intelligence S, Force C · Intelligence S, Force C · Intelligence S, Force D |
| Berserker | Ogre | Force A, PV C · Force S, PV B · Force A, PV C · Force A, PV C |
| Rôdeur | Arbalétrier | Force S, Agilité D · Force S, Agilité D · Force S, Agilité D · Force S, Agilité D |
| Rôdeur | Chasseur arcanique | Intelligence A, Agilité D · Intelligence A, Agilité D · Intelligence B, Agilité D · Intelligence C, Agilité D |
| Rôdeur | Meneur de meute | Agilité S, Intelligence D, PV D · Agilité S, Intelligence C, PV D · Agilité B, Intelligence D, PV D · Agilité A, Intelligence D, PV D |
| Arcaniste | Mage de guerre | Force S, Intelligence C · Force S, Intelligence C · Force S, Intelligence D · Force S, Intelligence D |
| Arcaniste | Chronomage | Rapidité S, Intelligence A · Rapidité S, Intelligence A · Rapidité A, Intelligence B · Rapidité B, Intelligence B |
| Arcaniste | Mage de sang | Intelligence S, PV A · Intelligence S, PV B · Intelligence A, PV B · Intelligence B, PV D |
| Assassin | Boucher | Force S, Agilité D · Force S, Agilité D · Force S, Agilité D · Force A, Agilité D |
| Assassin | Empoisonneur | Intelligence S, Agilité D · Intelligence B, Agilité D · Intelligence C, Agilité D · Intelligence C, Agilité D |
| Assassin | Lame de vent | Rapidité A, Agilité D · Rapidité A, Agilité D · Rapidité B, Agilité D · Rapidité B, Agilité D |
<!-- fin -->

### Familiers

Fichiers : `src/game/pets.ts`, `src/game/combatEngine.ts` (`PET_RHYTHM`).

| Familier | Accès | Prix | Rôle | À partir du niveau 6 du familier |
|---|---|---|---|---|
| Molosse d'Arène | niveau 1 | 240 or | **Harceleur** : chaque morsure retire 7 de Posture | 12 de Posture |
| Loup des Cendres | niveau 4 | 460 or | **Égorgeur** : une morsure critique fait saigner 2 tours | 3 tours |
| Ours de Guerre | niveau 8 | 820 or | **Rempart** : prend 26 % des coups ordinaires à la place du maître | 32 % |

- **Entraînement**, de 1 à 10 : 1 niveau de familier tous les 5 niveaux du maître. À chaque niveau, +9 % de PV et +5,5 % de dégâts ; critique au niveau 3, plein effet du rôle au niveau 6, double morsure possible au niveau 10.
- **Ce qu'il apporte** : deux combattants identiques, un seul a le familier (`npx tsx tools/equilibrage/familiers.ts 10,30,60`).

| Familier | Niveau 10 | Niveau 30 | Niveau 60 |
|---|---|---|---|
| Molosse d’Arène | 57 % non entraîné, 63 % entraîné | 60 % non entraîné, 63 % entraîné | 65 % non entraîné, 58 % entraîné |
| Loup des Cendres | 62 % non entraîné, 67 % entraîné | 70 % non entraîné, 73 % entraîné | 56 % non entraîné, 74 % entraîné |
| Ours de Guerre | 61 % non entraîné, 71 % entraîné | 66 % non entraîné, 74 % entraîné | 64 % non entraîné, 68 % entraîné |

---

## 5. Objets

Fichiers : `src/game/balance.ts`, `src/game/classContent.ts` et `src/game/themeGear.ts` (pièces), `src/game/properties.ts`, `src/game/gearSets.ts`, `src/game/crafting.ts` (gemmes, runes).

**Catalogue** : 187 armes et 583 pièces. Chaque classe porte ses propres objets ; un objet d'une autre classe trouvé dans une ancienne sauvegarde est repris contre de l'or.

### Qualité d'une arme trouvée

<!-- table : qualites -->
| Qualité | Rouillée | Émoussée | Normale | Supérieure | Exceptionnelle | Mythique | Divine |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Dégâts | ×0,84 | ×0,92 | ×1 | ×1,08 | ×1,16 | ×1,25 | ×1,35 |
| Chance | 10 % | 16 % | 34 % | 22 % | 11 % | 5 % | 2 % |
<!-- fin -->

### Pièces de classe

Une pièce par emplacement et par rang ; le tableau donne une armure. Un casque en vaut 80 %, des épaulières 65 %, des gants ou une amulette environ 60 à 75 %, un objet de main gauche 60 %.

| Rang | Niveaux | Rareté | PV | Points | Effets | Prix |
|---|---|---|---|---|---|---|
| 1 | 2-5 | Inhabituel | 22 | 3 | 7 | 195 |
| 2 | 6-10 | Rare | 30 | 5 | 9 | 345 |
| 3 | 11-17 | Rare | 38 | 7 | 11 | 495 |
| 4 | 18-27 | Épique | 48 | 9 | 13 | 740 |
| 5 | 28-39 | Épique | 60 | 12 | 15 | 1 020 |
| 6 | 40-55 | Légendaire | 78 | 16 | 17 | 1 520 |
| 7 | 56-75 | Légendaire | 100 | 22 | 20 | 2 220 |

PV selon la classe : gladiateur ×1,15, berserker ×1,05, rôdeur et arcaniste ×0,8, assassin ×0,78.

### Bouclier ou mains libres

Sans bouclier : +22 % de dégâts, +14 Critique, +12 Combo (`NO_SHIELD_BONUS`). Un bouclier apporte PV, Parade, Posture, Armure et 8 % de résistance aux sorts.

### Forge

De +1 à +3. **Arme** : +10 % de dégâts par palier, techniques, pouvoir et Furie compris. **Pièce** : +20 % de ses caractéristiques et +10 % de sa propriété par palier.

### Propriétés

Une propriété change la façon de se battre ; elle se trouve sur les pièces d'ensemble, les pièces uniques, les gemmes et les runes.

<!-- table : proprietes -->
| Propriété | Effet | Plafond | Pour qui |
| --- | --- | --- | --- |
| **Exécution** | X de dégâts contre une cible sous 40 % de ses PV | 55 % | Avec les coups lourds et les techniques qui achèvent. |
| **Premier sang** | X de dégâts contre une cible au-dessus de 70 % de ses PV | 45 % | Pour prendre l’avantage dès les premiers tours. |
| **Acharnement** | X de dégâts contre une cible qui brûle, saigne, est empoisonnée ou gelée | 40 % | Avec toute arme ou technique qui laisse un état sur la cible. |
| **Sang bouillant** | jusqu’à X de dégâts à mesure que vos PV baissent | 60 % | Pour ceux qui encaissent et gagnent sur la fin. |
| **Élan** | X de dégâts d’arme par coup déjà porté, 5 coups au plus ; une esquive ou une parade adverse remet à zéro | 10 % | Avec la Rapidité et les enchaînements. |
| **Rafale** | X de dégâts pour le 2e et le 3e coup d’un enchaînement | 80 % | Avec les armes doubles et les chances d’enchaîner. |
| **Masse** | chaque coup d’arme ajoute X de vos PV max à ses dégâts | 3 % | Transforme les PV en dégâts : le cœur d’un colosse. |
| **Cogneur** | X de dégâts pour vos coups lourds (Brise-Garde) | 40 % | Avec la posture Offensive, qui en porte davantage. |
| **Riposte** | X de dégâts pour vos contres | 150 % | Avec l’Agilité, la Garde et les armes qui contrent. |
| **Contretemps** | après une esquive, votre prochain coup d’arme fait X de dégâts | 130 % | Avec l’Agilité et la Feinte. |
| **Représailles** | après une parade, votre prochain coup d’arme fait X de dégâts | 100 % | Avec un bouclier ou la Garde. |
| **Lame-sort** | après un sort, une technique ou votre spécial, le prochain coup d’arme fait X de dégâts | 120 % | Alternez technique et coup d’arme. |
| **Résonance** | après un coup d’arme qui touche, votre prochain sort ou votre prochaine technique fait X de dégâts | 60 % | L’autre moitié de Lame-sort : chaque geste nourrit le suivant. |
| **Surcharge** | X de dégâts pour votre spécial de classe | 80 % | Pour les builds qui remplissent vite leur jauge de classe. |
| **Déchaînement** | X de dégâts pour votre Furie | 60 % | Avec les bonus de gain de Furie. |
| **Briseur** | X de dégâts de posture : la cible perd son tour quand la sienne est brisée | 70 % | Avec la Force et les armes contondantes. |
| **Point faible** | vos coups critiques ignorent X de la réduction de dégâts adverse | 90 % | La réponse aux combattants très protégés. |
| **Contagion** | X de dégâts pour vos brûlures, poisons et saignements | 80 % | Avec l’Intelligence, qui les renforce aussi. |
| **Dompteur** | X de dégâts pour votre familier | 75 % | Avec un familier entraîné au chenil. |
| **Dernier rempart** | X de dégâts reçus quand vous êtes sous 40 % de vos PV | 35 % | Pour tenir assez longtemps et retourner le combat. |
| **Regain** | une fois par combat, sous 30 % de PV, rend X de vos PV max | 30 % | S’ajoute au passif Second Souffle. |
| **Barrière** | vous commencez le combat avec une barrière de X de vos PV max | 22 % | Meilleure avec beaucoup de PV. Tant qu’elle tient, votre Posture ne baisse pas. |
| **Ténacité** | X de résistance aux contrôles, et autant de dégâts en moins sur les états que vous subissez | 45 % | Contre les étourdissements, pièges, poisons et brûlures. |
| **Récupération** | rend X de vos PV max au début de chacun de vos tours | 3,5 % | Pour les combats longs et la posture Défensive. |
| **Siphon** | vos brûlures, poisons et saignements vous rendent X de leurs dégâts en PV | 55 % | Fait vivre un build d’états. |
| **Canalisation** | chaque coup d’arme qui touche rend X d’énergie ou de mana | 12 | Paie les techniques en frappant. |
| **Économie** | vos sorts et techniques coûtent X de moins | 35 % | Pour lancer plus souvent les techniques les plus chères. |
<!-- fin -->

### Ensembles

<!-- table : ensembles -->
Ensembles à thème (32) :

| Les quatre âges (niveaux des pièces) | Bonus du premier âge | Bonus du dernier âge |
| --- | --- | --- |
| Exécuteur (6 à 12), Bourreau (18 à 24), Échafaud (35 à 41), Dernier Jugement (54 à 60) | **2** : +7 Dégâts critiques · Exécution : +10 % de dégâts contre une cible sous 40 % de ses PV<br>**4** : +3 Force · Exécution : +11 % de dégâts contre une cible sous 40 % de ses PV · Point faible : vos coups critiques ignorent 21 % de la réduction de dégâts adverse | **2** : +16 Dégâts critiques · Exécution : +18 % de dégâts contre une cible sous 40 % de ses PV<br>**4** : +14 Force · Exécution : +20 % de dégâts contre une cible sous 40 % de ses PV · Point faible : vos coups critiques ignorent 39 % de la réduction de dégâts adverse |
| Carrier (7 à 13), Briseur (19 à 25), Titan (36 à 42), Enclume-Monde (55 à 61) | **2** : +16 PV · +7 Posture · Briseur : +12 % de dégâts de posture : la cible perd son tour quand la sienne est brisée<br>**4** : +3 Force · Masse : chaque coup d’arme ajoute 0,3 % de vos PV max à ses dégâts · Cogneur : +12 % de dégâts pour vos coups lourds (Brise-Garde) | **2** : +86 PV · +16 Posture · Briseur : +22 % de dégâts de posture : la cible perd son tour quand la sienne est brisée<br>**4** : +14 Force · Masse : chaque coup d’arme ajoute 0,6 % de vos PV max à ses dégâts · Cogneur : +22 % de dégâts pour vos coups lourds (Brise-Garde) |
| Bretteur (6 à 12), Danse-Lame (18 à 24), Maître d’escrime (35 à 41), Valse fantôme (54 à 60) | **2** : +6 Contre · Riposte : +27 % de dégâts pour vos contres<br>**4** : +3 Agilité · +5 Esquive · Contretemps : après une esquive, votre prochain coup d’arme fait +30 % de dégâts | **2** : +13 Contre · Riposte : +50 % de dégâts pour vos contres<br>**4** : +14 Agilité · +10 Esquive · Contretemps : après une esquive, votre prochain coup d’arme fait +55 % de dégâts |
| Bourrasque (8 à 14), Orage (20 à 26), Tempête (37 à 43), Œil du cyclone (56 à 62) | **2** : +5 Critique · Rafale : +17 % de dégâts pour le 2e et le 3e coup d’un enchaînement<br>**4** : +3 Rapidité · Élan : +3 % de dégâts d’arme par coup déjà porté, 5 coups au plus ; une esquive ou une parade adverse remet à zéro | **2** : +10 Critique · Rafale : +31 % de dégâts pour le 2e et le 3e coup d’un enchaînement<br>**4** : +14 Rapidité · Élan : +5 % de dégâts d’arme par coup déjà porté, 5 coups au plus ; une esquive ou une parade adverse remet à zéro |
| Marais (7 à 13), Miasmes (19 à 25), Fléau (36 à 42), Peste noire (55 à 61) | **2** : +2 Intelligence · Contagion : +12 % de dégâts pour vos brûlures, poisons et saignements<br>**4** : +14 PV · Acharnement : +7 % de dégâts contre une cible qui brûle, saigne, est empoisonnée ou gelée · Siphon : vos brûlures, poisons et saignements vous rendent 12 % de leurs dégâts en PV | **2** : +11 Intelligence · Contagion : +22 % de dégâts pour vos brûlures, poisons et saignements<br>**4** : +72 PV · Acharnement : +13 % de dégâts contre une cible qui brûle, saigne, est empoisonnée ou gelée · Siphon : vos brûlures, poisons et saignements vous rendent 22 % de leurs dégâts en PV |
| Adepte (8 à 14), Lame-sort (20 à 26), Oracle de guerre (37 à 43), Premier Mage (56 à 62) | **2** : +1 Force · +1 Intelligence · Canalisation : chaque coup d’arme qui touche rend 2 d’énergie ou de mana<br>**4** : +1 Force · +1 Intelligence · Lame-sort : après un sort, une technique ou votre spécial, le prochain coup d’arme fait +30 % de dégâts · Résonance : après un coup d’arme qui touche, votre prochain sort ou votre prochaine technique fait +16 % de dégâts | **2** : +7 Force · +7 Intelligence · Canalisation : chaque coup d’arme qui touche rend 4 d’énergie ou de mana<br>**4** : +7 Force · +7 Intelligence · Lame-sort : après un sort, une technique ou votre spécial, le prochain coup d’arme fait +55 % de dégâts · Résonance : après un coup d’arme qui touche, votre prochain sort ou votre prochaine technique fait +29 % de dégâts |
| Roc (9 à 15), Vieux Chêne (21 à 27), Immortel (38 à 44), Montagne vivante (57 à 63) | **2** : +10 PV · Récupération : rend 0,2 % de vos PV max au début de chacun de vos tours<br>**4** : +10 PV · Dernier rempart : −5 % de dégâts reçus quand vous êtes sous 40 % de vos PV · Regain : une fois par combat, sous 30 % de PV, rend 4 % de vos PV max | **2** : +50 PV · Récupération : rend 0,4 % de vos PV max au début de chacun de vos tours<br>**4** : +50 PV · Dernier rempart : −9 % de dégâts reçus quand vous êtes sous 40 % de vos PV · Regain : une fois par combat, sous 30 % de PV, rend 7 % de vos PV max |
| Dresseur (9 à 15), Dompteur (21 à 27), Maître des bêtes (38 à 44), Roi des fauves (57 à 63) | **2** : +14 PV · Dompteur : +15 % de dégâts pour votre familier<br>**4** : +1 Agilité · +1 Rapidité · Dompteur : +18 % de dégâts pour votre familier · Ténacité : +9 % de résistance aux contrôles, et autant de dégâts en moins sur les états que vous subissez | **2** : +72 PV · Dompteur : +28 % de dégâts pour votre familier<br>**4** : +7 Agilité · +7 Rapidité · Dompteur : +33 % de dégâts pour votre familier · Ténacité : +17 % de résistance aux contrôles, et autant de dégâts en moins sur les états que vous subissez |

Panoplies de classe (15) :

| Panoplie | Classe | Niveaux | Bonus par nombre de pièces |
| --- | --- | --- | --- |
| Panoplie du Légionnaire | Gladiateur | 2 à 17 | **2** : +20 PV · +3 Parade · +10 Posture<br>**4** : +36 PV · +4 Force · +6 Contre · +4 % Résistance aux sorts<br>**5** : +4 Armure · +1 Bastion au départ · Garde levée au départ |
| Panoplie du Centurion | Gladiateur | 18 à 39 | **2** : +46 PV · +5 Parade · +16 Posture<br>**4** : +82 PV · +9 Force · +10 Contre · +6 % Résistance aux sorts<br>**5** : +6 Armure · +1 Bastion au départ · Garde levée au départ |
| Panoplie de l’Olympe | Gladiateur | 40 à 75 | **2** : +86 PV · +7 Parade · +22 Posture<br>**4** : +152 PV · +17 Force · +14 Contre · +8 % Résistance aux sorts<br>**5** : +9 Armure · +1 Bastion au départ · Garde levée au départ |
| Panoplie du Pillard | Berserker | 2 à 17 | **2** : +20 PV · +3 Force · +8 Furie au départ<br>**4** : +36 PV · +5 Force · +4 Vol de vie · +7 % Brise-garde<br>**5** : +24 PV · +8 % dégâts sous 50 % PV · +1 Frénésie au départ |
| Panoplie du Seigneur de guerre | Berserker | 18 à 39 | **2** : +44 PV · +7 Force · +14 Furie au départ<br>**4** : +80 PV · +11 Force · +6 Vol de vie · +12 % Brise-garde<br>**5** : +54 PV · +14 % dégâts sous 50 % PV · +2 Frénésie au départ |
| Panoplie du Ragnarök | Berserker | 40 à 75 | **2** : +80 PV · +13 Force · +20 Furie au départ<br>**4** : +146 PV · +20 Force · +8 Vol de vie · +17 % Brise-garde<br>**5** : +100 PV · +20 % dégâts sous 50 % PV · +3 Frénésie au départ |
| Panoplie du Pisteur | Rôdeur | 2 à 17 | **2** : +20 PV · +3 Agilité · +3 Rapidité · +3 Esquive<br>**4** : +28 PV · +6 Agilité · +4 Critique · +7 % Dégâts à distance<br>**5** : +10 Dégâts critiques · 1 Marque posée dès le premier tour |
| Panoplie du Faucon | Rôdeur | 18 à 39 | **2** : +44 PV · +7 Agilité · +7 Rapidité · +5 Esquive<br>**4** : +64 PV · +14 Agilité · +6 Critique · +12 % Dégâts à distance<br>**5** : +16 Dégâts critiques · 1 Marque posée dès le premier tour |
| Panoplie d’Artémis | Rôdeur | 40 à 75 | **2** : +80 PV · +13 Agilité · +13 Rapidité · +7 Esquive<br>**4** : +118 PV · +26 Agilité · +8 Critique · +17 % Dégâts à distance<br>**5** : +22 Dégâts critiques · 2 Marques posées dès le premier tour |
| Panoplie de l’Apprenti | Arcaniste | 2 à 17 | **2** : +18 PV · +3 Intelligence · +3 Puissance des sorts<br>**4** : +3 Rapidité · +5 Intelligence · +4 Puissance des sorts · +6 Furie au départ<br>**5** : +1 Orbe au départ · Barrière de mana au départ (8 % des PV) |
| Panoplie de l’Archimage | Arcaniste | 18 à 39 | **2** : +40 PV · +7 Intelligence · +5 Puissance des sorts<br>**4** : +7 Rapidité · +11 Intelligence · +7 Puissance des sorts · +10 Furie au départ<br>**5** : +1 Orbe au départ · Barrière de mana au départ (12 % des PV) |
| Panoplie de l’Éternité | Arcaniste | 40 à 75 | **2** : +72 PV · +13 Intelligence · +7 Puissance des sorts<br>**4** : +13 Rapidité · +20 Intelligence · +10 Puissance des sorts · +14 Furie au départ<br>**5** : +1 Orbe au départ · Barrière de mana au départ (16 % des PV) |
| Panoplie des Murmures | Assassin | 2 à 17 | **2** : +20 PV · +3 Agilité · +3 Rapidité · +3 Critique<br>**4** : +28 PV · +5 Agilité · +5 Rapidité · +3 Esquive · +7 Dégâts critiques<br>**5** : +1 Point d’Ombre au départ · Lames empoisonnées pendant 1 tour |
| Panoplie du Faucheur | Assassin | 18 à 39 | **2** : +44 PV · +7 Agilité · +7 Rapidité · +5 Critique<br>**4** : +64 PV · +11 Agilité · +11 Rapidité · +5 Esquive · +12 Dégâts critiques<br>**5** : +1 Point d’Ombre au départ · Lames empoisonnées pendant 2 tours |
| Panoplie du Néant | Assassin | 40 à 75 | **2** : +80 PV · +13 Agilité · +13 Rapidité · +7 Critique<br>**4** : +118 PV · +20 Agilité · +20 Rapidité · +7 Esquive · +17 Dégâts critiques<br>**5** : +1 Point d’Ombre au départ · Lames empoisonnées pendant 3 tours |
<!-- fin -->

### Pièces uniques

<!-- table : uniques -->
| Pièce unique | Niveau | Effet |
| --- | --- | --- |
| **Poigne du Lutteur** | 24 | Riposte : +75 % de dégâts pour vos contres |
| **Gants du Prestidigitateur** | 26 | Lame-sort : après un sort, une technique ou votre spécial, le prochain coup d’arme fait +60 % de dégâts |
| **Cœur de Colosse** | 28 | Masse : chaque coup d’arme ajoute 1,6 % de vos PV max à ses dégâts |
| **Cape du Contretemps** | 30 | Contretemps : après une esquive, votre prochain coup d’arme fait +75 % de dégâts |
| **Masque du Fanatique** | 32 | Sang bouillant : jusqu’à +36 % de dégâts à mesure que vos PV baissent |
| **Sablier Fendu** | 34 | Canalisation : chaque coup d’arme qui touche rend 5 d’énergie ou de mana<br>Économie : vos sorts et techniques coûtent 24 % de moins |
| **Crâne du Loup-Garou** | 36 | Dompteur : +70 % de dégâts pour votre familier |
| **Plastron du Dernier Carré** | 38 | Dernier rempart : −17 % de dégâts reçus quand vous êtes sous 40 % de vos PV<br>Regain : une fois par combat, sous 30 % de PV, rend 13 % de vos PV max |
| **Épaulières de la Rancune** | 40 | Représailles : après une parade, votre prochain coup d’arme fait +58 % de dégâts |
| **Cloche Fêlée** | 42 | Surcharge : +40 % de dégâts pour votre spécial de classe |
| **Fiole Éternelle** | 44 | Contagion : +38 % de dégâts pour vos brûlures, poisons et saignements<br>Siphon : vos brûlures, poisons et saignements vous rendent 25 % de leurs dégâts en PV |
| **Griffes du Vampire** | 46 | Exécution : +30 % de dégâts contre une cible sous 40 % de ses PV |
| **Fers Rompus** | 48 | Déchaînement : +32 % de dégâts pour votre Furie |
| **Couronne de l’Usurpateur** | 50 | Surcharge : +48 % de dégâts pour votre spécial de classe |
| **Œil du Cyclone** | 52 | Élan : +4,5 % de dégâts d’arme par coup déjà porté, 5 coups au plus ; une esquive ou une parade adverse remet à zéro<br>Rafale : +36 % de dégâts pour le 2e et le 3e coup d’un enchaînement |
| **Cuirasse du Vide** | 54 | Barrière : vous commencez le combat avec une barrière de 8 % de vos PV max<br>Ténacité : +16 % de résistance aux contrôles, et autant de dégâts en moins sur les états que vous subissez |
| **Ailes de Fer** | 56 | Premier sang : +30 % de dégâts contre une cible au-dessus de 70 % de ses PV |
<!-- fin -->

### Gemmes et runes

Une gemme et une rune par pièce. Elles grandissent avec le niveau du porteur.

<!-- table : gemmes -->
| Gemme ou rune | Prix | Effet au niveau 10 | Effet au niveau 75 |
| --- | --- | --- | --- |
| Rubis de Furie | 15 éclats | +3 Force · +5 Furie au départ | +8 Force · +5 Furie au départ |
| Émeraude du Vent | 15 éclats | +4 Agilité · +5 Esquive | +9 Agilité · +5 Esquive |
| Saphir du Rempart | 15 éclats | +10 PV · +5 Parade · +8 Posture | +26 PV · +5 Parade · +8 Posture |
| Améthyste Arcanique | 20 éclats | +3 Rapidité · +3 Puissance des sorts | +8 Rapidité · +3 Puissance des sorts |
| Onyx Sanguinaire | 25 éclats | +11 PV · +2 Critique · +4 Vol de vie | +29 PV · +2 Critique · +4 Vol de vie |
| Topaze Brise-Garde | 25 éclats | +2 Force · +2 Agilité · +6 Dégâts critiques | +4 Force · +4 Agilité · +6 Dégâts critiques |
| Diamant de l’Esprit | 15 éclats | +3 Intelligence · +3 Puissance des sorts | +8 Intelligence · +3 Puissance des sorts |
| Perle du Duelliste | 20 éclats | +3 Agilité · Riposte : +22 % de dégâts pour vos contres | +8 Agilité · Riposte : +22 % de dégâts pour vos contres |
| Jade Vénéneux | 20 éclats | +3 Intelligence · Contagion : +8 % de dégâts pour vos brûlures, poisons et saignements | +7 Intelligence · Contagion : +8 % de dégâts pour vos brûlures, poisons et saignements |
| Ambre du Fauve | 20 éclats | +8 PV · Dompteur : +6 % de dégâts pour votre familier | +21 PV · Dompteur : +6 % de dégâts pour votre familier |
| Opale de l’Élan | 25 éclats | +3 Rapidité · Élan : +0,9 % de dégâts d’arme par coup déjà porté, 5 coups au plus ; une esquive ou une parade adverse remet à zéro | +7 Rapidité · Élan : +0,9 % de dégâts d’arme par coup déjà porté, 5 coups au plus ; une esquive ou une parade adverse remet à zéro |
| Grenat du Couperet | 25 éclats | +2 Force · Exécution : +9 % de dégâts contre une cible sous 40 % de ses PV | +5 Force · Exécution : +9 % de dégâts contre une cible sous 40 % de ses PV |
| Rune du Titan | 25 éclats, 140 or | +12 PV · +2 Armure | +31 PV · +2 Armure |
| Rune de Foudre | 25 éclats, 140 or | +4 Rapidité · +3 Contre | +10 Rapidité · +3 Contre |
| Rune Tranchante | 30 éclats, 180 or | +4 Force · +3 Critique | +10 Force · +3 Critique |
| Rune d’Ombre | 30 éclats, 180 or | +4 Agilité · +4 Esquive | +10 Agilité · +4 Esquive |
| Rune d’Épines | 30 éclats, 180 or | +9 PV · +5 Renvoi · +10 Posture | +23 PV · +5 Renvoi · +10 Posture |
| Rune Astrale | 35 éclats, 220 or | +3 Rapidité · +6 Puissance des sorts · +2 Furie au départ | +7 Rapidité · +6 Puissance des sorts · +2 Furie au départ |
| Rune de Sagesse | 30 éclats, 180 or | +4 Intelligence · +3 Puissance des sorts | +9 Intelligence · +3 Puissance des sorts |
| Rune de Brèche | 30 éclats, 180 or | +3 Force · Cogneur : +4 % de dégâts pour vos coups lourds (Brise-Garde) · Briseur : +8 % de dégâts de posture : la cible perd son tour quand la sienne est brisée | +7 Force · Cogneur : +4 % de dégâts pour vos coups lourds (Brise-Garde) · Briseur : +8 % de dégâts de posture : la cible perd son tour quand la sienne est brisée |
| Rune du Siphon | 30 éclats, 180 or | +2 Intelligence · Siphon : vos brûlures, poisons et saignements vous rendent 7 % de leurs dégâts en PV | +5 Intelligence · Siphon : vos brûlures, poisons et saignements vous rendent 7 % de leurs dégâts en PV |
| Rune du Lame-sort | 35 éclats, 220 or | +3 Intelligence · Lame-sort : après un sort, une technique ou votre spécial, le prochain coup d’arme fait +15 % de dégâts | +8 Intelligence · Lame-sort : après un sort, une technique ou votre spécial, le prochain coup d’arme fait +15 % de dégâts |
| Rune du Dernier Rempart | 35 éclats, 220 or | +8 PV · Dernier rempart : −2,5 % de dégâts reçus quand vous êtes sous 40 % de vos PV | +21 PV · Dernier rempart : −2,5 % de dégâts reçus quand vous êtes sous 40 % de vos PV |
| Rune du Colosse | 35 éclats, 220 or | +11 PV · Masse : chaque coup d’arme ajoute 0,35 % de vos PV max à ses dégâts | +29 PV · Masse : chaque coup d’arme ajoute 0,35 % de vos PV max à ses dégâts |
<!-- fin -->

## 6. Règles de combat

Fichier : `src/game/combatEngine.ts`. Les valeurs sont dans `src/game/balance.ts`, `attributes.ts`, `properties.ts` et `stances.ts`.

### Dégâts

- **Règle des points** : une caractéristique rapporte `p / (1 + p)`, où `p` compare ce qu'elle vaut à la norme du niveau. Chaque point sert, les premiers plus que les derniers : aucune caractéristique n'a de plafond, aucune ne s'emballe.
- **Coups énormes** (`BIG_HIT`) : au-delà de 35 % des PV max de la cible, le surplus ne compte que pour moitié. Un coup n'enlève jamais plus de 80 % des PV max : personne ne tombe d'un seul coup en pleine forme.
- **Précision** : l'Agilité de l'attaquant réduit l'esquive et le blocage adverses.
- **Sans bouclier** : +22 % de dégâts, +14 % de critique, +12 % de combo.
- **Étourdissement d'une arme** : 15 % de chances au plus.

### Garde et Feinte

- **Garde levée** : 70 % de chances de bloquer un coup, qui ne passe alors qu'à 32 %. Une technique ou une Furie est retenue pour moitié, sauf si elle perce ou brise la garde.
- **Blocage au bouclier** : le coup passe à 30 % (38 % avec une arme).
- **Dôme de l'Égide** : le coup passe à 35 %.
- **Feinte** : elle fait perdre 50 points d'initiative à l'adversaire et ouvre sa garde.

### Postures de combat

Une seule règle simple, la même pour les coups, les techniques, le spécial et la Furie (`stances.ts`) :

| Posture | Dégâts donnés | Dégâts reçus | Posture récupérée |
|---|---|---|---|
| Équilibrée | ×1 | ×1 | 8 |
| Offensive | ×1,2 | ×1,2 | 8 |
| Défensive | ×0,8 | ×0,8 | 14 |

Une posture tient d'un tour du combattant au suivant. L'adversaire change aussi de posture, et le joueur la voit à l'écran.

### Jauge de Posture

- **Base** : 130, plus l'équipement (`BASE_POSTURE`).
- **À zéro** : le combattant perd son tour et prend 35 % de dégâts en plus.
- **Sous une barrière de mana**, elle ne baisse pas. C'est la défense de l'Arcaniste contre ceux qui le brisent sans arrêt.

### Brûlure, poison, saignement

- **Dégâts par tour** (`DOT_TICK_RATIO`) : 3,5 % (Brûlure et Saignement) ou 4 % (Poison) des PV d'un combattant ordinaire de ce niveau. Ni les PV de la cible ni ceux de l'attaquant ne changent ce montant : gonfler ses PV ne rend pas un poison plus fort.
- **Ils grandissent** avec l'Intelligence de celui qui les pose, avec la Contagion et avec ses talents. La Ténacité de la cible les réduit.
- **La Brûlure retient la moitié des soins** reçus, d'où qu'ils viennent (`BURN_HEAL_SHARE`). C'est la réponse à ceux qui se soignent beaucoup.

### Soins

- **Le vol de vie** ne compte que les PV vraiment retirés, pas ce qu'une barrière absorbe.
- **Fureur Sanguinaire** (spécial du Berserker) rend 30 % des PV perdus : presque rien en pleine forme, beaucoup au bord du gouffre.

### Techniques, spécial et Furie : l'arme tenue compte

- **Lien avec l'arme** (`WEAPON_SHARE`) : une technique, le spécial et la Furie profitent de la qualité et de la forge de l'arme tenue. Changer d'arme, c'est changer tout son jeu.
- **Réserve** : une technique lancée avec une jauge vide vaut ×0,8, avec une jauge pleine ×1,2.
- **La Furie** est toujours critique. La jauge se remplit en donnant et en recevant des coups (`RAGE_GAIN_MULT` = 0,45).
- **Spécial** : la moitié de l'armure de la cible compte (`SPECIAL_ARMOR_SHARE`).

---

## 7. Puissance, résistance et rythme

Fichier : `src/game/balance.ts`.

**La puissance** (`CLASS_POWER_CURVE`) multiplie tous les dégâts d'une classe. Elle décide qui gagne.

<!-- table : courbe -->
| Classe | 1 | 5 | 10 | 14 | 20 | 30 | 40 | 50 | 60 | 70 | 75 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Gladiateur | 0,73 | 0,86 | 0,88 | 0,95 | 0,96 | 0,99 | 0,95 | 0,97 | 1,02 | 0,93 | 1,01 |
| Berserker | 0,69 | 0,69 | 0,7 | 0,65 | 0,56 | 0,54 | 0,57 | 0,56 | 0,54 | 0,53 | 0,53 |
| Rôdeur | 1,16 | 1,04 | 1,09 | 1,11 | 1,13 | 1,11 | 1,15 | 1,14 | 1,11 | 1,16 | 1,12 |
| Arcaniste | 1,45 | 1,48 | 1,22 | 1,26 | 1,31 | 1,29 | 1,23 | 1,23 | 1,27 | 1,28 | 1,24 |
| Assassin | 1,19 | 1,09 | 1,22 | 1,16 | 1,26 | 1,29 | 1,32 | 1,3 | 1,28 | 1,36 | 1,36 |
<!-- fin -->

**La résistance** (`CLASS_TOUGHNESS_CURVE`) divise les dégâts reçus. Elle décide combien de temps dure un duel. Avant, deux Assassins se couchaient en trois tours et deux Gladiateurs s'affrontaient pendant trente.

<!-- table : resistance -->
| Classe | 1 | 5 | 10 | 20 | 30 | 40 | 50 | 60 | 75 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Gladiateur | 0,95 | 0,88 | 0,81 | 0,77 | 0,81 | 0,81 | 0,76 | 0,74 | 0,76 |
| Berserker | 1,01 | 1,05 | 0,99 | 1,05 | 1,03 | 0,99 | 1,08 | 1 | 1,06 |
| Rôdeur | 1,08 | 1,13 | 1,23 | 1,19 | 1,18 | 1,2 | 1,18 | 1,31 | 1,23 |
| Arcaniste | 1,02 | 0,82 | 0,87 | 0,89 | 0,9 | 0,89 | 0,89 | 0,88 | 0,85 |
| Assassin | 0,95 | 1,16 | 1,17 | 1,16 | 1,13 | 1,17 | 1,17 | 1,18 | 1,19 |
<!-- fin -->

**Une classe résistante ne multiplie pas sa résistance** par les PV gagnés en plus de ses PV habituels (`USUAL_HP_CURVE`), ni par son armure : tout s'ajoute. Sans cette règle, un Assassin équipé en tank gagnait 96 % de ses combats.

**Les PV ont un rendement décroissant**, comme les autres caractéristiques (`HP_STACK`) : à partir du niveau 40, au-delà de 120 % des PV habituels de sa classe, un PV de plus ne compte que pour moitié (la limite part de 200 % au niveau 1 : un débutant bien équipé n'est pas freiné). Sans cette règle, quatre classes sur cinq avaient intérêt, au niveau 75, à mettre la moitié de leurs points en PV.

**Le rythme** (`DAMAGE_PACE`) est le même pour tous. Il règle la durée moyenne des combats.

<!-- table : rythme -->
| Niveau | 1 | 5 | 10 | 20 | 30 | 40 | 50 | 60 | 75 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Dégâts | ×0,453 | ×0,561 | ×0,413 | ×0,362 | ×0,329 | ×0,299 | ×0,276 | ×0,264 | ×0,265 |
<!-- fin -->

---

## 8. Bots et ordinateur

### Les bots : construits comme des joueurs

Fichier : `src/game/bruteGenerator.ts`. Un bot est tiré au sort, mais tout se tient :

- **Sa voie** : la voie classique de sa classe (40 %) ou l'une des trois autres (20 % chacune).
- **Ses caractéristiques et ses talents** : ceux d'un joueur type de cette voie, avec des écarts.
- **Son équipement** : les armes de sa voie, les ensembles à thème, les pièces uniques ; les gemmes et les runes conseillées pour sa voie deux fois sur trois.
- **Ses techniques** : la technique phare de sa voie, les autres au hasard dans celles de sa classe.
- **Son familier** : jusqu'à 68 % des bots en ont un, entraîné selon leur niveau.
- **Son soin** : le tableau de l'Arène propose deux adversaires peu soigneux, trois ordinaires et un appliqué, du niveau N−1 au niveau N+2.

### L'ordinateur : il compte les coups

Fichiers : `src/game/combatEngine.ts` et `src/game/habits.ts`. Les mêmes règles servent aux adversaires et au joueur en mode Auto.

- **Chaque action possible est comptée en « coups d'avance »** : ce qu'elle prend à l'adversaire (dégâts, états) et ce qu'elle épargne (soin, tour volé, bouclier). Le combat est vu comme une course.
- **L'action est ensuite tirée au sort selon sa valeur** : la meilleure sort le plus souvent, pas toujours. L'adversaire joue bien sans être prévisible.
- **Il choisit sa posture**, garde ses soins pour le bon moment, évite de vider sa réserve pour rien et sait achever.
- **Réglages** : `JUDGEMENT` (ce que vaut chaque chose) et `HABITS` (sa conduite dans chaque posture).
- **À moyens égaux**, il bat l'ancien ordinateur dans 57 à 62 % des combats.

---

## 9. Champions

Fichier : `src/game/champions.ts`. Un champion est un vrai combattant de sa classe et de son niveau, avec un surcroît de puissance et de PV, une phase 2 et un butin propre.

<!-- table : champions -->
| Champion | Niveau | Classe | Puissance | PV | Première victoire | Sceau |
| --- | --- | --- | --- | --- | --- | --- |
| Gorgon le Briseur | 4 | Berserker | champion d’accueil | ×0,95 | 8 XP, 135 or, 28 éclats | Sceau du Colosse : +5 % PV max |
| Sylla l’Archère | 9 | Rôdeur | ×1,14 | ×1,24 | 14 XP, 210 or, 34 éclats | Sceau de l’Œil d’Aigle : +8 Critique |
| Pyrrhos le Pyromage | 15 | Arcaniste | ×1,16 | ×1,26 | 28 XP, 320 or, 42 éclats | Sceau de la Braise : +9 Puissance des sorts |
| Kurokage le Ronin | 22 | Assassin | ×1,18 | ×1,28 | 52 XP, 460 or, 50 éclats | Sceau de l’Ombre : +5 Esquive, +6 Contre |
| Valkyrie Aegis | 30 | Gladiateur | ×1,21 | ×1,32 | 95 XP, 640 or, 62 éclats | Sceau de l’Égide : +8 Parade, +12 Posture max |
| Imperator Maximus | 40 | Berserker | ×1,23 | ×1,35 | 165 XP, 920 or, 78 éclats | Sceau de l’Imperator : +6 % dégâts d’arme, +10 Furie au départ |
| Boréas le Gelé | 50 | Arcaniste | ×1,26 | ×1,38 | 260 XP, 1 280 or, 95 éclats | Sceau du Givre Éternel : +5 Armure, 4 % de dégâts de sorts en moins |
| Drakonis le Tonnant | 62 | Berserker | ×1,29 | ×1,4 | 390 XP, 1 750 or, 120 éclats | Sceau du Dragon : +6 Vol de vie, +18 Dégâts critiques |
| Kronos l’Immortel | 72 | Gladiateur | ×1,33 | ×1,44 | 600 XP, 2 600 or, 150 éclats | Sceau de l’Immortel : +6 % à tous les dégâts, +6 % PV max |
<!-- fin -->

Victoires d'un combattant de même niveau, en automatique :

| Champion | Niveau | Moyenne | Gladiateur | Berserker | Rôdeur | Arcaniste | Assassin |
|---|---|---|---|---|---|---|---|
| Gorgon le Briseur | 4 | **53 %** | 67 % | 40 % | 58 % | 52 % | 49 % |
| Sylla l’Archère | 9 | **8 %** | 11 % | 11 % | 4 % | 8 % | 5 % |
| Pyrrhos le Pyromage | 15 | **25 %** | 13 % | 30 % | 28 % | 33 % | 18 % |
| Kurokage le Ronin | 22 | **17 %** | 19 % | 21 % | 18 % | 15 % | 12 % |
| Valkyrie Aegis | 30 | **14 %** | 19 % | 9 % | 11 % | 26 % | 6 % |
| Imperator Maximus | 40 | **16 %** | 21 % | 20 % | 17 % | 7 % | 13 % |
| Boréas le Gelé | 50 | **16 %** | 13 % | 30 % | 13 % | 16 % | 10 % |
| Drakonis le Tonnant | 62 | **20 %** | 25 % | 23 % | 16 % | 13 % | 21 % |
| Kronos l’Immortel | 72 | **11 %** | 10 % | 7 % | 12 % | 16 % | 10 % |

- **Gorgon accueille les débutants** : environ un combat sur deux, pour toutes les classes. Un test automatique le vérifie.
- **Les huit autres se méritent** : niveau supérieur, équipement soigné, ou combat joué en manuel.

---

## 10. Mesures actuelles (23 décembre 2026)

Toutes les mesures opposent des combattants de même niveau et de mêmes moyens, sauf indication contraire.

### Les 20 voies

Victoires de chaque voie contre toutes les autres, aux niveaux 13, 18, 27, 34, 45, 53, 63, 71 (500 combats par voie et par niveau) :

| Classe | Voie | Moyenne | Du plus bas au plus haut |
|---|---|---|---|
| Gladiateur | Rempart | 51 % | 48 à 55 % |
| Gladiateur | Duelliste | 53 % | 47 à 58 % |
| Gladiateur | Paladin | 49 % | 43 à 54 % |
| Gladiateur | Colosse | 49 % | 44 à 59 % |
| Berserker | Ravageur | 50 % | 46 à 58 % |
| Berserker | Écorcheur | 49 % | 43 à 57 % |
| Berserker | Chaman | 52 % | 46 à 60 % |
| Berserker | Ogre | 51 % | 45 à 57 % |
| Rôdeur | Tireur | 50 % | 45 à 56 % |
| Rôdeur | Arbalétrier | 50 % | 43 à 52 % |
| Rôdeur | Chasseur arcanique | 52 % | 45 à 56 % |
| Rôdeur | Meneur de meute | 49 % | 44 à 53 % |
| Arcaniste | Élémentaliste | 48 % | 41 à 53 % |
| Arcaniste | Mage de guerre | 49 % | 47 à 53 % |
| Arcaniste | Chronomage | 50 % | 46 à 56 % |
| Arcaniste | Mage de sang | 52 % | 48 à 55 % |
| Assassin | Ombre | 49 % | 45 à 58 % |
| Assassin | Boucher | 50 % | 44 à 54 % |
| Assassin | Empoisonneur | 50 % | 45 à 53 % |
| Assassin | Lame de vent | 50 % | 40 à 56 % |

Les 20 voies restent entre 40 et 60 %. Les moyennes des classes : Gladiateur 51 %, Berserker 50 %, Rôdeur 50 %, Arcaniste 50 %, Assassin 49 %.

### Les face-à-face entre classes

Les 25 face-à-face possibles, 200 combats chacun :

| Niveau | Expédié (4 tours ou moins) | Écrasant (vainqueur au-dessus de 70 % de PV) | Serré (sous 35 %) | Vainqueur d’abord mené de 20 points | Tours par camp |
|---|---|---|---|---|---|
| 5 | 6 % | 14 % | 45 % | 41 % | 7,4 |
| 15 | 3 % | 15 % | 41 % | 42 % | 9,5 |
| 30 | 3 % | 20 % | 36 % | 41 % | 10,5 |
| 45 | 4 % | 21 % | 35 % | 44 % | 10,9 |
| 60 | 2 % | 21 % | 35 % | 43 % | 10,8 |
| 75 | 3 % | 21 % | 35 % | 43 % | 10,2 |

Avant la repasse du 23/12, 16 à 21 % des combats étaient expédiés et 19 à 30 % écrasants.

### Le suspense

| Niveau | PV restants du vainqueur (médiane) | Victoires sur le fil (moins de 15 % de PV) | Vainqueur passé sous 20 % de PV | Changements de tête |
|---|---|---|---|---|
| 5 | 37 % | 16 % | 27 % | 2,0 |
| 15 | 42 % | 13 % | 24 % | 2,3 |
| 30 | 47 % | 12 % | 20 % | 2,1 |
| 45 | 48 % | 9 % | 21 % | 2,5 |
| 60 | 47 % | 11 % | 22 % | 2,3 |
| 72 | 47 % | 10 % | 23 % | 2,4 |

### Le niveau et le soin

Victoires selon l'écart de niveau avec l'adversaire :

| Niveau du joueur | −5 | −3 | −2 | −1 | 0 | +1 | +2 | +3 | +5 |
|---|---|---|---|---|---|---|---|---|---|
| 10 | 91 % | 80 % | 74 % | 70 % | 50 % | 37 % | 33 % | 25 % | 20 % |
| 30 | 65 % | 63 % | 60 % | 50 % | 53 % | 47 % | 44 % | 42 % | 27 % |
| 60 | 67 % | 59 % | 56 % | 56 % | 44 % | 45 % | 41 % | 41 % | 39 % |

Un combattant ordinaire bat un combattant négligé dans 69 à 74 % des cas ; un combattant appliqué le bat dans 75 à 79 % des cas.

### Ce que vaut chaque choix

Un bon personnage perd ces points de victoire quand on lui retire ou qu'on lui gâche un seul choix :

| Choix gâché | Niveau 15 | Niveau 30 | Niveau 60 |
|---|---|---|---|
| Caractéristiques réparties à l’envers | −11 | −4 | −6 |
| Armes deux fois trop anciennes | −11 | −18 | −11 |
| Aucune forge | −13 | −26 | −38 |
| Aucune pièce d’équipement | −46 | −49 | −57 |
| Pièces sans propriété ni ensemble | −14 | −17 | −21 |
| Ni gemmes ni runes | −2 | −7 | −17 |
| Aucun talent | −7 | −11 | −12 |
| Aucune technique | −26 | −21 | −20 |
| Aucun passif | −9 | −7 | −8 |
| Aucun familier | −8 | −7 | −12 |

Bien construit, ce personnage gagne 46 %, 50 %, 58 % de ses combats contre des rivaux ordinaires. **Tous les choix pèsent.**

### Les constructions optimisées

Un outil cherche, classe par classe, le personnage le plus fort possible avec les moyens d'un joueur appliqué. Ses victoires contre des rivaux ordinaires :

| Classe | Niveau 30 | Niveau 60 | Niveau 75 |
|---|---|---|---|
| Gladiateur | 65 % (Bélier de Poing) | 76 % (Fleuret de l’Aurore) | 87 % (Lance Solaire du Triomphe) |
| Berserker | 74 % (Hache Rituelle) | 65 % (Colonne Brisée) | 77 % (Haches de la Tempête) |
| Rôdeur | 74 % (Arc de Givre) | 73 % (Arc de la Chasse Sauvage) | 75 % (Arc de la Chasse Sauvage) |
| Arcaniste | 79 % (Grimoire de Chair) | 80 % (Sceptre des Heures) | 81 % (Bâton du Néant Éternel) |
| Assassin | 79 % (Katars de l’Ombre) | 75 % (Éventails d’Ouragan) | 92 % (Griffes du Néant) |

Les cinq meilleurs personnages, les uns contre les autres (moyenne de victoires) :

| Niveau | Gladiateur | Berserker | Rôdeur | Arcaniste | Assassin |
|---|---|---|---|---|---|
| 30 | 36 % | 62 % | 38 % | 61 % | 53 % |
| 60 | 53 % | 45 % | 50 % | 61 % | 41 % |
| 75 | 63 % | 44 % | 38 % | 50 % | 55 % |

### Les postures

| Niveau | Offensive contre Équilibrée | Défensive contre Équilibrée | Offensive contre Défensive | Changer de posture contre Équilibrée | … contre Offensive | … contre Défensive |
|---|---|---|---|---|---|---|
| 15 | 50 % | 50 % | 49 % | 56 % | 54 % | 56 % |
| 45 | 50 % | 47 % | 51 % | 50 % | 51 % | 55 % |

Aucune posture gardée tout le combat ne l'emporte. Savoir en changer rapporte un peu.

### Jouer en manuel

Contre l'ordinateur, à moyens égaux :

| Façon de jouer | Victoires |
|---|---|
| Toujours attaquer | 20 à 29 % |
| Toujours se garder | 3 à 4 % |
| Alterner attaque et garde | 15 à 21 % |
| Toujours sa technique la plus chère | 61 à 65 % |
| Choisir la meilleure action à chaque tour | 70 à 71 % |

Il n'y a pas de recette facile, et bien jouer paie : le joueur connaît l'action que l'adversaire prépare.

### La durée

| Niveau | PV moyens | Actions par camp | Dégâts par coup |
|---|---|---|---|
| 1 | 159 | 6,0 | 32 (20 % des PV) |
| 10 | 484 | 7,2 | 97 (20 % des PV) |
| 30 | 1040 | 7,5 | 198 (19 % des PV) |
| 50 | 1639 | 6,1 | 359 (22 % des PV) |
| 75 | 2373 | 7,2 | 484 (20 % des PV) |

---

## 11. Historique des réglages

### 16 décembre : premier bilan

- **Écart entre classes** : avant, une classe pouvait s'écarter de 24 points de 50 % (gladiateur à 26 % aux niveaux 50 et 75, assassin à 74 % au niveau 75). Le 16/12, l'écart maximal était de 6,7 points.
- **Avantage du côté gauche** : de 56-61 % à 48-51 %. Les intentions sont tirées pour les deux côtés.
- **Furie** pour les deux camps, gain par coup ×0,45.
- **Vitalité** : +30 PV de base, PV ×1,25. Les combats passent de 10,5-13,5 actions à 14-18 actions.
- **Mains libres** : +22 % de dégâts, +8 % critique, +8 % combo. La résistance aux sorts des boucliers passe de 14 % à 8 %.
- **Égide de Fer** : dôme qui bloque 65 % des coups pendant 2 tours, avec contre garanti. Elle était le pire sort ; elle vaut désormais +1 à +4 points sur « aucun sort ».
- **Passifs** : leur bonus de caractéristiques grandit avec le niveau (+3 % par niveau).
- **Objets retouchés** : Égide solaire, Tome céleste, Bouclier et Armure de la Valkyrie, Armure du Panthéon, Harnais du berserker, Totem de rage, Sceau du bastion, Gantelets de sang, Gants du lynx.
- **Armes retouchées** : Lames du crépuscule, Lame de l'immortel, Espadon du volcan, Lance du phénix, Hallebarde, Lames doubles, Bouclier à pointes, Shurikens.
- **Ours** renforcé.

### 18 décembre : classes uniques et nouvelle progression

- **Intelligence** : nouvelle caractéristique ; maîtresse pour l'arcaniste, appoint pour les autres (puissance et résistance des sorts, résistance aux contrôles).
- **Mana pour l'arcaniste, énergie pour les autres.** Chaque classe a ses propres armes, sorts, passifs et pièces.
- **Montée de niveau refaite** : un socle fixe, puis une carte au choix (Entraînement, Talent ou Arsenal). Elle remplace l'ancien arbre de talents ; les talents ont leur valeur pleine, un par palier.
- **Maîtrises simplifiées.**
- **Pièces générées** par classe et par rang. Les armes trouvées ont une qualité.
- **Champions refaits** : un vrai combattant de sa classe et de son niveau, avec un surcroît de puissance. Ils vont de 69 % de victoires contre le premier à 33 % contre le dernier.
- **Sorts de l'arcaniste** : ils grandissent avec le niveau (+1,6 % par niveau au-delà du 12) ; le tir de bâton reste en retrait (×0,7).

### 19 décembre : l'arcaniste, puis des bots construits comme des joueurs

1. **L'arcaniste du joueur** gagnait seulement 30 à 38 % contre les classes rivales, et 19 % contre le gladiateur au niveau 20. Toutes les classes montées niveau par niveau avaient environ 30 PV de moins qu'un bot ; l'arcaniste, le plus fragile, en souffrait le plus.
   - **Correction** : +2 PV de socle par niveau pour l'arcaniste (`classHp`).
   - **Anciennes sauvegardes** : un arcaniste enregistré avant reçoit au chargement, une seule fois, les PV de ses niveaux passés (`SOCLE_REV`, `storage.ts`). Par exemple, +18 PV au niveau 10.
2. **Bots construits comme des joueurs** (section 8). Ils avaient avant 11,5 PV et 4,2 points par niveau, d'après une formule.
   - **Pourquoi** : préparer le face à face entre joueurs.
   - **Puis** : courbe des classes réglée de nouveau, en deux passes, avec un point d'appui ajouté au niveau 67 ; force des champions réglée de nouveau.
3. **Gains selon l'écart de niveau** (section 2). Avant, ils suivaient le niveau de l'adversaire, avec +2 XP par niveau au-dessus : battre plus faible rapportait un peu moins, jamais rien. Désormais, chaque niveau d'écart retire ou ajoute 20 %, et un adversaire 5 niveaux en dessous ne rapporte plus rien. La maîtrise d'arme suit la même règle.
   - **À niveau égal** : rien ne change.
   - **Contre le tableau de l'Arène** (niveaux N−1 à N+2) : en moyenne, une victoire rapporte environ 10 % de plus qu'à niveau égal. Avant, c'était 4 à 12 %, selon le niveau.

### 21 décembre : catalogue, maîtrise et champions (faits avec Antigravity)

- **Objets** : 45 armes et 180 pièces ajoutées, tirages de qualité plus variés.
- **Maîtrise d'arme** : 20 rangs en 4 paliers.
- **Champions refaits** : phase 2, sceaux permanents, mode Héroïque, butin propre à chacun, et bien plus durs (section 9).
- **IA de combat** : choix d'actions plus variés en automatique.

### 22 décembre : familiers, classement, courbe des classes

1. **Familiers** : ils mordent enfin à chaque combat, ceux des bots compris. Chacun a un rôle, un entraînement de 1 à 10 et une allure qui change avec le niveau (section 4).
2. **Classement** : un adversaire vaut les points de son niveau. Diamant demande 489 combats à 80 % de victoires, au lieu de 94 (section 2). Les anciens points sont recalculés une fois.
3. **Courbe des classes** : réglée de nouveau, parce que les familiers et le nouveau catalogue avaient déplacé l'équilibre. Le test automatique est plus strict.

### 22 et 23 décembre : la grande repasse

1. **Contenu** : 60 armes et 177 pièces de plus, 20 voies (quatre par classe), 27 propriétés, 48 ensembles, 17 pièces uniques, gemmes et runes refaites. Chaque pièce a sa vue de face et sa vue de côté.
2. **Caractéristiques** : chacune sert à toutes les classes. Points à répartir, redistribution, échange de talents.
3. **L'ordinateur** choisit chaque action selon ce qu'elle vaut, et sa posture.
4. **Postures** : une règle simple de 20 %, la même pour tout.
5. **Entre joueurs** : la résistance des classes règle la durée des duels ; la Brûlure freine les soins ; une barrière de mana protège la Posture ; la Posture de base passe de 100 à 130 ; Fureur Sanguinaire rend une part des PV perdus au lieu des PV max.
6. **Les recettes trop fortes** : les PV ont un rendement décroissant, la résistance d'une classe ne se multiplie plus par son armure, les états ne dépendent plus des PV de celui qui les pose, l'ensemble de l'Assassin donne des PV comme les quatre autres, le bonus de familier est plafonné à +75 %. L'Assassin optimisé, qui gagnait plus de 9 combats sur 10, rentre dans le rang.
7. **Gorgon** devient un champion d'accueil.

---

## 12. Limites connues et pistes

- **Une optimisation à la main** peut dépasser ce que trouve l'outil : `optimum.ts` cherche longtemps, mais pas partout. Après chaque ajout d'objet, relancer `optimum.ts` puis `tournoi.ts`.
- **Face-à-face à surveiller** : 51 des 60 mesures restent entre 40 et 60 %. Au niveau 5, l'Arcaniste bat le Gladiateur dans 74 % des cas. Le Berserker bat l'Arcaniste dans 61 à 65 % des cas à plusieurs niveaux.
- **Au niveau 75**, un Assassin ou un Gladiateur très optimisé gagne encore 87 à 92 % de ses combats contre des rivaux ordinaires (cible : 80 %). Contre les autres personnages optimisés, il retombe à 55 et 63 %.
- **Les huit champions suivants** sont durs en automatique. C'est voulu ; pour les adoucir, baisser `powerMult` et `hpMult`.
- **Les vrais joueurs** changeront la donne : relever les taux de victoire par classe et par voie dès que l'Arène aura assez de combats entre joueurs.

---

## 13. Refaire les mesures

Tous les outils sont décrits dans `tools/README.md`. Après un changement de règle, dans l'ordre :

1. `node tools/equilibrage/regler-tout.mjs` : résistance, rythme, PV habituels, classes et voies, dans le bon ordre (environ 5 minutes).
2. `npm test` : 115 tests.
3. Contrôles : `paires.ts`, `voies.ts`, `suspense.ts`, `choix.ts`, `champions.ts verifier`, `optimum.ts` et `tournoi.ts`.
4. `npx tsx tools/equilibrage/fiches.ts note` : remet à jour les tableaux de cette note.

**Les 115 tests** (`npm test`) vérifient aussi l'équilibre : les classes entre elles, la durée des duels, Gorgon, les postures, les états.
