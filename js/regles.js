// Règles du jeu et état de la partie. Aucune dépendance au navigateur.
function nouvellePartie(graine) {
  const c = genererCiel(graine);
  const S = {
    v: VERSION, graine, z: c.z, enigme: c.enigme, d: 0, rep: 0, reg: { J: true }, exp: 1, etape: 0,
    possede: {}, monte: {}, sortie: { visites: [] }, liens: [], essais: ESSAIS_LIENS, cur: PROLOGUE[0],
    journal: [], tirage: 0, enigmeEssai: 0, fin: null, mois: 2, prefs: {}, recit: nouveauRecit(), stats: { erreurs: 0 }, formes: {},
  };
  S.z[PROLOGUE[0]].open = true;
  semerInconnus(S);
  return S;
}
// Rend une partie utilisable, ou null si la sauvegarde n'est pas lisible.
function chargerPartie(texte) {
  try { const S = JSON.parse(texte); return S && Array.isArray(S.z) && S.z.length == NB && (S.v === VERSION || migrer(S)) ? S : null } catch { return null }
}
// Version 3 : ni parallaxes ni formes géantes, et des clichés décalés dans les secteurs guidés.
function migrer(S) {
  if (S.v === 6) return migrer6(S);
  if (S.v === 5) return migrer5(S);
  if (S.v === 4) return migrer4(S);
  if (S.v !== 3) return false;
  const r = Alea(S.graine + 3), vus = {};
  S.z.forEach((z, i) => {
    if (z.outils && i != PROLOGUE[0]) stabiliser(z);
    for (const o of z.p) if (['bul', 'coq', 'fil'].includes(o.n)) {
      const p = vus[o.n + o.gaz] ??= r.choix(PARALLAXES);
      o.par = o.x + p > N - rayon(o) ? -p : p;
      for (const q of z.p) if (q.cache) q.par = o.n == 'bul' ? o.par : q.par;
    }
  });
  S.formes = {}; S.v = 4;
  return migrer4(S);
}
// Version 4 : ni saisons ni archives. Les secteurs déjà vus reçoivent un cliché d'automne,
// pour que leur distance soit mesurable dès ce printemps.
function migrer4(S) {
  S.mois = 2; S.prefs = {};
  for (const z of S.z) z.arch = z.vu ? [3] : [];
  return migrer5(S);
}
// Version 5 : pas encore de téléphone.
function migrer5(S) { S.recit = nouveauRecit(); return migrer6(S) }
// Version 6 : ni inconnus ni demandes. Les inconnus ne comptent pas dans les secteurs : aucune étoile n'est perdue.
function migrer6(S) { semerInconnus(S); S.recit.demande = null; S.recit.demandes = []; S.v = VERSION; return true }
const des = S => Alea(S.graine + 7919 * ++S.tirage);
const noter = (S, t) => { S.journal.unshift({ exp: S.exp, t }); S.journal.length = Math.min(S.journal.length, 12) };

const enPrologue = S => S.etape < PROLOGUE.length;
// Pièces montées : { stable: 2, roue: 1 }
function pieces(S) { const e = {}; for (const k of Object.values(S.monte)) if (k) e[k] = S.possede[k]; return e }
// Pièces, plus ce que le ciel du mois apporte au secteur courant.
function equipement(S) {
  const e = pieces(S); if (enPrologue(S)) return e;
  const t = meteo(S), s = SAISONS[saison(S.mois)];
  if (t != 'clair') e[t] = 1;
  if (s.haut == S.z[S.cur].reg) e.haut = 1;
  if (t == 'calme' || saison(S.mois) == 2) e.precis = 1;
  return e;
}
const nbNuits = eq => Math.min(NUITS_MAX, 3 + (eq.motorisee || 0) + (eq.vent || 0));

