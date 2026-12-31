// Code : licence MIT (LICENSE). Textes de l’histoire : CC BY-NC-ND 4.0 (LICENSE-HISTOIRE).
// Le récit : une voix au téléphone. Aucune dépendance au navigateur.
// Règles d'écriture : personne ne nomme une émotion, personne n'explique, et rien n'indique
// qui est la voix ni qui est le joueur. Aucun accord ne trahit leur genre.
//
// Chaque appel est un générateur. Il émet :
//   ['voix', texte] · ['blanc'] un silence · ['note', texte] ce que voit le joueur
//   ['choix', [textes]] et reçoit le rang choisi. Un texte entre parenthèses n'est pas prononcé.
const voix = t => ['voix', t], BLANC = ['blanc'], note = t => ['note', t], choix = (...l) => ['choix', l];

const nouveauRecit = () => ({ n: 0, dernier: -9, mots: [], dits: [], demande: null, demandes: [], mensonge: null, reste: null, aveu: null, textes: [], fin: null, vu: {}, natures: [] });
const compter = (S, cle) => { const c = {}; for (const m of S.recit.mots) if (m[cle]) c[m[cle]] = (c[m[cle]] || 0) + 1; return c };
const plusDit = c => Object.entries(c).sort((a, b) => b[1] - a[1])[0] || [null, 0];

// Prend la phrase la moins montrée jusqu'ici, au hasard parmi les ex æquo. Rend son rang.
function moinsVue(R, r, cle, n) {
  const vu = (R.vu ??= {})[cle] ??= []; let m = Infinity, l = [];
  for (let i = 0; i < n; i++) { const v = vu[i] || 0; if (v < m) { m = v; l = [] } if (v == m) l.push(i) }
  const k = r.choix(l); vu[k] = (vu[k] || 0) + 1;
  for (let i = 0; i < n; i++) vu[i] ||= 0;
  return k;
}
const tournante = (R, r, cle, l) => l[moinsVue(R, r, cle, l.length)];
// Le joueur raconte une découverte avec ses propres mots.
function* raconter(S, r) {
  const R = S.recit; R.natures ||= [];
  // des objets de natures différentes, celles dont on n'a jamais parlé d'abord, puis les plus récents
  const l = [];
  for (const q of catalogue(S).filter(q => !R.dits.includes(q.i + '.' + q.k)).reverse().sort((a, b) => R.natures.filter(n => n == a.o.n).length - R.natures.filter(n => n == b.o.n).length))
    if (l.length < 3 && !l.some(p => p.o.n == q.o.n)) l.push(q);
  let q = null;
  if (l.length) {
    q = l[yield choix(...l.map(q => tournante(R, r, 'dire' + q.o.n, PAROLES[q.o.n].dire)))];
    R.dits.push(q.i + '.' + q.k); R.natures.push(q.o.n);
  } else { yield choix(...RIEN_DE_NEUF); yield voix('Il y en a bien une que tu regardes plus que les autres.') }
  yield voix(tournante(R, r, 'comment', COMMENT));
  return yield* decrire(S, r, q?.o);
}
function* decrire(S, r, o) {
  const R = S.recit, n = o ? o.n : '*'; let l = PAROLES[n].mots.map(([a, t, rep], i) => ({ a, t: t.replace('{per}', o?.per), rep, c: n + i }));
  if (o?.par && o.f.dist) { const [a, t, rep] = tournante(R, r, 'dist', MOTS_DISTANCE); l.push({ a, t: t.replace('{dist}', o.f.dist), rep, c: n + 'd' }) }
  const neuves = l.filter(m => !R.mots.some(q => q.t == m.t)); if (neuves.length > 3) l = neuves;
  // on peut toujours dire que c'est beau, et toujours insister : c'est ce que la voix remarquera
  const vu = (c) => ((R.vu ??= {}).mots ??= {})[c] || 0, dernier = R.mots.at(-1)?.a;
  const garde = l.filter(m => m.a == 'beau' || m.a == dernier), reste = melanger(r, l.filter(m => !garde.includes(m))).sort((a, b) => vu(a.c) - vu(b.c));
  const c = melanger(r, [...garde, ...reste].slice(0, 4)); for (const m of c) R.vu.mots[m.c] = vu(m.c) + 1;
  const m = c[yield choix(...c.map(m => m.t))];
  yield voix(m.rep);
  if (R.mots.filter(q => q.a == m.a).length == 2) yield voix(tournante(R, r, 'redit', MOTS_REDITS));
  yield voix(tournante(R, r, 'ettoi', ET_TOI));
  const inedites = k => EFFETS[k].mots.some(([t]) => !R.mots.some(q => q.e == t));
  const cles = melanger(r, Object.keys(EFFETS)).sort((a, b) => inedites(b) - inedites(a)).slice(0, 4), e = cles.map(k => ({ k, i: moinsVue(R, r, 'eff' + k, EFFETS[k].mots.length) }));
  const h = e[yield choix(...e.map(q => EFFETS[q.k].mots[q.i][0]))], [dit, rep] = EFFETS[h.k].mots[h.i];
  R.vu['eff' + h.k][h.i] += 10; // dite : elle ne revient qu'une fois toutes les autres épuisées
  if (h.k == 'toi' || h.k == 'avant') yield BLANC;
  yield voix(rep);
  R.mots.push({ a: m.a, f: h.k, t: m.t, e: dit });
  return m.a;
}
const MOTS_REDITS = ['Tu m’as déjà dit quelque chose comme ça.', 'Ça revient, chez toi.', 'Je commence à te connaître.'];
const melanger = (r, l) => { l = [...l]; for (let i = l.length; i > 1;) { const j = r.ent(0, --i); [l[i], l[j]] = [l[j], l[i]] } return l };
const repondre = (i, ...l) => voix(l[i]);

