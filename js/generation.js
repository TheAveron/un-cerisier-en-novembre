// Génération du ciel. Aucune dépendance au navigateur.
function Alea(graine) { // mulberry32
  let a = graine >>> 0;
  const r = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  r.ent = (a, b) => a + Math.floor(r() * (b - a + 1));
  r.reel = (a, b) => a + r() * (b - a);
  r.choix = l => l[Math.floor(r() * l.length)];
  r.poids = o => { let t = r() * Object.values(o).reduce((a, b) => a + b, 0); for (const k in o) if ((t -= o[k]) < 0) return k; return Object.keys(o)[0] };
  return r;
}
const RAD = Math.PI / 180;
const mod = (a, m) => (a % m + m) % m;
const ecartCap = (a, b, m = 360) => { const d = mod(a - b, m); return Math.min(d, m - d) };
// Cap : 0° en haut, 90° à droite.
const capDe = (dx, dy) => mod(Math.atan2(dx, -dy) / RAD, 360);
const capVers = (i, j) => capDe(j % COL - i % COL, (j / COL | 0) - (i / COL | 0));
const vecteur = cap => [Math.sin(cap * RAD), -Math.cos(cap * RAD)];
const nomSecteur = i => 'ABCDE'[i / COL | 0] + (i % COL + 1);
const distance = (i, j) => Math.max(Math.abs(i % COL - j % COL), Math.abs((i / COL | 0) - (j / COL | 0)));
function voisins(i, diagonales) {
  const l = [];
  for (let j = 0; j < NB; j++) if (j != i && distance(i, j) == 1 && (diagonales || i % COL == j % COL || (i / COL | 0) == (j / COL | 0))) l.push(j);
  return l;
}

const MOBILES = ['ast', 'com', 'loin'], ETOILES_C = ['dbl', 'fond', 'ref', 'len'], ETOILES_V = ['var', 'pla', 'nov', 'pas'];
const estMobile = o => MOBILES.includes(o.n), estC = o => ETOILES_C.includes(o.n), estV = o => ETOILES_V.includes(o.n);

function creer(r, n, t = 1) {
  const o = { n, t, x: 0, y: 0, cap: r.ent(0, 359), f: null };
  if (n == 'ast') o.v = r.reel(4.5, 6);
  if (n == 'com' || n == 'loin') o.v = r.reel(1.6, 2.7);
  if (estC(o)) { o.d = t > 1 ? 7 : 9; o.tour = r.choix([-1, 1]) * r.ent(28, 50) }
  if (n == 'len') { o.d = 8; o.gaz = [.4, .35, .25] }
  if (n == 'fil') { o.r = r.ent(9, 13); o.gaz = [.94, .03, .03] }
  if (n == 'gal') o.r = r.ent(7, 10);
  if (n == 'nua') o.r = 10;
  if (n == 'pou') { o.r = 9; o.gaz = [1 / 3, 1 / 3, 1 / 3] }
  if (n == 'bul') { o.r = r.ent(8, 11); const h = r.reel(.45, .8); o.gaz = [h, .97 - h, .03] }
  if (n == 'coq') { o.r = r.ent(7, 10); const h = r.reel(.3, .68); o.gaz = [.04, h, .96 - h] }
  if (['bul', 'coq', 'fil'].includes(n)) o.par = r.choix(PARALLAXES);
  if (n == 'var') o.per = r.ent(12, 26);
  if (n == 'pla') o.per = r.ent(14, 28);
  if (estV(o)) o.ph = r();
  if (n == 'cos' || n == 'inc' || n == 'sat' || n == 'nua') o.nuit = r.ent(0, 2);
  return o;
}
function position(o, nuit) {
  if (nuit >= POSE) {
    // la Terre tourne : deux saisons opposées sont toujours séparées de o.par
    const [a, b] = [[0, 0], [.5, .5], [1, 0], [.5, -.5]][nuit - POSE], p = o.par || 0;
    return [o.x + a * p, o.y + b * p];
  }
  if (!estMobile(o)) return [o.x, o.y];
  const [a, b] = vecteur(o.cap);
  return [o.x + a * o.v * nuit, o.y + b * o.v * nuit];
}
function angleCompagnon(o, nuit, orient) {
  return mod(o.cap + (o.n == 'dbl' ? o.tour * nuit : 0) + (o.n == 'ref' ? orient : 0), 360);
}
const rayon = o => o.n == 'len' ? 14 : estC(o) ? 13 : o.r ? o.r + 2 : 3;