// --- calendrier et météo ---------------------------------------------------
const saison = mois => Math.floor((mois + 1) % 12 / 3);
const nomMois = mois => MOIS[mois % 12];
// Rang de l'expédition en cours, ou de la prochaine quand on est à la coupole.
const numero = S => S.sortie ? S.exp - 1 : S.exp;
// Le temps est subi : il ne dépend que de la graine et du mois.
function meteo(S, dans = 0) {
  if (enPrologue(S) || numero(S) + dans < PREMIERE_METEO) return 'clair';
  const m = S.mois + dans; return Alea(S.graine + m * 7331 + 17).poids(SAISONS[saison(m)].temps);
}
const visites = S => SAISONS[saison(S.mois)].visites;
const couchee = (S, reg) => !enPrologue(S) && SAISONS[saison(S.mois)].couche == reg;
// Premier mois où une région se relève.
function lever(S, reg) { let m = S.mois; while (SAISONS[saison(m)].couche == reg) m++; return m }
function attendre(S) { if (S.sortie || enPrologue(S)) return false; S.mois++; silence(S); return true }
// Saison qui manque pour mesurer une distance dans ce secteur, si une seule moitié est archivée.
const saisonsUtiles = z => z.arch.filter(s => !z.arch.includes((s + 2) % 4)).map(s => (s + 2) % 4);
const distanceMesurable = z => z.arch.some(s => z.arch.includes((s + 2) % 4));
const confirme = o => !!o.f && o.f.st == 'confirme';
const compte = o => !o.bonus && !NATURES[o.n].parasite;
const termine = z => z.p.filter(compte).every(confirme);
const accessible = (S, i) => S.z[i].open && !!S.reg[S.z[i].reg];
function outilsSecteur(S, z) {
  const eq = equipement(S), l = z.outils || Object.keys(OUTILS);
  return l.filter(k => k == 'fil' ? eq.roue : k == 'cou' ? eq.photo : true);
}
// Outils déjà rencontrés : le carnet ne montre que ce qu'ils permettent de prouver.
function outilsConnus(S) {
  if (enPrologue(S)) return ['cmp', 'con', 'mas'].slice(0, S.etape + 1);
  return ['cmp', 'con', 'mas', ...(S.possede.roue ? ['fil'] : []), ...(S.possede.photo ? ['cou'] : [])];
}
const outilsPour = n => Object.keys(NATURES[n].preuves).map(p => PREUVES[p][0]);
const naturesConnues = S => { const c = outilsConnus(S); return Object.keys(NATURES).filter(n => (n != 'inc' || !enPrologue(S)) && outilsPour(n).every(o => c.includes(o))) };

// --- repérer -------------------------------------------------------------
const couvre = (z, o, n, eq, m) => { const [x, y] = positionEcran(z, o, n, eq); return m.t >= 3 && Math.hypot(m.x - x, m.y - y) < 3 };
// vue : { outil, nuit, masque:{x,y,t}, orient, poids:[h,o,s] }
function touche(S, z, o, vue, x, y) {
  const eq = equipement(S), n = vue.nuit, [cx, cy] = positionEcran(z, o, n, eq), u = x - cx, w = y - cy, d = Math.hypot(u, w);
  const [a, b] = vecteur(o.cap), long = u * a + w * b, trav = u * b - w * a;
  if (vue.outil == 'fil') {
    if (!o.gaz || !o.gaz.some((g, c) => g > .15 && vue.poids[c] > 0)) return false;
    if (o.n == 'len') return Math.abs(d - o.d) < 3 && Math.abs(long) > d * .6;
    return o.n == 'fil' ? Math.abs(long) < o.r + 1 && Math.abs(trav) < 5 : d < (o.r || 0) + 3;
  }
  if (vue.outil == 'cou') return estV(o) && d < 4;
  if (o.n == 'pix') return d < 3.5;
  if (o.n == 'cos') return n == o.nuit && d < 3.5;
  if (o.n == 'sat') return n == o.nuit && Math.abs(trav) < 3;
  if (vue.outil == 'cmp') return (estMobile(o) || ['var', 'nov', 'inc'].includes(o.n)) && d < 4;
  if (vue.outil == 'con') {
    if (o.n == 'nua') return n == o.nuit && d < o.r;
    if (o.n == 'fil') return Math.abs(long) < o.r + 1 && Math.abs(trav) < 5;
    if (o.n == 'gal') return d < o.r;
    if (o.n == 'coq') return Math.abs(d - o.r) < 4;
    return o.n == 'com' && d < 11 && long < 3 && Math.abs(trav) < 4;
  }
  if (vue.outil == 'mas' && estC(o) && couvre(z, o, n, eq, vue.masque) && vue.masque.t < o.d) {
    if (o.n == 'len') return Math.abs(d - o.d) < 3 && Math.abs(long) > d * .6;
    const [p, q] = compagnonEcran(z, o, n, eq, vue.orient);
    return Math.hypot(x - p, y - q) < 3;
  }
  return false;
}
// Étoile éblouissante la plus proche d'un point, pour y accrocher le masque.
function etoileVive(S, z, n, x, y) {
  const eq = equipement(S);
  const l = z.p.map((o, k) => ({ o, k })).filter(q => estC(q.o)).map(q => ({ k: q.k, p: positionEcran(z, q.o, n, eq) })).map(q => ({ ...q, d: Math.hypot(q.p[0] - x, q.p[1] - y) })).sort((a, b) => a.d - b.d)[0];
  return l && l.d < 7 ? l : null;
}
// Dit ce qui cloche quand on touche près d'une étoile éblouissante sans rien repérer.
function aideMasque(S, z, vue, x, y) {
  const eq = equipement(S), o = z.p.find(o => { const [a, b] = positionEcran(z, o, vue.nuit, eq); return estC(o) && !o.f && Math.hypot(a - x, b - y) < 13 });
  if (!o) return '';
  if (Math.hypot(vue.masque.x - positionEcran(z, o, vue.nuit, eq)[0], vue.masque.y - positionEcran(z, o, vue.nuit, eq)[1]) >= 3) return 'L’étoile éblouit encore. Pose d’abord le masque sur son centre.';
  if (vue.masque.t < 3) return 'Le masque est trop petit : l’étoile éblouit encore.';
  if (vue.masque.t >= o.d) return 'Le masque est trop grand : il cache aussi ce qui entoure l’étoile.';
  return Math.hypot(vue.masque.x - x, vue.masque.y - y) < vue.masque.t + 1 ? 'C’est l’étoile masquée. Touche plutôt ce qui apparaît à côté.' : 'Rien ici, mais quelque chose entoure bien cette étoile.';
}
function signaler(S, vue, x, y) {
  const z = S.z[S.cur];
  // si plusieurs détails se croisent : d'abord les nouveaux, et les traînées en dernier
  const rang = o => (o.f ? 2 : 0) + (o.n == 'sat' ? 1 : 0);
  const k = z.p.map((o, k) => k).filter(k => touche(S, z, z.p[k], vue, x, y)).sort((a, b) => rang(z.p[a]) - rang(z.p[b]))[0] ?? -1;
  if (k >= 0) {
    const o = z.p[k];
    if (o.f) return { ok: true, k, msg: confirme(o) ? `Déjà inscrit : ${NATURES[o.n].nom}.` : 'Ce détail est déjà dans tes notes.' };
    o.f = { st: 'ouvert', m: [], vu: [], faux: [], bloc: 0 };
    observer(S, o, vue);
    return { ok: true, k, neuf: true, msg: 'Détail repéré. Reste à savoir ce que c’est.' };
  }
  const libre = !enPrologue(S);
  if (libre && z.sig <= 0) return { msg: 'Plus de signalement ici pour cette expédition.' };
  if (vue.outil == 'mas') { const t = aideMasque(S, z, vue, x, y); if (t) return { msg: t } }
  if (vue.outil == 'con' && geants(S.graine).valeur(S.cur, x, y) > .5) return { msg: 'Un voile immense, qui sort du cadre. Un seul cliché ne suffit pas à le voir.' };
  const proche = z.p.some(o => { const [a, b] = positionEcran(z, o, vue.nuit, equipement(S)); return !o.f && o.n != 'sat' && Math.hypot(a - x, b - y) < 7 });
  if (proche) return { msg: 'Rien de concluant ici avec cette vue.' };
  if (libre) z.sig--;
  return { rate: true, msg: 'Rien d’anormal à cet endroit.' + (libre ? ` Signalements restants : ${z.sig}.` : '') };
}