const APPELS = {
  *premier() {
    yield voix('Allô ?');
    yield voix('Tu en as mis, du temps.');
    yield voix('Je ne te dérange pas ?');
    yield repondre(yield choix('Non.', 'Un peu.', 'Il n’y a personne d’autre à déranger, ici.'), 'Bon.', 'Alors je fais vite. Je mens, je ne fais jamais vite.', 'C’est pour ça que j’appelle.');
    yield voix('D’ici, je ne vois plus le ciel.');
    yield voix('Alors tu vas regarder pour moi.');
    yield repondre(yield choix('Je ne sais pas faire.', 'D’accord.', 'Pourquoi moi ?'), 'Personne ne sait. On regarde assez longtemps, et puis on dit quelque chose.', 'Tu dis « d’accord » comme on ferme une porte. Ça ira.', 'Parce que tu es là-haut. Et parce que c’est toi.');
    yield voix('Je te rappellerai. Toi, tu ne peux pas : la ligne ne marche que dans un sens.');
    yield voix('Je te demanderai ce que tu vois. C’est tout.');
  },
  *chaise(S, r) {
    yield voix('C’est moi.');
    yield voix('Alors. Qu’est-ce que tu vois ?');
    yield* raconter(S, r);
    yield voix(tournante(S.recit, r, 'encore', ENCORE));
    yield* raconter(S, r);
    yield BLANC;
    yield voix(r.choix(JARDIN[saison(S.mois)]));
    yield voix('J’ai laissé la chaise dehors. La bleue. Au cas où.');
    yield repondre(yield choix('Au cas où quoi ?', 'Elle va s’abîmer.', '(Ne rien dire)'), 'Où quelqu’un passerait.', 'Elle en a vu d’autres. Nous aussi.', 'Tu es là ? Bon.');
    yield voix('Allez. Je te laisse à ton ciel.');
  },
  *portail(S, r) {
    yield voix('Attends, ne dis rien. C’est le vent, chez toi ?');
    yield repondre(yield choix('Oui.', 'Non, c’est la ligne.', 'C’est moi qui respire.'), 'Ici aussi. C’est peut-être le même.', 'Dommage. J’aimais bien.', 'Alors continue.');
    yield voix('Qu’est-ce que tu vois ?');
    yield* raconter(S, r);
    yield voix(tournante(S.recit, r, 'encore', ENCORE));
    yield* raconter(S, r);
    yield voix('Tu parles à quelqu’un, là-haut ?');
    yield repondre(yield choix('À toi.', 'Au télescope.', 'Non.'), 'Ça ne compte pas. Moi, je raccroche.', 'Et il répond ?', 'Moi non plus. Pas beaucoup.');
    yield voix('Le portail grince. Je n’y mets pas d’huile. Comme ça, je sais quand on vient.');
    yield BLANC;
    yield voix('Personne ne vient. Mais je le saurais.');
    yield* demander(S, r);
  },
  *nuages(S, r) {
    const R = S.recit;
    yield note('Le ciel ne s’est pas ouvert depuis dix-neuf jours.');
    yield voix('Tu ne dormais pas. Moi non plus. Qu’est-ce que tu vois ?');
    if (yield choix('Rien. Des nuages.', 'J’ai trouvé une étoile.')) {
      R.mensonge = true;
      yield voix('Ah !');
      yield voix('Attends, je m’assois. Vas-y.');
      R.petite = yield choix('Elle est toute petite.', 'Elle s’allume et elle s’éteint.', 'Elle est tellement basse qu’on dirait une maison.');
      yield voix(['Les petites, il faut s’en occuper davantage.', 'Elle réfléchit.', 'Peut-être que quelqu’un y habite.'][R.petite]);
      yield* decrire(S, r);
      yield voix('Elle a un nom ?');
      yield repondre(yield choix('Pas encore.', 'Je pensais que tu lui en donnerais un.'), 'Tant mieux. Un nom, ça l’abîmerait.', 'Non. Un nom, ça l’abîmerait.');
      yield voix('Merci. Je n’ai pas eu beaucoup d’étoiles, cette semaine.');
    } else {
      R.mensonge = false;
      yield voix('Rien ? Quel genre de rien ?');
      yield repondre(yield choix('Du gris, partout.', 'Un noir sans fond.', 'Un rien qui a l’air de cacher quelque chose.'), 'C’est reposant, le gris. On n’est pas obligé de choisir.', 'Recule un peu, quand même.', 'Les nuages font tous ça.');
      yield voix('Tu me le dirais, si tu inventais ?');
      yield repondre(yield choix('Oui.', 'Non.', 'Je ne sais pas.'), 'Bon.', 'Merci de le dire.', 'Moi non plus, je ne sais pas.');
    }
    yield voix('Ici aussi, c’est couvert. J’ai mangé dehors quand même.');
  },
  *petite(S, r) {
    if (S.recit.mensonge) {
      yield voix('Avant tout : comment va ta petite étoile ?');
      const c = yield choix('Elle va bien.', 'Elle est plus pâle, ces jours-ci.', 'Je ne l’ai pas revue.');
      if (c == 2) yield BLANC;
      yield repondre(c, 'Dis-lui que je pense à elle.', 'On pâlit tous un peu. Il faut la laisser tranquille.', 'Regarde au même endroit, de temps en temps. Sans insister.');
    } else {
      yield voix('Alors, ce ciel vide ? Il est toujours là ?');
      yield repondre(yield choix('Toujours.', 'Non, il s’est dégagé.', 'Il me manque presque.'), 'C’est fidèle, un ciel vide.', 'Dommage. Je l’aimais bien.', 'Je comprends.');
    }
    yield* nouvellesDemande(S);
    yield voix('Et les autres ? Qu’est-ce que tu vois ?');
    yield* raconter(S, r);
    yield voix(tournante(S.recit, r, 'encore', ENCORE));
    yield* raconter(S, r);
    yield voix('Quand tu ne regardes pas, tu fais quoi ?');
    yield repondre(yield choix('J’attends.', 'Je range.', 'J’attends que tu appelles.'), 'Quoi ? Laisse, ne réponds pas.', 'Qu’est-ce qu’il y a à ranger, là-haut ?', 'Ne fais pas ça. Enfin, un peu.');
    // la chaise était bleue
    yield voix('Je suis sur la chaise, là. La verte. On voit toute la vallée.');
    yield voix('Tu aimerais bien.');
    yield* demander(S, r);
  },
  *souffle(S) {
    yield BLANC;
    yield choix('C’est toi ?', 'Je suis là.', '(Écouter)');
    yield BLANC;
    yield voix('Ne dis rien. Je voulais juste qu’il y ait quelqu’un.');
    S.recit.reste = false;
    for (let i = 0; i < 3; i++) { yield BLANC; if (yield choix('(Rester en ligne)', '(Raccrocher)')) return 'coupe' }
    S.recit.reste = true;
    yield BLANC;
    yield voix('Voilà. Bonne nuit.');
  },
  *carte(S, r) {
    yield voix('J’ai fait une carte. Avec ce que tu me dis. Je n’ai que ça.');
    yield voix('Je l’ai relue, cette nuit.');
    const A = compter(S, 'a'), F = compter(S, 'f'), [a, n] = plusDit(A), [f, m] = plusDit(F);
    const phrase = S.recit.mots.filter(q => q.a == a && q.t).at(-1)?.t;
    if (phrase) { yield voix(`« ${phrase} »`); yield voix('J’ai recopié celle-là deux fois.') }
    yield voix(n > 1 ? MIROIRS[a] : 'Tu ne dis jamais deux fois la même chose. Comme si tu avais peur que je m’habitue.');
    if (!A.beau) yield voix('Tu ne m’as jamais dit que c’était beau.');
    else if (A.beau == 1) yield voix('Tu m’as dit une fois que c’était beau. J’y pense encore.');
    if (m > 1) yield voix(EFFETS[f].miroir);
    yield BLANC;
    yield voix('Ce n’est pas un reproche. À force, ça finit par te ressembler.');
    const c = yield choix('Ce sont juste des étoiles.', 'Je ne m’en rendais pas compte.', 'Et ça ressemble à quoi ?');
    yield repondre(c, 'Si tu veux.', 'On ne s’entend pas parler. Il faut bien que quelqu’un écoute.', 'À quelqu’un qui regarde très loin pour ne pas regarder ailleurs.');
    if (c == 2) { yield BLANC; yield voix('Excuse-moi.') }
    yield voix('Et ce soir, qu’est-ce que tu vois ?');
    const k = yield* raconter(S, r);
    yield voix(k == a ? 'Voilà. C’est bien toi.' : 'Tiens. Celle-là, tu l’as dite autrement.');
    yield* nouvellesDemande(S);
    yield* demander(S, r);
  },
  *cerisier(S) {
    const R = S.recit;
    yield voix('Tu devrais voir ça.');
    yield voix(JARDIN_FAUX[saison(S.mois)]);
    yield note(`On est en ${nomMois(S.mois)}.`);
    const c = yield choix(`On est en ${nomMois(S.mois)}.`, 'Raconte encore.', '(Ne rien dire)');
    R.aveu = ['dit', 'joue', 'tait'][c];
    if (c == 0) {
      yield BLANC;
      yield voix('Oui.');
      yield BLANC;
      if (yield choix('Depuis quand il n’y a plus de jardin ?', 'Ça ne change rien.')) { yield voix('Non. Ça ne change rien.') }
      else { yield voix('Depuis que tu es là-haut, à peu près.'); yield voix('Tu avais assez de noir comme ça.') }
      if (R.mensonge) {
        yield voix('Et ta petite étoile, elle va bien ?');
        if (yield choix('Elle va bien.', 'Elle n’a jamais existé.')) { yield BLANC; yield voix('Je sais. Je l’aime beaucoup quand même.') } else yield voix('Bien.');
      }
    } else if (c == 1) {
      yield voix('Il y a une abeille. Une seule. Elle ne sait plus où aller.');
      yield BLANC;
      if (R.mensonge) { yield voix('Et ta petite étoile ?'); yield choix('Toujours là.'); yield voix('Toujours là. Bien.') }
      yield voix('Merci.');
    } else { yield voix('Tu ne dis rien.'); yield BLANC; yield voix('C’est gentil.') }
    yield voix('Ce soir, je ne te demande pas ce que tu vois.');
  },
  *trou(S) {
    yield* nouvellesDemande(S);
    yield voix('Sur ma carte, il y a un trou.');
    yield voix('Un endroit dont tu ne parles jamais.');
    yield repondre(yield choix('Il n’y a rien, là.', 'Je sais.', 'J’attendais que tu demandes.'), 'Justement.', 'Moi aussi, j’en ai un.', 'Alors je demande.');
    yield voix('Tout ce que tu me racontes tourne autour.');
    yield BLANC;
    const c = yield choix('Pas ce soir.', 'Quelqu’un était là.', '(Ne rien dire)');
    if (c == 1) yield BLANC;
    yield repondre(c, 'On n’a pas des soirs à l’infini. Mais d’accord.', 'Je ne demanderai pas qui.', 'On va rester à côté, alors. C’est bien aussi, à côté.');
    yield voix('Regarde-le quand même. Une fois. Pour moi.');
  },
  *inconnu(S) { return yield* appelInconnu(S) },
  *dernier(S) {
    const R = S.recit;
    yield voix('C’est moi.');
    yield voix('Ils coupent la ligne demain.');
    yield repondre(yield choix('Je sais.', 'Qui, ils ?', 'On peut leur demander d’attendre.'), 'Évidemment que tu sais.', 'Ceux qui coupent les lignes.', 'On ne va rien leur demander.');
    yield voix('Tu l’as regardé ? L’endroit où il n’y a rien.');
    yield repondre(yield choix('Oui. C’est immense.', 'Oui. Tout penche vers lui.', 'Oui. Ça ne faisait pas peur.'), 'Je m’en doutais.', 'Nous aussi, un peu.', 'Voilà.');
    if (R.regards > 1) { yield choix('Je l’ai regardé longtemps.'); yield voix('Je sais. J’ai essayé de t’appeler, j’ai raccroché avant que ça sonne.') }
    yield BLANC;
    if (R.reste) yield voix('L’autre nuit, tu n’as pas raccroché. Je ne te l’ai pas dit.');
    else yield voix('L’autre nuit, tu as décroché. Je ne t’ai pas dit merci.');
    if (R.aveu == 'dit') {
      yield voix('Tu sais, pour le jardin. Je n’ai pas envie de faire semblant, ce soir.');
      yield repondre(yield choix('On peut quand même y aller.', 'Il existait un peu, puisque tu m’en parlais.'), 'Oui. On connaît le chemin.', 'Et tes étoiles aussi, alors.');
    } else if (R.aveu == 'joue') {
      yield voix('Le cerisier est toujours en fleur.');
      const c = yield choix('Il doit être beau.', 'Je sais qu’il n’y a plus de cerisier.');
      if (c) yield BLANC;
      yield repondre(c, 'Tu as toujours su. Et tu as demandé la suite. Merci.', 'Je sais que tu sais. Tu m’as laissé te le raconter quand même.');
    } else if (R.aveu == 'tait') {
      yield voix('Tu n’as rien dit, pour le cerisier.');
      const c = yield choix('Je ne savais pas quoi dire.', '(Ne rien dire)');
      yield repondre(c, 'C’est ce que tu m’as dit de plus gentil.', 'Voilà. Exactement comme ça.');
    }
    yield voix('Je ne sais pas dire au revoir.');
    yield repondre(yield choix('Alors ne dis rien.', 'Moi non plus.'), 'D’accord.', 'Nous voilà bien.');
    yield BLANC;
    yield voix('Emmène-moi quelque part.');
    if (yield choix('Où ?', 'Il n’y a pas d’étoiles, ce soir.')) yield voix(R.mensonge ? 'Comme si ça changeait quelque chose.' : 'Alors invente. Tu ne l’as jamais fait pour moi.');
    else yield voix('Où tu veux. Entre chez toi et chez moi, il doit bien y avoir un endroit.');
    yield voix('Éteins la lampe.');
    return 'fin';
  },
};
const ORDRE = Object.keys(APPELS).filter(id => id != 'inconnu'); // celui-là vient quand le joueur a écrit une règle

