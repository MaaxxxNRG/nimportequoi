// Le robinet thermostatique : une cire qui gonfle avec la chaleur pousse une tige et ferme l'eau.
import { T, mat, mesh, cyl, box, tour, ressort, gouttes, atelier, capot, axe, clamp, lerp, smooth } from '../kit.js';
const PI = Math.PI, D = PI / 180, ouv = -22 * D, coupe = { start: 68 * D, len: 270 * D }, part = { start: ouv, len: 90 * D, segs: 24 };
// L = course du clapet, Q = hauteur du tuyau de sortie, TR = angle du trou qu'il perce dans le corps
const L = .26, Q = -.88, TR = 29, ROUGE = 0xff5a3c;

export default function robinetThermostatique() {
  const A = atelier(), deux = (g, prof, m) => g.add(tour(prof, m(), coupe), capot(tour(prof, m(), part)));
  const acier = () => mat.metal(0xdfe4ea), laiton = () => mat.metal(0xffcf4a), bleu = () => mat.metal(0x3f6cff), eau = (o = .42) => mat.eau(ROUGE, o);
  A.root.add(axe([0, -3.7, 0], [0, 4.7, 0]));

  // Le corps : l'eau arrive par le bas, passe par un trou rond (le siège) et sort sur le côté.
  const co = A.piece('corps', [0, -1.1, 0], [-.9, -1, .2]);
  deux(co.m, [[.42, -3.2], [.62, -3.2], [.62, -1.75], [.98, -1.5], [.98, -1.3], [.8, -1.3], [.8, -1.42], [.36, -1.42], [.36, -1.56], [.42, -1.65]], acier);
  deux(co.m, [[.8, -.45], [.98, -.45], [.98, -.3], [.5, .05], [.5, .62], [.34, .62], [.34, -.12], [.09, -.12], [.09, -.32], [.8, -.32]], acier);
  const mur = [[.8, -1.3], [.98, -1.3], [.98, -.45], [.8, -.45]];
  co.m.add(tour(mur, acier(), { start: (68 + TR) * D, len: (270 - TR) * D }), capot(tour(mur, acier(), { start: ouv, len: (90 - TR) * D, segs: 24 })));
  const so = new T.Group(); so.rotation.y = ouv; co.m.add(so);
  const couche = (prof, m, start) => { const g = new T.Group(); g.rotation.z = -PI / 2; g.position.y = Q; g.add(tour(prof, m, { start, len: PI, segs: 48 })); return g; };
  const tuyau = [[.3, .8], [.42, .8], [.42, 2.3], [.3, 2.3]];
  so.add(couche(tuyau, acier(), PI / 2), capot(couche(tuyau, acier(), -PI / 2)));

  const ea = A.piece('eau', [0, -1.1, 0], [.1, -2.4, .3]);
  const nappe = (prof, opt) => { const g = tour(prof, eau(), opt), m = eau(); g.children.forEach(c => { c.material = m; }); return g; };
  ea.m.add(nappe([[0, -3.19], [.415, -3.19], [.415, -1.65], [.355, -1.56], [.355, -1.43], [0, -1.43]], coupe), nappe([[0, -1.41], [.79, -1.41], [.79, -.33], [0, -.33]], coupe));
  const se = new T.Group(); se.rotation.y = ouv; ea.m.add(se);
  const jet = couche([[0, .8], [.295, .8], [.295, 2.29], [0, 2.29]], eau(), PI / 2), mj = eau(); jet.traverse(c => { if (c.isMesh) c.material = mj; }); se.add(jet);
  const g1 = gouttes(26, (u, i) => {
    const d = ((i * 7) % 5 - 2) * .11;
    if (u < .42) return [d, lerp(-3.15, -1.5, u / .42), .12, 1, ROUGE];
    if (u < .58) { const k = (u - .42) / .16; return [lerp(d, .66, k), -1.5 + .24 * smooth(0, .5, k) + (Q + 1.26) * smooth(.75, 1, k), .12, 1, ROUGE]; }
    return [lerp(.66, 2.25, (u - .58) / .42), Q + d * smooth(.58, .72, u), .12, 1, ROUGE];
  }, .06); se.add(g1);

  // Le clapet et sa tige montent et descendent ensemble.
  const cl = A.piece('clapet', [0, -.35, 0], [.3, -1.3, .3]), cg = new T.Group(); cl.m.add(cg);
  cg.add(tour([[0, -1.41], [.44, -1.41], [.52, -1.36], [.52, -1.24], [.2, -1.14], [.075, -1.08], [0, -1.08]], bleu()), mesh(cyl(.075, 1.9), bleu(), [0, -.16, 0]), mesh(cyl(.26, .08), bleu(), [0, .36, 0]));
  const rs = A.piece('ressort', [1.9, .1, 0], [.25, .15, .1]), sp = mesh(ressort(.19, 1, 4, .03), mat.metal(0xf0f2f5), [0, -.09, 0]); rs.m.add(sp);

  const em = A.piece('embase', [0, .35, 0], [-.9, 1.2, .2]);
  deux(em.m, [[.5, .15], [.74, .15], [.74, .62], [1, .84], [1, 1.75], [.88, 1.75], [.88, .94], [.62, .7], [.5, .62]], laiton);

  // La tête : la molette est vissée sur l'embase, donc la tourner la fait monter avec sa capsule.
  const mo = A.piece('molette', [0, 2.6, 0], [-1.2, 2.6, .4]), mg = new T.Group(); mo.m.add(mg);
  const blanc = () => mat.laque(0xffffff);
  deux(mg, [[1.03, 1.05], [1.2, 1.05], [1.26, 1.13], [1.26, 3.32], [1.12, 3.52], [0, 3.52], [0, 3.38], [1.03, 3.38]], blanc);
  const cotes = [], cote = (i, avant) => { const g = new T.Group(); g.add(mesh(box(.12, 1.3, .1), blanc(), [0, 1.95, 1.27])); cotes.push([g, i, avant]); mg.add(avant ? capot(g) : g); };
  for (let i = 0; i < 15; i++) cote(i, false);
  for (let i = 0; i < 5; i++) cote(i, true);

  // Les chiffres, en traits droits. Un repère sur l'embase montre celui qui est choisi.
  const TRAITS = { 1: [1, 2], 2: [0, 1, 6, 4, 3], 3: [0, 1, 6, 2, 3], 4: [5, 6, 1, 2], 5: [0, 5, 6, 2, 3] }, POS = [[0, .2, 1], [.11, .1, 0], [.11, -.1, 0], [0, -.2, 1], [-.11, -.1, 0], [-.11, .1, 0], [0, 0, 1]];
  const dg = new T.Group(); mo.m.add(dg);
  const nums = [1, 2, 3, 4, 5].map(n => { const g = new T.Group(); for (const k of TRAITS[n]) { const [x, y, h] = POS[k]; g.add(mesh(h ? box(.24, .05, .03) : box(.05, .22, .03), mat.mat(0xd81f5f), [x, 2.97 + y, 1.262])); } dg.add(g); return [g, (3 - n) * 72 - 36]; });
  const temoin = capot(mesh(box(.01, .01, .01), blanc(), [0, 2, 0])); mg.add(temoin);
  em.m.add((() => { const g = new T.Group(); g.add(mesh(box(.09, .3, .06), mat.mat(0xd81f5f), [0, .98, 1.0])); g.rotation.y = -36 * D; return g; })());

  const ca = A.piece('capsule', [0, 1.35, 0], [.75, 2.7, .1]), ka = new T.Group(); ca.m.add(ka);
  deux(ka, [[.21, 1.3], [.32, 1.3], [.32, 2.06], [.74, 2.06], [.74, 3.37], [0, 3.37], [0, 3.25], [.62, 3.25], [.62, 2.18], [.21, 2.18]], () => mat.metal(0xff7d3b));
  const ci = A.piece('cire', [1.9, 1.35, 0], [.3, 2.8, .2]), kc = new T.Group(); ci.m.add(kc);
  const plein = () => mat.plein(0xffb52e);
  kc.add(tour([[0, 2.185], [.615, 2.185], [.615, 3.24], [0, 3.24]], plein(), coupe));
  const filet = mesh(cyl(.205, 1), plein()); kc.add(filet); // la cire qui descend dans le puits
  const po = A.piece('poussoir', [-1.9, .7, 0], [.1, 1.5, .1]), kp = new T.Group(); po.m.add(kp);
  kp.add(mesh(cyl(.2, .24), acier(), [0, 2.03, 0]), mesh(cyl(.11, .9), acier(), [0, 1.5, 0]));

  // Un thermomètre de pièce, pour suivre l'histoire.
  const th = A.piece('thermometre', [-1.2, 0, 0], [-2.3, 1.7, .1]);
  th.m.add(mesh(cyl(.17, 2.5), mat.eau(0xcfd6de, .35), [-2.3, 1.5, 0]), mesh(new T.SphereGeometry(.27, 32, 24), mat.mat(0xff3d5a), [-2.3, .12, 0]));
  const col = mesh(cyl(.085, 1), mat.mat(0xff3d5a), [-2.3, .8, 0]); th.m.add(col);
  for (let i = 0; i < 6; i++) th.m.add(mesh(box(.16, .025, .025), mat.mat(0x1b1c20), [-2.02, .75 + i * .35, 0]));

  mg.add(mo.ancre); ka.add(ca.ancre); kc.add(ci.ancre); kp.add(po.ancre); cg.add(cl.ancre);
  return {
    ...A, dedans: ['capsule', 'cire', 'poussoir', 'clapet', 'ressort', 'eau'], ouvert: { c: [0, 1.2, 0], t: [8, 13.4] }, mur: -1.5, taille: [5.4, 8.6], centre: [-.05, .65, 0], vue: [.3, .14, 1],
    maj(t, tps, e) {
      // 17 degrés au départ, 20 sur la position 3, 26 sur la position 5
      const deg = 17 + 3 * smooth(.08, .36, t) + 6 * smooth(.62, .95, t), regle = smooth(.44, .58, t);
      const monte = 2 * L * regle, sort = L * (deg - 17) / 3, bout = monte - sort, s = clamp(bout, -L, 0);
      mg.position.y = ka.position.y = kc.position.y = monte; kp.position.y = bout; const n = .05 + sort; filet.scale.y = n; filet.position.y = 2.2 - n / 2;
      cg.position.y = L + s; sp.scale.y = .41 + L + s;
      const a = regle * 144; for (const [g, i, av] of cotes) g.rotation.y = (av ? -22 + (i * 18 + 9 + a) % 90 : 68 + (i * 18 + 9 + a) % 270) * D;
      dg.position.y = monte; for (const [g, b] of nums) { let x = (b + a + 720) % 360; if (x > 180) x -= 360; g.rotation.y = x * D; g.visible = temoin.visible || x < -30 || x > 76; }
      const h = .35 + (deg - 15) * .15; col.scale.y = h; col.position.y = .3 + h / 2;
      g1.anime(tps, (L + s) / L, .4);
    },
  };
}