// --- mesurer -------------------------------------------------------------
function observer(S, o, vue) {
  if (!o.f || ['fil', 'cou'].includes(vue.outil)) return;
  if (!o.f.vu.includes(vue.nuit)) o.f.vu.push(vue.nuit);
}
function inscrire(o, k, c, t) {
  if (confirme(o) && k != 'dist') return;
  o.f.m = o.f.m.filter(m => !(m.k == k && m.c == c)); o.f.m.push({ k, c, t });
}
function arrondir(eq, px, cap) {
  return eq.fin || eq.precis ? [Math.round(px * 10) / 10, Math.round(cap) % 360] : [Math.round(px * 2) / 2, Math.round(cap / 5) * 5 % 360];
}
const nombre = v => String(Math.round(v * 10) / 10).replace('.', ',');
// a et b : { x, y, nuit }. Rend un texte, et l'inscrit au dossier si la mesure part bien du détail suivi.
function regler(S, o, vue, a, b) {
  const z = S.z[S.cur], eq = equipement(S);
  const [px, cap] = arrondir(eq, Math.hypot(b.x - a.x, b.y - a.y), capDe(b.x - a.x, b.y - a.y));
  if (vue.outil == 'fil') {
    if (a.nuit == b.nuit) return { txt: `${nombre(px)} px. Pour une distance, compare deux saisons opposées.` };
    if (!o || !o.f || !o.par) return { txt: `Décalage de ${nombre(px)} px. Aucun nuage de gaz suivi.` };
    const [x, y] = positionEcran(z, o, a.nuit, eq);
    if (Math.hypot(a.x - x, a.y - y) > o.r + 4) return { txt: 'Le départ est hors du détail suivi, non inscrit.' };
    if (Math.abs(a.nuit - b.nuit) != 2) return { txt: `Décalage de ${nombre(px)} px, mais ces saisons ne sont pas opposées : le mouvement est incomplet, non inscrit.` };
    if (px < 1) return { txt: 'Aucun décalage mesuré.' };
    const al = Math.round(100 / px) * 10;
    o.f.dist = al; inscrire(o, 'dist', '', `Distance : décalage ${nombre(px)} px, soit ${al} années-lumière`);
    return { txt: `Décalage de ${nombre(px)} px entre les saisons : ${al} années-lumière.` + verifierDemande(S), note: true };
  }
  let t = `${nombre(px)} px, cap ${cap}°`;
  if (a.nuit != b.nuit) t += `, nuit ${a.nuit + 1} à ${b.nuit + 1}, soit ${nombre(px / Math.abs(b.nuit - a.nuit))} px par nuit`;
  if (!o || !o.f) return { txt: t + '. Aucun détail suivi.' };
  const [x, y] = positionEcran(z, o, a.nuit, eq), d = Math.hypot(a.x - x, a.y - y);
  let k = null, c = '';
  if (vue.outil == 'cmp' && a.nuit != b.nuit && (o.n == 'cos' || d < 4)) { k = 'cmp'; c = a.nuit + '-' + b.nuit }
  if (vue.outil == 'con' && a.nuit == b.nuit && (o.r || o.n == 'com' ? d < 17 : d < 5)) k = 'con';
  if (vue.outil == 'mas' && a.nuit == b.nuit && d < (o.n == 'len' ? 12 : 4) && px > 2) { k = 'mas'; c = `${a.nuit}/${vue.orient}`; t += `, nuit ${a.nuit + 1}, tube à ${vue.orient}°` }
  if (!k) return { txt: t + '. Hors du détail suivi, non inscrit.' };
  inscrire(o, k, c, { cmp: 'Déplacement', con: 'Taille', mas: 'Écart' }[k] + ' : ' + t);
  return { txt: t + '.', note: true };
}
const parts = g => { const t = g[0] + g[1] + g[2] || 1; return g.map(v => Math.round(100 * v / t)) };
const texteGaz = p => `H ${p[0]} · O ${p[1]} · S ${p[2]}`;
// Relevé de gaz : moyenne autour du point, fond du ciel retiré.
function relever(S, o, C, x, y, saison = 0) {
  const z = S.z[S.cur], g = C.map(v => {
    let t = 0, f = 0, k = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) t += lire(v, x + i, y + j) / 9;
    for (const q of v) { f += q; k++ }
    return z.reg == 'P' ? t : Math.max(0, t - f / k);
  });
  if (o && o.gaz && touche(S, z, o, { outil: 'fil', nuit: saison, poids: [1, 1, 1] }, x, y)) {
    // le spectre d'un objet reconnu est moyenné sur toute sa surface, à 1 % près
    const p = parts(o.gaz), t = texteGaz(p); inscrire(o, 'fil', '', 'Gaz : ' + t); return { txt: t, note: true };
  }
  return { txt: Math.max(...g) < .12 ? 'Rien que le fond du ciel.' : `${texteGaz(parts(g))}. Hors du détail suivi, non inscrit.` };
}
// L'astre visé par le photomètre : objet, ou étoile ordinaire assez vive.
function viser(S, x, y) {
  const z = S.z[S.cur], eq = equipement(S), pres = (a, b) => Math.hypot(a - x, b - y);
  const k = z.p.findIndex(o => (estV(o) || estMobile(o) || o.n == 'bul' || o.n == 'inc') && pres(...positionEcran(z, o, 0, eq)) < 4);
  if (k >= 0) return { k: estV(z.p[k]) ? k : -1, astre: z.p[k], cle: 'o' + k };
  const l = etoiles(z).map((e, i) => ({ e, i, d: pres(e.x, e.y) })).filter(q => q.d < 4).sort((a, b) => a.d - b.d)[0];
  if (!l) return null;
  return l.e.l < seuilVif(z) ? { faible: true } : { k: -1, astre: l.e, cle: 'e' + l.i };
}
function noterCourbe(o, vise) { if (o && o.f) inscrire(o, 'cbe', vise.cle, vise.cle[0] == 'e' ? 'Courbe d’un astre voisin' : 'Courbe relevée') }
function intervalle(S, o, t1, t2) {
  const h = Math.abs(t2 - t1), t = `${equipement(S).fin ? nombre(h) : Math.round(h)} h`;
  if (o && o.f && estV(o)) inscrire(o, 'int', '', 'Intervalle : ' + t);
  return t;
}

