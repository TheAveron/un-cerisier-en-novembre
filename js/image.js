// Fabrication des clichés. Rend des tableaux de valeurs, sans toucher au DOM.
const gau = (d, s) => Math.exp(-d * d / (s * s));
const grain = (x, y, s) => { const v = Math.sin(x * 12.9898 + y * 78.233 + s * 3.717) * 43758.5453; return v - Math.floor(v) - .5 };
const PAS_ROT = 2; // degrés par cran de rotation

// Un décalage {x,y,r} envoie le ciel sur le capteur.
function versCapteur(d, x, y) {
  const c = N / 2, a = d.r * PAS_ROT * RAD, u = x - c, v = y - c;
  return [u * Math.cos(a) - v * Math.sin(a) + c + d.x, u * Math.sin(a) + v * Math.cos(a) + c + d.y];
}
function versCiel(d, x, y) {
  const c = N / 2, a = -d.r * PAS_ROT * RAD, u = x - c - d.x, v = y - c - d.y;
  return [u * Math.cos(a) - v * Math.sin(a) + c, u * Math.sin(a) + v * Math.cos(a) + c];
}
// Décalage réel d'un cliché : le vent l'amplifie.
function decalage(z, n, eq) {
  const d = z.off[n] || z.off[0];
  return eq.vent ? { x: Math.round(d.x * 1.6), y: Math.round(d.y * 1.6), r: d.r } : d;
}
// Réglages du joueur, gardés à part les nuits de vent.
function cales(z, eq) { return eq.vent ? z.alv ??= z.off.map(() => ({ x: 0, y: 0, r: 0 })) : z.al }
// Alignement effectif : celui du joueur, ou celui de la monture stable.
function alignement(z, n, eq) {
  const l = cales(z, eq), a = l[n] || l[0], o = decalage(z, n, eq);
  return eq.stable ? { x: o.x, y: o.y, r: eq.stable > 1 ? o.r : a.r } : a;
}
// Où un point du ciel apparaît à l'écran pour une nuit donnée.
function aLEcran(z, n, eq, x, y) { return versCiel(alignement(z, n, eq), ...versCapteur(decalage(z, n, eq), x, y)) }
function positionEcran(z, o, n, eq) {
  if (o.n == 'pix') return versCiel(alignement(z, n, eq), o.x, o.y);
  return aLEcran(z, n, eq, ...position(o, n));
}
function compagnonEcran(z, o, n, eq, orient) {
  const [a, b] = vecteur(angleCompagnon(o, n, orient)), [x, y] = position(o, n);
  return aLEcran(z, n, eq, x + a * o.d, y + b * o.d);
}

const memoEtoiles = new Map();
function etoiles(z) {
  if (memoEtoiles.has(z.s)) return memoEtoiles.get(z.s);
  const r = Alea(z.s), l = [];
  for (let k = z.reg == 'A' ? 75 : 28; k--;) {
    const e = { x: r() * N, y: r() * N, l: r.reel(.3, .85) };
    // pas d'étoile ordinaire posée sur un objet ponctuel ou un compagnon
    const gene = z.p.some(o => {
      if (estC(o)) return Math.hypot(e.x - o.x, e.y - o.y) < 13;
      if (o.r || o.n == 'sat') return o.n == 'bul' && Math.hypot(e.x - o.x, e.y - o.y) < 4;
      for (let n = 0; n < NUITS_MAX; n++) { const [x, y] = position(o, n); if (Math.hypot(e.x - x, e.y - y) < 5) return true }
      return false;
    });
    if (!gene) l.push(e);
  }
  memoEtoiles.set(z.s, l);
  return l;
}
// Seules les étoiles les plus vives se mesurent au photomètre, mais il en reste toujours trois.
const seuilVif = z => Math.min(.74, etoiles(z).map(e => e.l).sort((a, b) => b - a)[2] ?? 0);
const oublierEtoiles = () => memoEtoiles.clear();

