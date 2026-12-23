# Outils de développement

Ces outils servent à mesurer l'équilibre du jeu et à capturer des écrans. Ils ne font pas partie du jeu.

## Avant tout

- **Le jeu local** tourne dans le conteneur Docker `brutus-dev`, à l'adresse http://localhost:5180. Ce conteneur a sa propre copie du code. Après chaque modification, copie le code :
  `docker cp "C:/Users/valen/Downloads/brutus/src/." brutus-dev:/app/src/`
- **Les commandes** se lancent depuis le dossier du jeu (`C:\Users\valen\Downloads\brutus`), sauf indication contraire.

## Équilibrage (`equilibrage/`)

Chaque script lance de vrais combats avec le moteur du jeu. Le bilan est dans `EQUILIBRAGE.md`, à la racine du jeu. Toutes les commandes commencent par `npx tsx tools/equilibrage/`, sauf les fichiers `.mjs` et `.cjs` : `node tools/equilibrage/`.

### Après un changement de règle, d'objet ou de technique

1. `node tools/equilibrage/regler-tout.mjs` : règle la résistance, le rythme, les classes et les 20 voies, puis affiche le résultat (environ 5 minutes).
2. `npm test` : 131 tests, dont l'équilibre des classes, la durée des duels, le combat guidé et la variété des bots.
3. Les contrôles ci-dessous, puis `npx tsx tools/equilibrage/fiches.ts note` pour remettre à jour les tableaux de `EQUILIBRAGE.md`.

### Contrôler

| Script | Ce qu'il mesure | Exemple |
|---|---|---|
| `paires.ts` | Les 25 face-à-face entre classes : victoires, durée, combats serrés ou écrasants | `paires.ts 30 200` |
| `voies.ts` | Les 20 voies les unes contre les autres | `voies.ts 45 600` |
| `choix.ts` | Ce que vaut chaque choix du joueur : on le gâche, et on regarde ce qu'il perd | `choix.ts 60 400` |
| `suspense.ts` | Retournements, victoires sur le fil, PV restants du vainqueur | `suspense.ts` |
| `ecarts.ts` | Ce que vaut un écart de niveau ou de soin | `ecarts.ts 30 400` |
| `duree.ts` | Le nombre d'actions par camp | `duree.ts src 1,10,30,50,75` |
| `postures.ts` | Chaque posture gardée tout le combat, contre les autres | `postures.ts 45 600` |
| `manuel.ts` | Des façons de jouer en manuel contre l'ordinateur | `manuel.ts 30 400` |
| `champions.ts` | Un combattant de même niveau contre chaque champion | `champions.ts verifier:boss_gorgon` |
| `caracteristiques.ts` | Ce qu'apporte chaque caractéristique à une classe | `caracteristiques.ts 45:archer 600` |
| `familiers.ts` | Chaque familier, entraîné ou non | `familiers.ts 10,30,60 200` |
| `gemmes.ts`, `objets.ts`, `effets.ts` | Chaque gemme et rune, chaque pièce, chaque effet | `gemmes.ts 45` |
| `elo.ts` | Le nombre de combats pour chaque ligue | `elo.ts` |
| `soin.ts`, `joueur-type.ts`, `matrice10.ts`, `miroir10.ts`, `rr10.ts`, `niveaux.ts`, `talents-echelle.ts`, `arca-balayage.ts` | Le joueur type et les bots, classe par classe | `matrice10.ts 20` |

### Chercher les constructions trop fortes

1. `SORTIE=.sim/optimum npx tsx tools/equilibrage/optimum.ts 60:assassin 90 120` : cherche le meilleur personnage d'une classe à un niveau et l'enregistre.
2. `npx tsx tools/equilibrage/tournoi.ts 60 .sim/optimum` : fait s'affronter les meilleurs personnages des cinq classes.
3. `npx tsx tools/equilibrage/demonter.ts .sim/optimum/60-assassin.json` et `pieces.ts` : d'où vient sa force.

### Régler

| Script | Ce qu'il règle |
|---|---|
| `regler-tout.mjs` | Tout, dans le bon ordre |
| `regler-tenue.mjs 6 100 ecrire` | La résistance des classes et le rythme des combats |
| `pv-usuels.ts ecrire` | Les PV habituels de chaque classe |
| `regler-classes.mjs 2 140 ecrire 1` | La puissance des classes, niveau par niveau (le dernier nombre reste à 1) |
| `regler-voies.ts`, puis `ecrire-voies.cjs` | La puissance des voies |
| `regler-gemmes.mjs 420` | La valeur des gemmes et des runes |
| `regler-rythme.ts` | Le rythme seul |

`paralleles.mjs` lance un même outil sur plusieurs valeurs à la fois : `node tools/equilibrage/paralleles.mjs voies.ts 13,27,45,63 600`. `tune.mts` est l'ancien réglage des classes, remplacé par `regler-classes.mjs`.

## Décors (`decors/`)

`node tools/decors/affiner.mjs entrée.jpg sortie.webp` agrandit deux fois un décor peint, en gardant des traits francs (`ffmpeg` doit être installé). Les décors d'arène et de la cour (`src/assets/images/*_fin.webp`) en viennent. Pour un nouveau décor : le passer dans cet outil, puis changer son chemin dans `src/game/catalog.ts`.

