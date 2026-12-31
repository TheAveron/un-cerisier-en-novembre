// Affichage et gestes. Toutes les décisions sont prises dans regles.js.
const CLE = 'atlas-coupole';
const $ = id => document.getElementById(id);
let S = null, page = 'atlas', outil = 'cmp', o, suivi = null, horloge = 0, choisi, lien = {}, nouvelle = false;
try { S = chargerPartie(localStorage.getItem(CLE)) } catch { /* stockage indisponible */ }
S ||= nouvellePartie(Math.floor(Math.random() * 2 ** 31));
reprendrePrologue(S);
const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify(S)) } catch { /* partie non gardée */ } };
const dire = t => { $('msg').textContent = t };
const Z = () => S.z[S.cur];

function el(tag, parent, texte, props) { const e = document.createElement(tag); if (texte) e.textContent = texte; Object.assign(e, props); parent.append(e); return e }
function bouton(p, t, f, appuye, inactif) {
  const b = el('button', p, t, { type: 'button', onclick: f, disabled: !!inactif });
  b.dataset.nom = t;
  if (appuye !== undefined) b.setAttribute('aria-pressed', !!appuye);
  return b;
}
const rang = (p = $('vue')) => el('div', p, '', { className: 'rang' });
const titre = t => el('h2', $('vue'), t);
const para = (t, c = '') => el('p', $('vue'), t, { className: c });

// --- navigation ------------------------------------------------------------
function nav() {
  const n = $('nav'); n.replaceChildren();
  const l = [['atlas', 'Atlas'], ['obs', 'Secteur ' + nomSecteur(S.cur)]];
  if (!enPrologue(S)) l.push(['tel', 'Télescope']);
  l.push(['carnet', 'Carnet']);
  for (const [k, t] of l) { const b = bouton(n, t, () => aller(k), undefined, k == 'obs' && !enPrologue(S) && !S.sortie?.visites.includes(S.cur)); if (page == k || page == 'mos' && k == 'atlas') b.setAttribute('aria-current', 'page') }
  if (!enPrologue(S)) el('span', n, `${S.d} données · ${S.rep} réputation`, { className: 'pale' });
}
function aller(k, message) {
  arreter(); quitterAppel(); cancelAnimationFrame(boucle); page = k; $('vue').replaceChildren(); $('vue').onclick = null;
  document.body.classList.toggle('noir', NOIRES.includes(k)); nav();
  ({ appel: pageAppel, route: pageRoute, vide: pageVide, atlas: pageAtlas, mos: pageMosaique, obs: () => observer_(), tel: pageTelescope, carnet: pageCarnet })[k]();
  if (message !== undefined) dire(message);
}
const arreter = () => { clearInterval(horloge); horloge = 0 };

