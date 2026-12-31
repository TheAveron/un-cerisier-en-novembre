// Aide pas à pas des secteurs écrits. Une fonction de l'état : elle retrouve toujours la bonne étape.
// Rend { phase, texte, boutons:[libellés à mettre en valeur], points:[[x,y]] à montrer sur le cliché }.
// c : { S, z, o (réglages de la vue), suivi (rang du détail suivi) }
const GUIDES = {
  17: guideComparer, 18: guideContraste, 16: guideMasque, [MISSION_FILTRES]: guideFiltres, [MISSION_COURBE]: guideCourbe,
};
function guide(c) {
  const f = GUIDES[c.S.cur];
  if (!f || c.z.p.every(confirme)) return null;
  c.eq = equipement(c.S);
  c.ou = (p, n = c.o.nuit) => positionEcran(c.z, p, n, c.eq);
  c.obj = n => c.z.p.find(p => p.n == n);
  return f(c);
}
const etape = (phase, texte, boutons = [], points = []) => ({ phase, texte, boutons, points });
const mesures = (p, k) => p.f ? p.f.m.filter(m => m.k == k) : [];

// Étapes communes : choisir un geste, suivre le bon détail, conclure.
function geste(c, nom, libelle, phase, pourquoi) { return c.o.geste == nom ? null : etape(phase, pourquoi, [libelle]) }
function suivre(c, p) {
  const k = c.z.p.indexOf(p); if (c.suivi == k) return null;
  const rang = c.z.p.filter((q, i) => q.f && i <= k).length;
  return etape('Mesurer', `Sélectionne le détail ${rang}, sous le cliché, pour y inscrire tes mesures.`, [`détail ${rang}`]);
}
function conclure(c, p, raison) {
  return suivre(c, p) || etape('Conclure', `${raison} Dans la liste « C’est… », choisis « ${NATURES[p.n].nom} », puis Confirmer.`, ['Confirmer', 'liste']);
}

function guideComparer(c) {
  const { o, z } = c, a = c.obj('ast'), x = c.obj('cos');
  if (!confirme(a)) {
    if (!a.f) {
      for (const n of [1, 2]) {
        const al = alignement(z, n, c.eq), d0 = decalage(z, n, c.eq), dx = d0.x - al.x, dy = d0.y - al.y;
        if (!dx && !dy) continue;
        if (o.nuit != n) return etape('Aligner', n == 1 ? 'Le même coin de ciel a été photographié trois nuits de suite. Affiche la nuit 2 : tout a glissé.' : 'Les nuits 1 et 2 se superposent. Même chose pour la nuit 3 : affiche-la.', [`Nuit ${n + 1}`]);
        const d = [dx && `${Math.abs(dx)} fois ${dx > 0 ? '←' : '→'}`, dy && `${Math.abs(dy)} fois ${dy > 0 ? '↑' : '↓'}`].filter(Boolean).join(' et ');
        return etape('Aligner', `Avec les flèches, replace les étoiles de la nuit ${n + 1} sur celles de la nuit 1. Les points dorés montrent où elles doivent arriver. Il reste : ${d}.`, [...(dx ? [dx > 0 ? 'Glisser à gauche' : 'Glisser à droite'] : []), ...(dy ? [dy > 0 ? 'Glisser en haut' : 'Glisser en bas'] : [])], etoiles(z).filter(e => e.l > .65).map(e => [e.x, e.y]));
      }
      if (!o.alterne) return etape('Repérer', 'Les clichés sont alignés. Appuie sur Alterner : les étoiles restent en place, mais un point avance.', ['Alterner']);
      return geste(c, 'signaler', 'Signaler', 'Repérer', 'Choisis Signaler pour désigner ce que tu as vu.')
        || etape('Repérer', 'Touche le point qui avance d’une nuit à l’autre. Tu peux arrêter Alterner pour viser.', [], [c.ou(a)]);
    }
    if (!mesures(a, 'cmp').length) {
      const s = suivre(c, a); if (s) return s;
      if (o.geste != 'regle') return etape('Mesurer', 'Détail repéré ! Il faut maintenant savoir à quelle vitesse il avance. Prends la règle.', ['Règle']);
      if (!o.a) return o.nuit != 0 ? etape('Mesurer', 'Reviens à la nuit 1 : la mesure part de là.', ['Nuit 1']) : etape('Mesurer', 'Touche le centre du point repéré : c’est le départ.', [], [c.ou(a, 0)]);
      if (o.nuit == o.a.nuit) return etape('Mesurer', 'Départ posé. Passe à la nuit 3 : le point a avancé.', ['Nuit 3']);
      return etape('Mesurer', 'Touche le point à sa nouvelle place.', [], [c.ou(a)]);
    }
    return conclure(c, a, 'Il avance de plus de 3,5 px par nuit, en ligne droite : c’est la définition d’un astéroïde dans le Carnet.');
  }
  if (!x.f) {
    if (o.nuit != x.nuit) return etape('Facultatif', `Bravo ! Il reste une fausse piste, si tu veux t’exercer. Affiche la nuit ${x.nuit + 1} : un point n’est là que cette nuit.`, [`Nuit ${x.nuit + 1}`]);
    return geste(c, 'signaler', 'Signaler', 'Facultatif', 'Choisis Signaler.') || etape('Facultatif', 'Touche ce point, absent des autres nuits.', [], [c.ou(x)]);
  }
  if (x.f.vu.length < 3) return suivre(c, x) || etape('Facultatif', 'Regarde les trois nuits pour vérifier qu’il n’apparaît qu’une fois.', [0, 1, 2].filter(n => !x.f.vu.includes(n)).map(n => `Nuit ${n + 1}`));
  return conclure(c, x, 'Un point présent une seule nuit n’est pas dans le ciel : une particule a frappé le capteur.');
}