// Place les objets sans qu'aucun n'en masque un autre, quelle que soit la nuit.
function convient(o, autres) {
  const m = Math.max(rayon(o), 8);
  for (let k = 0; k < POSE + 4; k++) {
    const [x, y] = position(o, k);
    if (x < m || y < m || x > N - m || y > N - m) return false;
    for (const p of autres) {
      if (p.n == 'sat' || p === o) continue;
      const [u, v] = position(p, k);
      if (Math.hypot(x - u, y - v) < rayon(o) + rayon(p)) return false;
    }
  }
  return true;
}
function placer(r, o, autres, essais = 400) {
  for (let i = 0; i < essais; i++) {
    o.x = r.ent(6, N - 6); o.y = r.ent(6, N - 6);
    if (o.n == 'sat' || convient(o, autres)) return true;
  }
  return false;
}

const FREQ = {
  J: { ast: 3, com: 2, loin: 2, fil: 3, gal: 2, dbl: 3, bul: 3, var: 2 },
  A: { ast: 1, loin: 1, dbl: 3, var: 3, pla: 4, gal: 1, bul: 1 },
  L: { ast: 3, com: 3, loin: 2, gal: 2, var: 1, bul: 2 },
  H: { fil: 3, coq: 4, nov: 3, com: 1, dbl: 2 },
  P: { bul: 4, coq: 3, fil: 2, pla: 1, dbl: 2 },
};
const PIEGES = {
  J: ['cos', 'pix', 'ref', 'nua', 'fond'], A: ['fond', 'ref', 'cos', 'pas'], L: ['nua', 'sat', 'pix', 'pas'],
  H: ['sat', 'nua', 'cos', 'ref'], P: ['pou', 'pou', 'ref', 'pix'],
};
const SIMPLES = ['ast', 'com', 'loin', 'fil', 'gal', 'dbl']; // faisables avec l'équipement de départ

function nouveauSecteur(r, i) {
  const reg = PLAN[i];
  const off = [{ x: 0, y: 0, r: 0 }];
  while (off.length < NUITS_MAX) {
    const d = { x: r.ent(-4, 4), y: r.ent(-4, 4), r: reg == 'H' ? r.choix([-2, -1, 1, 2]) : 0 }, q = off[off.length - 1];
    if (Math.hypot(d.x, d.y) >= 2 && Math.hypot(d.x - q.x, d.y - q.y) >= 2) off.push(d);
  }
  return { reg, s: r.ent(1, 99999), p: [], off, al: off.map(() => ({ x: 0, y: 0, r: 0 })), open: false, vu: false, arch: [], sig: SIGNALEMENTS, outils: null };
}
// Seul le premier secteur fait aligner les clichés : ailleurs, le guide n'en parle pas.
function stabiliser(s) { for (const l of [s.off, s.al]) for (const d of l) d.x = d.y = d.r = 0 }
function lieu(i) { return [i % COL, i / COL | 0] }
// Distance du centre du secteur j à la droite passant par i selon l'axe.
function ecartAxe(i, axe, j) {
  const [a, b] = vecteur(axe), [x, y] = lieu(i), [u, v] = lieu(j);
  return Math.abs((u - x) * b - (v - y) * a);
}
function tirerEnigme(r) {
  const regs = ['A', 'L', 'H', 'P'], cases = q => [...PLAN].map((c, i) => c == q ? i : -1).filter(i => i >= 0);
  for (;;) {
    const cible = r.choix([9, 11, 15, 19, 23, 25]), l = regs.map(q => r.choix(cases(q)));
    const axes = l.map(i => capVers(i, cible) % 180);
    let ok = true;
    for (let a = 0; a < 4; a++) for (let b = 0; b < a; b++) if (ecartCap(axes[a], axes[b], 180) < 12) ok = false;
    // avec trois lentilles quelconques, un seul secteur doit convenir
    for (let sans = 0; sans < 4 && ok; sans++)
      for (let j = 0; j < NB; j++) if (j != cible && l.every((i, k) => k == sans || ecartAxe(i, axes[k], j) < .5)) ok = false;
    if (ok) return { cible, lentilles: l.map((i, k) => ({ i, axe: axes[k] })) };
  }
}

