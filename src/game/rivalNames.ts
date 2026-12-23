/**
 * Noms des bots. Douze signes au plus, comme les pseudos des joueurs : ils tiennent partout.
 * Pour en ajouter, il suffit de compléter une liste (les noms trop longs sont écartés tout seuls).
 */
const list = (names: string): string[] => names.split(', ');
const MAX = 12;

const MEN = list(
  'Achille, Adhémar, Ajax, Alaric, Aldebert, Amaury, Ambiorix, Anselme, Arjun, Arthus, Attila, Aubin, Balder, Balthazar, Barnabé, Baudouin, Bertrand, Bohort, Boris, Brennus, Bruno, Brutus, Cassius, Castor, Clotaire, Clovis, Colomban, Corentin, Crassus, Cyprien, Cyrus, Dagobert, Damoclès, Dante, Darius, Diego, Dimitri, Drakon, Edmond, Enguerrand, Enzo, Erwan, Évariste, Fausto, Fernand, Flavius, Foulques, Gaétan, Galaad, Garin, Gaspard, Gaston, Gauvain, Géraud, Godefroy, Goliath, Gontran, Gunnar, Gustave, Hadrien, Hamza, Hannibal, Harald, Hector, Hercule, Hugues, Igor, Isidore, Ivar, Jason, Kaelen, Karim, Kenji, Kofi, Krag, Kwame, Lancelot, Lazare, Léandre, Léonidas, Lothaire, Lucius, Magnus, Malik, Marcel, Marcellus, Marius, Ménélas, Milo, Mordred, Moussa, Néron, Nestor, Octave, Odilon, Olaf, Oleg, Orion, Orphée, Osman, Oswald, Otto, Pépin, Perceval, Périclès, Persée, Philémon, Pollux, Priam, Raoul, Régulus, Rodrigue, Roland, Rufus, Samir, Sekou, Selim, Séraphin, Sigurd, Siméon, Solon, Spartacus, Sven, Takeshi, Tancrède, Tarik, Thésée, Thibault, Titus, Torvald, Trajan, Tristan, Ulysse, Urbain, Valère, Vidar, Vittorio, Vlad, Wenceslas, Xerxès, Yaroslav, Yvain, Zénon, Zoltan',
);

const WOMEN = list(
  'Aïcha, Aliénor, Amara, Astrid, Atalante, Aude, Aurore, Bérénice, Berthe, Bianca, Blanche, Boadicée, Brunehaut, Brynja, Calypso, Carmen, Cassandre, Circé, Clélia, Clotilde, Cunégonde, Cybèle, Daphné, Diane, Électre, Éléonore, Énide, Épona, Esther, Eurydice, Fatou, Flavia, Freya, Gertrude, Ginette, Greta, Gudrun, Guenièvre, Hécate, Helga, Héloïse, Hermine, Hilda, Hildegarde, Huguette, Ingrid, Iphigénie, Isabeau, Isaure, Iseut, Jocaste, Josiane, Judith, Junon, Katia, Kira, Lavinia, Leïla, Léocadie, Livia, Lucrèce, Mahaut, Malika, Masako, Mathilde, Médée, Mélusine, Milena, Minerve, Morgane, Morrigan, Nadia, Némésis, Nolwenn, Nour, Octavia, Odile, Olga, Olympe, Ondine, Oriane, Palmyre, Pandora, Pénélope, Philomène, Priya, Radegonde, Ragnhild, Rosalba, Roxane, Salomé, Samira, Sélène, Sémiramis, Sibylle, Sigrid, Solène, Solveig, Soraya, Théodora, Thècle, Tomoe, Ursule, Valéria, Violaine, Viviane, Walburge, Yasmine, Ysolde, Zénobie, Zoé',
);