// --- conclure ------------------------------------------------------------
// Une nature confirmée assez souvent : l'assistant complète les mesures. Rien n'est dit avant la conclusion.
const compteNature = (S, n) => S.z.reduce((t, z) => t + z.p.filter(o => o.n == n && confirme(o)).length, 0);
const maitrisee = (S, n) => compteNature(S, n) >= MAITRISE;
function manques(S, o, nature) {
  if (maitrisee(S, nature)) return [];
  return Object.entries(NATURES[nature].preuves).filter(([k, n]) => (k == 'nuits' ? o.f.vu.length : o.f.m.filter(m => m.k == k).length) < n)
    .map(([k, n]) => PREUVES[k][1] + (n > 1 && k == 'mas' ? ` (${n} fois)` : ''));
}
function resumer(o) {
  const n = o.n, loin = o.par && !o.cache ? (o.f?.dist ? `, à ${o.f.dist} a.l.` : ', distance inconnue') : '';
  if (estMobile(o)) return `cap ${o.cap}°, ${nombre(o.v)} px par nuit`;
  if (n == 'bul') return texteGaz(parts(o.gaz)) + loin;
  if (n == 'coq') return `${texteGaz(parts(o.gaz))}, côté vif au cap ${o.cap}°${loin}`;
  if (n == 'fil') return `longueur ${2 * o.r} px${loin}`;
  if (n == 'gal') return `ovale de ${2 * o.r} px`;
  if (n == 'dbl') return `écart ${o.d} px, tourne de ${Math.abs(o.tour)}° par nuit`;
  if (n == 'len') return `arcs dans l’axe ${o.cap % 180}°`;
  if (n == 'inc') return `absente la nuit ${o.nuit + 1}`;
  if (n == 'var' || n == 'pla') return `période ${o.per} h`;
  return '';
}
function ouvrirVoisins(S, i) {
  if (!enPrologue(S)) for (const j of voisins(i, equipement(S).rapide)) S.z[j].open = true;
}
function gagnerRep(S, n) {
  S.rep = Math.max(0, S.rep + n);
  for (const [k, r] of Object.entries(REGIONS)) if (!S.reg[k] && S.rep >= r.rep) { S.reg[k] = true; noter(S, `Ta réputation t’ouvre une région : ${r.nom}. ${r.texte}`) }
}
function proposer(S, o, nature) {
  if (o.f.st != 'ouvert') return { msg: 'Déjà proposé.' };
  if (!o.f.m.length && o.f.vu.length < 2) return { msg: 'Il faut au moins une mesure pour proposer.' };
  o.f.st = 'candidat'; o.f.idee = nature; S.d++;
  ouvrirVoisins(S, S.cur);
  return { ok: true, msg: `${NATURES[nature].nom}, inscrit comme candidat : +1 donnée. Rien ne dit encore si c’est juste.` };
}
function confirmer(S, o, nature) {
  const z = S.z[S.cur];
  if (o.f.bloc >= S.exp && !enPrologue(S)) return { msg: 'Le comité ne rouvrira ce dossier qu’à la prochaine expédition.' };
  const q = manques(S, o, nature);
  if (q.length) return { msg: `Dossier incomplet. Il faudrait : ${q.join(' ; ')}.` };
  if (nature != o.n) {
    S.stats.erreurs++; if (!o.f.faux.includes(nature)) o.f.faux.push(nature);
    if (enPrologue(S)) return { faux: true, msg: `Les mesures disent autre chose. Rappel du carnet, ${NATURES[nature].nom} : ${NATURES[nature].regle}` };
    o.f.bloc = S.exp; gagnerRep(S, -1);
    return { faux: true, msg: 'Conclusion rejetée : réputation −1. Dossier fermé jusqu’à la prochaine expédition.' };
  }
  const fini = termine(z), par = NATURES[o.n].parasite, d = par ? 2 : 3 * o.t, r = par ? 0 : o.t;
  o.f.st = 'confirme'; S.d += d; gagnerRep(S, r);
  if (compteNature(S, o.n) == MAITRISE) noter(S, `Maîtrise : ${NATURES[o.n].nom}. L’assistant prendra désormais ces mesures : repère, puis conclus.`);
  let msg = par ? `Fausse piste écartée (${NATURES[o.n].nom}) : +${d} données.` : `Confirmé (${NATURES[o.n].nom}) : +${d} données, +${r} réputation.`;
  if (enPrologue(S)) reprendrePrologue(S);
  else ouvrirVoisins(S, S.cur);
  if (o.n == 'len') {
    const n = lentilles(S).length;
    noter(S, n == 1 ? 'Une lentille sans masse visible. Ses arcs s’étirent dans un axe, comme si quelque chose les tirait.' : n == 3 ? 'Trois lentilles, trois axes. Ils devraient se croiser quelque part sur la carte.' : `${n} lentilles inscrites.`);
  }
  if (o.n == 'inc') { const n = inconnusTrouves(S).length; noter(S, n == 1 ? 'Un cas qui n’entre dans aucune page du carnet. S’il y en a d’autres, ils ont peut-être un point commun.' : n == ASSEZ ? 'Trois inconnus. De quoi les comparer, sur l’atlas.' : `${n} inconnus inscrits.`) }
  msg += verifierDemande(S);
  if (!fini && termine(z)) msg += ' Secteur terminé ★';
  return { ok: true, msg };
}
// Les fausses pistes ne retiennent jamais le joueur. Débloque aussi les parties arrêtées là.
function reprendrePrologue(S) { while (enPrologue(S) && termine(S.z[PROLOGUE[S.etape]])) avancerPrologue(S) }
function avancerPrologue(S) {
  S.etape++;
  if (enPrologue(S)) { S.z[PROLOGUE[S.etape]].open = true; noter(S, `Le secteur ${nomSecteur(PROLOGUE[S.etape])} s’ouvre.`); return }
  for (const i of PROLOGUE) ouvrirVoisins(S, i);
  S.sortie = null;
  noter(S, 'La coupole est à toi. L’atelier est ouvert.');
}

