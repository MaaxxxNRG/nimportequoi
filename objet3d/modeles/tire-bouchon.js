// Le tire-bouchon à bras : une vis, une tige à anneaux, deux pignons au bout de deux leviers.
import { T, mat, mesh, cyl, box, poly, extr, tour, atelier, capot, axe, smooth } from '../kit.js';
const PI = Math.PI, D = PI / 180, ouv = -22 * D, coupe = { start: 68 * D, len: 270 * D }, part = { start: ouv, len: 90 * D, segs: 24 };
// S = course de la tige, R = rayon des pignons, N = dents, P = hauteur des axes, X = écart des axes, V = pas de la mèche
const S = 1.8, R = .7, N = 14, P = 2.75, X = .96, PAS = 2 * PI * R / N, V = .36;

export default function tireBouchon() {
  const A = atelier(), deux = (p, prof, m) => p.add(tour(prof, m(), coupe), capot(tour(prof, m(), part)));
  const acier = () => mat.metal(0xdfe4ea), laiton = () => mat.metal(0xffcf4a), cuivre = () => mat.metal(0xff7d3b), bleu = () => mat.metal(0x3f6cff);
  A.root.add(axe([0, -3.2, 0], [0, 6.3, 0]));

  const go = A.piece('goulot', [0, -1.9, 0], [-.6, -1.6, .2]);
  deux(go.m, [[.42, 0], [.6, 0], [.66, -.06], [.7, -.14], [.7, -.42], [.6, -.52], [.6, -2.4], [.72, -2.9], [.56, -2.9], [.42, -2.4]], () => mat.ceram());
  const bo = A.piece('bouchon', [0, -1.1, 0], [.3, -1.2, .3]), bg = new T.Group(); bo.m.add(bg);
  deux(bg, [[0, 0], [.4, 0], [.415, -.03], [.415, -1.72], [.4, -1.75], [0, -1.75]], () => mat.mat(0xf0a35e));

  const cl = A.piece('cloche', [-4, -.6, 0], [-.6, .9, .2]);
  deux(cl.m, [[.9, -.6], [.9, .1], [.66, .55], [.66, 1.92], [.4, 1.92], [.4, 1.84], [.55, 1.84], [.55, .02], [.74, .02], [.74, -.6]], acier);
  const joue = [[-.5, 1.9], [.5, 1.9], [1.16, 2.5], [1.16, 2.98], [.98, 3.1], [-.98, 3.1], [-1.16, 2.98], [-1.16, 2.5]];
  cl.m.add(mesh(extr(poly(joue), .1, .012), acier(), [0, 0, -.5]), capot(mesh(extr(poly(joue), .1, .012), acier(), [0, 0, .4])));
  const ax = A.piece('axes', [0, 0, 2.6], [X, P, .5]);
  for (const s of [1, -1]) ax.m.add(mesh(cyl(.11, 1.1), cuivre(), [s * X, P, 0], [PI / 2, 0, 0]));

  // Les bras et leurs pignons ne font qu'un : quand l'un tourne, l'autre aussi.
  const br = A.piece('bras', [0, 0, 1.6], [1.6, 1, .2]), pi = A.piece('pignons', [0, 0, 1.6], [-X, P + .3, .2]), roues = [];
  const dents = []; for (let k = 0; k < N; k++) for (const [r, a] of [[.6, -.31], [.79, -.13], [.79, .13], [.6, .31]]) { const b = (k + a) * 2 * PI / N; dents.push([Math.cos(b) * r, Math.sin(b) * r]); }
  for (const s of [1, -1]) {
    const gp = new T.Group(), gb = new T.Group(); gp.position.set(s * X, P, 0); gb.position.copy(gp.position);
    gp.add(mesh(extr(poly(dents), .34, .012), bleu(), [0, 0, -.17]));
    const u = [Math.sin(18 * D) * s, -Math.cos(18 * D)], v = [-u[1], u[0]], q = (l, w) => [u[0] * l + v[0] * w, u[1] * l + v[1] * w];
    gb.add(mesh(extr(poly([q(.45, -.17), q(2.5, -.13), q(2.5, .13), q(.45, .17)]), .24, .02), bleu(), [0, 0, -.12]));
    gb.add(mesh(cyl(.24, .26, 40), bleu(), [u[0] * 2.62, u[1] * 2.62, 0], [PI / 2, 0, 0]));
    pi.m.add(gp); br.m.add(gb); roues.push([gp, gb, s]);
  }

  // La tige : des anneaux au lieu de dents droites, donc on peut la visser sans quitter les pignons.
  const ti = A.piece('tige', [0, 1.9, 0], [.2, 4.4, .2]), tg = new T.Group(), prof = [[0, 2.02], [.17, 2.02]];
  for (let k = -1; k <= 6; k++) { const y = P + (k + .5) * PAS; prof.push([.17, y - .1], [.34, y - .04], [.34, y + .04], [.17, y + .1]); }
  prof.push([.17, 5.45], [0, 5.45]); tg.add(tour(prof, laiton())); ti.m.add(tg);
  const me = A.piece('meche', [0, .5, 0], [.2, .7, .2]), mg = new T.Group(); me.m.add(mg);
  class H extends T.Curve { getPoint(k, o = new T.Vector3()) { const y = .1 + k * 1.92, a = (y - .1) / V * 2 * PI, r = .19 * smooth(0, .06, k) * (1 - smooth(.93, 1, k)); return o.set(Math.cos(a) * r, y, -Math.sin(a) * r); } }
  mg.add(mesh(new T.TubeGeometry(new H(), 260, .05, 10), laiton()), mesh(new T.ConeGeometry(.05, .12, 16), laiton(), [0, .06, 0], [PI, 0, 0]));
  const po = A.piece('poignee', [0, 2.3, 0], [.4, 5.8, .1]), pg = new T.Group(); po.m.add(pg);
  const f = new T.Shape(); f.absarc(-.5, 0, .3, PI / 2, PI * 1.5); f.absarc(.5, 0, .3, -PI / 2, PI / 2); f.closePath();
  const trou = new T.Path(); trou.absarc(0, .02, .15, 0, PI * 2); f.holes.push(trou);
  pg.add(mesh(extr(f, .26, .03), acier(), [0, 5.72, -.13]));

  tg.add(ti.ancre); mg.add(me.ancre); pg.add(po.ancre); bg.add(bo.ancre);
  roues[0][1].add(br.ancre); br.ancre.position.set(.45, -1.5, .15); roues[1][0].add(pi.ancre); pi.ancre.position.set(0, .3, .2);
  return {
    ...A, dedans: ['tige', 'meche', 'bouchon', 'pignons'], ouvert: { c: [-1.1, 1.9, 0], t: [8, 13.4] }, mur: -1.2, taille: [4.4, 9.4], centre: [0, 1.6, 0], vue: [.3, .14, 1],
    maj(t) {
      const a = smooth(.06, .5, t), b = smooth(.6, .95, t), d = S * (a - b); // a : on visse, b : on abaisse les bras
      for (const g of [tg, mg, pg]) { g.position.y = -d; g.rotation.y = -S * a / V * 2 * PI; }
      bg.position.y = S * b;
      for (const [gp, gb, s] of roues) gp.rotation.z = gb.rotation.z = s * d / R;
    },
  };
}
