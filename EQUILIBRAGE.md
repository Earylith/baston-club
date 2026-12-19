# L'Arène de Fer : note d'équilibrage

Mise à jour du 19 décembre 2026. Cette note décrit tout ce qui règle la force des combattants : progression, caractéristiques, classes, sorts, objets, règles de combat, bots et champions. Elle donne aussi les mesures actuelles et la façon de les refaire.

Les valeurs citées sont celles du code au 19/12. Chaque section indique le fichier où les changer.

---

## 1. Principes

1. **À terme, les adversaires seront de vrais joueurs**, en combat manuel ou automatique. L'équilibre se règle donc entre personnages construits comme des joueurs. Les bots servent de doublures en attendant.
2. **Les bots se construisent comme les joueurs** : mêmes montées de niveau, mêmes caractéristiques, mêmes talents. Ce qui est mesuré contre eux restera vrai contre de vrais joueurs (section 10).
3. **Tout se mesure par de vrais combats**, avec le moteur du jeu, par milliers de duels, en alternant les côtés. Les outils sont dans `tools/` (mode d'emploi : `tools/README.md`).
4. **Cibles** :
   - entre classes, à niveau égal : chaque classe gagne entre 45 et 55 % de ses combats ;
   - un joueur contre un bot de sa classe et de son niveau : environ 50 % ;
   - contre le tableau de l'Arène, avec des adversaires jusqu'à deux niveaux au-dessus : environ 40 à 50 % ;
   - les champions : 70 % de victoires contre le premier, puis de moins en moins, jusqu'à 33 % contre le dernier.

---

## 2. Progression

Fichiers : `src/game/bruteGenerator.ts` (expérience, montée de niveau), `src/game/combatEngine.ts` (récompenses de combat).

### Niveaux et expérience

- **Niveau maximum** : 75.
- **Expérience pour passer au niveau suivant** : `5 + 2,5 × niv + 0,42 × niv² + 0,25 × (niv − 8)^2,1`.

| Niveau | 1 | 5 | 10 | 20 | 30 | 40 | 50 | 60 | 70 | 74 |
|---|---|---|---|---|---|---|---|---|---|---|
| XP pour le niveau suivant | 8 | 28 | 73 | 269 | 623 | 1 139 | 1 821 | 2 671 | 3 690 | 4 146 |

- **Or à chaque montée de niveau** : `35 + 4 × niveau`.

### Gains d'un combat : l'écart de niveau compte

Fichier : `src/game/balance.ts` (`LEVEL_GAP_REWARD`, `computeFightRewards`).

**Gain de base**, calculé sur le niveau N du joueur ; c'est ce que rapporte un adversaire de son niveau :
- **victoire** : `4 + 0,7 × N` XP ; `30 + 11 × N` or, plus 6 or par victoire de la série en cours ;
- **défaite** : `1 + 0,25 × N` XP (au moins 2) ; `14 + 4 × N` or.

**Ce gain, et la maîtrise d'arme, sont multipliés selon l'écart de niveau**, en victoire comme en défaite :

| Adversaire | −5 et moins | −4 | −3 | −2 | −1 | même niveau | +1 | +2 | +3 | +4 | +5 et plus |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Gains | rien | ×0,2 | ×0,4 | ×0,6 | ×0,8 | ×1 | ×1,2 | ×1,4 | ×1,6 | ×1,8 | ×2 |

- **But** : empêcher de progresser en battant des adversaires plus faibles. Chaque niveau en dessous retire 20 % ; à 5 niveaux d'écart, un combat ne rapporte plus rien.
- **Contre plus fort** : chaque niveau au-dessus ajoute 20 %, jusqu'à ×2.
- **Bonus de série** : il s'ajoute ensuite à l'or, en pourcentage de l'or gagné (+15 % par victoire au-delà de la première, +75 % au plus). Il suit donc la même règle.
- **Champions** : la première victoire donne leurs récompenses propres (section 9), quel que soit l'écart. Rejouer un champion déjà vaincu suit la règle ordinaire, si bien que les premiers champions ne rapportent plus rien une fois dépassés.
- **À l'écran** : l'Arène affiche, sur chaque adversaire, ce qu'une victoire rapporte et l'écart en pourcentage. L'écran de fin de combat dit pourquoi les gains sont plus bas ou plus hauts que d'habitude.
- **Maîtrise d'arme** : elle suit la même règle. Ce que rapportent les coups portés, plus la prime de fin de combat (18 en victoire, 8 en défaite), est multiplié par le même écart. Elle reste entière pour une première victoire de champion.

Exemple au niveau 10, en victoire, sans série :

| Adversaire | Niv. 5 | Niv. 8 | Niv. 9 | Niv. 10 | Niv. 11 | Niv. 12 |
|---|---|---|---|---|---|---|
| XP | 0 | 7 | 9 | 11 | 13 | 15 |
| Or | 0 | 84 | 112 | 140 | 168 | 196 |

**Victoires cumulées**, contre des adversaires de même niveau :

| Atteindre le niveau | 11 | 21 | 31 | 41 | 51 | 61 | 71 | 75 |
|---|---|---|---|---|---|---|---|---|
| Victoires | 43 | 157 | 364 | 677 | 1 099 | 1 633 | 2 283 | 2 576 |

### Montée de niveau

À chaque niveau, le personnage reçoit un **socle**, puis le joueur prend **une seule carte** parmi celles proposées.

**Le socle** (`LEVEL_UP_TUNING`) :
- **PV** : +8, et +2 de plus pour l'arcaniste (`classHp`, 19/12) ;
- **points de caractéristique** : +1, plus 2 de plus jusqu'au niveau 15. Ils vont à la caractéristique la plus en retard sur le profil de la classe (section 3).

**Les cartes** :
- **Entraînement** : +3 points dans la caractéristique choisie, +1 tous les 20 niveaux. Avec « Vie », chaque point devient 9 PV.
- **Talent** : aux paliers des niveaux 1, 10, 22, 38 et 55, les deux voies du palier sont proposées. Un seul talent par palier ; un palier non pris revient au niveau suivant.
- **Arsenal** : un objet tiré au hasard parmi ce que la classe peut porter : arme (de qualité variable), pièce d'équipement, sort, passif ou compagnon.

**Entraînement à l'or** (onglet Entraînement de l'Atelier) : plafonné à `4 + 2 × niveau` séances.

