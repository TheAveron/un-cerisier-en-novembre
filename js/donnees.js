// Tables du jeu : tout ce qui se règle sans toucher à la logique.
const N = 80;            // côté d'un cliché, en pixels
const VERSION = 7;       // format de sauvegarde
const COL = 7, LIG = 5, NB = COL * LIG;
const NUITS_MAX = 5;
const POSE = 5;           // rang du cliché de saison dans les filtres : POSE + saison (0 à 3)
const PARALLAXES = [3, 4, 5.5, 7, 9]; // décalages possibles entre deux saisons opposées, en pixels
const MAITRISE = 5;      // confirmations avant que l'assistant prenne les mesures d'une nature
const SIGNALEMENTS = 3;  // erreurs tolérées par secteur et par expédition
const ESSAIS_LIENS = 3;  // liens faux tolérés par expédition

const PLAN = 'AAAJPPP' + 'AAJJJPP' + 'AJJJJJP' + 'HHJJJLL' + 'HHHJLLL';
const REGIONS = {
  J: { nom: 'Jardin', rep: 0, texte: 'Ciel calme.' },
  A: { nom: 'Amas serré', rep: 6, texte: 'Étoiles innombrables.' },
  L: { nom: 'Halo lunaire', rep: 14, texte: 'La Lune éclaire un côté du cliché.' },
  H: { nom: 'Horizon', rep: 26, texte: 'L’air tremble, les clichés pivotent.' },
  P: { nom: 'Poussières', rep: 40, texte: 'Un voile traverse tous les filtres.' },
};

// Secteurs écrits à la main.
const PROLOGUE = [17, 18, 16];
const MISSION_FILTRES = 10, MISSION_COURBE = 24;

const OUTILS = { cmp: 'Comparer', con: 'Contraste', mas: 'Masque', fil: 'Filtres', cou: 'Courbe' };

// preuves : mesures exigées pour confirmer.
//   cmp déplacement entre deux nuits · con taille · mas écart au compagnon (conditions différentes)
//   fil relevé de gaz · int intervalle sur la courbe · cbe courbes d'astres différents · nuits nuits regardées
const PREUVES = {
  cmp: ['cmp', 'un déplacement mesuré entre deux nuits'],
  con: ['con', 'une taille mesurée au contraste'],
  mas: ['mas', 'un écart mesuré sous le masque, dans des conditions différentes'],
  fil: ['fil', 'un relevé de gaz'],
  int: ['cou', 'un intervalle mesuré sur la courbe'],
  cbe: ['cou', 'la courbe d’un autre astre du même secteur'],
  nuits: ['cmp', 'trois nuits regardées'],
};
const NATURES = {
  ast: { nom: 'Astéroïde', signe: '➜', famille: 'M', preuves: { cmp: 1 }, regle: 'Avance de plus de 3,5 px par nuit, en ligne droite. Aucun halo.' },
  com: { nom: 'Comète', signe: '☄', famille: 'M', preuves: { cmp: 1, con: 1 }, regle: 'Avance de moins de 3,5 px par nuit. Traîne une queue pâle.' },
  loin: { nom: 'Monde glacé', signe: '➝', famille: 'M', preuves: { cmp: 1 }, regle: 'Avance de moins de 3,5 px par nuit. Aucune queue, même au contraste.' },
  fil: { nom: 'Filament', signe: '≈', famille: 'F', preuves: { con: 1 }, regle: 'Long ruban pâle, présent chaque nuit. Hydrogène presque pur.' },
  gal: { nom: 'Galaxie', signe: '⬭', famille: 'F', preuves: { con: 1 }, regle: 'Ovale pâle, plus vif au centre, présent chaque nuit.' },
  coq: { nom: 'Reste d’explosion', signe: '◌', famille: 'F', preuves: { con: 1, fil: 1 }, regle: 'Coquille pâle plus vive d’un côté. Oxygène et soufre, presque pas d’hydrogène.' },
  bul: { nom: 'Bulle de gaz', signe: '◎', famille: 'B', preuves: { fil: 1 }, regle: 'Anneau autour d’une étoile. Hydrogène et oxygène, presque pas de soufre.' },
  dbl: { nom: 'Étoile double', signe: '✦', famille: 'C', preuves: { mas: 2 }, regle: 'Le compagnon change d’angle d’une nuit à l’autre, à distance égale.' },
  len: { nom: 'Lentille', signe: '⟅⟆', famille: 'C', preuves: { mas: 1, fil: 1 }, regle: 'Deux arcs face à face autour d’une galaxie éblouissante, de même composition.' },
  var: { nom: 'Étoile variable', signe: '∿', famille: 'V', preuves: { int: 1 }, regle: 'Monte et descend doucement, toujours au même rythme.' },
  pla: { nom: 'Planète en transit', signe: '⊙', famille: 'V', preuves: { int: 1 }, regle: 'Creux brefs et identiques, à intervalle fixe.' },
  nov: { nom: 'Supernova', signe: '✺', famille: 'V', preuves: { cbe: 2 }, regle: 'Un seul éclat, puis un long déclin. Les astres voisins ne changent pas.' },
  inc: { nom: 'Inconnu', signe: '∅', famille: 'I', preuves: { nuits: 3 }, regle: 'Rien, dans ce carnet, ne correspond à ce que tu vois.' },
  cos: { nom: 'Rayon cosmique', signe: '·', parasite: true, famille: 'X', preuves: { nuits: 3 }, regle: 'Un point présent une seule nuit.' },
  pix: { nom: 'Pixel mort', signe: '·', parasite: true, famille: 'X', preuves: { cmp: 1 }, regle: 'Suit le cadre et non les étoiles : il saute exactement du décalage des clichés, dans l’autre sens.' },
  sat: { nom: 'Satellite', signe: '·', parasite: true, famille: 'X', preuves: { nuits: 3 }, regle: 'Une traînée droite, une seule nuit.' },
  nua: { nom: 'Nuage', signe: '·', parasite: true, famille: 'X', preuves: { con: 1, nuits: 3 }, regle: 'Tache pâle présente une seule nuit.' },
  fond: { nom: 'Étoile de fond', signe: '·', parasite: true, famille: 'X', preuves: { mas: 2 }, regle: 'Le voisin garde le même angle, quelles que soient la nuit et l’orientation du tube.' },
  ref: { nom: 'Reflet', signe: '·', parasite: true, famille: 'X', preuves: { mas: 2 }, regle: 'Le voisin tourne avec le tube.' },
  pou: { nom: 'Poussière', signe: '·', parasite: true, famille: 'X', preuves: { fil: 1 }, regle: 'Tache égale dans les trois filtres.' },
  pas: { nom: 'Passage nuageux', signe: '·', parasite: true, famille: 'X', preuves: { cbe: 2 }, regle: 'Un creux que les astres voisins subissent au même moment.' },
};