const NICKNAMES = list(
  'Acier, Airain, Avalanche, Balafre, Barbe-Noire, Barbe-Rousse, Basalte, Basilic, Bastion, Bélier, Blaireau, Blizzard, Boulet, Bourrasque, Boute-Feu, Braise, Bras-de-Fer, Brasier, Brise-Os, Brume, Busard, Cactus, Casse-Cou, Casse-Tête, Catapulte, Cendre, Centaure, Cerbère, Chacal, Chardon, Chimère, Cimeterre, Cobalt, Cobra, Comète, Corbeau, Corsaire, Cyclone, Cyclope, Dent-de-Loup, Dogue, Donjon, Éclair, Éclipse, Enclume, Épervier, Espadon, Estoc, Falaise, Faucon Noir, Fend-l’Air, Fine-Lame, Flamberge, Fléau, Foudre, Fournaise, Fracas, Frelon, Gerfaut, Golem, Granit, Griffon, Grizzli, Gros-Bras, Hachette, Harpon, Hydre, Ignis, Jaguar, Javelot, Kraken, Lynx, Mâchefer, Machette, Main-Froide, Malabar, Mamba, Manticore, Marteau-Fer, Massue, Météore, Minotaure, Mistral, Molosse, Murène, Nez-Cassé, Nuit-Noire, Obsidienne, Œil-de-Lynx, Onyx, Orage, Ouragan, Panthère, Phalange, Pied-Léger, Piranha, Poing-Levé, Poivre, Quartz, Quatre-Dents, Ragnarok, Rapace, Rapière, Rempart, Requin, Risque-Tout, Rocaille, Roncier, Rouille, Salpêtre, Sanglier, Sans-Merci, Sans-Peur, Sans-Pitié, Scorpion, Séisme, Sept-Lames, Silex, Simoun, Sirocco, Soufre, Squale, Tempête, Tête-Brûlée, Tête-de-Bois, Titane, Tonnerre, Tord-Boyaux, Tornade, Tranche-Nuit, Trois-Doigts, Typhon, Va-Nu-Pieds, Vautour, Vif-Argent, Vipera, Volcan, Vulcain, Zéphyr',
);

/** Prénoms courts, à compléter d'un surnom : « Momo le Mur », « Olga l’Aigle ». */
const SHORT_MEN = list('Boris, Bruno, Colin, Dédé, Diego, Émile, Enzo, Firmin, Fritz, Gaston, Guy, Hamza, Hugo, Igor, Ivan, Jehan, Jojo, Karim, Kenji, Kofi, Léon, Lino, Loïc, Malik, Marcel, Marco, Milo, Momo, Nono, Olaf, Otto, Pablo, Paco, Raoul, Régis, René, Robin, Roger, Samir, Sven, Tarik, Tino, Ulf, Victor, Yann, Zak');
const SHORT_WOMEN = list('Agnès, Alix, Anna, Aude, Awa, Berthe, Carla, Clara, Cora, Dina, Emma, Fanny, Fatou, Gerda, Greta, Helga, Hilda, Irma, Kira, Lola, Lulu, Maud, Mina, Nadia, Nina, Nour, Odile, Olga, Paula, Rita, Rosa, Salma, Sonia, Suzon, Tania, Vera, Yuki, Zoé');
const TITLES = list('l’Acier, l’Aigle, l’Éclair, l’Enclume, l’Épine, l’Orage, l’Ours, la Baffe, la Faux, la Gifle, la Griffe, la Guêpe, la Hache, la Lame, la Mante, la Masse, la Mule, la Pince, la Pique, la Scie, la Tour, le Choc, le Clou, le Mur, le Pic, le Roc');
const MEN_TITLES = list('le Bœuf, le Buffle, le Fou, le Lion, le Loup, le Rude, le Teigneux');
const WOMEN_TITLES = list('la Folle, la Lionne, la Louve, la Rude, la Teigne');

const fits = (name: string) => Array.from(name).length <= MAX;

/** Un nom seul : prénom ou surnom. */
export const RIVAL_NAMES: readonly string[] = [...new Set([...MEN, ...WOMEN, ...NICKNAMES])].filter(fits);
/** Un prénom et son surnom. */
export const RIVAL_FULL_NAMES: readonly string[] = [
  ...SHORT_MEN.flatMap((first) => [...TITLES, ...MEN_TITLES].map((title) => `${first} ${title}`)),
  ...SHORT_WOMEN.flatMap((first) => [...TITLES, ...WOMEN_TITLES].map((title) => `${first} ${title}`)),
].filter(fits);

const women = new Set([...WOMEN, ...SHORT_WOMEN]);
/** Ce nom est celui d'une femme : son portrait n'a pas de barbe. */
export const isWomanName = (name: string): boolean => women.has(name.split(' ')[0]);

/** Un nom au hasard, hors de ceux déjà pris (en minuscules) : trois fois sur cinq un nom seul, sinon un prénom et son surnom. */
export function drawRivalName(rng: () => number, taken: ReadonlySet<string>): string {
  let name = '';
  for (let i = 0; i < 40; i++) {
    const names = rng() < 0.6 ? RIVAL_NAMES : RIVAL_FULL_NAMES;
    name = names[Math.floor(rng() * names.length)];
    if (!taken.has(name.toLowerCase())) break;
  }
  return name;
}