// --- expéditions ---------------------------------------------------------
// Le premier mois après avoir raccroché.
function silence(S) { const F = S.recit?.fin; if (F?.etat == 'fermee' && !F.note) { F.note = true; noter(S, 'Le téléphone n’a pas sonné, ce mois-ci.') } }
function rentrer(S) { if (S.sortie) { S.mois++; silence(S) } S.sortie = null }
function partir(S) {
  const r = des(S);
  S.exp++; S.sortie = { visites: [] }; S.essais = ESSAIS_LIENS;
  for (const z of S.z) z.sig = SIGNALEMENTS + 2 * (pieces(S).rapide || 0);
  // les comètes non repérées changent de secteur, jamais vers un secteur terminé
  S.z.forEach((z, i) => {
    const c = z.p.find(o => o.n == 'com' && !o.f && !o.migre);
    if (!c || !z.vu || r() > .4) return;
    const l = voisins(i).filter(j => S.z[j].open && !S.z[j].outils && !termine(S.z[j]) && !S.z[j].p.some(o => o.n == 'com'));
    if (!l.length) return;
    const j = r.choix(l), copie = { ...c, migre: true };
    if (!placer(r, copie, S.z[j].p)) return;
    z.p.splice(z.p.indexOf(c), 1); S.z[j].p.push(copie); oublierEtoiles();
    noter(S, `Une lueur a quitté ${nomSecteur(i)}. Elle allait vers ${nomSecteur(j)}.`);
  });
  if (!faisables(S).length) {
    const l = S.z.map((z, i) => i).filter(i => accessible(S, i) && !S.z[i].outils);
    const j = ajouterRare(S, l.length ? l : [PROLOGUE[0]], 'ast', 1);
    if (j >= 0) noter(S, `Un visiteur traverse ${nomSecteur(j)}.`);
  }
}
// Objets encore à confirmer avec les pièces possédées, dans les secteurs atteignables.
function faisables(S) {
  const l = [];
  S.z.forEach((z, i) => {
    if (!accessible(S, i)) return;
    const ok = (z.outils || Object.keys(OUTILS)).filter(k => k == 'fil' ? S.possede.roue : k == 'cou' ? S.possede.photo : true);
    z.p.forEach((o, k) => { if (!confirme(o) && !NATURES[o.n].parasite && outilsPour(o.n).every(q => ok.includes(q))) l.push({ i, k }) });
  });
  return l;
}
function ajouterRare(S, secteurs, nature, tier) {
  const r = des(S), l = [...secteurs].sort((a, b) => S.z[a].p.length - S.z[b].p.length || a - b).slice(0, 5);
  while (l.length) {
    const j = l.splice(r.ent(0, l.length - 1), 1)[0], o = { ...creer(r, nature, tier), bonus: true };
    if (placer(r, o, S.z[j].p)) { S.z[j].p.push(o); oublierEtoiles(); return j }
  }
  return -1;
}
function entrer(S, i) {
  if (!accessible(S, i)) return { msg: S.z[i].open ? `Région fermée : il faut ${REGIONS[S.z[i].reg].rep} de réputation.` : 'Secteur inconnu.' };
  if (!enPrologue(S)) {
    if (couchee(S, S.z[i].reg)) return { msg: `${REGIONS[S.z[i].reg].nom} est sous l’horizon jusqu’en ${nomMois(lever(S, S.z[i].reg))}.` };
    if (!S.sortie) return { msg: 'Choisis ton équipement et pars en expédition.' };
    const v = S.sortie.visites;
    if (!v.includes(i)) { if (v.length >= visites(S)) return { msg: `Déjà ${visites(S)} secteurs visités. Rentre pour repartir.` }; v.push(i) }
  }
  S.cur = i; S.z[i].vu = true;
  // chaque visite archive un cliché de la saison ; la mission des filtres a déjà celui d'en face
  if (!enPrologue(S)) for (const s of i == MISSION_FILTRES ? [saison(S.mois), (saison(S.mois) + 2) % 4] : [saison(S.mois)]) if (!S.z[i].arch.includes(s)) S.z[i].arch.push(s);
  if (!S.vuGeant && Object.values(geants(S.graine).cases).some(l => l.filter(j => S.z[j].vu).length >= 4)) {
    S.vuGeant = true; noter(S, 'Un même voile déborde de plusieurs clichés voisins. La mosaïque permet de les regarder ensemble.');
  }
  return { ok: true };
}
// Ce que l'on devine d'un secteur avant d'y aller : le plus exigeant d'abord.
function indices(S, z) {
  const l = z.p.filter(o => compte(o) && !confirme(o)), t = [];
  if (l.some(estV)) t.push('Éclat instable');
  if (l.some(estC)) t.push('Étoile éblouissante');
  if (l.some(o => ['bul', 'coq'].includes(o.n))) t.push('Lueur colorée');
  if (l.some(o => ['fil', 'gal', 'coq'].includes(o.n) && o.t > 1)) t.push('Objet très pâle');
  if (l.some(o => ['fil', 'gal'].includes(o.n) && o.t < 2)) t.push('Voile diffus');
  if (l.some(estMobile)) t.push('Quelque chose bouge');
  if (z.vu && z.p.some(o => o.n == 'inc' && !confirme(o))) t.unshift('Une étoile manque, certaines nuits');
  return t.slice(0, 3);
}
// Aide payante, de plus en plus précise : l'outil, puis le coin de l'image, puis l'endroit.
const PRIX_INDICE = 4;
const PISTES = {
  M: 'Quelque chose bouge. Compare les nuits.', F: 'Un voile pâle. Règle le contraste, lisse, empile les nuits.', B: 'Un anneau de gaz. Il faut les filtres.',
  C: 'Quelque chose se cache contre une étoile éblouissante. Il faut le masque.', V: 'La lumière d’une étoile vive change. Il faut le photomètre.',
  I: 'Une étoile disparaît, une nuit sur trois. Compare les nuits.',
};
function demanderIndice(S, z) {
  const reste = z.p.map((o, k) => k).filter(k => (compte(z.p[k]) || z.p[k].n == 'inc') && !confirme(z.p[k])).sort((a, b) => compte(z.p[b]) - compte(z.p[a]));
  if (!reste.length) return { msg: 'Il ne manque rien ici.' };
  const vus = reste.filter(k => z.p[k].f);
  if (vus.length == reste.length) {
    const n = vus.map(k => z.p.filter((q, i) => q.f && i <= k).length);
    return { msg: `Tout est repéré. À confirmer encore : détail ${n.join(', ')}.` };
  }
  const k = reste.includes(z.aide?.k) && !z.p[z.aide.k].f ? z.aide.k : reste.find(k => !z.p[k].f);
  if (z.aide?.k !== k) z.aide = { k, n: 0 };
  const prix = z.aide.n < 3 ? Math.min(PRIX_INDICE, S.d) : 0;
  S.d -= prix; z.aide.n = Math.min(3, z.aide.n + 1);
  const o = z.p[k], coin = `${o.y < N / 2 ? 'en haut' : 'en bas'} à ${o.x < N / 2 ? 'gauche' : 'droite'}`;
  return { ok: true, msg: [PISTES[NATURES[o.n].famille], `Cherche ${coin} du cliché.`, 'L’endroit est cerclé sur le cliché.'][z.aide.n - 1] + (prix ? ` (−${prix} données)` : '') };
}
// Secteur visité qui attend un accessoire absent du télescope.
function attendPiece(S, z) {
  const eq = equipement(S);
  return z.vu && z.p.some(o => compte(o) && !confirme(o) && outilsPour(o.n).some(k => k == 'fil' && !eq.roue || k == 'cou' && !eq.photo));
}

