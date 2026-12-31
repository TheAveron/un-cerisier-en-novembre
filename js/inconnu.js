// Code : licence MIT (LICENSE). Textes de l’histoire : CC BY-NC-ND 4.0 (LICENSE-HISTOIRE).
// Phénomènes inconnus : aucune page du carnet ne les décrit. Le joueur trouve lui-même ce qu'ils ont en commun.
// Une seule famille pour l'instant : des étoiles absentes une nuit sur trois.
const NB_INCONNUS = 4, ASSEZ = 3;
const reels = z => z.p.filter(o => !o.bonus && !NATURES[o.n].parasite);
const contient = (S, i, ...l) => reels(S.z[i]).some(o => l.includes(o.n));
// Chaque trait se vérifie sur la carte et dans les dossiers. l : [{ i, o }]
const TRAITS = {
  double: { dit: 'Il y a toujours une étoile double dans le même secteur.', page: 'Disparaît une nuit sur trois. Toujours dans un secteur où deux étoiles se tournent autour.', vrai: (S, l) => l.every(q => contient(S, q.i, 'dbl')) },
  souffle: { dit: 'Il y a toujours un reste d’explosion dans le secteur ou juste à côté.', page: 'Disparaît une nuit sur trois. Toujours près d’un reste d’explosion.', vrai: (S, l) => l.every(q => [q.i, ...voisins(q.i, true)].some(j => contient(S, j, 'coq'))) },
  passage: { dit: 'Un astéroïde ou un monde glacé traverse toujours le même secteur.', page: 'Disparaît une nuit sur trois. Toujours dans un secteur où quelque chose passe.', vrai: (S, l) => l.every(q => contient(S, q.i, 'ast', 'loin')) },
  nuit: { dit: 'Elles disparaissent toutes la même nuit.', page: 'Disparaît une nuit sur trois, la même pour toutes.', vrai: (S, l) => l.every(q => q.o.nuit == l[0].o.nuit) },
  region: { dit: 'Elles sont toutes dans la même région.', page: 'Disparaît une nuit sur trois. Toutes vivent dans la même région.', vrai: (S, l) => l.every(q => S.z[q.i].reg == S.z[l[0].i].reg) },
};
const trios = l => l.flatMap((a, i) => l.slice(i + 1).flatMap((b, j) => l.slice(i + j + 2).map(c => [a, b, c])));

// Choisit une règle et quatre secteurs où elle est vraie, et où aucune autre ne l'est pour trois exemplaires quelconques.
function semerInconnus(S) {
  const r = Alea(S.graine ^ 0x1c0), libres = S.z.map((z, i) => i).filter(i => !S.z[i].outils);
  for (let essai = 0; essai < 4000; essai++) {
    const regle = r.choix(Object.keys(TRAITS)), n0 = r.ent(0, 2), n1 = (n0 + r.ent(1, 2)) % 3;
    let bons = libres;
    if (regle == 'region') { const g = r.choix(['A', 'L', 'H', 'P', 'J']); bons = libres.filter(i => S.z[i].reg == g) }
    else if (regle != 'nuit') bons = libres.filter(i => TRAITS[regle].vrai(S, [{ i, o: {} }]));
    if (bons.length < NB_INCONNUS) continue;
    const l = melanger(r, bons).slice(0, NB_INCONNUS).map((i, k) => ({ i, o: { ...creer(r, 'inc'), nuit: regle == 'nuit' || k < 2 ? n0 : n1, bonus: true } }));
    if (trios(l).some(t => Object.keys(TRAITS).some(k => k != regle && TRAITS[k].vrai(S, t)))) continue;
    // le premier doit être à portée dès le Jardin
    if (regle != 'region' && !l.some(q => S.z[q.i].reg == 'J')) continue;
    if (!l.every(q => placer(r, q.o, S.z[q.i].p))) continue;
    for (const q of l) S.z[q.i].p.push(q.o);
    oublierEtoiles();
    return S.inconnu = { regle, resolu: false, raconte: false };
  }
  return S.inconnu = null; // ciel sans inconnu : très rare, et sans conséquence
}
const inconnusTrouves = S => S.z.flatMap((z, i) => z.p.filter(o => o.n == 'inc' && confirme(o)).map(o => ({ i, o })));
function ecrireRegle(S, trait) {
  const I = S.inconnu;
  if (!I || I.resolu) return { msg: 'Cette règle est déjà écrite.' };
  if (inconnusTrouves(S).length < ASSEZ) return { msg: `Il faut au moins ${ASSEZ} exemplaires pour comparer.` };
  if (S.essais <= 0) return { msg: 'Plus d’hypothèse pour cette expédition.' };
  if (trait != I.regle) { S.essais--; gagnerRep(S, -1); return { faux: true, msg: `Un de tes exemplaires ne suit pas cette règle : réputation −1. Hypothèses restantes : ${S.essais}.` } }
  I.resolu = true; S.d += 12; gagnerRep(S, 4);
  noter(S, 'Tu as ajouté au carnet une page que personne n’avait écrite.');
  return { ok: true, msg: 'La règle tient pour tous les exemplaires : +12 données, +4 réputation. Elle est maintenant dans le Carnet.' };
}