const EMPLACEMENTS = { miroir: 'Miroir', capteur: 'Capteur', monture: 'Monture', accessoire: 'Accessoire' };
const PIECES = {
  grand: { nom: 'Grand miroir', ou: 'miroir', prix: [16, 32], effet: ['Les voiles pâles ressortent mieux.', 'Les voiles les plus pâles ressortent.'] },
  rapide: { nom: 'Miroir rapide', ou: 'miroir', prix: [12, 24], effet: ['Deux signalements de plus par secteur, ouvre aussi les secteurs en diagonale.', 'Quatre signalements de plus.'] },
  fin: { nom: 'Capteur fin', ou: 'capteur', prix: [10, 20], effet: ['Mesures au dixième de pixel et au degré.', 'La règle s’accroche au point le plus vif.'] },
  sensible: { nom: 'Capteur sensible', ou: 'capteur', prix: [12, 24], effet: ['Moitié moins de grain.', 'Presque plus de grain.'] },
  stable: { nom: 'Monture stable', ou: 'monture', prix: [8, 16], effet: ['Clichés alignés d’office, vue « différence ».', 'Corrige aussi la rotation.'] },
  motorisee: { nom: 'Monture motorisée', ou: 'monture', prix: [14, 28], effet: ['Une quatrième nuit.', 'Une cinquième nuit.'] },
  coro: { nom: 'Coronographe', ou: 'accessoire', prix: [12, 24], effet: ['Éteint l’éblouissement sous le masque.', 'L’éteint presque tout à fait.'] },
  roue: { nom: 'Roue à filtres', ou: 'accessoire', prix: [10, 20], effet: ['Ouvre les calques de couleur.', 'Calques deux fois plus nets.'] },
  photo: { nom: 'Photomètre', ou: 'accessoire', prix: [18, 36], effet: ['Trace la lumière d’une étoile.', 'Courbes plus longues et plus nettes.'] },
};

const LIENS = {
  traj: { nom: 'Trajectoire', texte: 'Même route, l’un devant l’autre.' },
  orig: { nom: 'Origine commune', texte: 'Même mélange, même distance, à deux secteurs au plus. Il faut avoir mesuré les deux distances.' },
  cause: { nom: 'Cause', texte: 'Le côté vif d’un souffle regarde le nuage voisin qu’il a heurté.' },
};

// Formes trop grandes pour un seul cliché.
const GEANTS = {
  onde: { nom: 'Onde de choc', texte: 'Un anneau immense.' },
  ruban: { nom: 'Grand filament', texte: 'Un ruban qui traverse la carte.' },
};

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
// haut : région la mieux placée · couche : région sous l'horizon · visites : secteurs par expédition
// temps : fréquence relative de chaque temps
const SAISONS = [
  { nom: 'Hiver', haut: 'A', couche: 'P', visites: 4, texte: 'Nuits longues : quatre secteurs par expédition.', temps: { froid: 45, clair: 35, vent: 20 } },
  { nom: 'Printemps', haut: 'L', couche: 'H', visites: 3, texte: '', temps: { clair: 45, vent: 30, calme: 15, froid: 10 } },
  { nom: 'Été', haut: 'P', couche: 'A', visites: 2, texte: 'Nuits courtes mais air stable : deux secteurs, mesures plus précises.', temps: { clair: 45, calme: 45, vent: 10 } },
  { nom: 'Automne', haut: 'H', couche: 'L', visites: 3, texte: '', temps: { vent: 45, clair: 35, froid: 10, calme: 10 } },
];
const TEMPS = {
  clair: { nom: 'Ciel clair', texte: 'Rien de particulier.' },
  calme: { nom: 'Air calme', texte: 'Étoiles fines, mesures plus précises.' },
  froid: { nom: 'Grand froid', texte: 'Moitié moins de grain, mais du givre autour des étoiles vives. Le coronographe l’efface.' },
  vent: { nom: 'Vent', texte: 'Une nuit de plus, mais des clichés plus décalés. La monture stable les redresse.' },
};
const PREMIERE_METEO = 3; // la météo n'arrive qu'à la troisième expédition