// Forme pâle d'un objet, entre 0 et 1, en coordonnées relatives à son centre.
function forme(o, u, w) {
  const d = Math.hypot(u, w), [a, b] = vecteur(o.cap), long = u * a + w * b, trav = u * b - w * a;
  switch (o.n) {
    case 'fil': return Math.abs(long) < o.r ? gau(trav - 2 * Math.sin(long / 4), 1.9) : 0;
    case 'gal': return gau(Math.hypot(long, trav / .45), o.r * .62);
    case 'coq': return gau(d - o.r, 1.8) * (.3 + .7 * (1 + long / (d || 1)) / 2);
    case 'nua': return gau(d, o.r * .7);
    case 'com': return long < 0 && long > -11 ? gau(trav, 1 - long * .16) * (1 + long / 12) : 0;
    case 'bul': return gau(d - o.r, 1.5);
    case 'pou': return gau(d, o.r * .7);
    case 'len': return gau(d - o.d, 1.3) * (Math.abs(long) / (d || 1) > .82 ? 1 : 0);
  }
  return 0;
}
function eclat(o, n, S) {
  if (o.n == 'var') return .62 + .33 * Math.sin(n * 2.2 + o.ph * 6.28);
  if (o.n == 'nov') return Math.max(.8, 1.1 - .03 * (S.exp || 0)) * ([.35, 1, .8, .7, .6][n] ?? .7);
  return .9;
}
// Cliché brut, dans le repère du capteur.
function cliche(z, n, eq, S, couverts = [], orient = 0, sansLune = false, filtre = false) {
  const v = new Float32Array(N * N), d = decalage(z, n, eq), ici = S.z ? S.z.indexOf(z) : -1, vaste = ici < 0 ? null : geants(S.graine);
  const bruit = .14 * [1, .5, .22][eq.sensible || 0] * (eq.froid ? .5 : 1) * (eq.haut ? .5 : 1), gain = [1, 1.5, 2][eq.grand || 0];
  const turb = (z.reg == 'H' ? 1.35 : 1) * (eq.calme ? .85 : 1), givre = eq.froid && !eq.coro;
  const point = (x, y, l, s) => {
    const R = Math.ceil(s * 3);
    for (let j = Math.max(0, Math.ceil(y - R)); j <= Math.min(N - 1, y + R); j++)
      for (let i = Math.max(0, Math.ceil(x - R)); i <= Math.min(N - 1, x + R); i++) v[j * N + i] += l * gau(Math.hypot(i - x, j - y), s);
  };
  const lune = z.reg == 'L' && !sansLune ? vecteur(z.s % 360 + n * 40) : null;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++)
    v[j * N + i] = .1 + grain(i, j, z.s % 997 + n * 31) * bruit + (lune ? .15 + .22 * ((i - N / 2) * lune[0] + (j - N / 2) * lune[1]) / N : 0);
  if (vaste) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) v[j * N + i] += .035 * vaste.valeur(ici, ...versCiel(d, i, j));
  for (const e of etoiles(z)) {
    const q = versCapteur(d, e.x, e.y); point(...q, e.l, .9 * turb);
    if (givre && !filtre && e.l > .65) point(...q, .22, 3.5);
  }
  z.p.forEach((o, k) => {
    const [x, y] = position(o, n), [X, Y] = versCapteur(d, x, y);
    if (o.n == 'pix') return point(o.x, o.y, .8, .7);
    if (o.n == 'cos') return n == o.nuit && point(X, Y, .9, 1);
    if (o.n == 'nua' && n != o.nuit) return;
    if (o.n == 'sat') {
      if (n != o.nuit) return;
      const [a, b] = vecteur(o.cap);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) v[j * N + i] += .55 * gau((i - X) * b - (j - Y) * a, .8);
      return;
    }
    if (estMobile(o)) point(X, Y, .8, 1.05 * turb);
    if (o.n == 'inc' && n != o.nuit) point(X, Y, .9, 1.05 * turb);
    if (estV(o)) point(X, Y, eclat(o, n, S), 1.05 * turb);
    if (o.n == 'bul') point(X, Y, .75, turb);
    if (estC(o)) {
      const cv = couverts.includes(k), h = cv ? Math.min([.85, .14, .04][eq.coro || 0], z.outils ? .25 : 1) : 1.7, s = (cv ? 8 : 10) + (givre ? 1.5 : 0);
      // un filtre étroit ne laisse passer qu'un point de l'étoile : ce qui l'entoure reste visible
      if (filtre) return point(X, Y, .8, 1.1);
      point(X, Y, h, s);
      if (o.n != 'len') { const [a, b] = vecteur(angleCompagnon(o, n, orient)); point(...versCapteur(d, x + a * o.d, y + b * o.d), z.outils ? 1.3 : .8, 1.2) }
    }
    if (['fil', 'gal', 'coq', 'nua', 'com', 'len'].includes(o.n)) {
      const amp = o.n == 'len' ? .5 : (o.n == 'nua' ? .17 : o.t > 1 ? .085 : .14) * gain, R = 16;
      for (let j = Math.max(0, Math.floor(Y - R)); j < Math.min(N, Y + R); j++) for (let i = Math.max(0, Math.floor(X - R)); i < Math.min(N, X + R); i++) {
        const [p, q] = versCiel(d, i, j); v[j * N + i] += amp * forme(o, p - x, q - y);
      }
    }
  });
  return v;
}
// Les trois calques de gaz : hydrogène, oxygène, soufre.
function calques(z, eq, saison = 0) {
  const b = .16 / (eq.roue || 1);
  return [0, 1, 2].map(c => {
    const v = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      let q = .06 + (grain(i, j, z.s % 991 + c * 7) + .5) * b;
      if (z.reg == 'P') q += .5 * (.5 + .5 * Math.sin(i * .11 + z.s) * Math.sin(j * .09 + i * .05 + z.s * 2));
      for (const o of z.p) if (o.gaz) { const [X, Y] = position(o, saison), u = i - X, w = j - Y; if (Math.hypot(u, w) < 18) q += 1.15 * o.gaz[c] * forme(o.n == 'coq' ? { ...o, n: 'bul' } : o, u, w) }
      v[j * N + i] = q;
    }
    return v;
  });
}
const lire = (v, x, y) => { x = Math.round(x); y = Math.round(y); return x < 0 || y < 0 || x >= N || y >= N ? 0 : v[y * N + x] };
function redresser(v, d) {
  if (!d.x && !d.y && !d.r) return v;
  const s = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) s[j * N + i] = lire(v, ...versCapteur(d, i, j));
  return s;
}
function lisser(v) {
  const s = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    let t = 0, k = 0;
    for (let b = Math.max(0, j - 1); b <= Math.min(N - 1, j + 1); b++) for (let a = Math.max(0, i - 1); a <= Math.min(N - 1, i + 1); a++) { t += v[b * N + a]; k++ }
    s[j * N + i] = t / k;
  }
  return s;
}
// Courbe de lumière d'un objet variable ou d'une étoile ordinaire, une valeur par heure.
const duree = eq => eq.photo > 1 ? 110 : 72;
function courbe(z, astre, eq) {
  const b = eq.photo > 1 ? .02 : .06, g = Math.round(astre.x * 7 + astre.y * 131);
  return Array.from({ length: duree(eq) }, (_, t) => {
    let v = 1;
    if (astre.n == 'var') v += .22 * Math.sin(6.283 * (t / astre.per + astre.ph));
    if (astre.n == 'pla') { const q = mod(t + astre.ph * astre.per, astre.per); if (q < 3) v -= .2 }
    if (astre.n == 'nov') { const q = t - 8 - astre.ph * 12; v = q < 0 ? .62 : .62 + .7 * Math.exp(-q / 25) }
    if (z.nuee !== undefined) v *= 1 - .4 * gau(t - z.nuee, 5);
    return v + grain(t, g, z.s % 983) * b;
  });
}

// Vignette d'un secteur pour la mosaïque : un point pour 4 × 4 pixels, étoiles et Lune retirées.
const NM = N / 4;
function vignette(z, eq, S) {
  const v = cliche(z, 0, eq, S, [], 0, true), s = new Float32Array(NM * NM);
  for (let y = 0; y < NM; y++) for (let x = 0; x < NM; x++) {
    const l = [];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) l.push(v[(y * 4 + j) * N + x * 4 + i]);
    l.sort((a, b) => a - b); s[y * NM + x] = l.slice(3, 11).reduce((a, b) => a + b, 0) / 8;
  }
  return s;
}
