// Code : licence MIT (LICENSE). Textes de l’histoire : CC BY-NC-ND 4.0 (LICENSE-HISTOIRE).
// Les mots du récit. Chaque description appartient à un objet et a sa propre réponse.
// Forme : [ce que la phrase trahit, ce que dit le joueur, ce que répond la voix]
// Ne jamais accorder un mot avec le joueur ou avec la voix : leur genre n'est pas connu.
const PAROLES = {
  ast: {
    dire: ['J’ai suivi un astéroïde toute la nuit.', 'Un astéroïde traverse le ciel.', 'J’ai trouvé un astéroïde.'],
    mots: [
      ['part', 'Il passe. Il ne s’arrêtera pas pour nous.', 'Il a sûrement quelque chose à faire.'],
      ['tetu', 'Il va tout droit. Il n’a jamais tourné de sa vie.', 'J’ai connu des gens comme ça.'],
      ['peine', 'On dirait une poussière sur la vitre. Sauf qu’elle avance.', 'Tu as essuyé la vitre ?'],
      ['seul', 'Il avance sans rien devant, sans rien derrière.', 'C’est long, une route où on ne croise personne.'],
      ['vieux', 'C’est un morceau de quelque chose qui s’est cassé il y a longtemps.', 'On en a tous un, dans un tiroir.'],
      ['beau', 'Ce n’est qu’une pierre, et c’est beau quand même.', '« Quand même. » Tu t’excuses ?'],
    ],
  },
  com: {
    dire: ['J’ai vu une comète.', 'J’ai vu une comète, avec sa traîne.', 'Une comète est arrivée.'],
    mots: [
      ['part', 'Elle laisse un peu d’elle derrière, à chaque passage.', 'Et il lui en reste ?'],
      ['loin', 'Elle revient après des siècles. Tout a dû changer, pour elle.', 'Laisse-lui le temps.'],
      ['peine', 'On dirait un cheveu blanc sur un manteau noir.', 'Ne l’enlève pas.'],
      ['froid', 'C’est de la glace, et elle fume.', 'Comme l’étang, le matin.'],
      ['attend', 'Elle avance si lentement qu’on croirait qu’elle hésite.', 'Elle a peut-être oublié quelque chose.'],
      ['beau', 'Elle est belle. Je ne l’ai pas quittée des yeux.', 'Et ton café a refroidi.'],
    ],
  },
  loin: {
    dire: ['J’ai trouvé un monde glacé, très loin du soleil.', 'J’ai trouvé un monde glacé.', 'Un petit monde glacé avance, très lentement.'],
    mots: [
      ['froid', 'Du blanc partout. Personne n’a jamais marché dessus.', 'N’y va pas. Laisse-le comme ça.'],
      ['loin', 'Plus loin que lui, je crois qu’il n’y a plus rien.', 'Il doit avoir une belle vue.'],
      ['seul', 'Vu de là-bas, le soleil doit être une étoile comme une autre.', 'Il doit quand même savoir laquelle.'],
      ['attend', 'On dirait une maison fermée pour l’hiver.', 'Regarde sous le pot de fleurs. La clé est toujours là.'],
      ['tetu', 'Il fait son tour. Personne ne regarde, il le fait quand même.', 'C’est du courage. Ou de l’habitude. De loin, c’est pareil.'],
      ['beau', 'C’est vide, silencieux, et c’est beau.', 'On doit y entendre ses pas.'],
    ],
  },
  fil: {
    dire: ['J’ai trouvé un filament, très pâle.', 'Il y a un long filament de gaz.', 'Un filament traverse tout un coin du ciel.'],
    mots: [
      ['peine', 'Je l’ai cherché une heure. Quand j’ai arrêté, il était là.', 'Les clés, c’est pareil.'],
      ['tremble', 'On dirait de la fumée, mais qui ne bouge pas.', 'Quelqu’un a dû souffler une bougie.'],
      ['deux', 'On dirait un fil tendu entre deux étoiles.', 'Avec une boîte de conserve à chaque bout, pour se parler.'],
      ['vieux', 'On dirait une cicatrice sur le ciel.', 'Elle ne doit plus faire mal, depuis le temps.'],
      ['cache', 'Il faut regarder juste à côté pour le voir.', 'Comme les gens timides.'],
      ['beau', 'On dirait de l’encre dans un verre d’eau. C’est beau.', 'Ne remue pas.'],
    ],
  },
  gal: {
    dire: ['J’ai trouvé une galaxie.', 'Il y a une petite tache ovale. C’est une galaxie.', 'J’ai vu une galaxie, de profil.'],
    mots: [
      ['loin', 'Il y a là des milliards de soleils, et ça tient sous mon ongle.', 'Alors ne te ronge pas les ongles.'],
      ['vieux', 'Sa lumière est partie bien avant nous. Elle arrive seulement ce soir.', 'Et elle arrive chez toi. Tu as rangé, au moins ?'],
      ['peine', 'On dirait une trace de doigt sur du noir.', 'Quelqu’un aura voulu toucher.'],
      ['seul', 'Il y a toute cette lumière, et rien autour.', 'Elle doit aimer le calme.'],
      ['tetu', 'Elle tourne. Ça ne se voit pas, mais elle tourne.', 'Je te crois sur parole. Je n’ai que ça.'],
      ['beau', 'J’ai arrêté de mesurer. C’était beau.', 'Enfin.'],
    ],
  },
  coq: {
    dire: ['J’ai trouvé un reste d’explosion.', 'Une étoile a explosé. J’ai trouvé ce qu’il en reste.', 'J’ai trouvé les restes d’une étoile.'],
    mots: [
      ['vieux', 'L’étoile a explosé il y a longtemps, et le nuage grandit encore.', 'Comme une porte qu’on claque. Ça résonne longtemps.'],
      ['part', 'Tout s’éloigne du milieu, dans tous les sens.', 'J’ai connu des repas de famille comme ça.'],
      ['seul', 'C’est un cercle, et au centre il n’y a plus rien.', 'On voit bien la place qu’elle prenait.'],
      ['tremble', 'Il brille encore, mais d’un seul côté.', 'Il a dû heurter quelque chose.'],
      ['peine', 'On dirait une salle vide, après une fête.', 'Il reste la vaisselle.'],
      ['beau', 'C’est une catastrophe, et c’est beau.', 'Ne le dis pas trop fort.'],
    ],
  },
  bul: {
    dire: ['J’ai trouvé une bulle de gaz.', 'Une étoile est entourée d’une bulle de gaz.', 'Il y a un anneau, et une étoile dedans.'],
    mots: [
      ['tremble', 'J’ai retenu mon souffle, de peur de la crever.', 'Tu peux respirer, maintenant.'],
      ['cache', 'Elle s’est entourée pour qu’on ne la dérange pas.', 'Et toi, tu arrives avec ton télescope.'],
      ['deux', 'L’étoile est au milieu, et le gaz a l’air de la tenir.', 'Ou bien c’est elle qui le retient.'],
      ['froid', 'On dirait une lampe derrière un rideau mouillé.', 'Il pleut, chez elle.'],
      ['attend', 'Elle gonfle, tout doucement. J’attends de voir si ça s’arrête.', 'Tu vas attendre longtemps. C’est bien aussi.'],
      ['beau', 'Elle est rouge et bleue. C’est beau, je n’ai rien à ajouter.', 'Alors n’ajoute rien.'],
    ],
  },
  dbl: {
    dire: ['J’ai trouvé une étoile double.', 'Je croyais voir une étoile. Il y en a deux.', 'Tout contre une étoile, il y en avait une deuxième.'],
    mots: [
      ['deux', 'Elles se tournent autour sans jamais se toucher.', 'Et aucune ne part.'],
      ['cache', 'La petite était là depuis le début. On ne voyait que la grande.', 'Il y en a toujours une qui brille pour deux.'],
      ['tetu', 'Si l’une disparaissait, l’autre partirait tout droit.', 'Elles le savent, je crois.'],
      ['loin', 'D’ici, elles se touchent presque. En vrai, elles sont très loin l’une de l’autre.', 'Vues de là-haut, nos deux maisons doivent se toucher aussi.'],
      ['tremble', 'On ne sait pas laquelle suit l’autre.', 'Tant qu’elles ne s’arrêtent pas pour en discuter.'],
      ['beau', 'C’est beau, à deux.', 'Oui.'],
    ],
  },
  len: {
    dire: ['J’ai trouvé une lentille : la lumière s’y courbe.', 'Il y a deux arcs de lumière autour d’une galaxie.', 'J’ai trouvé une lentille.'],
    mots: [
      ['cache', 'Quelque chose courbe la lumière, et on ne voit pas quoi.', 'Et tu n’as pas une petite idée ?'],
      ['deux', 'Il y a deux arcs, tournés l’un vers l’autre.', 'Comme des parenthèses, avec rien dedans.'],
      ['peine', 'On voit une galaxie qui est cachée derrière une autre.', 'Elle s’est mise sur la pointe des pieds.'],
      ['loin', 'La lumière a fait un détour immense, et elle est arrivée.', 'Tu vois. On peut être en retard et venir quand même.'],
      ['tremble', 'On dirait un reflet dans une cuillère.', 'Tu as cherché ton visage ?'],
      ['beau', 'La lumière arrive toute déformée, et c’est beau.', 'Il y a des gens comme ça.'],
    ],
  },
  var: {
    dire: ['J’ai suivi une étoile qui varie.', 'Il y a une étoile qui faiblit, puis qui remonte.', 'Une étoile change de lumière, toujours au même rythme.'],
    mots: [
      ['tremble', 'Elle s’éclaire, elle s’assombrit. On dirait quelqu’un qui respire en dormant.', 'Alors parle moins fort.'],
      ['tetu', 'Toutes les {per} heures, exactement.', 'Il y a des gens sur qui on peut compter.'],
      ['attend', 'Quand elle baisse, je crois que c’est fini. Et puis elle remonte.', 'Et tu t’y laisses prendre à chaque fois.'],
      ['vieux', 'Elle faisait déjà ça quand il n’y avait personne pour compter.', 'Elle ne le fait pas pour qu’on la regarde.'],
      ['seul', 'On dirait qu’elle fait des signes, et que personne ne répond.', 'Tu pourrais répondre, toi.'],
      ['beau', 'C’est beau, quelque chose qui revient.', 'Oui. C’est bien, revenir.'],
    ],
  },
  pla: {
    dire: ['J’ai trouvé une planète. Enfin, son ombre.', 'Une étoile a cligné. C’est une planète qui passait.', 'J’ai trouvé une planète, sans la voir.'],
    mots: [
      ['cache', 'On ne la voit pas. On voit seulement l’étoile baisser quand elle passe.', 'Comme quelqu’un qui passe devant une fenêtre.'],
      ['peine', 'C’est comme un battement de cils, devant une étoile.', 'Elle te faisait peut-être signe.'],
      ['deux', 'Elle repasse devant la même étoile. Toujours la même.', 'Elle a ses habitudes.'],
      ['seul', 'Il y a peut-être quelqu’un, dessus, qui regarde vers nous.', 'J’espère qu’on lui téléphone.'],
      ['part', 'Elle passe, et la lumière revient comme si de rien n’était.', 'C’est très poli de sa part.'],
      ['beau', 'C’est beau, de savoir qu’elle est là sans la voir.', 'On s’y fait, tu sais.'],
    ],
  },
  nov: {
    dire: ['Une étoile s’est allumée. Elle n’y était pas avant.', 'J’ai vu une supernova.', 'Une étoile a explosé, et elle brille encore.'],
    mots: [
      ['part', 'Elle brille plus que toutes les autres, et bientôt elle ne brillera plus.', 'Il y en a qui savent partir.'],
      ['vieux', 'C’est arrivé il y a très longtemps. Je viens de l’apprendre.', 'C’est toujours comme ça qu’on l’apprend.'],
      ['tremble', 'Elle est un peu moins vive chaque soir.', 'Reste avec elle, alors.'],
      ['peine', 'Dans quelques mois, plus personne ne saura où c’était.', 'Toi, tu sauras. Fais une croix.'],
      ['seul', 'Les étoiles d’à côté n’ont pas bougé.', 'Elles ne savent pas quoi dire.'],
      ['beau', 'C’est ce que j’ai vu de plus beau, et c’est une fin.', 'Les deux, oui.'],
    ],
  },
  inc: {
    dire: ['J’ai trouvé une étoile qui disparaît certaines nuits.', 'Il y a une étoile dont aucun livre ne parle.', 'Une étoile manquait. Le lendemain, elle était revenue.'],
    mots: [
      ['cache', 'Une nuit sur trois, elle n’est plus là.', 'Elle a peut-être autre chose à faire.'],
      ['tetu', 'Elle revient toujours exactement au même endroit.', 'Elle y a laissé ses affaires.'],
      ['attend', 'J’ai attendu qu’elle revienne.', 'Et elle est revenue. Ça arrive.'],
      ['seul', 'Personne n’en a jamais parlé avant.', 'Alors c’est à toi de le faire.'],
      ['part', 'Elle s’en va sans prévenir.', 'Il y en a qui préviennent et qui restent.'],
      ['beau', 'Je ne comprends pas, et je trouve ça beau.', 'Profites-en. Après, on comprend.'],
    ],
  },
  // une étoile sans nom : celle qu'on regarde souvent, ou celle qu'on invente
  '*': {
    dire: [],
    mots: [
      ['peine', 'Elle est si pâle qu’il faut plisser les yeux.', 'Alors plisse.'],
      ['tremble', 'Elle clignote un peu, comme une vieille ampoule.', 'Ne tape pas dessus.'],
      ['attend', 'On dirait qu’elle m’attend, le soir.', 'Alors ne traîne pas.'],
      ['seul', 'Il n’y a que du noir autour d’elle.', 'Comme une fenêtre allumée dans un village endormi.'],
      ['tetu', 'Elle est au même endroit qu’hier. Ça me suffit.', 'C’est une grande qualité.'],
      ['loin', 'J’ai tendu la main vers elle. C’est bête, elle est trop loin.', 'Ce n’est pas bête.'],
      ['froid', 'Elle est blanche, un peu bleue sur les bords.', 'Elle devrait mettre un manteau.'],
      ['cache', 'Elle disparaît dès que je la fixe.', 'Je fais pareil sur les photos.'],
      ['beau', 'Elle n’a rien de spécial, et je la trouve belle.', 'C’est souvent comme ça qu’on choisit.'],
    ],
  },
};
// Quand une distance a été mesurée.
const MOTS_DISTANCE = [
  ['loin', 'C’est à {dist} années-lumière. J’ai refait le calcul deux fois.', 'Et la deuxième fois, c’était plus près ?'],
  ['loin', '{dist} années-lumière. Il a fallu attendre six mois pour le savoir.', 'Il y a des choses qu’on ne comprend qu’en revenant.'],
];
// Ce que la voix finit par remarquer, à force.
const MIROIRS = {
  loin: 'Tu mesures toujours à quel point c’est loin. Même quand je ne demande pas.', peine: 'Tu me montres surtout ce qu’on voit à peine.', attend: 'Chez toi, tout attend quelque chose.',
  tremble: 'Rien n’est jamais très solide, dans ce que tu me racontes.', tetu: 'Tu aimes ce qui tient bon.', froid: 'Il fait toujours froid, dans tes phrases.', seul: 'Tu remarques toujours ce qu’il n’y a pas autour.',
  deux: 'Tu vois des paires partout.', beau: 'Tu dis souvent que c’est beau. Je te crois à chaque fois.', part: 'Tu me racontes surtout ce qui s’en va.', cache: 'Tu vas toujours chercher ce qui se cache.', vieux: 'Tu aimes ce qui était là avant.',
};
const EFFETS = {
  rien: { miroir: 'Et quand je te demande ce que ça te fait, tu réponds à côté.', mots: [
    ['Rien de spécial.', 'Rien. D’accord. Je note : rien.'], ['Pas grand-chose. J’ai noté, j’ai tourné la page.', 'Et pourtant tu m’en parles.'],
    ['Rien. C’est normal, non ?', 'Si tu le dis.'], ['Ça va.', 'Ce n’est pas ce que je demandais. Mais tant mieux.'],
    ['J’avais froid aux mains, surtout.', 'Mets-les sous tes bras. Je t’attends.'], ['Il était tard.', 'Il est toujours tard, chez toi.']] },
  envie: { miroir: 'Tu voudrais souvent être ailleurs. Tu le dis très poliment.', mots: [
    ['J’aimerais y être.', 'Et tu ferais quoi, là-bas ? Moi, je m’assiérais.'], ['Je me suis demandé combien de temps il faudrait marcher.', 'Prends une veste.'],
    ['J’ai eu envie de partir, un instant.', 'Et tu as décroché. Merci.'], ['J’ai pensé que là-bas, personne ne me connaîtrait.', 'Et ça te plairait ?']] },
  peur: { miroir: 'Tu as peur, parfois. Tu le dis comme on donne l’heure.', mots: [
    ['Un peu peur.', 'C’est normal. C’est plus grand que nous.'], ['J’ai allumé la lampe.', 'Et c’était mieux ?'],
    ['J’ai vérifié que la porte était fermée.', 'De quel côté ?'], ['J’ai eu le vertige, les pieds par terre.', 'Assieds-toi, quand tu regardes.']] },
  toi: { miroir: 'Tu me gardes des choses. Je ne te l’avais pas demandé.', mots: [
    ['J’ai pensé à toi.', 'Bon.'], ['J’ai eu envie de te montrer.', 'Tu me montres, là.'],
    ['Je me suis dit : ça, il faudra que je te le raconte.', 'Alors raconte bien.'], ['J’ai cherché comment j’allais te le dire.', 'Tu t’en sors.']] },
  calme: { miroir: 'Il n’y a que là-haut que tu te calmes. Je l’entends.', mots: [
    ['Ça me calme.', 'Alors restes-y un peu.'], ['J’ai oublié l’heure.', 'Elle ne t’en voudra pas.'],
    ['J’ai respiré, je crois. Pour de bon.', 'Ça faisait longtemps ?'], ['Je n’ai pensé à rien, un moment.', 'C’est rare. Garde-le bien.']] },
  sais: { miroir: 'Tu me dis souvent que tu ne sais pas. C’est là que je t’entends le mieux.', mots: [
    ['Je ne sais pas.', 'Ça vient plus tard. Souvent quand on a raccroché.'], ['Je n’ai pas le mot.', 'Garde-lui la place.'],
    ['J’ai senti quelque chose, là, dans la poitrine.', 'À gauche ? Alors tout va bien.'], ['Demande-moi demain.', 'Demain, je n’appelle pas.']] },
  yeux: { miroir: 'Tu as souvent envie de regarder ailleurs. Et tu restes.', mots: [
    ['J’ai eu envie de regarder ailleurs.', 'Et tu ne l’as pas fait.'], ['J’ai préféré ranger mes papiers.', 'Ils étaient déjà rangés, non ?'],
    ['J’ai failli ne pas t’en parler.', 'Et voilà que tu m’en parles.'], ['J’ai fermé les yeux avant la fin.', 'Il n’y a pas de mal. Tu me diras une autre fois.']] },
  avant: { miroir: 'Tu regardes devant toi, et tu me parles d’avant.', mots: [
    ['Ça m’a rappelé quelqu’un.', 'Je ne demande pas.'], ['J’ai repensé à une maison où je ne vais plus.', 'De quelle couleur, les volets ?'],
    ['Ça m’a rappelé un été.', 'Lequel ? Non, garde-le.'], ['J’ai pensé à tout ce que je n’ai pas dit.', 'On a encore un peu de temps.']] },
};
// Les questions tournent aussi.
const COMMENT = ['Comment c’est ?', 'Raconte.', 'À quoi ça ressemble ?', 'Dis-le-moi comme si j’y étais.', 'Vas-y. J’ai fermé les yeux.', 'Prends ton temps. Décris.', 'Et vu de près ?', 'Attends, je m’installe. Voilà. C’est comment ?', 'Dis. Avec tes mots à toi.'];
const ET_TOI = ['Et ça te fait quoi ?', 'Et toi ?', 'Et toi, devant ça ?', 'Ça t’a fait quelque chose ?', 'Et à l’intérieur, ça fait quoi ?', 'Et toi, pendant ce temps ?', 'Et toi, après ?', 'Et qu’est-ce que tu as ressenti ?', 'Mais toi ?'];
const ENCORE = ['Et quoi d’autre ?', 'Une autre. J’ai le temps.', 'Encore une ?', 'Et ensuite ?', 'Tu en as une autre ? Une petite.'];
const RIEN_DE_NEUF = ['Toujours les mêmes étoiles.', 'Rien de neuf.', 'J’ai revu les anciennes.'];
const JARDIN = [
  ['Rien ne pousse. Le cerisier a l’air d’un dessin.', 'Il a gelé sur le muret. Le cerisier craque un peu, la nuit.', 'Le cerisier n’a plus une feuille. Il a l’air d’attendre.'],
  ['Le cerisier bourgeonne. Je ne fais pas de bruit.', 'Il y a du vert au bout du cerisier. Trois fois rien.', 'Le cerisier se décide. Il a pris son temps.'],
  ['Il fait trop chaud, même sous le cerisier.', 'Les merles ont mangé toutes les cerises. J’en ai eu une.', 'L’herbe est haute, sous le cerisier. Il faudrait la couper.'],
  ['Les feuilles du cerisier tombent. Je les laisse.', 'Le cerisier a tout lâché en une nuit.', 'Ça sent le feu, au loin. Le cerisier est presque nu.'],
];
const JARDIN_FAUX = [
  'Le cerisier est en fleur. Il y en a partout, sur la chaise, dans l’herbe.',
  'Les feuilles du cerisier tombent toutes en même temps. On ne voit plus la chaise.',
  'Il a neigé cette nuit. Le cerisier est tout blanc, la chaise aussi.',
  'Le cerisier est en fleur. Il y en a partout, sur la chaise, dans l’herbe.',
];