function guideContraste(c) {
  const { o } = c, g = c.obj('gal'), f = c.obj('fil');
  for (const [p, forme, raison] of [
    [g, 'la petite tache ovale, plus vive au centre', 'Un ovale plus vif au centre : c’est une galaxie.'],
    [f, 'le long ruban pâle', 'Un long ruban pâle : c’est un filament.'],
  ]) {
    if (confirme(p)) continue;
    if (!p.f) {
      if (!o.lisse) return etape('Révéler', 'Certains objets sont si pâles qu’ils se perdent dans le grain. Lisse d’abord l’image.', ['Lisser']);
      if (o.lo < 14 || o.lo > 30) return etape('Révéler', `${o.lo < 14 ? 'Monte' : 'Redescends'} le curseur Noir, vers le quart de sa course : le fond du ciel doit s’éteindre.`, ['Noir']);
      if (o.hi < 18 || o.hi > 45) return etape('Révéler', `${o.hi > 45 ? 'Descends' : 'Remonte'} le curseur Blanc, vers le tiers de sa course : ce qui est pâle doit s’éclaircir.`, ['Blanc']);
      return geste(c, 'signaler', 'Signaler', 'Repérer', 'Des formes pâles sont apparues. Choisis Signaler.') || etape('Repérer', `Touche ${forme}.`, [], [c.ou(p)]);
    }
    if (!mesures(p, 'con').length) {
      const [x, y] = c.ou(p), v = vecteur(p.cap).map(q => q * (p.n == 'gal' ? p.r * .8 : p.r));
      return suivre(c, p) || (o.geste != 'regle' ? etape('Mesurer', 'Détail repéré. Mesure sa taille avec la règle.', ['Règle'])
        : etape('Mesurer', o.a ? 'Touche maintenant l’autre bout.' : 'Touche un bout de la forme, puis l’autre. Tu peux aussi glisser le doigt.', [], [[x - v[0], y - v[1]], [x + v[0], y + v[1]]]));
    }
    return conclure(c, p, raison);
  }
  return null;
}