// L'appel qui attend, ou null. La voix est rare : deux mois au moins entre deux appels.
function appelPret(S) {
  const R = S.recit, id = ORDRE[R.n];
  if (!id) return null; // la ligne est coupée
  if (id == 'premier') return id;
  if (enPrologue(S) || S.sortie) return null;
  if (R.n > 1 && S.inconnu?.resolu && !S.inconnu.raconte && S.mois > R.dernier) return 'inconnu';
  if (id == 'dernier' && !S.fin) return null;
  // le cerisier attend novembre, si novembre est tout près
  if (id == 'cerisier' && !S.fin && [8, 9].includes(S.mois % 12)) return null;
  if (id == 'chaise') return id;
  return S.mois - R.dernier >= (S.fin ? 1 : 2) ? id : null;
}
// Joue un appel. Rien n'est gardé avant la fin : un appel interrompu recommence.
function decrocher(S) {
  const id = appelPret(S), avant = JSON.stringify([S.recit, S.inconnu]); if (!id) return null;
  const g = APPELS[id](S, Alea(S.graine + 101 * S.recit.n + S.recit.dernier)), texte = [];
  const lire = q => {
    if (q.done) {
      S.recit.textes.push({ id, mois: S.mois, l: texte }); if (id != 'inconnu') S.recit.n++; S.recit.dernier = S.mois;
      if (q.value == 'fin') S.recit.fin = { et: [], x: 0, etat: 'route', petite: S.recit.mensonge ? S.recit.petite ?? 0 : null };
      return ['fini', q.value || ''];
    }
    if (q.value[0] != 'choix') texte.push(q.value);
    return q.value;
  };
  let dernier = null;
  return {
    id,
    suite(rang) {
      if (dernier && dernier[0] == 'choix') texte.push(['moi', dernier[1][rang]]);
      return dernier = lire(g.next(rang));
    },
    abandonner() { [S.recit, S.inconnu] = JSON.parse(avant) },
  };
}