// --- demandes de la voix ---------------------------------------------------
// t : la demande · note : le rappel sur l'atlas · ok : ce qui y répond · dit : quand elle est satisfaite
const DEMANDES = {
  vite: { t: 'Trouve-moi une étoile pressée. Une qui recommence en moins de dix-huit heures.', note: 'une étoile variable de période inférieure à 18 h', ok: o => o.n == 'var' && o.per < 18, dit: 'Moins de dix-huit heures. Elle doit dormir debout.' },
  lente: { t: 'Trouve-moi quelque chose de vraiment lent. Plus lent que nous.', note: 'une comète ou un monde glacé qui avance de moins de 2,2 px par nuit', ok: o => (o.n == 'com' || o.n == 'loin') && o.v < 2.2, dit: 'Je l’aime bien. On ne la bouscule pas.' },
  nord: { t: 'Trouve-moi quelque chose qui part vers le haut. J’en ai assez de ce qui tombe.', note: 'un objet mobile dont le cap est à moins de 45° du haut de l’image', ok: o => estMobile(o) && ecartCap(o.cap, 0) < 45, dit: 'Vers le haut. Bien. Il y en a au moins un.' },
  valse: { t: 'Trouve-moi deux étoiles qui se tournent autour très vite. J’ai envie qu’on danse.', note: 'une étoile double qui tourne de plus de 40° par nuit', ok: o => o.n == 'dbl' && Math.abs(o.tour) > 40, dit: 'Plus de quarante degrés par nuit. J’ai la tête qui tourne.' },
  petite: { t: 'Trouve-moi une toute petite bulle. Quelque chose qui tiendrait dans la main.', note: 'une bulle de gaz de rayon 9 px au plus', ok: o => o.n == 'bul' && o.r <= 9, dit: 'Je la garde dans la main gauche. L’autre tient le téléphone.' },
  loin: { t: 'Trouve-moi quelque chose à plus de deux cents années-lumière. Je veux savoir que ça existe.', note: 'un nuage de gaz mesuré à plus de 200 années-lumière', ok: o => !!o.par && !o.cache && o.f?.dist > 200, dit: 'Plus de deux cents. Et tu l’as vu quand même.' },
};
const satisfait = (S, id) => S.z.some(z => z.p.some(o => confirme(o) && !NATURES[o.n].parasite && DEMANDES[id].ok(o)));
// Une demande que le ciel peut satisfaire et que le joueur n'a pas déjà remplie sans le savoir.
function choisirDemande(S, r) {
  const R = S.recit, possible = id => S.z.some(z => z.p.some(o => !confirme(o) && (id == 'loin' ? o.par && !o.cache && 1000 / Math.abs(o.par) > 210 : DEMANDES[id].ok(o))));
  const l = Object.keys(DEMANDES).filter(id => !(R.demandes ||= []).includes(id) && !satisfait(S, id) && possible(id));
  return l.length ? r.choix(l) : null;
}
// À appeler après une confirmation ou une mesure : rend un message la première fois que la demande est remplie.
function verifierDemande(S) {
  const d = S.recit?.demande; if (!d || d.fait || !satisfait(S, d.id)) return '';
  d.fait = true; S.d += 6; return ' C’est ce que la voix t’avait demandé : +6 données. Tu pourras lui raconter.';
}
function* demander(S, r) {
  const R = S.recit; if (R.demande) return;
  const id = choisirDemande(S, r); if (!id) return;
  yield voix(DEMANDES[id].t);
  yield repondre(yield choix('Je vais chercher.', 'Et si je ne trouve pas ?', 'Pourquoi ça ?'), 'Prends ton temps.', 'Tu auras cherché. C’est déjà une histoire.', 'Pour rien. C’est mieux quand c’est pour rien.');
  R.demande = { id, fait: false }; R.demandes.push(id);
}
function* nouvellesDemande(S) {
  const R = S.recit, d = R.demande; if (!d) return;
  verifierDemande(S);
  if (d.fait) {
    yield voix('Et ce que je t’avais demandé ?');
    yield choix('Je l’ai trouvé.'); yield voix(DEMANDES[d.id].dit); R.demande = null;
  } else if (!d.rappel) {
    d.rappel = true; yield voix('Et ce que je t’avais demandé ?');
    yield repondre(yield choix('Je cherche encore.', 'J’avais oublié.'), 'Ça ne presse pas.', 'Moi aussi, presque.');
  }
}
// L'appel qui suit une règle écrite.
function* appelInconnu(S) {
  const t = S.inconnu.regle;
  yield voix('Tu as quelque chose à me dire. Je l’entends à ta façon de décrocher.');
  yield choix('J’ai trouvé des étoiles que personne ne connaît.', 'J’ai compris quelque chose.');
  yield voix('Dis-moi.');
  yield choix(`Elles disparaissent une nuit sur trois. ${TRAITS[t].dit}`);
  yield BLANC;
  yield voix({
    double: 'Ce n’est pas facile, de briller à côté de deux qui se tiennent.', souffle: 'Il y a eu beaucoup de bruit, là-bas. Elles ont le droit de se reposer.',
    passage: 'Quelqu’un passe, et elles éteignent. Je fais pareil quand on sonne.', nuit: 'La même nuit. Elles se sont mises d’accord, alors. C’est rassurant.', region: 'Il doit y avoir quelque chose, dans ce coin-là. Les gens aussi ont des endroits comme ça.',
  }[t]);
  yield voix('Et tu leur as donné un nom ?');
  yield repondre(yield choix('Non.', 'Je voulais te demander.'), 'Tant mieux. Elles se débrouillaient très bien sans.', 'Laisse-les sans nom. Ça leur va bien.');
  S.inconnu.raconte = true;
}
