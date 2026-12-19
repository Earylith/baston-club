# Outils de développement

Ces outils servent à mesurer l'équilibre du jeu et à capturer des écrans. Ils ne font pas partie du jeu.

## Avant tout

- **Le jeu local** tourne dans le conteneur Docker `brutus-dev`, à l'adresse http://localhost:5180. Ce conteneur a sa propre copie du code. Après chaque modification, copie le code :
  `docker cp "C:/Users/valen/Downloads/brutus/src/." brutus-dev:/app/src/`
- **Les commandes** se lancent depuis le dossier du jeu (`C:\Users\valen\Downloads\brutus`), sauf indication contraire.

## Équilibrage (`equilibrage/`)

Chaque script lance de vrais combats avec le moteur du jeu.

| Script | Ce qu'il mesure | Exemple |
|---|---|---|
| `rr10.ts` | Les cinq classes entre elles, par niveau (bots de même niveau) | `npx tsx tools/equilibrage/rr10.ts 10,30,60` |
| `matrice10.ts` | Le joueur type de chaque classe contre les bots de chaque classe | `npx tsx tools/equilibrage/matrice10.ts 20` |
| `miroir10.ts` | Le joueur type contre un bot de sa classe et de son niveau | `npx tsx tools/equilibrage/miroir10.ts 10,30` |
| `talents-echelle.ts` | Le joueur type de chaque classe contre le tableau de l'Arène | `npx tsx tools/equilibrage/talents-echelle.ts verifier` |
| `niveaux.ts` | La même mesure, avec des réglages de montée de niveau à essayer | `npx tsx tools/equilibrage/niveaux.ts` |
| `arca-balayage.ts` | L'arcaniste du joueur, pour un bonus de PV par niveau donné | `npx tsx tools/equilibrage/arca-balayage.ts hp=2` |
| `champions.ts` | Règle la force des champions (`BOSS_POWER`) ; `verifier` contrôle seulement | `npx tsx tools/equilibrage/champions.ts verifier` |
| `tune.mts` | Règle la courbe de puissance des classes (`CLASS_POWER_CURVE`), puis la valide sur d'autres bots | `npx tsx tools/equilibrage/tune.mts 4 800 240` |

- **`tune.mts`** prend trois nombres : itérations, combats par paire de classes, bots par classe. Il dure de 3 à 5 minutes. Il affiche la nouvelle courbe, qu'il faut ensuite recopier dans `src/game/balance.ts`.
- **Après tout changement de règle**, relance `tune.mts`, puis `champions.ts`. Tout effet qui touche une classe plus qu'une autre décale l'équilibre.
- **Le bilan des mesures** est dans `EQUILIBRAGE.md`, à la racine du jeu.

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

**Une page de test en mode développeur** : `http://localhost:5180/?niveau=70&autostart=1` monte le personnage actif au niveau 70, avec de l'or, des éclats et tout l'équipement de sa classe.

**Contrôle de types** : `tools/` est exclu du `tsconfig.json` du jeu. Ces scripts se lancent avec `npx tsx`, qui ne vérifie pas les types ; `npm run lint` ne vérifie que le jeu.

**Modifier une sauvegarde dans une capture** : le jeu enregistre en quittant la page, et relit le personnage actif dans `roster[].brute`. Pour changer une sauvegarde avant de recharger, modifier `roster[].brute` et bloquer l'écriture :
`{"eval":"(()=>{const k='la_brute_arene_save_v4';const s=JSON.parse(localStorage.getItem(k));s.roster.forEach(r=>{r.brute.defeatedBosses=['boss_gorgon']});localStorage.setItem(k,JSON.stringify(s));Storage.prototype.setItem=function(){};location.reload();})()","wait":2500}`
