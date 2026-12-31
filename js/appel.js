// Affichage du téléphone et de la dernière scène. Le récit lui-même est dans recit.js.
let appel = null, minuterie = 0, rythme = 1; // rythme : 0 pour tout afficher d'un coup
const NOIRES = ['appel', 'route', 'vide'];
const doux = matchMedia('(prefers-reduced-motion: reduce)');

function quitterAppel() { clearTimeout(minuterie); Son.silence(); if (appel) { appel.abandonner(); appel = null } }
function bandeauAppel() {
  if (S.recit.fin?.etat == 'ouverte') { const r = rang(); el('span', r, 'La ligne est ouverte.'); bouton(r, 'Reprendre le combiné', () => aller('route')); return }
  if (S.recit.fin?.etat == 'fermee') el('p', $('vue'), 'Le téléphone ne sonnera plus.', { className: 'pale' });
  if (!appelPret(S)) return Son.silence();
  const r = rang(); r.classList.add('sonne'); el('span', r, 'Le téléphone sonne.'); bouton(r, 'Décrocher', () => aller('appel')); Son.sonner();
}
function pageAppel() {
  const v = $('vue'); dire('');
  if (!S.recit.n && !appel) { // toute première image du jeu
    el('p', v, 'Le téléphone sonne.', { className: 'attente' }); Son.sonner();
    return void bouton(rang(), 'Décrocher', () => { v.replaceChildren(); commencer() });
  }
  commencer();
}
// Le ciel et ce creux au milieu, que la lumière contourne.
function pageVide() {
  if (!S.fin) return aller('atlas');
  dire(''); const cv = el('canvas', $('vue'), '', { id: 'creux', width: 160, height: 120 }), x = cv.getContext('2d'), h = Alea(S.graine + 5);
  cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Des étoiles, écartées autour d’un endroit vide.');
  x.fillStyle = '#0a0a09'; x.fillRect(0, 0, 160, 120);
  for (let k = 0; k < 420; k++) {
    const u = h.reel(-90, 90), v = h.reel(-70, 70), d = Math.hypot(u, v) || 1, e = Math.sqrt(d * d + 27 * 27) / d; // plus on est près, plus on est repoussé
    x.fillStyle = ['#4a483c', '#8b866f', '#8b866f', '#ece4c4'][h.ent(0, 3)]; x.fillRect(Math.round(80 + u * e), Math.round(60 + v * e), 1, 1);
  }
  commencer(regarderVide(S));
}
function commencer(source = null) {
  appel = source || decrocher(S); if (!appel) return aller('atlas');
  if (source) Son.silence(); else Son.ligne();
  const v = $('vue'), l = el('div', v, '', { className: 'appel' }), bas = el('div', v, '', { className: 'reponses' });
  l.setAttribute('role', 'log'); l.setAttribute('aria-label', 'Conversation');
  let passer = null;
  v.onclick = e => { if (passer && !e.target.closest('button')) { const p = passer; passer = null; clearTimeout(minuterie); p() } };
  const attendre = (ms, f) => { if (!rythme) return f(); passer = f; minuterie = setTimeout(() => { passer = null; f() }, ms) };
  const ajouter = (t, c) => { const p = el('p', l, t, { className: c }); p.scrollIntoView({ block: 'nearest' }) };
  const jouer = q => {
    if (!appel) return;
    const [type, t] = q;
    if (type == 'voix') { ajouter(t, 'voix'); return attendre(700 + t.length * 38, () => jouer(appel.suite())) }
    if (type == 'note') { ajouter(t, 'pale'); return attendre(1800, () => jouer(appel.suite())) }
    if (type == 'blanc') { ajouter('…', 'pale'); return attendre(2600, () => jouer(appel.suite())) }
    if (type == 'choix') {
      t.forEach((x, i) => bouton(bas, x, () => { bas.replaceChildren(); ajouter(x, 'moi'); l.tabIndex = -1; l.focus({ preventScroll: true }); attendre(600, () => jouer(appel.suite(i))) }));
      return bas.lastChild.scrollIntoView({ block: 'nearest' });
    }
    // fini
    appel = null; v.onclick = null; sauver();
    if (t == 'fin') return aller('route');
    if (t == 'vide') return aller('atlas', 'Tu gardes l’endroit pour toi. Ou pour le prochain appel.');
    Son.declic(); ajouter(t == 'coupe' ? 'Tu as raccroché.' : 'La ligne est coupée.', 'pale');
    bouton(bas, 'Reposer le combiné', () => aller('atlas')); bas.lastChild.scrollIntoView({ block: 'nearest' });
  };
  attendre(900, () => jouer(appel.suite()));
}
function relire() {
  if (!S.recit.textes.length) return;
  titre('Appels');
  if (S.recit.fin && S.recit.fin.etat != 'route') { const cv = el('canvas', $('vue'), '', { width: RL, height: RH }); cv.className = 'souvenir'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Le ciel de la dernière nuit : deux lumières sur une route.'); dessinerRoute(cv.getContext('2d'), S.recit.fin) }
  for (const a of S.recit.textes) {
    const d = el('details', $('vue')); el('summary', d, majuscule(nomMois(a.mois)) + `, année ${Math.floor(a.mois / 12) + 1}`);
    for (const [q, t] of a.l) el('p', d, q == 'blanc' ? '…' : t, { className: { voix: 'voix', moi: 'moi' }[q] || 'pale' });
  }
}

// --- la route ----------------------------------------------------------------
const RL = 160, RH = 150, SOL = 112;
let boucle = 0;
function pageRoute() {
  const F = S.recit.fin, v = $('vue'); if (!F) return aller('atlas');
  dire('');
  const cv = el('canvas', v, '', { id: 'nuit', width: RL, height: RH, tabIndex: 0 }), txt = el('div', v, '', { className: 'appel fin' }), bas = el('div', v, '', { className: 'reponses' });
  cv.setAttribute('role', 'application'); cv.setAttribute('aria-label', 'Un ciel vide. Touche-le, ou appuie sur Entrée, pour y poser une étoile.'); txt.setAttribute('aria-live', 'polite');
  const ctx = cv.getContext('2d'); cancelAnimationFrame(boucle);
  const lignes = (...l) => { txt.replaceChildren(); for (const [t, c] of l) if (t) el('p', txt, t, { className: c }) };
  let vitesse = F.v || 0, avant = 0, derniere = performance.now();
  const peindre = () => dessinerRoute(ctx, F);
  const figer = () => {
    F.etat = 'ouverte'; F.v = vitesse; cancelAnimationFrame(boucle); boucle = 0; sauver(); peindre(); bas.replaceChildren();
    bouton(bas, 'Raccrocher', raccrocher); bouton(bas, 'Poser le combiné à côté', () => aller('atlas'));
  };
  const raccrocher = () => { cancelAnimationFrame(boucle); F.etat = 'fermee'; Son.declic(); sauver(); cv.classList.add('eteint'); lignes(); bas.replaceChildren(); clearTimeout(minuterie);
    // rien n'explique, rien ne juge
    const suite = [['Tu as raccroché.', 3200], ['…', 2600], ['Le combiné est encore tiède.', 3000]]; let k = 0;
    const dire1 = () => { if (k == suite.length) return void bouton(bas, 'Rallumer la lampe', () => aller('atlas', '')); const [t, ms] = suite[k++]; el('p', txt, t, { className: 'pale' }); minuterie = setTimeout(dire1, ms * rythme) };
    minuterie = setTimeout(dire1, 3000 * rythme) };
  if (F.etat == 'fermee') return aller('atlas');
  if (F.etat == 'ouverte') { Son.ligne(); lignes(['Qu’est-ce que tu vois ?', 'voix']); return figer() }
  Son.ligne();
  const avancer = t => {
    const dt = Math.min(50, t - avant || 0); avant = t;
    const cible = F.depart ? (doux.matches ? 4 : Math.min(46, 7 + Math.max(0, F.et.length - 4) * 2.6)) : 0;
    vitesse += (cible - vitesse) * dt / 1800; F.x += vitesse * dt / 1000; peindre();
    // la question posée, on roule encore un peu ; puis l'image s'arrête d'elle-même
    if (F.question && t - derniere > 9000 * rythme) return figer();
    boucle = requestAnimationFrame(avancer);
  };
  const poser = (x, y) => {
    if (F.etat != 'route' || F.petite != null && !F.venue || y > SOL - 8 || F.et.length == 4 && !F.depart) return;
    const k = F.et.length; F.et.push([Math.round(x + F.x * .12), Math.round(y)]); derniere = performance.now(); Son.etoile(k); peindre();
    const moi = [motDe(S, k), 'moi'];
    clearTimeout(minuterie);
    minuterie = setTimeout(() => {
      if (k < 4) { F.sol = k + 1; lignes(moi, ...routeDe(S, k).map(t => [t, 'voix'])); if (k == 3) { minuterie = setTimeout(() => { lignes(['On y va ?', 'voix']); bouton(bas, 'On y va.', () => { bas.replaceChildren(); lignes(['On y va.', 'moi']); F.depart = true; derniere = performance.now(); cv.focus({ preventScroll: true }) }) }, 2600 * rythme) } }
      else if (F.et.length >= DERNIERE) { if (!F.question) { F.question = true; derniere = performance.now(); bas.replaceChildren(); bouton(bas, 'Raccrocher', raccrocher) } lignes(moi, ['Qu’est-ce que tu vois ?', 'voix']) }
      else lignes(moi, [EN_ROUTE[F.et.length], 'voix']);
      sauver();
    }, (k < 4 ? 1100 : 250) * rythme);
    if (k < 4) lignes(moi);
  };
  cv.onpointerdown = e => poser(e.offsetX / cv.clientWidth * RL, e.offsetY / cv.clientHeight * RH);
  const h = Alea(S.graine + 77); cv.onkeydown = e => { if (e.key == 'Enter' || e.key == ' ') { e.preventDefault(); poser(h.ent(6, RL - 6), h.ent(8, SOL - 20)) } };
  if (F.et.length == 4 && !F.depart) { F.et.pop(); F.sol = 3 } // reprise au milieu de la scène
  lignes([F.et.length ? '' : 'Qu’est-ce que tu vois ?', 'voix']); peindre(); boucle = requestAnimationFrame(avancer);
  const aider = () => { if (!F.et.length) minuterie = setTimeout(() => lignes(['Qu’est-ce que tu vois ?', 'voix'], ['Touche le noir.', 'pale']), 7000 * rythme) };
  if (F.petite == null || F.venue) return aider();
  // l'étoile inventée arrive sans qu'on la pose
  minuterie = setTimeout(() => { F.venue = true; Son.etoile(5); sauver(); lignes(...PETITE[F.petite].map(t => [t, 'voix'])); minuterie = setTimeout(() => { if (!F.et.length) lignes(['Et autour ?', 'voix']); aider2() }, 5000 * rythme) }, 3200 * rythme);
  const aider2 = () => { if (!F.et.length) minuterie = setTimeout(() => lignes(['Et autour ?', 'voix'], ['Touche le noir.', 'pale']), 6000 * rythme) };
}
function dessinerRoute(ctx, F) {
  const px = (x, y, c, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h) };
  px(0, 0, '#0a0a09', RL, RH);
  // le ciel suit de loin, et ne finit jamais
  F.et.forEach(([x, y], k) => { const q = mod(x - F.x * .12, RL), c = k % 5 == 2 ? '#d9a441' : k % 5 == 4 ? '#5f8fa8' : '#ece4c4'; px(q, y, c); if (k % 3 == 0) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) px(q + a, y + b, '#8b866f') });
  // la petite étoile ne suit pas le décor : elle suit la route
  if (F.venue) { const [x, y] = [[106, 26], [106, 30], [118, SOL - 22]][F.petite], vive = F.petite != 1 || F.etat != 'route' || performance.now() % 2600 < 1700; if (vive) { px(x, y, '#d9a441'); if (F.petite) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) px(x + a, y + b, '#8a6a30') } }
  if (!F.sol) return;
  const relief = x => SOL + 6 + 5 * Math.sin((x + 40) / 47) + 3 * Math.sin((x + 9) / 19) * Math.min(1, Math.abs(x) / 200);
  for (let i = 0; i < RL; i++) { const y = Math.round(relief(i + F.x)); px(i, y, '#2b2a24', 1, RH - y); px(i, y, '#4a483c') }
  const la = x => x - F.x, pose = x => Math.round(relief(x));
  if (F.sol > 0) { const x = la(46), y = pose(46); px(x, y - 9, '#8b866f', 1, 9); px(x, y - 5, '#8b866f', 6, 1); px(x + 5, y - 5, '#8b866f', 1, 5) }
  if (F.sol > 1) { const x = la(26), y = pose(26); px(x, y - 14, '#8b866f', 2, 14); const r = Alea(7); for (let k = 0; k < 70; k++) { const a = r() * 6.28, d = Math.sqrt(r()) * 11; px(x + 1 + Math.cos(a) * d, y - 20 + Math.sin(a) * d * .8, k % 3 ? '#ece4c4' : '#c8553d') } }
  if (F.sol > 2) { const o = F.depart ? 3 : 0; for (const x of [84, 98]) px(la(x), pose(x) - 11, '#8b866f', 2, 11); for (let k = 0; k < 6; k++) px(la(86 + k * 2), pose(90) - 8, '#8b866f', 1, o ? 2 : 7) }
  if (F.sol > 3) for (let i = 0; i < RL; i++) { const x = i + F.x; if (x > 50 && Math.floor(x / 5) % 2 == 0) px(i, pose(x) + 5, '#8b866f') }
  if (F.sol > 3) { const a = Math.min(74, 58 + F.x * .5); for (const d of [0, 6]) { const y = pose(a + d + F.x) - 4; px(a + d - 1, y - 1, '#d9a44155', 4, 4); px(a + d, y, '#ece4c4', 2, 2) } }
}