function guideMasque(c) {
  const { o } = c, d = c.obj('dbl'), r = c.obj('ref');
  const masquer = (p, phase, intro) => {
    if (!couvre(c.z, p, o.nuit, c.eq, { x: o.mx, y: o.my, t: 9 })) return geste(c, 'masque', 'Poser le masque', phase, 'Choisis Poser le masque.') || etape(phase, intro, [], [c.ou(p)]);
    if (o.taille < 3 || o.taille >= p.d) return etape(phase, o.taille < 3 ? 'Agrandis le masque : il ne couvre pas assez l’étoile.' : 'Réduis le masque : il cache aussi ce qui est autour.', ['Taille du masque']);
    return null;
  };
  const mesurer = (p, phase, consigne) => {
    const q = c.o.a ? compagnonEcran(c.z, p, o.nuit, c.eq, o.orient) : c.ou(p);
    return geste(c, 'regle', 'Règle', phase, 'Prends la règle, pour mesurer l’angle entre l’étoile et son voisin.')
      || etape(phase, consigne + (o.a ? ' Touche maintenant le petit point voisin.' : ' Touche d’abord le centre du masque.'), [], [q]);
  };
  if (!confirme(d)) {
    const m = masquer(d, 'Repérer', 'Deux étoiles éblouissent tout ce qui les entoure. Touche le centre de l’étoile indiquée pour la cacher.'); if (m) return m;
    if (!d.f) return geste(c, 'signaler', 'Signaler', 'Repérer', 'L’étoile est cachée, et un petit point est apparu tout près du masque. Choisis Signaler.')
      || etape('Repérer', 'Touche ce petit point, juste à côté du masque. Ce n’est pas l’étoile qu’il faut signaler, mais son voisin.', [], [compagnonEcran(c.z, d, o.nuit, c.eq, o.orient)]);
    const s = suivre(c, d); if (s) return s;
    const nuits = new Set(mesures(d, 'mas').map(q => q.c.split('/')[0]));
    if (nuits.size < 2) {
      if (nuits.has(String(o.nuit))) return etape('Mesurer', `Première mesure notée, avec son cap (0° en haut, 90° à droite). Passe à la nuit ${o.nuit == 1 ? 1 : 2} pour voir si le voisin a bougé.`, [`Nuit ${o.nuit == 1 ? 1 : 2}`]);
      return mesurer(d, 'Mesurer', nuits.size ? 'Le voisin a changé de place. Mesure de nouveau.' : 'On mesure de l’étoile vers son voisin.');
    }
    return conclure(c, d, 'Compare les deux caps notés : l’angle a changé d’une nuit à l’autre, à la même distance. Le voisin tourne autour de l’étoile.');
  }
  const m = masquer(r, 'Facultatif', 'Bravo ! La seconde étoile cache une fausse piste, si tu veux t’exercer. Pose le masque sur son centre.'); if (m) return m;
  if (!r.f) return geste(c, 'signaler', 'Signaler', 'Facultatif', 'Choisis Signaler.') || etape('Facultatif', 'Touche le petit point voisin.', [], [compagnonEcran(c.z, r, o.nuit, c.eq, o.orient)]);
  const s = suivre(c, r); if (s) return s;
  const tubes = new Set(mesures(r, 'mas').map(q => q.c.split('/')[1]));
  if (tubes.size < 2) {
    if (tubes.has(String(o.orient))) return etape('Facultatif', 'Première mesure notée. Déplace le curseur Orientation du tube et regarde le voisin.', ['Orientation du tube']);
    return mesurer(r, 'Facultatif', tubes.size ? 'Il a tourné avec le tube ! Mesure de nouveau.' : 'On mesure de l’étoile vers son voisin.');
  }
  return conclure(c, r, 'Un vrai voisin ne tourne pas quand on tourne le tube. Celui-ci vient de l’instrument.');
}

