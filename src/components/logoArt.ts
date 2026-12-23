/**
 * Le logo de Baston Club : le B est un casque de gladiateur vu de profil, tourné vers l'adversaire.
 * Tout est tracé ici, sans police à charger ; `tools/logo.ts` en tire aussi les icônes du dossier public.
 */

export const LOGO_COLORS = {
  ink: '#1B120C',
  cream: '#FAF1E2',
  creamShade: '#DEC79E',
  red: '#D94126',
  redShade: '#A32B16',
  gold: '#F2B93B',
} as const;

export interface LogoShape {
  d: string;
  fill: string;
}

const { ink, cream, creamShade, red, redShade, gold } = LOGO_COLORS;

const HELMET_SHELL = 'M0 100V18C0 7 7 0 18 0H42C57 0 66 7 68 18L77 32L73 40.5L52 49.5L80 57L78 83L61 100Z';
const HELMET_CREST = 'M59 -7C56 -25 37 -33 13 -30C-13 -27 -29 -8 -29 22V74L-19 59L-13 70L-8 55V20C-8 4 4 -7 20 -7Z';

/** Ce qui reçoit le contour d'encre du casque. */
export const HELMET_OUTLINE = [HELMET_SHELL, HELMET_CREST];

/** Le casque : cimier rouge, coque crème, fente de l'œil et grille de la mâchoire. */
export const HELMET: LogoShape[] = [
  { d: HELMET_CREST, fill: red },
  { d: 'M59 -7C57 -13 52 -15.5 45 -15.5H18C1 -15.5 -16.5 0 -16.5 20V63.5L-13 70L-8 55V20C-8 4 4 -7 20 -7Z', fill: redShade },
  { d: 'M38.5 -28.5L43.5 -26L34 -15.5ZM11.5 -30L17.5 -30.2L13 -15.2ZM-13.5 -20.5L-9.5 -23.6L-3.6 -8.6ZM-28.4 10L-27 3.6L-14.6 9.5ZM-29 40V34L-15.5 37Z', fill: ink },
  { d: HELMET_SHELL, fill: cream },
  { d: 'M0 100V87H74L61 100ZM0 87V18C0 7 7 0 18 0H25C15 1 9 8 9 18V87ZM52 49.5L73 40.5L74.8 36.6L62 41L45.5 44.8Z', fill: creamShade },
  { d: 'M23 20L65 32L65.5 39H32C26 39 23 36 23 30ZM25 60H32.5V80H25ZM39 60H46.5V80H39ZM53 60H60.5V80H53Z', fill: ink },
  { d: 'M37 30.5L61 36.2L59.5 39H42Z', fill: gold },
];

/** Le même casque pour les icônes de quelques pixels : l'œil et la grille grossis, rien de plus fin qu'un pixel. */
export const HELMET_TINY: LogoShape[] = [
  { d: HELMET_CREST, fill: red },
  { d: HELMET_SHELL, fill: cream },
  { d: 'M20 15L67 29V42H32C25 42 20 38 20 31ZM23 58H36V83H23ZM47 58H60V83H47Z', fill: ink },
  { d: 'M36 28L62 35.5L60 42H42Z', fill: gold },
];

/** Les lettres de « ASTON » : fûts lourds et contre-formes en fente, comme sur un heaume. */
export const ASTON: { x: number; d: string; shade: string }[] = [
  {
    x: 86,
    d: 'M17 0H45L62 100H39L36.8 84H25.2L23 100H0ZM31 27L26.6 65H35.4Z',
    shade: 'M2.2 87H24.8L23 100H0ZM37.2 87H59.8L62 100H39Z',
  },
  {
    x: 156,
    d: 'M17 0H42A17 17 0 0 1 59 17V36H36V26A4 4 0 0 0 32 22H27A4 4 0 0 0 23 26V31C23 36 26 38 31 40.5L44 47C54 52 59 58 59 68V83A17 17 0 0 1 42 100H17A17 17 0 0 1 0 83V64H23V74A4 4 0 0 0 27 78H32A4 4 0 0 0 36 74V70C36 65 33 63 28 60.5L15 54C5 49 0 43 0 33V17A17 17 0 0 1 17 0Z',
    shade: 'M.5 87H58.5A17 17 0 0 1 42 100H17A17 17 0 0 1 .5 87Z',
  },
  { x: 223, d: 'M0 0H58V22H40.5V100H17.5V22H0Z', shade: 'M17.5 87H40.5V100H17.5Z' },
  {
    x: 289,
    d: 'M17 0H42A17 17 0 0 1 59 17V83A17 17 0 0 1 42 100H17A17 17 0 0 1 0 83V17A17 17 0 0 1 17 0ZM27 22A4 4 0 0 0 23 26V74A4 4 0 0 0 27 78H32A4 4 0 0 0 36 74V26A4 4 0 0 0 32 22Z',
    shade: 'M.5 87H58.5A17 17 0 0 1 42 100H17A17 17 0 0 1 .5 87Z',
  },
  { x: 356, d: 'M0 0H22L38 48V0H60V100H38L22 52V100H0Z', shade: 'M0 87H22V100H0ZM33.7 87H60V100H38Z' },
];

/** La plaque rouge qui porte « CLUB », et ses lettres larges. */
export const PLATE = 'M0 109H416V163H0Z';
export const PLATE_SHADE = 'M0 157H416V163H0Z';
export const CLUB: { x: number; d: string }[] = [
  {
    x: 0,
    d: 'M14 0H78A14 14 0 0 1 92 14V17H64V16A2 2 0 0 0 62 14H30A3 3 0 0 0 27 17V29A3 3 0 0 0 30 32H62A2 2 0 0 0 64 30V29H92V32A14 14 0 0 1 78 46H14A14 14 0 0 1 0 32V14A14 14 0 0 1 14 0Z',
  },
  { x: 102, d: 'M0 0H27V32H84V46H0Z' },
  { x: 196, d: 'M0 0H27V29A3 3 0 0 0 30 32H64A3 3 0 0 0 67 29V0H94V32A14 14 0 0 1 80 46H14A14 14 0 0 1 0 32Z' },
  {
    x: 300,
    d: 'M0 0H80A12 12 0 0 1 92 12C92 18 90 21 85 22.6C92 24 96 28 96 34A12 12 0 0 1 84 46H0ZM27 11.5V17.5H62A3 3 0 0 0 62 11.5ZM27 28.5V34.5H65A3 3 0 0 0 65 28.5Z',
  },
];
/** « CLUB » posé dans sa plaque : 9 de marge de chaque côté, 37 de haut. */
export const CLUB_TRANSFORM = 'translate(9 115.5) scale(1.0051 .804)';

/** Cadres : le logo entier, puis le casque seul. */
export const LOGO_BOX = { x: -37, y: -41, w: 460, h: 217 };
export const MARK_BOX = { x: -36, y: -38, w: 123, h: 145 };