// --- télescope -----------------------------------------------------------
const prixPiece = (S, k) => PIECES[k].prix[S.possede[k] || 0];
function acheter(S, k) {
  const p = prixPiece(S, k);
  if (p === undefined || S.d < p || enPrologue(S)) return false;
  S.d -= p; S.possede[k] = (S.possede[k] || 0) + 1;
  if (!S.sortie && !S.monte[PIECES[k].ou]) S.monte[PIECES[k].ou] = k;
  return true;
}
function monter(S, k) {
  if (S.sortie || !S.possede[k]) return false;
  const e = PIECES[k].ou; S.monte[e] = S.monte[e] == k ? null : k;
  return true;
}

// --- liens et grande énigme ------------------------------------------------
function lienVrai(type, a, ia, b, ib) {
  if (ia == ib) return false;
  if (type == 'traj') {
    if (!estMobile(a) || !estMobile(b) || ecartCap(a.cap, b.cap) > 10) return false;
    return Math.min(ecartCap(capVers(ia, ib), a.cap), ecartCap(capVers(ib, ia), a.cap)) <= 10;
  }
  if (type == 'orig') return a.n == b.n && ['bul', 'coq'].includes(a.n) && distance(ia, ib) <= 2 && Math.abs(a.par) == Math.abs(b.par) && a.gaz.every((g, c) => Math.abs(g - b.gaz[c]) < .03);
  const souffle = (c, ic, n, im) => c.n == 'coq' && ['fil', 'bul'].includes(n.n) && distance(ic, im) == 1 && ecartCap(c.cap, capVers(ic, im)) <= 15;
  return souffle(a, ia, b, ib) || souffle(b, ib, a, ia);
}
const cleLien = (type, a, b) => type + ':' + [a, b].map(q => q.i + '.' + q.k).sort().join('|');
// a et b : { i, k }, secteur et rang de l'objet
function lier(S, type, a, b) {
  const oa = S.z[a.i].p[a.k], ob = S.z[b.i].p[b.k], cle = cleLien(type, a, b);
  if (S.liens.some(l => l.cle == cle)) return { msg: 'Ce lien est déjà tracé.' };
  if (type == 'orig' && [oa, ob].some(o => o.par && !o.f.dist)) return { msg: 'Il manque une distance. Elle se mesure à la règle, dans les filtres, entre deux saisons opposées.' };
  if (S.essais <= 0) return { msg: 'Plus d’hypothèse pour cette expédition.' };
  if (!lienVrai(type, oa, a.i, ob, b.i)) { S.essais--; gagnerRep(S, -1); return { faux: true, msg: `Le lien ne tient pas : réputation −1. Hypothèses restantes : ${S.essais}.` } }
  S.liens.push({ cle, type, a, b });
  if (type == 'cause') { S.d += 5; gagnerRep(S, 3); return { ok: true, msg: 'Cause établie : +5 données, +3 réputation.' } }
  S.d += type == 'traj' ? 4 : 6; gagnerRep(S, 1);
  const r = des(S), l = S.z.map((z, i) => i).filter(i => accessible(S, i) && !S.z[i].outils && i != a.i && i != b.i);
  const j = l.length ? ajouterRare(S, l, type == 'traj' ? r.choix(['com', 'loin']) : r.choix(['gal', 'fil']), 2) : -1;
  return { ok: true, msg: `${LIENS[type].nom} établie : +${type == 'traj' ? 4 : 6} données, +1 réputation.` + (j >= 0 ? ` Un objet rare est signalé en ${nomSecteur(j)}.` : '') };
}
const catalogue = S => S.z.flatMap((z, i) => z.p.map((o, k) => ({ i, k, o })).filter(q => confirme(q.o) && !NATURES[q.o.n].parasite));
const lentilles = S => catalogue(S).filter(q => q.o.n == 'len');
function designer(S, i) {
  if (S.fin) return { msg: 'L’énigme est résolue.' };
  if (lentilles(S).length < 3) return { msg: 'Il manque des lentilles.' };
  if (S.enigmeEssai >= S.exp) return { msg: 'Une seule désignation par expédition.' };
  S.enigmeEssai = S.exp;
  if (i != S.enigme.cible) { gagnerRep(S, -2); return { faux: true, msg: `Rien en ${nomSecteur(i)} : réputation −2.` } }
  S.fin = { exp: S.exp, decouvertes: catalogue(S).length };
  noter(S, `En ${nomSecteur(i)}, il n’y a rien. Tout le ciel se courbe autour.`);
  return { ok: true, msg: `Tous les axes se croisent en ${nomSecteur(i)}. Il n’y a rien à y voir.` };
}