function guideFiltres(c) {
  const { o } = c, b = c.obj('bul'), p = c.obj('pou'), bord = q => { const [x, y] = c.ou(q); return [x + (q.n == 'bul' ? q.r : 0), y] };
  const relever = (q, phase, t) => suivre(c, q) || geste(c, 'pipette', 'Relever', phase, 'Choisis Relever pour analyser les gaz.') || etape(phase, t, [], [bord(q)]);
  if (!confirme(b)) {
    if (!b.f) return o.poids[0] <= 0 || o.poids[1] <= 0 ? etape('Révéler', 'Chaque filtre ne montre qu’un gaz. Monte l’hydrogène et l’oxygène : là où les deux se mêlent, l’image devient claire.', ['Hydrogène', 'Oxygène'].filter((_, i) => o.poids[i] <= 0))
      : geste(c, 'signaler', 'Signaler', 'Repérer', 'Un anneau est apparu. Choisis Signaler.') || etape('Repérer', 'Touche l’anneau.', [], [bord(b)]);
    if (!mesures(b, 'fil').length) return relever(b, 'Mesurer', 'Touche l’anneau pour connaître sa composition.');
    return conclure(c, b, 'Un anneau d’hydrogène et d’oxygène, presque sans soufre.');
  }
  if (!b.f.dist) return suivre(c, b) || geste(c, 'regle', 'Règle', 'Facultatif', 'On peut aussi mesurer à quelle distance il se trouve. Prends la règle.')
    || (!o.a ? etape('Facultatif', 'Touche un bord bien net de l’anneau.', [], [bord(b)])
      : o.nuit == o.a.nuit ? etape('Facultatif', `Affiche maintenant le cliché de la saison opposée, déjà dans les archives. La Terre a changé de place : les objets proches ont glissé devant les étoiles.`, [SAISONS[(o.a.nuit - POSE + 2) % 4].nom])
      : etape('Facultatif', 'Touche le même bord, là où il est arrivé. Plus le décalage est grand, plus l’objet est proche. Ailleurs, il faudra revenir six mois plus tard.', [], [bord(b)]));
  if (!p.f) return o.poids.some(v => v <= 0) ? etape('Facultatif', 'Il reste une fausse piste. Monte les trois filtres.', ['Hydrogène', 'Oxygène', 'Soufre'].filter((_, i) => o.poids[i] <= 0))
    : geste(c, 'signaler', 'Signaler', 'Facultatif', 'Une tache est présente partout. Choisis Signaler.') || etape('Facultatif', 'Touche la tache.', [], [c.ou(p)]);
  if (!mesures(p, 'fil').length) return relever(p, 'Facultatif', 'Touche la tache pour connaître sa composition.');
  return conclure(c, p, 'Les trois parts sont égales : ce n’est pas du gaz, mais de la poussière.');
}

function guideCourbe(c) {
  const { o } = c;
  for (const [n, vu, repere] of [['var', 'Sa lumière monte et descend doucement.', 'deux sommets voisins'], ['pla', 'Sa lumière est stable, avec des creux brefs et réguliers.', 'deux creux voisins']]) {
    const p = c.obj(n); if (confirme(p)) continue;
    const vise = o.vise && o.vise.astre === p;
    if (!p.f) return vise ? etape('Repérer', vu + ' Signale cet astre.', ['Signaler cet astre']) : etape('Repérer', n == 'var' ? 'Le photomètre suit la lumière d’une étoile, heure par heure. Touche l’étoile indiquée.' : 'Touche maintenant cette autre étoile.', [], [c.ou(p)]);
    const s = suivre(c, p); if (s) return s;
    if (!mesures(p, 'int').length) return vise ? etape('Mesurer', `Sous le cliché, touche ${repere} de la courbe pour mesurer le temps qui les sépare.`, ['courbe']) : etape('Mesurer', 'Vise de nouveau l’étoile pour afficher sa courbe.', [], [c.ou(p)]);
    return conclure(c, p, vu + ' Le même intervalle se répète.');
  }
  return null;
}
