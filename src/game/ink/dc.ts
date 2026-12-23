// Contexte de dessin partagé par les modules du personnage.
import { Mat, MatRaw } from './core';
import type { Face } from './rig';

export interface Look {
  skin: MatRaw;
  hair: MatRaw;
  /** cheveux rasés (crête) : entre peau et cheveux */
  shaved: MatRaw;
  prim: MatRaw;
  sec: MatRaw;
  eyeHex: string;
  /** résume l'apparence en un mot, pour retrouver ses calques */
  cle: string;
  build: 'agile' | 'balanced' | 'heavy';
}

export interface DC {
  ctx: CanvasRenderingContext2D;
  /** matière vue de près */
  m: (r: MatRaw) => Mat;
  /** matière du côté éloigné (un peu plus sombre) */
  mf: (r: MatRaw) => Mat;
  /** horloge en secondes (éclats, flammes) */
  t: number;
  face: Face;
  blink: boolean;
  /** balancement du cimier, du panache, de la natte */
  crest: number;
  /** éclats figés (planches de validation) */
  fixedSpark?: boolean;
  look: Look;
  /** présent quand le dessin se répète d'image en image : les pièces rigides sont gardées en calques, un par variante */
  variante?: string;
  /** dessine les yeux dans la vue en cours (à travers la visière d'un casque fermé) */
  yeux?: () => void;
}