// --- l'endroit où il n'y a rien ------------------------------------------------
// Joué quand le joueur désigne la case vide, puis à volonté. Rien à mesurer, rien à gagner.
function regarderVide(S) {
  const R = S.recit, restes = ['Toujours rien.', 'Les étoiles s’écartent pour passer, et se rejoignent derrière.', 'Tu penses à la façon dont tu vas le raconter.', 'Il n’y a rien, et tu n’as pas envie de partir.'];
  const g = (function* () {
    yield note(`Tu pointes le télescope vers ${nomSecteur(S.enigme.cible)}.`);
    yield BLANC;
    yield note('Il n’y a rien.');
    yield note('Ce n’est pas du noir comme ailleurs. Autour, toute la lumière fait un détour.');
    yield BLANC;
    R.regards = Math.max(R.regards || 0, 1);
    for (let i = 0; i < restes.length; i++) { if (yield choix('(Regarder encore)', '(Rentrer)')) return 'vide'; yield BLANC; yield note(restes[i]); R.regards = Math.max(R.regards, i + 2) }
    yield choix('(Rentrer)');
    return 'vide';
  })();
  const lire = q => q.done ? ['fini', q.value] : q.value;
  return { id: 'vide', suite: rang => lire(g.next(rang)), abandonner() {} };
}