## Logo et typographie

- **`npx tsx tools/logo.ts`** redessine le logo, les icônes et le favicon dans `public/`, à partir de `src/components/logoArt.ts`.
- **`tools/typographie.mjs`** est branché dans `vite.config.ts` : à la construction, il pose les espaces insécables du français. Dans le code, écrire des espaces ordinaires.

## Captures (`captures/`)

Ces scripts pilotent Chrome (`C:/Program Files/Google/Chrome/Application/chrome.exe`) et enregistrent des images. Lance-les depuis ce dossier (`tools/captures`). Les profils Chrome se créent dans `.profils-chrome/`.

| Script | Ce qu'il capture | Exemple |
|---|---|---|
| `ecran.mjs` | Un écran du jeu : dossier, `pc` / `pc1920` / `mob`, niveau, onglet, puis des actions en JSON | `node ecran.mjs sortie pc1440 30 Atelier '[{"sel":"button","text":"Forge","exact":true}]'` |
| `planche-face.mjs` | La planche des six personnages de face (`planche-face.html`) | `node planche-face.mjs face.png` |
| `planche-zoom.mjs` | Des cases de cette planche, agrandies 4 fois | `node planche-zoom.mjs sortie 0,1` |
| `planche-visage.mjs` | Les visages en gros plan | `node planche-visage.mjs sortie` |
| `planche-rangs.mjs` | Les pièces générées, rang par rang (`planche-rangs.html`) | `node planche-rangs.mjs sortie` |
| `planche-fx.mjs`, `planche-icones.mjs` | Les effets de combat, les icônes | `node planche-icones.mjs sortie` |
| `combat-ink.mjs`, `combat-v2.mjs` | Des moments d'un combat (le 7e argument de `combat-v2.mjs` fixe le seuil de vie de fin) | `node combat-v2.mjs sortie …` |
| `mobile-ink.mjs`, `levelup.mjs`, `niveau70.mjs` | Le combat sur téléphone, la montée de niveau, un personnage niveau 70 | `node niveau70.mjs sortie` |
| `mesure-atelier.mjs` | La taille de la scène de l'Atelier selon la largeur d'écran | `node mesure-atelier.mjs` |
| `montage.mjs` | Assemble des captures numérotées en une seule image | `node montage.mjs dossier sortie.png 2 1 4` |

`bench.mjs` est la bibliothèque commune à tous ces scripts (lancer Chrome, cliquer, capturer). Il ne se lance pas seul.

## Planche de combat (`planche-combat.html`)

Une page de développement, hors du jeu, qui dessine les combattants avec le vrai moteur. Elle s'ouvre dans le navigateur : http://localhost:5180/planche-combat.html

| Adresse | Ce qu'elle montre |
|---|---|
| `?vue=garde` | Les cinq classes en garde, en grand |
| `?vue=film&type=attack&g=gladiateur&d=assassin` | Une action image par image |
| `?vue=film&type=*&avec=isCounter` | La première action qui porte ce drapeau : `isBlocked`, `isCounter`, `isDodged`, `targetIsPet`, `isPostureBreak`… |
| `?vue=betes` | Les trois familiers, à leurs quatre stades |
| `?vue=mains` | Chaque bouclier ou objet de main gauche avec chaque famille d'arme (`&face=1` : de face) |
| `?vue=eclats` | Les effets de coups, image par image |
| `?vue=garde&d=boss_gorgon` | Un champion à la place d'une classe |

Autres réglages de `film` : `graine` (le combat tiré), `niv`, `arene`, `n` (nombre de cases), `pas` (une image sur…), `saut` (images passées avant la première case), `rang` (la 2e, la 3e action de ce type), `cote=left` ou `right`, `l` et `h` (taille), `haut` (place des bandeaux de vie).

## Planche des objets (`planche-objets.html`)

Tous les objets dessinés par le vrai moteur : http://localhost:5180/planche-objets.html

| Adresse | Ce qu'elle montre |
|---|---|
| `?vue=vitrine` | Les ensembles portés, de face et de côté |
| `?vue=voies` | Les armes des 20 voies |
| `?vue=rognees` | Les dessins qui dépassent de leur case : la page doit être vide |

**Une page de test en mode développeur** : `http://localhost:5180/?niveau=70&autostart=1` monte le personnage actif au niveau 70, avec de l'or, des éclats et tout l'équipement de sa classe.

**Contrôle de types** : `tools/` est exclu du `tsconfig.json` du jeu. Ces scripts se lancent avec `npx tsx`, qui ne vérifie pas les types ; `npm run lint` ne vérifie que le jeu.

**Modifier une sauvegarde dans une capture** : le jeu enregistre en quittant la page, et relit le personnage actif dans `roster[].brute`. Pour changer une sauvegarde avant de recharger, modifier `roster[].brute` et bloquer l'écriture :
`{"eval":"(()=>{const k='la_brute_arene_save_v4';const s=JSON.parse(localStorage.getItem(k));s.roster.forEach(r=>{r.brute.defeatedBosses=['boss_gorgon']});localStorage.setItem(k,JSON.stringify(s));Storage.prototype.setItem=function(){};location.reload();})()","wait":2500}`