function genererCiel(graine) {
  const r = Alea(graine), enigme = tirerEnigme(r), z = [];
  const ecrit = {
    17: ['ast', 'cos'], 18: ['fil', 'gal'], 16: ['dbl', 'ref'],
    [MISSION_FILTRES]: ['bul', 'pou'], [MISSION_COURBE]: ['var', 'pla'],
  };
  const seul = { 17: 'cmp', 18: 'con', 16: 'mas', [MISSION_FILTRES]: 'fil', [MISSION_COURBE]: 'cou' };
  for (let i = 0; i < NB; i++) {
    const s = nouveauSecteur(r, i), l = [], tier = () => s.reg != 'J' && r() < .6 ? 2 : 1;
    if (ecrit[i]) {
      s.outils = [seul[i]]; if (i != PROLOGUE[0]) stabiliser(s);
      for (const n of ecrit[i]) l.push(creer(r, n)) }
    else {
      const f = FREQ[s.reg], simples = Object.fromEntries(Object.entries(f).filter(([k]) => SIMPLES.includes(k)));
      l.push(creer(r, r.poids(simples), 1));
      const q = enigme.lentilles.find(q => q.i == i);
      if (q) l.push({ ...creer(r, 'len', 2), cap: q.axe });
      for (let k = r.ent(1, 2) - (q ? 1 : 0); k > 0; k--) {
        // un secteur ne garde qu'un seul exemplaire de chaque nature
        let n; do n = r.poids(f); while (l.some(o => o.n == n)); l.push(creer(r, n, tier()));
      }
      for (let k = r.ent(1, 2); k--;) { const n = r.choix(PIEGES[s.reg]); if (!l.some(o => o.n == n)) l.push(creer(r, n)) }
    }
    s.p = l; z.push(s);
  }
  semerLiens(r, z);
  for (const s of z) {
    for (let essai = 0; ; essai++) {
      const poses = [];
      // les plus encombrants d'abord
      const ordre = [...s.p].sort((a, b) => rayon(b) + (b.v || 0) * 3 - rayon(a) - (a.v || 0) * 3);
      if (ordre.every(o => placer(r, o, poses) && poses.push(o))) break;
      if (essai > 30) { const j = s.p.findIndex(o => NATURES[o.n].parasite); if (j < 0) throw Error('secteur impossible'); s.p.splice(j, 1); essai = 0 }
    }
    // une étoile peut en cacher une autre au centre de sa bulle
    const b = s.p.find(o => o.n == 'bul');
    if (b && !s.outils && !s.p.some(o => o.n == 'dbl') && r() < .5) s.p.push({ ...creer(r, 'dbl', 2), x: b.x, y: b.y, par: b.par, cache: true });
    if (s.p.some(o => o.n == 'pas')) s.nuee = r.ent(20, 45);
  }
  return { z, enigme };
}
// Sème des liens vrais avant de placer les objets, car un cap change une trajectoire.
function semerLiens(r, z) {
  const tous = z.flatMap((s, i) => s.p.map(o => ({ i, o })));
  const pris = new Set();
  const mob = tous.filter(a => estMobile(a.o) && a.i != 17);
  for (const a of mob) {
    if (pris.has(a.o)) continue;
    const b = mob.find(b => b.i != a.i && !pris.has(b.o) && distance(a.i, b.i) <= 3);
    if (b) { a.o.cap = b.o.cap = Math.round(capVers(a.i, b.i)); pris.add(a.o).add(b.o) }
  }
  for (const n of ['bul', 'coq']) {
    const l = tous.filter(a => a.o.n == n && !z[a.i].outils);
    for (const a of l) {
      const b = l.find(b => b.i != a.i && !pris.has(b.o) && !pris.has(a.o) && distance(a.i, b.i) <= 2);
      if (b) { b.o.gaz = [...a.o.gaz]; b.o.par = a.o.par; pris.add(a.o).add(b.o) }
    }
    // un sosie : même mélange, mais pas à la même distance
    const s = l.find(a => pris.has(a.o)), c = s && l.find(c => !pris.has(c.o) && distance(s.i, c.i) <= 2);
    if (c) { c.o.gaz = [...s.o.gaz]; c.o.par = r.choix(PARALLAXES.filter(p => p != s.o.par)); pris.add(c.o) }
  }
  for (const a of tous.filter(a => a.o.n == 'coq')) {
    const b = tous.filter(b => ['fil', 'bul'].includes(b.o.n) && distance(a.i, b.i) == 1);
    if (b.length) a.o.cap = Math.round(capVers(a.i, r.choix(b).i));
  }
}

// Formes géantes, en coordonnées de carte (un secteur = 1). Déduites de la graine, donc jamais sauvegardées.
const memoGeants = new Map();
function geants(graine) {
  if (memoGeants.has(graine)) return memoGeants.get(graine);
  const r = Alea(graine ^ 0x5eed), haut = r() < .5;
  const cx = r.reel(2.2, 4.8), cy = haut ? r.reel(2.9, 3.2) : r.reel(1.8, 2.1), ray = r.reel(1.35, 1.65), ph = r.reel(0, 6.28), y0 = haut ? .7 : 4.3;
  const g = {
    onde: (x, y) => gau(Math.hypot(x - cx, y - cy) - ray, .075),
    ruban: (x, y) => gau(y - y0 - .35 * Math.sin(x * 1.5 + ph), .075),
  };
  // secteurs que chaque forme traverse nettement
  const cases = {};
  for (const k in g) cases[k] = [...Array(NB).keys()].filter(i => {
    let n = 0; const [a, b] = lieu(i);
    for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) if (g[k](a + (x + .5) / 20, b + (y + .5) / 20) > .5) n++;
    return n >= 12;
  });
  const res = { valeur: (i, x, y) => { const [a, b] = lieu(i), u = a + x / N, v = b + y / N; return Math.max(g.onde(u, v), g.ruban(u, v)) }, cases };
  memoGeants.set(graine, res);
  return res;
}
