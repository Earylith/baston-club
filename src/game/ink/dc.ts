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
  /** éclair blanc du coup reçu : on n'ajoute pas de détails colorés */
  flash: boolean;
  look: Look;
  /** matières d'un casque remplacées par les couleurs de son rang (clé de palette → matière) */
  remap?: Partial<Record<string, MatRaw>>;
}