// --- formes géantes --------------------------------------------------------
// choix : secteurs que le joueur croit traversés par la forme
function declarer(S, type, choix) {
  if (S.formes[type]) return { msg: 'Cette forme est déjà inscrite.' };
  if (choix.length < 4) return { msg: 'Il faut au moins quatre secteurs.' };
  if (choix.some(i => !S.z[i].vu)) return { msg: 'Tous ces secteurs doivent avoir été observés.' };
  const lies = [choix[0]];
  for (const i of lies) for (const j of choix) if (!lies.includes(j) && distance(i, j) == 1) lies.push(j);
  if (lies.length < choix.length) return { msg: 'Ces secteurs ne se touchent pas tous.' };
  if (S.essais <= 0) return { msg: 'Plus d’hypothèse pour cette expédition.' };
  if (!choix.every(i => geants(S.graine).cases[type].includes(i))) { S.essais--; gagnerRep(S, -1); return { faux: true, msg: `La forme ne suit pas ce tracé : réputation −1. Hypothèses restantes : ${S.essais}.` } }
  S.formes[type] = [...choix]; S.d += 10; gagnerRep(S, 4);
  noter(S, `${GEANTS[type].nom} : une forme plus grande que tous tes clichés.`);
  return { ok: true, msg: `${GEANTS[type].nom} : inscription à l’atlas, +10 données, +4 réputation.` };
}