// --- la dernière scène -------------------------------------------------------
// Chaque étoile posée répond à une chose du jardin, puis allonge la route.
function routeDe(S, k) {
  const R = S.recit;
  return [
    [...(R.mensonge ? [] : ['C’est la première fois que tu inventes pour moi.']), 'Je mets la chaise.', 'La bleue. Ou la verte.'],
    { dit: ['Le cerisier. Celui qui n’existe plus.', 'En fleur. On dira qu’on est en novembre.'], tait: ['Le cerisier. Tu ne dis toujours rien.', 'En fleur. On dira qu’on est en novembre.'] }[R.aveu] || ['Le cerisier. En fleur. On dira qu’on est en novembre.'],
    ['Le portail. Il grince.'],
    ['Et la route.'],
  ][k];
}
// L'étoile du premier mensonge s'allume avant toutes les autres, et reste avec eux jusqu'au bout.
const PETITE = [['Tiens. La toute petite.', 'Elle est venue.'], ['Tiens. Celle qui s’allume et qui s’éteint.', 'Elle est venue.'], ['Tiens. Celle qui ressemblait à une maison.', 'Elle est venue.']];
const EN_ROUTE = { 6: 'Continue.', 8: 'Plus vite.', 10: 'Il y en a partout.', 12: '(La voix rit.)', 14: 'On ne voit plus la maison.', 16: 'Encore une.' };
const DERNIERE = 17; // étoile après laquelle la voix pose sa question
// Les phrases du joueur reviennent une à une : ce qu'il a vu, puis ce que cela lui a fait.
function motDe(S, k) { const l = [...S.recit.mots.map(m => m.t), ...S.recit.mots.map(m => m.e)].filter(Boolean); return l.length ? l[k % l.length] : '' }