// --- atlas -----------------------------------------------------------------
function pageAtlas() {
  choisi ??= enPrologue(S) ? PROLOGUE[S.etape] : S.cur;
  const cat = catalogue(S), fin = S.z.filter(termine).length;
  dire(S.fin ? `Grande énigme résolue à l’expédition ${S.fin.exp}. ${fin}/${NB} secteurs terminés.` : `${cat.length} découverte${cat.length > 1 ? 's' : ''}, ${fin}/${NB} secteurs terminés.`);
  bandeauAppel();
  if (!enPrologue(S)) calendrier();
  if (S.recit.demande && !S.recit.demande.fait) para(`La voix t’a demandé ${DEMANDES[S.recit.demande.id].note}.`);
  carte();
  if (!enPrologue(S)) bouton(rang(), 'Mosaïque', () => aller('mos'));
  if (!lien.trace) panneauSecteur();
  if (!enPrologue(S)) { inconnus(); liens(cat); enigme() }
  if (S.journal.length) { titre('Journal'); const u = el('ul', $('vue')); for (const j of S.journal.slice(0, 6)) el('li', u, j.t) }
  titre('Partie');
  const ext = rang();
  bouton(ext, 'Exporter', () => { const a = el('a', document.body, '', { href: URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' })), download: `atlas-${nomMois(S.mois)}-annee-${Math.floor(S.mois / 12) + 1}.json` }); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); dire('Partie exportée dans un fichier.') });
  bouton(ext, 'Copier', async () => { try { await navigator.clipboard.writeText(JSON.stringify(S)); dire('Partie copiée. Colle-la dans une note pour la garder.') } catch { dire('La copie est refusée ici. Essaie Exporter.') } });
  const imp = el('details', $('vue')); el('summary', imp, 'Reprendre une partie exportée');
  const reprendre = t => {
    const N2 = chargerPartie(t); if (!N2) return dire('Ce contenu n’est pas une partie lisible. Rien n’a changé.');
    S = N2; reprendrePrologue(S); oublierEtoiles(); choisi = undefined; suivi = null; lien = {}; mos.choix = []; vignettes = {}; outil = 'cmp'; sauver(); aller('atlas', 'Partie reprise. Elle remplace celle qui était ouverte.');
  };
  const fic = el('input', el('label', imp, 'Depuis un fichier '), '', { type: 'file', accept: '.json,application/json' }); fic.onchange = async () => { if (fic.files[0]) reprendre(await fic.files[0].text()) };
  const zone = el('textarea', el('label', imp, 'Ou colle ici la partie copiée '), '', { rows: 2 }); bouton(rang(imp), 'Reprendre cette partie', () => reprendre(zone.value));
  { const b = bouton(rang(), 'Son', () => { Son.regler(!Son.actif()); b.setAttribute('aria-pressed', Son.actif()); if (Son.actif() && appelPret(S)) Son.sonner() }, Son.actif()) }
  const b = bouton(rang(), nouvelle ? 'Confirmer : tout effacer' : 'Nouvelle partie', () => {
    if (!nouvelle) { nouvelle = true; b.textContent = 'Confirmer : tout effacer'; return }
    nouvelle = false; S = nouvellePartie(Math.floor(Math.random() * 2 ** 31)); oublierEtoiles(); choisi = undefined; suivi = null; lien = {}; mos.choix = []; vignettes = {}; outil = 'cmp'; sauver(); aller('appel');
  });
}
const majuscule = t => t[0].toUpperCase() + t.slice(1);
// Mois, régions et temps : tout ce qu'il faut pour préparer le départ.
function calendrier() {
  const s = SAISONS[saison(S.mois)], suite = SAISONS[saison(S.mois + 3 - (S.mois + 1) % 3)], t = TEMPS[meteo(S)], d = el('div', $('vue'), '', { className: 'fiche' });
  const nom = q => S.reg[q] ? REGIONS[q].nom : `${REGIONS[q].nom} (fermée)`;
  el('p', d, `${majuscule(nomMois(S.mois))}, année ${Math.floor(S.mois / 12) + 1} · ${s.nom}. ${s.texte}`);
  el('p', d, `↑ Au plus haut, moins de grain : ${nom(s.haut)}. ↓ Sous l’horizon jusqu’en ${nomMois(lever(S, s.couche))} : ${nom(s.couche)}. Ensuite, ce sera ${nom(suite.couche)}.`, { className: 'pale' });
  if (numero(S) >= PREMIERE_METEO) el('p', d, `${t.nom}. ${t.texte}`);
  if (!S.sortie && numero(S) + 1 >= PREMIERE_METEO) el('p', d, `Prévision pour ${nomMois(S.mois + 1)} : ${TEMPS[meteo(S, 1)].nom.toLowerCase()}.`, { className: 'pale' });
}
function carte() {
  const m = el('div', $('vue'), '', { className: 'carte' });
  S.z.forEach((z, i) => {
    const ok = accessible(S, i), l = z.p.filter(p => confirme(p) && !NATURES[p.n].parasite), att = ok && attendPiece(S, z), cand = z.p.some(p => p.f?.st == 'candidat');
    const t = !z.open ? '' : !ok ? '▒' : l.map(p => NATURES[p.n].signe).join('') + (cand ? '?' : '') + (att ? '◇' : '') + (termine(z) ? '★' : '');
    const b = bouton(m, z.open ? nomSecteur(i) + ' ' + t : '', () => { if (lien.trace) return choisirLien(i); choisi = i; aller('atlas'); m.isConnected || document.querySelectorAll('.carte button')[i].focus({ preventScroll: true }) });
    b.className = `${z.reg} ${ok && couchee(S, z.reg) ? 'couche' : ''} ${!enPrologue(S) && SAISONS[saison(S.mois)].haut == z.reg ? 'haut' : ''} ${!z.open ? 'inconnu' : !ok ? 'ferme' : z.vu ? 'visite' : ''} ${(lien.trace ? lien.i == i || lien.j == i : choisi == i) ? 'choisi' : ''}`;
    b.setAttribute('aria-label', `${nomSecteur(i)}, ${z.open ? REGIONS[z.reg].nom : 'inconnu'}${ok && l.length ? ', ' + l.map(p => NATURES[p.n].nom).join(', ') : ''}${termine(z) ? ', terminé' : att ? ', attend une pièce' : ''}${ok && couchee(S, z.reg) ? ', sous l’horizon' : ''}`);
    if (!lien.trace && choisi == i) b.setAttribute('aria-pressed', 'true'), b.style.cssText = 'background:none;color:inherit';
  });
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${COL} ${LIG}`); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
  const trait = (a, b, c, w = .05, tirets = '') => { const t = document.createElementNS(ns, 'line'); for (const [k, v] of Object.entries({ x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: c, 'stroke-width': w, 'stroke-dasharray': tirets })) t.setAttribute(k, v); svg.append(t); return t };
  const c = i => lieu(i).map(v => v + .5);
  for (const l of S.liens) trait(c(l.a.i), c(l.b.i), { traj: '#ece4c4', orig: '#5f8fa8', cause: '#c8553d' }[l.type]);
  // chaque lentille ne montre que l'amorce de son axe : au joueur de le prolonger
  for (const q of lentilles(S)) { const [a, b] = vecteur(q.o.cap), [x, y] = c(q.i); trait([x - a * .48, y - b * .48], [x + a * .48, y + b * .48], '#d9a441', .09) }
  for (const [k, l] of Object.entries(S.formes)) for (const i of l) { const [x, y] = lieu(i); trait([x + .15, y + .93], [x + .85, y + .93], k == 'onde' ? '#c8553d' : '#5f8fa8', .06) }
  if (lien.trace) {
    for (const q of catalogue(S)) if (estMobile(q.o) || q.o.n == 'coq') {
      const [a, b] = vecteur(q.o.cap), [x, y] = c(q.i), k = q.o.n == 'coq' ? '#c8553d' : '#ece4c4', f = [x + a * .42, y + b * .42];
      trait([x, y], f, k, .05); for (const s of [150, -150]) { const [u, v] = vecteur(q.o.cap + s); trait(f, [f[0] + u * .16, f[1] + v * .16], k, .05) }
    }
    if (lien.i != null && lien.j != null) trait(c(lien.i), c(lien.j), '#d9a441', .07);
    glisserLien(m, trait, c);
  }
  m.append(svg);
}
function panneauSecteur() {
  const i = choisi, z = S.z[i], v = $('vue');
  titre(`${nomSecteur(i)}${z.open ? ' · ' + REGIONS[z.reg].nom : ''}`);
  if (!z.open) para('Rien n’est encore connu ici. Une découverte dans un secteur voisin l’ouvrira.', 'pale');
  else if (!accessible(S, i)) para(`${REGIONS[z.reg].texte} Il faut ${REGIONS[z.reg].rep} de réputation.`);
  else {
    const t = indices(S, z);
    para(`${REGIONS[z.reg].texte} ${termine(z) ? 'Secteur terminé.' : t.join(' · ') + '.'}`);
    if (couchee(S, z.reg)) para(`Sous l’horizon jusqu’en ${nomMois(lever(S, z.reg))}.`);
    if (z.p.some(p => p.par && !p.cache && confirme(p) && !p.f.dist)) para(distanceMesurable(z) ? 'Deux saisons opposées sont archivées : la distance se mesure dans les filtres.' : z.arch.length ? `Archives : ${z.arch.map(s => SAISONS[s].nom.toLowerCase()).join(', ')}. Pour une distance, revenir en ${saisonsUtiles(z).map(s => SAISONS[s].nom.toLowerCase()).join(' ou ')}.` : '', 'pale');
    const att = z.p.filter(p => p.f && !confirme(p)).length; if (att) para(`Détails repérés sans conclusion : ${att}.`);
    for (const p of z.p) if (confirme(p) && !NATURES[p.n].parasite) para(`${NATURES[p.n].signe} ${NATURES[p.n].nom} : ${resumer(p)}`, 'pale');
  }
  const r = rang(v);
  if (accessible(S, i) && (enPrologue(S) || S.sortie)) {
    const deja = S.sortie?.visites.includes(i), plein = couchee(S, z.reg) || !enPrologue(S) && !deja && S.sortie.visites.length >= visites(S);
    bouton(r, 'Observer', () => { const q = entrer(S, i); if (!q.ok) return dire(q.msg); suivi = null; sauver(); aller('obs') }, undefined, plein);
  }
  if (enPrologue(S)) return;
  if (S.sortie) {
    bouton(r, 'Rentrer', () => { rentrer(S); sauver(); aller('atlas', `De retour à la coupole. ${majuscule(nomMois(S.mois))} commence.`) });
    el('span', r, `Expédition ${S.exp - 1} : ${S.sortie.visites.length}/${visites(S)} secteurs`, { className: 'pale' });
  } else {
    bouton(r, 'Partir en expédition', () => { partir(S); sauver(); aller('atlas', `Expédition ${S.exp - 1}. Choisis jusqu’à ${visites(S)} secteurs.`) });
    bouton(r, 'Laisser passer un mois', () => { attendre(S); sauver(); aller('atlas', `${majuscule(nomMois(S.mois))} commence.`) });
    el('span', r, 'Monté : ' + (Object.values(S.monte).filter(Boolean).map(k => PIECES[k].nom).join(', ') || 'rien'), { className: 'pale' });
  }
}
// Le tableau d'enquête : on trace d'un secteur à l'autre, puis on dit pourquoi.
function liens(cat) {
  if (cat.length < 2) return;
  titre('Relier deux découvertes');
  const r = rang();
  bouton(r, lien.trace ? 'Arrêter de tracer' : 'Tracer un lien', () => { lien = lien.trace ? {} : { trace: true }; aller('atlas', lien.trace ? 'Sur la carte, glisse d’un secteur à l’autre, ou touche-les l’un après l’autre.' : undefined); if (lien.trace) document.querySelector('.carte').scrollIntoView({ block: 'center' }) }, lien.trace);
  if (!lien.trace) { para(`${S.liens.length} lien${S.liens.length > 1 ? 's' : ''} établi${S.liens.length > 1 ? 's' : ''}.`, 'pale'); return }
  para('Les flèches claires montrent le cap des mobiles, les rouges le côté vif des restes d’explosion.', 'pale');
  if (lien.i == null) return;
  const choix = (nom, i, cle) => {
    const l = cat.filter(q => q.i == i); if (l.length == 1) lien[cle] = l[0].k;
    para(`${nom} ${nomSecteur(i)}`); const r = rang();
    for (const q of l) bouton(r, `${NATURES[q.o.n].signe} ${NATURES[q.o.n].nom} · ${resumer(q.o)}`, () => { lien[cle] = q.k; aller('atlas', '') }, lien[cle] == q.k);
  };
  choix('De', lien.i, 'k');
  if (lien.j == null) return;
  choix('Vers', lien.j, 'l');
  const n = distance(lien.i, lien.j);
  para(`Ce trait suit le cap ${Math.round(capVers(lien.i, lien.j))}°, sur ${n} secteur${n > 1 ? 's' : ''}.`);
  const t = rang();
  for (const [k, q] of Object.entries(LIENS)) bouton(t, q.nom, () => {
    const u = lier(S, k, { i: lien.i, k: lien.k }, { i: lien.j, k: lien.l });
    if (u.ok) lien = { trace: true };
    sauver(); aller('atlas', u.msg);
  }, undefined, lien.k == null || lien.l == null);
  para(`Hypothèses fausses encore permises : ${S.essais}.`, 'pale');
}
function choisirLien(i, j) {
  const a = i => S.z[i].p.some(o => confirme(o) && !NATURES[o.n].parasite);
  if (!a(i) || j != null && !a(j)) return dire('Aucune découverte confirmée dans ce secteur.');
  if (j == null && lien.i != null && lien.j == null && lien.i != i) [i, j] = [lien.i, i];
  if (i === j) j = null;
  const garde = i == lien.i ? lien.k : null;
  lien = { trace: true, i, j, k: garde, l: null };
  aller('atlas', j == null ? `Départ en ${nomSecteur(i)}. Touche le secteur d’arrivée.` : `De ${nomSecteur(i)} à ${nomSecteur(j)}. Quel lien les unit ?`);
}
function glisserLien(m, trait, c) {
  let d = null, dernier = null, ligne = null;
  const cible = e => { const b = document.elementFromPoint(e.clientX, e.clientY)?.closest('.carte button'); return b ? [...m.querySelectorAll('button')].indexOf(b) : -1 };
  m.classList.add('trace');
  m.addEventListener('pointerdown', e => { d = cible(e); dernier = d });
  m.addEventListener('pointermove', e => { if (d == null || d < 0) return; const i = cible(e); if (i < 0 || i == dernier) return; dernier = i; ligne?.remove(); ligne = i == d ? null : trait(c(d), c(i), '#d9a441', .07) });
  window.addEventListener('pointerup', function fin(e) { if (!m.isConnected) return window.removeEventListener('pointerup', fin); const i = cible(e), a = d; d = null; if (a != null && a >= 0 && i >= 0 && i != a) choisirLien(a, i) });
}

// --- mosaïque --------------------------------------------------------------
let mos = { lo: 0, hi: 100, choix: [] }, vignettes = {};
function pageMosaique() {
  const vus = S.z.map((z, i) => i).filter(i => S.z[i].vu);
  dire('Tous les clichés observés, côte à côte.');
  bouton(rang(), 'Retour à la carte', () => aller('atlas'));
  const m = el('div', $('vue'), '', { className: 'carte mosaique' });
  const cv = el('canvas', m, '', { width: COL * NM, height: LIG * NM }); cv.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < NB; i++) {
    const b = bouton(m, '', () => { mos.choix = mos.choix.includes(i) ? mos.choix.filter(j => j != i) : [...mos.choix, i]; b.setAttribute('aria-pressed', mos.choix.includes(i)); compte() }, mos.choix.includes(i), !S.z[i].vu);
    b.setAttribute('aria-label', nomSecteur(i));
  }
  const peindre = () => {
    const x = cv.getContext('2d'), im = x.createImageData(COL * NM, LIG * NM), eq = pieces(S), sig = JSON.stringify(eq);
    for (const i of vus) {
      const v = vignettes[S.graine + sig + i] ??= vignette(S.z[i], eq, S), [a, b] = lieu(i), lo = mos.lo / 400, e = Math.max(.01, mos.hi / 200 - lo);
      for (let k = 0; k < NM * NM; k++) { const p = ((b * NM + (k / NM | 0)) * COL * NM + a * NM + k % NM) * 4, q = Math.round(Math.max(0, Math.min(1, (v[k] - lo) / e)) * 5) / 5; for (let c = 0; c < 3; c++) im.data[p + c] = NOIR[c] * (1 - q) + ENCRE[c] * q; im.data[p + 3] = 255 }
    }
    x.putImageData(im, 0, 0);
  };
  for (const [t, k, min, max] of [['Noir', 'lo', 0, 60], ['Blanc', 'hi', 10, 100]]) { const l = el('label', $('vue'), t), i = el('input', l); Object.assign(i, { type: 'range', min, max }); i.value = mos[k]; i.oninput = () => { mos[k] = +i.value; peindre() } }
  const n = para(''), compte = () => { n.textContent = mos.choix.length ? `Tracé : ${mos.choix.map(nomSecteur).join(', ')}` : 'Touche les secteurs qu’une même forme traverse, puis dis ce qu’elle est.' };
  compte();
  const r = rang();
  for (const [k, g] of Object.entries(GEANTS)) bouton(r, g.nom + (S.formes[k] ? ' ✓' : ''), () => { const q = declarer(S, k, mos.choix); if (q.ok) mos.choix = []; sauver(); aller('mos', q.msg) }, undefined, S.formes[k]).title = g.texte;
  bouton(r, 'Effacer le tracé', () => { mos.choix = []; aller('mos') });
  para(`Au moins quatre secteurs qui se touchent. Hypothèses fausses encore permises : ${S.essais}.`, 'pale');
  peindre();
}
// Le joueur compare les inconnus et écrit leur règle.
function inconnus() {
  const l = inconnusTrouves(S), I = S.inconnu; if (!I || !l.length || lien.trace) return;
  titre('L’inconnu');
  if (I.resolu) return void para(`Ta règle : ${TRAITS[I.regle].page}`);
  const u = el('ul', $('vue')); for (const q of l) el('li', u, `${nomSecteur(q.i)}, ${REGIONS[S.z[q.i].reg].nom} : ${resumer(q.o)}`);
  if (l.length < ASSEZ) return void para(l.length == 1 ? 'Un seul exemplaire. Il en faut trois pour comparer.' : 'Deux exemplaires. Il en faut trois pour comparer.', 'pale');
  para('Qu’ont-ils tous en commun ? Leurs secteurs et leurs dossiers suffisent pour le savoir.');
  const r = rang(); for (const [k, t] of Object.entries(TRAITS)) bouton(r, t.dit, () => { const q = ecrireRegle(S, k); sauver(); aller('atlas', q.msg) });
  para(`Hypothèses fausses encore permises : ${S.essais}.`, 'pale');
}
function enigme() {
  const n = lentilles(S).length; if (!n) return;
  titre('La grande énigme');
  if (S.fin) { para(`Tous les axes se croisent en ${nomSecteur(S.enigme.cible)}. Il n’y a rien à y voir.`); return void bouton(rang(), 'Regarder encore', () => aller('vide')) }
  para(n < 3 ? `${n} lentille${n > 1 ? 's' : ''}. Leurs arcs s’étirent chacun dans un axe, tracé sur la carte.` : 'Trois axes au moins sont connus. Choisis sur la carte le secteur où ils se croisent.');
  if (n >= 3) bouton(rang(), `Désigner ${nomSecteur(choisi)}`, () => { const q = designer(S, choisi); sauver(); q.ok ? aller('vide') : aller('atlas', q.msg) }, undefined, S.enigmeEssai >= S.exp);
}

// --- télescope et carnet -----------------------------------------------------
function pageTelescope() {
  dire(S.sortie ? 'En expédition : le montage ne change qu’au retour.' : 'Une seule pièce par emplacement.');
  for (const [e, nom] of Object.entries(EMPLACEMENTS)) {
    titre(nom);
    for (const [k, p] of Object.entries(PIECES)) if (p.ou == e) {
      const n = S.possede[k] || 0, prix = prixPiece(S, k), r = rang();
      if (n) bouton(r, S.monte[e] == k ? 'Montée' : 'Monter', () => { monter(S, k); sauver(); aller('tel') }, S.monte[e] == k, S.sortie).setAttribute('aria-label', `${p.nom}, ${S.monte[e] == k ? 'montée' : 'monter'}`);
      if (prix) bouton(r, n ? `Améliorer (${prix})` : `Acheter (${prix})`, () => { acheter(S, k); sauver(); aller('tel') }, undefined, S.d < prix).setAttribute('aria-label', `${n ? 'Améliorer' : 'Acheter'} ${p.nom}, ${prix} données`);
      el('span', r, p.nom + (n > 1 ? ' II' : ''));
      para((n ? p.effet[n - 1] : p.effet[0]) + (n == 1 ? ` Ensuite : ${p.effet[1].toLowerCase()}` : ''), 'pale');
    }
  }
}
function pageCarnet() {
  dire('Les cas connus. Le carnet s’épaissit avec les outils.');
  const l = naturesConnues(S), trouves = new Set(S.z.flatMap(z => z.p.filter(confirme).map(p => p.n)));
  for (const [t, f] of [['Découvertes', false], ['Fausses pistes', true]]) {
    titre(t); const d = el('dl', $('vue'));
    for (const n of l) if (!!NATURES[n].parasite == f) { el('dt', d, `${NATURES[n].signe} ${NATURES[n].nom}${trouves.has(n) ? ` ✓ ${maitrisee(S, n) ? 'maîtrisé' : compteNature(S, n) + '/' + MAITRISE}` : ''}`); el('dd', d, n == 'inc' && S.inconnu?.resolu ? TRAITS[S.inconnu.regle].page + ' Sans nom.' : NATURES[n].regle) }
  }
  if (!enPrologue(S)) { titre('Liens'); const d = el('dl', $('vue')); for (const q of Object.values(LIENS)) { el('dt', d, q.nom); el('dd', d, q.texte) }
    el('dt', d, 'Distance d’un nuage de gaz'); el('dd', d, 'Dans les filtres, mesure à la règle son décalage entre deux saisons opposées. Chaque visite archive un cliché : reviens six mois plus tard. Un grand décalage : il est proche. 5 px : 200 années-lumière.');
    para('Les caps se lisent comme sur une boussole : 0° en haut, 90° à droite.', 'pale') }
  relire();
  if (!enPrologue(S)) {
    titre('Catalogue');
    const c = catalogue(S).map(q => `${nomSecteur(q.i)} · ${NATURES[q.o.n].nom} : ${resumer(q.o)}`), l = el('label', $('vue'), 'Rechercher un secteur, une nature, un gaz, une distance… '), i = el('input', l, '', { type: 'search' }), u = el('ul', $('vue'));
    const brut = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    (i.oninput = () => { const m = brut(i.value).split(/\s+/).filter(Boolean), t = c.filter(x => m.every(q => brut(x).includes(q))); u.replaceChildren(); for (const x of t) el('li', u, x); if (!t.length) el('li', u, 'Rien à ce nom.') })();
  }
  titre('Signes de la carte'); para('★ secteur terminé · ◇ attend une pièce · ? candidat à confirmer · ▒ région fermée · estompé : sous l’horizon', 'pale');
}

// --- observation -------------------------------------------------------------
let memo = {}, montre = '', clignote = 0;
function observer_(garde) {
  const l = outilsSecteur(S, Z()), v = $('vue');
  if (!garde || !l.includes(outil)) { if (!l.includes(outil)) outil = l[0]; o = null }
  arreter(); memo = {}; v.replaceChildren();
  if (!l.length) {
    dire('Le télescope n’a pas la pièce qu’il faut pour ce secteur.');
    return void para(`Il demande : ${Z().outils.map(k => k == 'fil' ? PIECES.roue.nom : PIECES.photo.nom).join(', ')}.`);
  }
  const pr = GUIDES[S.cur] ? {} : S.prefs;
  o ??= { nuit: outil == 'fil' ? POSE + saison(S.mois) : 0, diff: 0, lo: pr.lo ?? 0, hi: pr.hi ?? 100, lisse: pr.lisse ?? 0, pile: pr.pile ?? 0, mx: -9, my: -9, taille: 4, orient: 0, poids: [...(pr.poids || [100, 0, 0])], geste: outil == 'mas' ? 'masque' : outil == 'cou' ? 'viser' : 'signaler', a: null, trait: null, curseur: null, vise: null, ref: null, ta: null };
  if (!Z().p[suivi]?.f) { const l = Z().p.map((p, k) => k).filter(k => Z().p[k].f && !confirme(Z().p[k])); suivi = GUIDES[S.cur] && l.length == 1 ? l[0] : null }
  const r = rang();
  for (const k of l) bouton(r, OUTILS[k], () => { outil = k; o = null; observer_() }, k == outil);
  el('div', v, '', { id: 'guide' });
  const cv = el('canvas', v, '', { id: 'c', width: N, height: N, tabIndex: 0 });
  cv.setAttribute('role', 'application'); cv.setAttribute('aria-label', 'Cliché du ciel. Flèches pour déplacer le curseur, Entrée pour toucher.');
  gestes(cv);
  if (outil == 'cou') { const c = el('canvas', v, '', { id: 'courbe', width: 160, height: 48 }); c.setAttribute('aria-label', 'Courbe de lumière'); c.dataset.nom = 'courbe'; c.onpointerdown = e => toucherCourbe(e.offsetX / c.clientWidth) }
  el('div', v, '', { id: 'reglages' }); el('div', v, '', { id: 'dossier' });
  const memento = el('details', v); el('summary', memento, 'Carnet'); { const d = el('dl', memento); for (const n of naturesConnues(S)) { el('dt', d, NATURES[n].nom); el('dd', d, NATURES[n].regle) } }
  reglages(); dossier(); dessiner();
  if (!garde) dire(termine(Z()) ? 'Secteur entièrement cartographié.' : 'Quelque chose échappe encore.' + (enPrologue(S) ? '' : ` Signalements : ${Z().sig}.`) + (meteo(S) != 'clair' ? ` ${TEMPS[meteo(S)].nom}.` : ''));
}
// --- guide -----------------------------------------------------------------
let conseil = null;
function majGuide() {
  const g = $('guide'); if (!g) return;
  document.querySelectorAll('.vise').forEach(e => e.classList.remove('vise'));
  const actif = GUIDES[S.cur] && !Z().p.every(confirme);
  conseil = actif && !S.sansGuide ? guide({ S, z: Z(), o, suivi }) : null;
  const cle = !actif ? '' : S.sansGuide ? 'non' : conseil ? conseil.phase + conseil.texte : '';
  if (g.dataset.cle !== cle) {
    g.dataset.cle = cle; g.replaceChildren();
    // on montre d'office, sauf le premier point mobile (à trouver soi-même) et les étapes facultatives
    montre = conseil?.points.length && conseil.phase != 'Facultatif' && !(S.cur == PROLOGUE[0] && conseil.phase == 'Repérer') ? cle : '';
    if (cle) {
      const f = el('div', g, '', { className: 'guide' });
      if (conseil) { const p = el('p', f, '', {}); p.setAttribute('aria-live', 'polite'); el('strong', p, conseil.phase + '. '); p.append(conseil.texte) }
      const r = rang(f);
      if (conseil?.points.length) bouton(r, 'Montre-moi', e => { montre = montre ? '' : cle; e.currentTarget.setAttribute('aria-pressed', !!montre); dessiner() }, !!montre);
      bouton(r, conseil ? 'Masquer l’aide' : 'Afficher l’aide', () => { S.sansGuide = !S.sansGuide; sauver(); dessiner() });
    }
  }
  if (!conseil) return;
  for (const b of conseil.boutons) document.querySelectorAll('#vue [data-nom]').forEach(e => { if (e.dataset.nom == b) e.classList.add('vise') });
}
const vueActuelle = () => ({ outil, nuit: o.nuit, masque: { x: o.mx, y: o.my, t: o.taille }, orient: o.orient, poids: o.poids });
function nuit(n) { o.nuit = n; ancrer(); if (suivi != null) { const p = Z().p[suivi], k = p.f.vu.length; observer(S, p, vueActuelle()); if (p.f.vu.length != k) { sauver(); dossier() } } dessiner(); majNuits() }
// Le masque suit l'étoile sur laquelle il a été posé.
function ancrer() { if (outil == 'mas' && o.ancre != null) [o.mx, o.my] = positionEcran(Z(), Z().p[o.ancre], o.nuit, equipement(S)) }
function majNuits() { document.querySelectorAll('[data-nuit]').forEach(b => b.setAttribute('aria-pressed', b.dataset.nuit == o.nuit)) }

// Contraste et filtres se gardent d'un secteur à l'autre.
function retenir() {
  if (GUIDES[S.cur]) return;
  if (outil == 'con') Object.assign(S.prefs, { lo: o.lo, hi: o.hi, lisse: o.lisse, pile: o.pile });
  if (outil == 'fil') S.prefs.poids = [...o.poids];
  sauver();
}
function reglages() {
  const d = $('reglages'), eq = equipement(S), z = Z(); d.replaceChildren();
  const bascule = (r, t, k) => { const b = bouton(r, t, () => { o[k] ^= 1; b.setAttribute('aria-pressed', !!o[k]); retenir(); dessiner() }, o[k]); return b };
  const curseur = (t, min, max, lit, ecrit, pas = 1, classe = '') => {
    const l = el('label', d, t, { className: classe }); l.dataset.nom = t.replace(' − / +', ''); const i = el('input', l); Object.assign(i, { type: 'range', min, max, step: pas }); i.value = lit(); i.oninput = () => { ecrit(+i.value); retenir(); dessiner() };
  };
  // gestes
  let r = rang(d);
  const g = { cmp: ['signaler', 'regle'], con: ['signaler', 'regle'], mas: ['masque', 'signaler', 'regle'], fil: ['signaler', 'pipette', 'regle'], cou: ['viser'] }[outil];
  const noms = { signaler: 'Signaler', regle: 'Règle', masque: 'Poser le masque', pipette: 'Relever', viser: 'Viser' };
  if (g.length > 1) for (const k of g) bouton(r, noms[k], () => { o.geste = k; o.a = null; o.trait = null; reglages(); dessiner() }, o.geste == k);
  $('c').className = o.geste == 'regle' ? 'regle' : '';
  if (['cmp', 'con', 'mas'].includes(outil)) {
    r = rang(d); el('span', r, 'Nuit');
    for (let n = 0; n < nbNuits(eq); n++) bouton(r, String(n + 1), () => { nuit(n) }, n == o.nuit).dataset.nuit = n;
    r.querySelectorAll('[data-nuit]').forEach(b => { b.dataset.nom = 'Nuit ' + (+b.dataset.nuit + 1); b.setAttribute('aria-label', b.dataset.nom) });
    if (outil == 'cmp') {
      const b = bouton(r, 'Alterner', () => { o.alterne = 1; if (horloge) arreter(); else horloge = setInterval(() => nuit((o.nuit + 1) % nbNuits(eq)), 480); b.setAttribute('aria-pressed', !!horloge); dessiner() }, !!horloge);
      if (eq.stable) bascule(r, 'Différence', 'diff');
      const cale = (t, nom, k, s) => { const b = bouton(r, t, () => { if (!o.nuit) return dire('La nuit 1 sert de repère. Cale les autres sur elle.'); const a = cales(z, eq)[o.nuit]; a[k] += s; sauver(); dessiner(); dire(`Nuit ${o.nuit + 1} : décalage ${a.x}, ${a.y}${a.r ? `, rotation ${a.r * PAS_ROT}°` : ''}.`) }); b.setAttribute('aria-label', nom); b.dataset.nom = nom };
      r = rang(d);
      if (!eq.stable) { cale('←', 'Glisser à gauche', 'x', 1); cale('→', 'Glisser à droite', 'x', -1); cale('↑', 'Glisser en haut', 'y', 1); cale('↓', 'Glisser en bas', 'y', -1) }
      if (z.reg == 'H' && !(eq.stable > 1)) { cale('⟲', 'Tourner à gauche', 'r', 1); cale('⟳', 'Tourner à droite', 'r', -1) }
      if (eq.stable) { const t = () => z.off.slice(1, nbNuits(eq)).map((_, k) => decalage(z, k + 1, eq)).map((q, k) => `n${k + 2} ${q.x}, ${q.y}`).join(' · '); el('span', r, 'Décalages corrigés : ' + t(), { className: 'pale' }) }
    }
  }
  if (outil == 'con') { r = rang(d); bascule(r, 'Lisser', 'lisse'); bascule(r, 'Empiler les nuits', 'pile'); curseur('Noir', 0, 90, () => o.lo, v => o.lo = v); curseur('Blanc', 5, 100, () => o.hi, v => o.hi = v) }
  if (outil == 'mas') { curseur('Taille du masque', 1, 12, () => o.taille, v => o.taille = v); curseur('Orientation du tube', 0, 90, () => o.orient, v => o.orient = v, 15) }
  if (outil == 'fil') { r = rang(d); el('span', r, 'Archives');
    for (const s of [...z.arch].sort()) bouton(r, SAISONS[s].nom, () => nuit(POSE + s), POSE + s == o.nuit).dataset.nuit = POSE + s;
    if (!distanceMesurable(z)) el('span', r, `Distance : revenir en ${saisonsUtiles(z).map(s => SAISONS[s].nom.toLowerCase()).join(' ou ')}.`, { className: 'pale' }) }
  if (outil == 'fil') ['Hydrogène', 'Oxygène', 'Soufre'].forEach((t, c) => curseur(t + ' − / +', -150, 150, () => o.poids[c], v => o.poids[c] = v, 10, 'H' + c));
  if (outil == 'cou') {
    r = rang(d);
    bouton(r, 'Signaler cet astre', () => { if (!o.vise) return dire('Vise d’abord une étoile.'); const a = o.vise.astre; if (o.vise.k < 0 && Z().p.includes(a)) return dire('Rien d’anormal dans sa courbe.'); taper(a.x, a.y, 'signaler') });
  }
}

function dossier() {
  const d = $('dossier'), z = Z(); if (!d) return; d.replaceChildren();
  if (!enPrologue(S) && !termine(z)) bouton(rang(d), `Demander un indice (${Math.min(PRIX_INDICE, S.d)})`, () => { const q = demanderIndice(S, z); sauver(); nav(); dossier(); dessiner(); dire(q.msg) });
  // pendant le prologue, un secteur terminé mène directement au suivant
  const rangP = PROLOGUE.indexOf(S.cur);
  if (rangP >= 0 && rangP < S.etape && !S.sortie?.visites.length) {
    const i = PROLOGUE[rangP + 1];
    if (i === undefined) bouton(rang(d), 'Ouvrir l’atlas', () => aller('atlas'));
    else bouton(rang(d), `Secteur suivant : ${nomSecteur(i)}`, () => { entrer(S, i); choisi = i; suivi = null; sauver(); aller('obs') });
  }
  const l = z.p.map((p, k) => ({ p, k })).filter(q => q.p.f);
  if (!l.length) return;
  const r = rang(d); el('span', r, 'Détails');
  l.forEach((q, i) => bouton(r, `${i + 1}${confirme(q.p) ? ' ' + (NATURES[q.p.n].parasite ? '×' : NATURES[q.p.n].signe) : q.p.f.st == 'candidat' ? ' ?' : ''}`, () => { suivi = suivi == q.k ? null : q.k; dossier(); dessiner() }, suivi == q.k).dataset.nom = `détail ${i + 1}`);
  if (suivi == null) return;
  const p = z.p[suivi], f = el('div', d, '', { className: 'fiche' });
  if (confirme(p)) { el('p', f, `${NATURES[p.n].nom}${resumer(p) ? ' : ' + resumer(p) : ''}`); return }
  const u = el('ul', f);
  if (p.f.vu.length) el('li', u, 'Nuits regardées : ' + [...p.f.vu].sort().map(n => n + 1).join(', '));
  for (const m of p.f.m) el('li', u, m.t);
  if (p.f.faux.length) el('li', u, 'Écarté : ' + p.f.faux.map(n => NATURES[n].nom).join(', '));
  const lab = el('label', f, 'C’est… '); lab.dataset.nom = 'liste'; const s = el('select', lab); el('option', s, '—', { value: '' });
  for (const n of naturesConnues(S)) el('option', s, NATURES[n].nom + (maitrisee(S, n) ? ' (maîtrisé)' : ''), { value: n, disabled: p.f.faux.includes(n) });
  s.value = p.f.idee || ''; s.onchange = () => { p.f.idee = s.value; sauver() };
  const act = (fn) => () => {
    if (!s.value) return dire('Choisis d’abord une nature.');
    const e = S.etape, q = fn(S, p, s.value); sauver(); nav();
    dossier(); dessiner(); dire(q.msg + (e != S.etape ? ' ' + S.journal[0].t : ''));
  };
  const b = rang(f);
  if (!enPrologue(S)) bouton(b, 'Proposer', act(proposer), undefined, p.f.st != 'ouvert');
  bouton(b, 'Confirmer', act(confirmer), undefined, p.f.bloc >= S.exp && !enPrologue(S));
}

// --- gestes sur le cliché ------------------------------------------------------
function gestes(cv) {
  const pt = e => [e.offsetX / cv.clientWidth * N - .5, e.offsetY / cv.clientHeight * N - .5];
  let dep = null;
  cv.onpointerdown = e => { dep = pt(e); o.curseur = null; if (o.geste == 'regle') cv.setPointerCapture(e.pointerId) };
  cv.onpointermove = e => { if (dep && o.geste == 'regle') { const p = pt(e); if (Math.hypot(p[0] - dep[0], p[1] - dep[1]) > 2) { o.trait = [dep, p]; dessiner() } } };
  cv.onpointercancel = () => { dep = null };
  cv.onpointerup = e => {
    if (!dep) return; const p = pt(e), d = dep; dep = null;
    if (o.geste == 'regle' && Math.hypot(p[0] - d[0], p[1] - d[1]) > 2) { o.a = null; poserRegle(...d); poserRegle(...p) } else taper(...p);
  };
  cv.onkeydown = e => {
    const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (m) { e.preventDefault(); const p = e.shiftKey ? 5 : 1; o.curseur ??= [N / 2, N / 2]; o.curseur = o.curseur.map((v, k) => Math.max(0, Math.min(N - 1, v + m[k] * p))); dessiner() }
    else if ((e.key == 'Enter' || e.key == ' ') && o.curseur) { e.preventDefault(); taper(...o.curseur) }
  };
}
function taper(x, y, geste = o.geste) {
  if (geste == 'masque') {
    const e = etoileVive(S, Z(), o.nuit, x, y);
    o.ancre = e ? e.k : null; [o.mx, o.my] = e ? e.p : [x, y];
    dessiner(); return dire(e ? 'Masque posé sur l’étoile.' : 'Aucune étoile éblouissante ici : le masque ne cache rien d’utile.');
  }
  if (geste == 'regle') return poserRegle(x, y);
  if (geste == 'pipette') { const q = relever(S, suivi == null ? null : Z().p[suivi], gazVu(), x, y, o.nuit); sauver(); dossier(); dessiner(); return dire(q.txt) }
  if (geste == 'viser') {
    const v = viser(S, x, y);
    if (!v) return dire('Aucune étoile ici.');
    if (v.faible) return dire('Trop pâle pour le photomètre.');
    marquerTestee(v.cle); v.c = courbe(Z(), v.astre, equipement(S)); o.ref = o.vise && o.vise.cle != v.cle ? o.vise : o.ref; o.vise = v; o.ta = null;
    const p = suivi == null ? null : Z().p[suivi];
    if (p && estV(p) && !confirme(p)) { noterCourbe(p, v); sauver(); dossier() }
    dire(o.ref ? 'Courbe claire : astre visé. Courbe sombre : astre précédent.' : 'La lumière de cet astre, heure par heure.');
    return dessiner();
  }
  const q = signaler(S, vueActuelle(), x, y);
  if (q.ok) { suivi = q.k; if (outil == 'cou' && o.vise) noterCourbe(Z().p[q.k], o.vise) }
  sauver(); dossier(); dessiner(); dire(q.msg);
}
function marquerTestee(c) { const z = Z(); z.testes ??= []; if (!z.testes.includes(c)) { z.testes.push(c); sauver() } }
function poserRegle(x, y) {
  if (equipement(S).fin > 1) [x, y] = accrocher(x, y);
  const p = { x, y, nuit: o.nuit };
  if (!o.a) { o.a = p; o.trait = [[x, y], [x, y]]; dessiner(); return dire({ cmp: 'Départ posé. Change de nuit, puis touche l’arrivée.', fil: 'Départ posé. Change de saison, puis touche l’arrivée.' }[outil] || 'Départ posé. Touche l’arrivée.') }
  const a = o.a; o.a = null; o.trait = [[a.x, a.y], [x, y]];
  const q = regler(S, suivi == null ? null : Z().p[suivi], vueActuelle(), a, p);
  sauver(); dossier(); dessiner(); dire(q.txt);
}
function accrocher(x, y) {
  let m = -9, r = [x, y];
  for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) { const v = memo.vue ? lire(memo.vue, x + i, y + j) : 0; if (v > m) { m = v; r = [Math.round(x) + i, Math.round(y) + j] } }
  return r;
}
function toucherCourbe(t) {
  if (!o.vise) return;
  const h = t * o.vise.c.length;
  if (o.ta == null || o.tb != null) { o.ta = h; o.tb = null; dessiner(); return dire('Départ posé sur la courbe.') }
  o.tb = h; const p = suivi == null ? null : Z().p[suivi], t2 = intervalle(S, p === o.vise.astre ? p : null, o.ta, h);
  sauver(); dossier(); dessiner(); dire(`Intervalle : ${t2}.` + (p === o.vise.astre ? '' : ' Astre non signalé, non inscrit.'));
}

// --- dessin --------------------------------------------------------------------
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const ENCRE = [236, 228, 196], NOIR = [10, 10, 9], TEINTES = [[200, 85, 61], [95, 143, 168], [217, 164, 65]];
function plaque(n) {
  const z = Z(), eq = equipement(S), couv = [];
  if (outil == 'mas') z.p.forEach((p, k) => { if (estC(p) && couvre(z, p, n, eq, vueActuelle().masque)) couv.push(k) });
  const cle = [n, couv, outil == 'mas' ? o.orient : 0].join('/'), m = memo.brut ??= {};
  return redresser(m[cle] ??= cliche(z, n, eq, S, couv, outil == 'mas' ? o.orient : 0, false, outil == 'fil'), alignement(z, n, eq));
}
const gazVu = () => (memo.gaz ??= {})[o.nuit] ??= calques(Z(), equipement(S), o.nuit);
function dessiner() {
  const cv = $('c'); if (!cv) return;
  const ctx = cv.getContext('2d'), im = ctx.createImageData(N, N), eq = equipement(S), z = Z();
  let v, gaz = null;
  if (outil == 'fil') { v = plaque(o.nuit); gaz = gazVu() }
  else if (outil == 'con' && o.pile) { const l = Array.from({ length: nbNuits(eq) }, (_, n) => plaque(n)); v = l[0].map((_, i) => l.reduce((t, q) => t + q[i], 0) / l.length) }
  else v = plaque(outil == 'cou' ? 0 : o.nuit);
  if (outil == 'cmp' && o.diff && o.nuit) { const a = plaque(0); v = v.map((q, i) => Math.abs(q - a[i]) * 1.5) }
  if (outil == 'con') { if (o.lisse) v = lisser(v); memo.vue = v; const lo = o.lo / 200, e = Math.max(.03, o.hi / 100 - lo); v = v.map(q => (q - lo) / e) }
  else memo.vue = v;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i; let q = v[k], c = ENCRE;
    if (outil == 'mas' && Math.hypot(i - o.mx, j - o.my) < o.taille) q = 0;
    if (gaz && q < .55) {
      const l = gaz.map((g, a) => g[k] * o.poids[a] / 100), plus = l.map(a => Math.max(0, a)), m = Math.max(...plus);
      c = plus.filter(a => a > m * .7 && a > .25).length > 1 ? ENCRE : TEINTES[plus.indexOf(m)];
      q = (m + l.reduce((t, a) => t + Math.min(0, a), 0)) * 1.25;
    }
    q = Math.max(0, Math.min(3, Math.floor(q * 3 + BAYER[j % 4 * 4 + i % 4] / 16))) / 3;
    for (let a = 0; a < 3; a++) im.data[k * 4 + a] = NOIR[a] * (1 - q) + c[a] * q;
    im.data[k * 4 + 3] = 255;
  }
  ctx.putImageData(im, 0, 0);
  const px = (x, y, c = '#d9a441') => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), 1, 1) };
  // coins autour des détails repérés
  let num = 0;
  z.p.forEach((p, k) => {
    if (!p.f) return; num++;
    if ((p.n == 'cos' || p.n == 'sat' || p.n == 'nua') && p.nuit != o.nuit) return;
    const [x, y] = positionEcran(z, p, outil == 'cou' ? 0 : o.nuit, eq).map(Math.round), d = Math.round(rayon(p)) + 1, c = suivi == k ? '#d9a441' : '#8b866f';
    for (const a of [-1, 1]) for (const b of [-1, 1]) for (let t = 0; t < 3; t++) { px(x + a * (d - t), y + b * d, c); px(x + a * d, y + b * (d - t), c) }
  });
  if (z.aide?.n > 2 && !z.p[z.aide.k]?.f) { const [x, y] = positionEcran(z, z.p[z.aide.k], outil == 'cou' ? 0 : o.nuit, eq), d = rayon(z.p[z.aide.k]) + 2; for (let t = 0; t < 40; t++) px(x + d * Math.cos(t * Math.PI / 20), y + d * Math.sin(t * Math.PI / 20), '#c8553d') }
  // photomètre : un tiret sous les étoiles mesurables, éteinte une fois la courbe vue
  if (outil == 'cou') {
    const s = seuilVif(z), l = [...etoiles(z).map((e, i) => ({ x: e.x, y: e.y, c: 'e' + i, ok: e.l >= s })), ...z.p.map((p, k) => ({ x: p.x, y: p.y, c: 'o' + k, ok: estV(p) }))];
    for (const e of l) if (e.ok) { const c = (z.testes || []).includes(e.c) ? '#4a483c' : '#5f8fa8'; for (const t of [-1, 0, 1]) px(e.x + t, e.y + 4, c) }
  }
  if (o.trait) { const [[a, b], [c, d]] = o.trait, n = Math.max(1, Math.round(Math.max(Math.abs(c - a), Math.abs(d - b)))); for (let t = 0; t <= n; t++) if (t % 2 == 0 || t == n) px(a + (c - a) * t / n, b + (d - b) * t / n) }
  if (outil == 'cou' && o.vise) { const { x, y } = o.vise.astre; for (const [a, b] of [[-4, 0], [4, 0], [0, -4], [0, 4], [-5, 0], [5, 0], [0, -5], [0, 5]]) px(x + a, y + b) }
  if (o.curseur && document.activeElement == cv) { const [x, y] = o.curseur; for (const t of [-3, -2, 2, 3]) { px(x + t, y, '#c8553d'); px(x, y + t, '#c8553d') } }
  majGuide();
  if (conseil && montre) {
    for (const [x, y] of conseil.points) if (conseil.points.length > 4) px(x, y); else for (let t = 0; t < 24; t++) { const a = t * Math.PI / 12; px(x + 5 * Math.cos(a), y + 5 * Math.sin(a), clignote ? '#d9a441' : '#c8553d') }
  }
  if (outil == 'cou') dessinerCourbe();
}
function dessinerCourbe() {
  const c = $('courbe'), x = c.getContext('2d'), W = c.width, H = c.height; x.fillStyle = '#0a0a09'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#2b2a24'; if (o.vise) for (let t = 0; t < o.vise.c.length; t += 12) x.fillRect(Math.round(t / o.vise.c.length * W), 0, 1, H);
  const trace = (v, k) => { if (!v) return; x.fillStyle = k; v.c.forEach((q, t) => x.fillRect(Math.round(t / v.c.length * W), Math.round(H - 4 - (q - .4) / 1.05 * (H - 8)), 2, 2)) };
  trace(o.ref, '#5f8fa8'); trace(o.vise, '#ece4c4');
  x.fillStyle = '#d9a441'; if (o.vise) for (const t of [o.ta, o.tb]) if (t != null) x.fillRect(Math.round(t / o.vise.c.length * W), 0, 1, H);
}
aller(!S.recit.n && enPrologue(S) && !S.z[PROLOGUE[0]].vu ? 'appel' : S.recit.fin && S.recit.fin.etat != 'fermee' ? 'route' : 'atlas');
setInterval(() => { if (montre && $('c')) { clignote ^= 1; dessiner() } }, 450);
