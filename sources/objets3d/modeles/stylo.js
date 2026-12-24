// Le stylo à bille rétractable : un bouton, une came qui tourne d'un huitième de tour, un ressort.
import { T, mat, mesh, cyl, box, poly, extr, tour, ressort, atelier, capot, axe, lerp, smooth } from '../kit.js';
const PI = Math.PI, D = PI / 180, ouv = -22 * D, coupe = { start: 68 * D, len: 270 * D }, part = { start: ouv, len: 90 * D, segs: 24 };

export default function stylo() {
  const A = atelier(), deux = (p, prof, m) => p.m.add(tour(prof, m(), coupe), capot(tour(prof, m(), part)));
  const acier = () => mat.metal(0xdfe4ea, .24), laiton = () => mat.metal(0xffcf4a, .28), cuivre = () => mat.metal(0xff7d3b, .3), bleu = () => mat.metal(0x3f6cff, .3);
  // Une dent : un pavé au bout taillé en biseau, posé debout contre un cylindre de rayon r, à l'angle a.
  const dent = (m, a, r, larg, haut, bas, biais, ep, sens) => {
    const w = larg / 2, P = sens > 0 ? [[-w, bas], [w, bas], [w, haut - biais], [-w, haut]] : [[-w, bas + biais], [w, bas], [w, haut], [-w, haut]];
    const o = mesh(extr(poly(P), ep, .012), m, [0, 0, r]), g = new T.Group(); g.add(o); g.rotation.y = a; return g;
  };
  A.root.add(axe([0, -4.5, 0], [0, 4.7, 0]));

  const co = A.piece('corps', [2.1, -.2, 0], [.62, -.9, 0]);
  deux(co, [[.62, 2.6], [.66, 2.5], [.66, -1.5], [.6, -2.1], [.24, -3.0], [.13, -3.0], [.13, -2.62], [.42, -2.52], [.5, -1.9], [.52, 2.3], [.33, 2.42], [.33, 2.6]], () => mat.laque(0xffd84a));
  deux(co, [[.672, -.2], [.672, -.32], [.6, -.32], [.6, -.2]], acier);
  const ar = A.piece('arrets', [2.1, .6, 0], [-.42, 1.75, .2]);
  for (let k = 0; k < 4; k++) { const g = dent(cuivre(), (45 + 90 * k) * D, .33, .3, 2.25, 1.0, .2, .17, -1); ar.m.add(k ? g : capot(g)); }

  const ag = A.piece('agrafe', [-1.9, 1.0, 0], [-.92, .9, 0]);
  ag.m.add(mesh(box(.34, .12, .3), acier(), [-.76, 2.3, 0]), mesh(box(.08, 2.5, .3), acier(), [-.92, 1.1, 0]), mesh(new T.SphereGeometry(.1, 20, 14), acier(), [-.86, -.1, 0]));

  const bo = A.piece('bouton', [0, 1.9, 0], [.2, 3.2, .2]), bg = new T.Group();
  bg.add(mesh(cyl(.27, 1.75), acier(), [0, 2.98, 0]), mesh(cyl(.21, .1, 56, .27), acier(), [0, 3.905, 0]));
  for (let k = 0; k < 8; k++) bg.add(dent(acier(), (45 * k + 10) * D, .14, .17, 2.2, 1.86, .16, .11, -1));
  bo.m.add(bg);
  const ca = A.piece('came', [0, .9, 0], [.4, 1.55, .2]), cg = new T.Group();
  cg.add(mesh(cyl(.25, .8), bleu(), [0, 1.35, 0]), mesh(cyl(.17, .14), bleu(), [0, .9, 0]));
  for (let k = 0; k < 4; k++) cg.add(dent(bleu(), 90 * k * D, .22, .26, 1.86, 1.05, .2, .24, 1));
  ca.m.add(cg);

  const re = A.piece('recharge', [0, -.4, 0], [.2, 0, .1]), rg = new T.Group(), enc = A.piece('encre', [0, -.4, 0], [.1, -.7, .1]), eg = new T.Group();
  const tube = [[.2, .82], [.2, -1.9], [.09, -2.2], [.09, -2.66], [.05, -2.72], [.05, -2.2], [.15, -1.85], [.15, .82]];
  rg.add(tour(tube, laiton(), coupe), capot(tour(tube, laiton(), part)), mesh(cyl(.27, .1), laiton(), [0, -1.1, 0]), mesh(cyl(.17, .06), laiton(), [0, .82, 0])); re.m.add(rg);
  eg.add(tour([[0, .3], [.145, .3], [.145, -1.85], [.05, -2.2], [.05, -2.68], [0, -2.68]], mat.plein(0x2f55ff), { start: 0, len: 2 * PI })); enc.m.add(eg);
  const bi = A.piece('bille', [0, -1.5, 0], [.05, -2.74, .05]), sph = mesh(new T.SphereGeometry(.075, 28, 20), acier()); bi.m.add(sph);
  const rs = A.piece('ressort', [-1.5, -.6, 0], [-.3, -1.9, .1]), sp = mesh(ressort(.32, 1, 8, .032), mat.metal(0xf0f2f5, .25), [0, -2.5, 0]); rs.m.add(sp);

  bg.add(bo.ancre); cg.add(ca.ancre); rg.add(re.ancre); eg.add(enc.ancre); // les noms suivent les pièces qui bougent
  // Deux clics : [moment, course vers le bas, angle de la came en degrés]
  const C = [[0, 0, 0], [.06, 0, 0], [.2, -1.06, 0], [.25, -1.06, 14], [.36, -.8, 45], [.56, -.8, 45], [.66, -1.06, 45], [.71, -1.06, 59], [.92, 0, 90], [1, 0, 90]];
  const lit = t => { let i = 1; while (i < C.length - 1 && t > C[i][0]) i++; const [a, b] = [C[i - 1], C[i]], k = smooth(a[0], b[0], t); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; };
  return {
    ...A, dedans: ['came', 'arrets', 'recharge', 'encre', 'ressort'], ouvert: { c: [.1, .35, 0], t: [6.6, 10.6] }, mur: -1.2, incline: -.95, taille: [3.4, 8.2], centre: [0, .3, 0], vue: [.3, .14, 1],
    maj(t, tps, e) {
      const [y, a] = lit(t); bg.position.y = cg.position.y = rg.position.y = eg.position.y = y; sph.position.y = -2.74 + y;
      cg.rotation.y = a * D; sp.scale.y = 1.35 + y;
    },
  };
}