**Joueur type des simulations** (`autoPickLevelUp`). C'est lui qui sert de doublure aux bots. Ses priorités :
1. un compagnon s'il n'en a pas ;
2. des armes jusqu'à `2 + niveau / 5` (5 au plus) ;
3. des sorts jusqu'à `2 + niveau / 4` (8 au plus) ;
4. le talent du palier ;
5. sinon l'Entraînement : la Vie tous les 5 niveaux, la caractéristique en retard le reste du temps.

---

## 3. Caractéristiques

Fichiers : `src/game/balance.ts`, `src/game/spells.ts` (Intelligence), `src/game/combatEngine.ts`.

| Caractéristique | Ce qu'elle fait |
|---|---|
| **PV** | Tout combattant reçoit 30 PV de base (`BASE_VITALITY`), puis tous ses PV sont multipliés par 1,25 (`VITALITY_MULT`) |
| **Force** | Dégâts des armes de mêlée lourdes et des techniques de force |
| **Agilité** | Esquive, précision, dégâts des armes légères et à distance |
| **Rapidité** | Initiative (`46 + min(54, Rapidité^0,85 × 3,1) +` un tirage de 0 à 13), fréquence des actions, part des tirs |
| **Intelligence** | Caractéristique maîtresse de l'arcaniste, appoint pour les autres. Voir le tableau suivant |

**Ce que donne l'Intelligence** (`INTELLIGENCE`), pour une valeur normale à son niveau :
- **dégâts des sorts, techniques et spéciaux** : +22 % ;
- **résistance aux sorts** : +4 % (10 % au plus) ;
- **résistance aux contrôles** (étourdissement, piège, silence, désarmement) : 10 % (20 % au plus) ;
- **puissance arcanique** : 0,62 par point ;
- **tir d'arme arcanique** : 0,5 × Intelligence + 0,15 × Rapidité, puis ×0,7 (`ARCANE_SHOT_MULT`), pour rester en retrait des sorts.

**Départ et profil de chaque classe** (le profil répartit les points du socle) :

| Classe | PV | FOR | AGI | RAP | INT | Profil FOR / AGI / RAP / INT | Arme, sort et passif de départ |
|---|---|---|---|---|---|---|---|
| Gladiateur | 92 | 8 | 7 | 7 | 4 | 1,5 / 1,0 / 0,9 / 0,46 | Épée large, Charge de Bouclier, Instinct de Riposte, rondache en bois |
| Berserker | 98 | 10 | 5 | 6 | 3 | 1,7 / 0,8 / 0,9 / 0,4 | Massue, Tourbillon Sanguinaire, Force du Colosse |
| Rôdeur (archer) | 94 | 6 | 10 | 9 | 5 | 0,8 / 1,6 / 1,1 / 0,47 | Arc court, Volée de Flèches, Instinct du Chasseur |
| Arcaniste | 98 | 4 | 8 | 9 | 12 | 0,4 / 0,85 / 1,2 / 1,75 | Bâton arcanique, Boule de Feu, Maîtrise des Arcanes |
| Assassin | 96 | 8 | 11 | 11 | 5 | 0,9 / 1,55 / 1,25 / 0,5 | Couteau, Pas de l'Ombre, Frappe Vive |

**Valeurs d'un personnage au niveau 70**, d'après sa doublure (caractéristiques propres, sans l'équipement) :

| Classe | PV | FOR | AGI | RAP | INT |
|---|---|---|---|---|---|
| Gladiateur | 1 062 | 126 | 84 | 76 | 40 |
| Berserker | 1 062 | 143 | 68 | 77 | 37 |
| Rôdeur | 1 080 | 66 | 131 | 91 | 41 |
| Arcaniste | 1 200 | 34 | 68 | 95 | 136 |
| Assassin | 1 060 | 74 | 124 | 98 | 41 |

---

## 4. Les cinq classes

Fichier : `src/game/balance.ts` (`COMBAT_CLASSES`).

Chaque classe a un passif permanent et une ressource de classe en charges. Une fois le seuil atteint, la classe peut déclencher son spécial.

| Classe | Passif | Charges (seuil) | Spécial | Bonus chiffrés |
|---|---|---|---|---|
| **Gladiateur** | Rempart d'Arène | Bastion 3 (2) | Assaut du Bastion : charge au bouclier, étourdit, rend 10 % des PV, +28 Posture et Garde | Parade +14 %, résistance aux sorts 16 %, contre ×1,32, Posture +22, précision +4 %, mêlée ×1,10 |
| **Berserker** | Frénésie Sanguinaire | Frénésie 5 (3) | Fureur Sanguinaire : frappe brise-garde, rend 18 % des PV | Mêlée ×1,18, résistance aux sorts 12 %, gain de Furie +24 %, brise-garde +25 %, précision +5 %. Chaque coup : +5 % de dégâts et +3 % de vol de vie par charge |
| **Rôdeur** | Marques du Chasseur | Marques 3 (2) | Salve Perforante : 3 flèches perforantes critiques et un bond arrière | Distance ×1,10, esquive +5 %, critique à distance +5 %, perce 16 % des parades, résistance aux sorts 4 % |
| **Arcaniste** | Orbes Arcaniques | Orbes 3 (2) | Surcharge Cosmique : Météore Arcanique (Brûlure) et Barrière de Mana | Sorts et tirs arcaniques ×1,08, +4 % aux sorts par Orbe, Furie +8 par sort, résistance aux sorts 8 % |
| **Assassin** | Arts de l'Ombre | Ombre 3 (2) | Éviscération Fantôme : passe dans le dos, double entaille critique garantie, Saignement | Critique +9 %, dégâts critiques +15 %, combo +9 %, esquive +5 %, précision +3 %, résistance aux sorts 5 % |

### Ressources : mana et énergie

Fichier : `src/game/spells.ts` (`RESOURCE`).

| | Départ | Regain par tour | Par Intelligence | Autres gains |
|---|---|---|---|---|
| **Mana** (arcaniste) | 100 | 8 | +6 | +6 par tir de bâton, +8 en Garde |
| **Énergie** (autres classes) | 50 | 14 | +3 | +10 en Garde |

- Le maximum est de 100.
- Le regain apporté par l'équipement et les passifs est plafonné à +8.
- Au Dojo, une esquive rend 10.

### Sorts et techniques

Fichier : `src/game/spells.ts` (`SPELL_SPECS`).

- **Puissance** : multiplicateur des dégâts du sort.
- **Puissance par classe** (`SPELL_CLASS_SCALE`), appliquée par-dessus la puissance de chaque sort : gladiateur ×2, berserker ×1,3, rôdeur ×1,1, arcaniste ×0,7, assassin ×1,35. L'arcaniste frappe avant tout par ses sorts : leurs chiffres de base sont déjà hauts, d'où un réglage sous 1.
- **Croissance des sorts arcaniques** : +1,6 % par niveau au-delà du niveau 12 (`SPELL_TUNING`). Sans elle, ils finissaient sous un simple coup d'épée à haut niveau.
- **Fiole de Survie** : ouverte à toutes les classes à partir du niveau 6. Elle se boit une fois par combat et rend 32 % des PV.

**Notation** : P = puissance, C = coût en mana ou en énergie, R = recharge en tours. Le dernier nombre est le niveau d'accès.

| Classe | Sorts : P / C / R, niveau |
|---|---|
| Gladiateur | Charge de Bouclier 1,2 / 40 / 3, niv. 1 · Filet du Rétiaire 1,2 / 25 / une fois, niv. 4 · Coup de Pommeau 1 / 30, niv. 7 · Javelot Impérial 1,05 / 40, niv. 11 · Égide de Fer (dôme : bloque 65 % des coups 2 tours) — / 45 / 4, niv. 15 · Cri de Ralliement — / 45 / 4, niv. 20 · Sentence de l'Arène 1,15 / 45, niv. 27 · Lancer de Bouclier 1 / 45 / 4, niv. 35 |
| Berserker | Tourbillon Sanguinaire 1,35 / 40, niv. 1 · Pacte de Sang — / 20, niv. 4 · Cri de Guerre — / 40 / 5, niv. 7 · Hache Volante 1,2 / 35, niv. 11 · Brise-Crâne 1,75 / 50, niv. 15 · Séisme du Colosse 1,25 / 50 / 4, niv. 20 · Décapitation 1,25 / 50, niv. 27 · Indomptable — / 35 / 5, niv. 35 |
| Rôdeur | Volée de Flèches 1,85 / 35, niv. 1 · Piège à Mâchoires 1 / 35 / 5, niv. 4 · Flèche Empoisonnée 1,5 / 30, niv. 7 · Roulade — / 25, niv. 11 · Tir Perforant 1,9 / 45, niv. 15 · Flèche de Givre 1,6 / 35, niv. 20 · Marque du Prédateur — / 30 / 5, niv. 27 · Déluge de Flèches 2,3 / 60, niv. 35 |
| Arcaniste | Boule de Feu 1,35 / 25, niv. 1 · Barrière Arcanique 1,7 / 30 / 3, niv. 4 (bouclier de 29 % des PV, 42 % au plus) · Nova de Givre 1,45 / 30, niv. 7 · Traits Arcaniques 1 / 18, niv. 11 · Météore Arcanique 2,16 / 45, niv. 15 · Siphon de Vie 1,25 / 35, niv. 20 · Éclair Céleste 0,7 / 40 / 4, niv. 27 · Distorsion du Temps — / 40 / 5, niv. 35 · Sceau de Silence 0,8 / 35 / 5, niv. 42 |
| Assassin | Pas de l'Ombre 0,74 / 35, niv. 1 · Éventail de Dagues 0,95 / 30, niv. 4 · Bombe Fumigène — / 30 / 4, niv. 7 · Entaille Empoisonnée 0,85 / 40, niv. 11 · Pluie de Lames 1,15 / 45, niv. 15 (traverse la garde) · Coup Bas 0,9 / 40 / 5, niv. 20 · Marque de Mort — / 35 / 5, niv. 27 · Danse des Ombres 1,3 / 60, niv. 35 |

**Passifs à apprendre** (niveaux d'accès 1, 8, 16, 24 et 34) :

| Classe | Passifs |
|---|---|
| Gladiateur | Instinct de Riposte, Peau de Bronze, Mur d'Acier, Fine Lame, Second Souffle |
| Berserker | Force du Colosse, Soif de Sang, Cuir Tanné, Lame Sanguine, Rage du Berserker |
| Rôdeur | Instinct du Chasseur, Maître des Bêtes, Pas de Velours, Œil de Lynx, Tir Jumelé |
| Arcaniste | Maîtrise des Arcanes, Esprit Vif, Orbe Gardien, Embrasement, Écho Arcanique |
| Assassin | Frappe Vive, Ombre Mortelle, Venin Persistant, Rafale de Coups, Ombre Fuyante |

- **Bonus des passifs** : Force, Agilité et Rapidité données par un passif grandissent avec le niveau, de +3 % par niveau (×2 vers le niveau 34, ×3,2 au niveau 75). Les PV donnés par un passif ne changent pas.

### Talents

Fichier : `src/game/talents.ts`.

- **Structure** : deux voies par classe, cinq paliers, ouverts aux niveaux 1, 10, 22, 38 et 55. À chaque palier, le joueur prend l'une des deux voies.
- **Règle d'équilibre** : les deux choix d'un même palier se valent.

| Classe | Palier | Voie A | Voie B |
|---|---|---|---|
| **Gladiateur** | | *Bastion Impérial* | *Duelliste d'Arène* |
| | 1 | Peau de Bronze : +24 PV, +5 % Parade, +10 Posture | Estocade Vive : +2 FOR, +2 RAP, +4 % Contre |
| | 2 | Bouclier d'Épines : +26 PV, +6 % Renvoi, −3 % dégâts subis | Fente Critique : +4 % Crit, +6 % mêlée, +10 % Brise-Garde |
| | 3 | Rempart Anti-Magie : +34 PV, +8 % Résist. sorts, +14 Posture | Maître de la Riposte : +4 AGI, +7 % Contre, +12 % dégâts crit. |
| | 4 | Forteresse Vivante : +50 PV, −4 % dégâts subis, +5 % Parade | Sang du Champion : +5 FOR, +5 % vol de vie, +14 Furie initiale |
| | 5 | Garde Prétorienne : débute en Garde, +1 Bastion, +90 PV | Fureur du Colisée : +10 % mêlée, +6 % Crit, +1 Bastion |
| **Berserker** | | *Colosse Sanguinaire* | *Destructeur* |
| | 1 | Soif Vitale : +14 PV, +4 % vol de vie, +8 Furie initiale | Brise-Bouclier : +3 FOR, +12 % Brise-Garde |
| | 2 | Rage Déchaînée : +24 PV, +15 % gain de Furie, +8 % dégâts sous 50 % PV | Lame Saignante : +6 % mêlée, +20 % dégâts sur la durée |
| | 3 | Cœur Indomptable : +42 PV, +5 % vol de vie, +6 % Résist. sorts | Impact Sismique : +5 FOR, +5 % Crit, +14 % dégâts crit. |
| | 4 | Bain de Sang : +48 PV, +6 % vol de vie, +12 % dégâts sous 50 % PV | Cataclysme : +8 FOR, +10 % mêlée, +15 % Brise-Garde |
| | 5 | Avatar de Frénésie : +2 Frénésie au départ, +15 Furie, +45 PV | Bourreau des Titans : +12 % mêlée, +8 % Crit, +1 Frénésie |
| **Rôdeur** | | *Tireur d'Élite* | *Trappeur Sylvestre* |
| | 1 | Œil Perçant : +3 AGI, +6 % Crit, +10 % Perce-Parade | Pas du Vent : +2 RAP, +4 % Esquive, +12 PV |
| | 2 | Pointes Barbelées : +7 % distance, +10 % dégâts crit. | Flèches Empoisonnées : +3 AGI, +20 % dégâts sur la durée, +4 % Esquive |
| | 3 | Tir Chirurgical : +6 AGI, +14 % Perce-Parade, +7 % Crit, +16 PV | Réflexes de Lynx : +4 RAP, +6 % Contre, +28 PV |
| | 4 | Arc des Cimes : +6 AGI, +9 % distance, +12 % dégâts crit. | Ombre de la Forêt : +5 RAP, +5 % Esquive, +5 % vol de vie |
| | 5 | Marque du Prédateur : +1 Marque au tour 1, +10 % distance, +5 % Crit | Tempête Sylvestre : Venin 2 tours au tour 1, +6 % Esquive, +1 Marque, +40 PV |
| **Arcaniste** | | *Pyromancien* | *Chronomancien* |
| | 1 | Étincelle Vive : +2 RAP, +10 % sorts, +15 Furie | Voile Astral : +18 PV, Barrière de Mana de 8 % des PV, +5 % Résist. sorts |
| | 2 | Brasier Persistant : +6 % Crit, +30 % Brûlure et dégâts sur la durée | Distorsion Temporelle : +4 RAP, +4 % Esquive, +10 Posture |
| | 3 | Supernova : +13 % sorts, +14 % dégâts crit., +20 Furie | Égide du Savoir : +36 PV, −4 % dégâts subis, +6 % vol de vie |
| | 4 | Cœur Solaire : +6 RAP, +9 % sorts, +16 % gain de Furie | Paradoxe Astral : +46 PV, +8 % Résist. sorts, +6 % Renvoi |
| | 5 | Cataclysme Cosmique : +1 Orbe au tour 1, +16 % sorts, +6 % Crit | Maître du Temps : Barrière +12 % des PV, +1 Orbe au tour 1, +45 PV |
| **Assassin** | | *Lame de la Vipère* | *Fantôme d'Éclipse* |
| | 1 | Lames Enduites : Venin 2 tours au tour 1, +2 AGI, +15 % dégâts sur la durée | Pas Fantôme : +3 RAP, +5 % Esquive, +6 % Crit |
| | 2 | Venin Corrosif : +6 % mêlée, +12 % dégâts crit., +20 % dégâts sur la durée | Danse des Lames : +4 AGI, +6 % Contre, +4 % Esquive |
| | 3 | Sang Noir : +30 PV, +6 % vol de vie, +5 % Crit | Mirage Nocturne : +5 RAP, +5 % Esquive, +8 % Résist. sorts |
| | 4 | Coup de Grâce : +6 AGI, +16 % dégâts crit., +10 % Brise-Garde | Vitesse d'Éclipse : +6 RAP, +8 % mêlée, +14 Furie |
| | 5 | Seigneur des Poisons : Venin +3 tours au tour 1, +1 Ombre, +25 % dégâts sur la durée | Spectre Suprême : +1 Ombre au tour 1, +6 % Crit, +5 % Esquive, +38 PV |

### Armes par classe (niveau d'accès)

Fichier : `src/game/catalog.ts`.

| Classe | Armes |
|---|---|
| Gladiateur | Épée Large 1, Lance d'Arène 3, Glaive du Légionnaire 4, Cimeterre du Désert 8, Pilum Impérial 10, Pavois à Pointes 12, Trident du Gladiateur 14, Spatha du Centurion 18, Hallebarde Royale 20, Lance du Dragon 24, Trident des Marées 30, Hallebarde du Phénix 38, Glaive d'Hélios 48, Lame de l'Immortel 56, Lance de l'Olympe 65, Sceptre-Lame de l'Olympe 70 |
| Berserker | Massue Cloutée 1, Hache Barbare 4, Fléau à Chaîne 6, Broyeur d'Os 10, Hache du Bourreau 12, Marteau de Forge 14, Gantelets de Titan 16, Hache du Carnage 18, Espadon Runique 20, Fléau de Météore 24, Marteau du Tonnerre 26, Espadon Magmatique 32, Cestes du Fauve 36, Hache de l'Orage 42, Marteau de Ragnarök 50, Masse des Abysses 58, Fendeur de Titans 66 |
| Rôdeur | Arc Court 1, Dards de Chasse 2, Arc Composite 4, Arc de Chasse 6, Javelots de Traque 8, Arbalète d'Acier 10, Chakram Solaire 12, Arbalète à Deux Carreaux 14, Arc de la Vipère 18, Canon à Mitraille 20, Arc de Givre 24, Arc des Tempêtes 32, Arc Long de Guerre 40, Arc du Phénix 48, Arbalète de Siège 56, Arc Astral d'Artémis 65 |
| Arcaniste | Bâton de Braise 1, Baguette de Givre 2, Baguette d'Étincelle 4, Orbe Incandescent 6, Orbe des Marais 8, Bâton de Foudre 10, Orbe d'Orage 14, Orbe du Néant 18, Sceptre Boréal 20, Sceptre de Sang 26, Bâton de l'Archimage 32, Bâton des Ombres 40, Sceptre Supernova 48, Orbe Stellaire 56, Codex de l'Éternité 65, Prisme de l'Infini 72 |
| Assassin | Étoiles Shuriken 1, Fouet Claque-Os 3, Dague de Minuit 4, Dagues de Vipère 6, Éventail de Fer 8, Katars de l'Ombre 10, Lames Jumelles 12, Katana du Vent 14, Faux de l'Ombre 16, Sabre d'Éclipse 18, Lame de Givre 22, Kunaïs de Brume 26, Griffes du Spectre 32, Wakizashi de Sang 40, Lames du Crépuscule 48, Dagues de Lune 56, Crocs du Néant 65 |

### Compagnons

| Compagnon | Accès | Notes |
|---|---|---|
| Chien | niveau 1 | — |
| Loup | niveau 4 | — |
| Ours | niveau 8 | Renforcé le 16/12 : PV 88 → 112, dégâts 17-27 → 20-31 |

- **Croissance** : PV et attaque des compagnons gagnent +4,2 % par niveau du maître.
- **Initiative** : elle suit aussi le niveau.
- **Écart** : les trois compagnons se valent à 3 points près à partir du niveau 25.

---

## 5. Objets

Fichiers : `src/game/balance.ts`, `src/game/classContent.ts` (pièces générées), `src/game/crafting.ts` (gemmes, runes).

### Rareté et niveau d'accès

Un objet sans niveau propre s'ouvre au niveau de sa rareté :

| Rareté | Commun | Inhabituel | Rare | Épique | Légendaire |
|---|---|---|---|---|---|
| Niveau d'accès | 1 | 3 | 6 | 12 | 20 |

**Chaque classe porte ses propres objets.** Un objet d'une autre classe trouvé dans une ancienne sauvegarde est repris contre de l'or (`fitToClassKit`).

### Qualité des armes

Une arme trouvée (carte Arsenal, butin de champion) peut sortir meilleure que la normale :

| Qualité | Normale | Supérieure | Exceptionnelle | Mythique |
|---|---|---|---|---|
| Dégâts | ×1 | ×1,07 | ×1,14 | ×1,22 |
| Chance | 62 % | 26 % | 10 % | 2 % |

- **Tirage de l'Arsenal** : chaque rareté a un poids (commun 40, inhabituel 30, rare 18, épique 9, légendaire 4).
- **Trouvaille** : dans 8 % des cas, l'objet vient d'au-dessus du niveau du personnage, jusqu'à 12 niveaux plus haut.
- **Butin d'un champion** (première victoire) : une arme récente de la classe, de qualité Exceptionnelle au moins, ou une arme déjà possédée qui gagne en qualité.

### Pièces d'équipement générées

Pour chaque classe et chaque emplacement, le jeu crée une pièce à chaque rang qu'aucune pièce du catalogue n'occupe déjà :

| Rang | Tranche de niveaux | Rareté | PV | Points | Effets | Prix |
|---|---|---|---|---|---|---|
| 1 | 2-5 | Inhabituel | 22 | 3 | 0,07 | 115 |
| 2 | 6-10 | Rare | 30 | 5 | 0,09 | 185 |
| 3 | 11-17 | Rare | 38 | 7 | 0,11 | 260 |
| 4 | 18-27 | Épique | 48 | 9 | 0,13 | 360 |
| 5 | 28-39 | Épique | 60 | 12 | 0,15 | 480 |
| 6 | 40-55 | Légendaire | 78 | 16 | 0,17 | 720 |
| 7 | 56-75 | Légendaire | 100 | 22 | 0,20 | 1 050 |

Ces valeurs sont celles d'une armure. Les autres emplacements en prennent une part :

| Emplacement | Armure | Casque | Épaulières | Gants | Amulette | Main gauche |
|---|---|---|---|---|---|---|
| PV | ×1 | ×0,8 | ×0,65 | ×0,6 | ×0,6 | ×0,6 |
| Points | ×1 | ×0,8 | ×0,65 | ×0,7 | ×0,75 | ×0,6 |
| Prix | ×1 | ×0,92 | ×0,86 | ×0,86 | ×0,9 | ×0,9 |

- **PV selon la classe** : gladiateur ×1,15, berserker ×1,05, rôdeur ×0,8, arcaniste ×0,8, assassin ×0,78.
- **Effets** : chaque pièce a deux effets, le premier à pleine valeur, le second à 65 %.
- **Arrivée échelonnée** : les pièces d'un même rang n'arrivent pas toutes au même niveau. Au rang 7 par exemple : casque et gants au niveau 62, épaulières 63, amulette 64, armure 66, main gauche 68.
- **Main gauche** :

| Classe | Gladiateur | Berserker | Rôdeur | Arcaniste | Assassin |
|---|---|---|---|---|---|
| Main gauche | Bouclier | Trophée | Carquois | Grimoire (focus) | Dague de parade |

  Un bouclier de gladiateur alourdit un peu les enchaînements (combo −6 %).

### Bouclier ou mains libres

Sans bouclier, le combattant gagne :
- **dégâts** : +22 % sur tout ce qu'il inflige (armes, sorts, spéciaux, Furie, brûlures) ;
- **critique** : +8 % ;
- **combo** : +8 %.

Ce bonus est `NO_SHIELD_BONUS`. Un bouclier, lui, apporte PV, parade, posture et réduction de dégâts, et sa résistance aux sorts est de 8 %. Les deux choix se valent selon la classe : le 16/12, les mains libres étaient en tête ou à moins de 5 points dans 18 cas sur 25, et jamais à plus de 10 points.

### Améliorations, gemmes et runes

- **Forge** : +1 à +3 par objet.
  - **Arme** : +10 % de dégâts par palier.
  - **Pièce** : +20 % de ses caractéristiques et +1,5 % de son effet principal par palier.
  - **Coût** : 55 %, puis 90 %, puis 135 % du prix de la pièce (40 or au minimum).
- **Gemmes et runes** : une gemme et une rune par pièce, remplaçables, payées en éclats (15 à 35) et, pour les runes, en or. Une pièce qu'on ne porte plus se recycle en éclats.
- **Améliorations attendues des bots** :

| | +1 | +2 | +3 |
|---|---|---|---|
| Arme | niveau 6 | niveau 16 | niveau 30 |
| Pièces | niveau 10 | niveau 22 | niveau 38 |

---

## 6. Règles de combat

Fichier : `src/game/balance.ts`.

**Plafonds** (`COMBAT_CAPS`) :

| Effet | Plafond |
|---|---|
| Réduction de dégâts | 36 % |
| Esquive | 32 % |
| Parade | 48 % (70 % en Garde) |
| Critique | 52 % |
| Vol de vie | 35 % |
| Renvoi de dégâts | 25 % |
| Contre | 45 % |
| Bonus de sorts donné par l'équipement | 40 % |

**Autres règles** :
- **Furie** :
  - les deux camps l'utilisent ; l'adversaire l'annonce un tour avant ;
  - **gain par coup** : ×0,45 (`RAGE_GAIN_MULT`). Exceptions, au montant affiché en jeu : élixir +50, parade parfaite +30, relique +45, Garde +28, Cri de guerre +35, Javelot +25, feinte +16 ;
  - **départ** : 20, plus l'équipement ;
  - **part des dégâts** : 14 à 19 %.
- **Dégâts sur la durée**, par tour (`DOT_TICK_RATIO`) : brûlure 3,5 %, poison 4 %, saignement 3,5 %. Ils sont calculés sur la moyenne des PV des deux combattants, pour ne pas punir d'abord les plus résistants.
- **Spéciaux de classe** : la réduction de dégâts de la cible ne s'y applique qu'à moitié (`SPECIAL_ARMOR_SHARE`).
- **Étourdissement** : une arme à étourdissement a 15 % de chances par coup.
- **Maîtrise d'arme** : le niveau du combattant multiplie ses armes et ses sorts, de +2,4 % par niveau.
- **Durée d'un combat** : environ 10 à 12 tours, entre personnages construits comme des joueurs (19/12). C'était 12 à 13 tours entre les anciens bots.

---

## 7. Courbe de puissance des classes

Fichier : `src/game/balance.ts` (`CLASS_POWER_CURVE`, `CLASS_POWER_LEVELS`).

**Fonctionnement** : un multiplicateur par classe et par niveau, appliqué à tous les dégâts que la classe inflige (armes, sorts, spéciaux, contres, Furie, dégâts sur la durée). Il compense des écarts de structure que les autres réglages ne corrigent pas.

**Points d'appui** : chaque niveau de 1 à 12, puis un niveau sur deux jusqu'à 66, puis 67, 68, 70, 72 et 75. Entre deux points, la valeur est interpolée.

**Valeurs actuelles** (19/12, réglées sur les bots construits comme des joueurs) :

| Classe | 1 | 5 | 10 | 15 | 20 | 30 | 40 | 50 | 60 | 67 | 70 | 75 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Gladiateur | 0,94 | 1,12 | 1,13 | 1,07 | 1,12 | 1,26 | 1,37 | 1,30 | 1,35 | 1,60 | 1,17 | 1,14 |
| Berserker | 0,93 | 1,00 | 0,94 | 0,97 | 0,94 | 1,06 | 0,97 | 1,10 | 1,03 | 1,08 | 1,13 | 1,15 |
| Rôdeur | 1,01 | 0,88 | 1,03 | 1,10 | 1,09 | 0,97 | 1,02 | 0,90 | 1,03 | 1,02 | 1,07 | 1,07 |
| Arcaniste | 1,05 | 0,84 | 0,73 | 0,76 | 0,76 | 0,77 | 0,70 | 0,72 | 0,69 | 0,65 | 0,67 | 0,66 |
| Assassin | 1,07 | 1,21 | 1,25 | 1,15 | 1,16 | 1,01 | 1,04 | 1,07 | 1,01 | 1,01 | 1,06 | 1,08 |

**Lecture** :
- **Arcaniste** : sous 1 dès le niveau 5, parce que sa Rapidité compte deux fois (plus d'actions et plus de dégâts de sort). C'est aussi la classe qui a le plus de PV en propre (+2 PV par niveau, section 2).
- **Gladiateur** : il a besoin d'un renfort en milieu et haut de jeu.
- **Point du niveau 67** : ajouté le 19/12. Le gladiateur n'a aucune pièce neuve entre les niveaux 62 et 68, et il y tombait à 35 % de victoires.

**Le réglage est automatique** (`tools/equilibrage/tune.mts`) :
1. Il mesure les cinq classes entre elles à chaque point d'appui.
2. Il corrige chaque classe selon son écart à 50 %, sans changer la moyenne des cinq.
3. Il lisse légèrement les valeurs au-delà du niveau 12.
4. Il valide le résultat sur d'autres bots, aux niveaux impairs, qu'il n'a jamais vus.

---

## 8. Bots

Fichier : `src/game/bruteGenerator.ts`.

### Les bots se construisent comme les joueurs (depuis le 19/12)

- **Doublure** : pour chaque classe, le jeu calcule une fois, au premier bot de cette classe, la montée de niveau d'un joueur type, du niveau 1 au niveau 75. Elle est moyennée sur quatre parties (`doublureOf`) et prend environ 15 ms par classe.
- **Ce qu'un bot prend à sa doublure** : ses caractéristiques au niveau du bot, avec une petite variation (±5 PV, ±1,5 point), et ses talents. Chaque palier de talent est pris dans la voie préférée du bot, ou dans l'autre une fois sur cinq.
- **Ce qui reste choisi par le générateur** : les armes (les plus récentes de sa classe le plus souvent), les sorts (le sort et le passif de départ d'abord), le compagnon, l'équipement, les améliorations, la qualité de l'arme principale, la maîtrise et l'apparence.
- **Équipement** :
  - **pièces** : la plus récente de chaque emplacement le plus souvent (60 %), sinon celle d'avant, avec une préférence pour les pièces de sa classe ;
  - **nombre de pièces** : il grandit avec le niveau (5 pièces dès le niveau 7) ;
  - **main gauche** : prise dans 80 % des cas (70 % pour le gladiateur).
- **Compagnon** : le rôdeur en a un dans 62 % des cas. Pour les autres classes, la chance monte de 28 % au niveau 1 jusqu'à 68 %.

### Le tableau de l'Arène

- **Adversaires** : six, des niveaux N−1, N, N, N+1, N+1 et N+2.
- **Classes** : les cinq classes sont toujours présentes, plus une sixième tirée au hasard.

---

## 9. Champions

Fichier : `src/game/bruteGenerator.ts` (`BOSS_POWER`, `BOSS_CLASS`).

- **Fabrication** : un champion est un bot de sa classe et de son niveau, avec ses armes et sorts emblématiques. Toutes ses caractéristiques sont multipliées par sa puissance.
- **Réglage** : la puissance est réglée pour qu'un combattant du même niveau, des cinq classes, gagne le pourcentage visé.

| Champion | Niveau | Classe | Arène | Puissance | Visé | Mesuré (19/12) | Récompense |
|---|---|---|---|---|---|---|---|
| Gorgon le Briseur | 2 | Berserker | Colisée | ×0,99 | 70 % | 68,8 % | 5 XP, 110 or |
| Sylla l'Archère | 4 | Rôdeur | Canyon | ×0,81 | 64 % | 66,0 % | 7 XP, 165 or |
| Pyrrhos le Pyromage | 6 | Arcaniste | Dojo | ×1,13 | 58 % | 61,2 % | 9 XP, 230 or |
| Kurokage le Ronin | 8 | Assassin | Dojo | ×0,99 | 52 % | 52,0 % | 12 XP, 300 or |
| Valkyrie Aegis | 10 | Gladiateur | Colisée | ×1,22 | 47 % | 47,1 % | 15 XP, 390 or |
| Imperator Maximus | 16 | Berserker | Colisée | ×0,86 | 43 % | 43,6 % | 35 XP, 550 or |
| Boréas le Gelé | 28 | Arcaniste | Dojo | ×0,69 | 40 % | 40,3 % | 90 XP, 820 or |
| Drakonis le Tonnant | 48 | Berserker | Canyon | ×0,79 | 36 % | 37,7 % | 240 XP, 1 350 or |
| Kronos l'Immortel | 70 | Gladiateur | Colisée | ×1,03 | 33 % | 33,9 % | 520 XP, 2 400 or |

---

## 10. Mesures actuelles (19 décembre 2026)

### Les classes entre elles

Bots de même niveau, 200 combats par paire de classes, côtés alternés. Pourcentage de victoires :

| Niveau | Gladiateur | Berserker | Rôdeur | Arcaniste | Assassin |
|---|---|---|---|---|---|
| 1 | 49 | 52 | 49 | 51 | 51 |
| 5 | 52 | 52 | 48 | 48 | 51 |
| 10 | 51 | 50 | 49 | 57 | 44 |
| 15 | 48 | 45 | 56 | 55 | 46 |
| 20 | 59 | 48 | 47 | 48 | 48 |
| 30 | 48 | 50 | 52 | 50 | 51 |
| 40 | 52 | 51 | 51 | 47 | 49 |
| 50 | 48 | 51 | 50 | 54 | 47 |
| 60 | 50 | 47 | 52 | 49 | 52 |
| 67 | 48 | 47 | 56 | 46 | 52 |
| 70 | 53 | 45 | 50 | 53 | 49 |
| 75 | 45 | 53 | 50 | 48 | 55 |

Sur l'échantillon de validation, plus grand (240 bots par classe), les classes restent entre 42 et 57 % presque partout.

### Le joueur contre un bot de sa classe et de son niveau

| Niveau | Gladiateur | Berserker | Rôdeur | Arcaniste | Assassin |
|---|---|---|---|---|---|
| 10 | 56 | 52 | 47 | 46 | 45 |
| 30 | 55 | 54 | 49 | 40 | 59 |

Avant le 19/12, avec les anciens bots : 29 à 47 %.

### Le joueur type contre le tableau de l'Arène

| Niveau | Gladiateur | Berserker | Rôdeur | Arcaniste | Assassin |
|---|---|---|---|---|---|
| 10 | 40 | 47 | 47 | 41 | 53 |
| 20 | 50 | 34 | 43 | 38 | 53 |
| 30 | 45 | 40 | 41 | 37 | 45 |
| 50 | 25 | 43 | 52 | 32 | 43 |
| 70 | 35 | 31 | 28 | 24 | 33 |

Avant le 19/12 : 22 à 41 % du niveau 10 au niveau 30. Au-delà du niveau 50, l'écart vient surtout du joueur simulé (voir la section 12).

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

---

## 12. Limites connues et pistes

- **Le joueur simulé décroche au-delà du niveau 50** (24 à 52 % contre le tableau). Il garde à vie les armes prises vers le niveau 15, alors que les bots portent les plus récentes. Un vrai joueur change d'armes ; l'écart réel est donc plus petit. Seuls de vrais combats de joueurs le confirmeront. **Piste** : faire remplacer ses armes par le joueur simulé quand une meilleure sort, puis remesurer.
- **La courbe des classes est forte** : l'arcaniste descend à ×0,65, le gladiateur monte à ×1,60 au niveau 67. Elle compense des écarts de structure (Rapidité de l'arcaniste qui compte deux fois, catalogue du gladiateur creux entre 62 et 68). **Piste** : revoir ces formules, ou ajouter des pièces de gladiateur vers le niveau 64, pour la réduire.
- **Le build compte** : à niveau égal, un bon build gagne 65 à 75 % de ses combats, un mauvais 30 à 35 %. C'est voulu pour un jeu compétitif. L'arcaniste a la plus grande amplitude : avec Éclair céleste, Nova et Pluie de lames, ses meilleurs builds atteignent 87 à 92 %.
- **Les combats raccourcissent un peu** entre personnages construits comme des joueurs : 10 à 12 tours, contre 12 à 13 avant. À surveiller si les combats paraissent trop rapides.
- **Les mesures reposent sur un joueur type qui choisit automatiquement.** Un vrai joueur, surtout en manuel, choisira mieux ou moins bien. Une fois les combats entre joueurs ouverts, il faudra suivre les taux de victoire réels par classe et par niveau.
- **Un test d'équilibre automatique** (`combatEngine.test.ts`) fait s'affronter les cinq classes au niveau 40. Il échoue si l'une sort de la bande 25-75 %. Les 39 tests du jeu passent au 19/12.

---

## 13. Refaire les mesures

Les commandes se lancent depuis le dossier du jeu. Le détail de chaque outil est dans `tools/README.md`.

1. **Après tout changement de règle**, qui touche souvent une classe plus qu'une autre :
   - relancer le réglage de la courbe : `npx tsx tools/equilibrage/tune.mts 4 800 240`, puis recopier la courbe affichée dans `src/game/balance.ts` ;
   - relancer le réglage des champions : `npx tsx tools/equilibrage/champions.ts`, puis recopier les valeurs dans `BOSS_POWER`.
2. **Contrôles** :
   - classes entre elles : `npx tsx tools/equilibrage/rr10.ts 10,30,60` ;
   - joueur contre bot de sa classe : `npx tsx tools/equilibrage/miroir10.ts 10,30` ;
   - joueur contre le tableau : `npx tsx tools/equilibrage/talents-echelle.ts verifier` ;
   - champions : `npx tsx tools/equilibrage/champions.ts verifier`.
3. **Tests** : `npx tsx --test src/game/*.test.ts` (39 tests).
4. **Mettre cette note à jour** avec les nouveaux chiffres.

**Attention** : la doublure des bots est calculée une fois par classe, au premier bot. Un script qui change `LEVEL_UP_TUNING` doit le faire avant de créer le moindre bot.
