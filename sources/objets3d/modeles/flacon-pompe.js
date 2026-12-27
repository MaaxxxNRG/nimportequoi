// Le flacon pompe : un piston, un ressort et deux billes qui font la circulation.
import { T, mat, mesh, extr, poly, tour, ressort, liquide, gouttes, atelier, capot, axe, smooth, tranche } from '../kit.js';
const PI = Math.PI, D = PI / 180, ouv = -22 * D, coupe = { start: 68 * D, len: 270 * D }, part = { start: ouv, len: 90 * D, segs: 24 };
// C = course du piston, Y = bas du piston au repos, SAVON = couleur du produit
const C = .85, Y = .75, SAVON = 0x3fa2ff;

export default function flaconPompe() {
  const A = atelier(), deux = (g, prof, m) => g.add(tour(prof, m(), coupe), capot(tour(prof, m(), part)));
  const acier = () => mat.metal(0xdfe4ea), cuivre = () => mat.metal(0xff7d3b), laiton = () => mat.metal(0xffcf4a), jus = (o = .55) => mat.eau(SAVON, o);
  A.root.add(axe([0, -4.2, 0], [0, 3.9, 0]));

  const fl = A.piece('flacon', [-3.5, 0, 0], [-1.35, -1.6, .2]);
  deux(fl.m, [[0, -3.7], [1.3, -3.7], [1.42, -3.58], [1.42, .1], [1.3, .5], [.7, .92], [.7, 1.42], [.54, 1.42], [.54, .84], [1.18, .42], [1.3, .06], [1.3, -3.5], [1.22, -3.58], [0, -3.58]], () => mat.ceram());
  const sa = A.piece('savon', [-3.5, 0, 0], [1, -1.9, .3]);
  const bain = tour([[.155, -3.57], [1.22, -3.57], [1.29, -3.49], [1.29, -1.2], [.155, -1.2]], jus(), coupe); bain.children.forEach(c => { c.material = jus(); }); sa.m.add(bain);

  const cy = A.piece('cylindre', [0, 0, 0], [.45, .1, .05]);
  deux(cy.m, [[.68, 1.5], [.68, 1.43], [.51, 1.43], [.51, -.5], [.2, -.86], [.2, -1.1], [.15, -1.1], [.15, -.84], [.1, -.8], [.42, -.45], [.42, 1.5]], () => mat.plast(0xe9ecf1));
  const tu = A.piece('tube', [0, -1.1, 0], [.15, -2.4, .1]);
  deux(tu.m, [[.1, -.86], [.148, -.86], [.148, -3.3], [.1, -3.42]], () => mat.plast(0xffffff));
  const colonne = tour([[0, -.82], [.098, -.82], [.098, -3.36], [0, -3.36]], jus()); tu.m.add(colonne);

  const ba = A.piece('bague', [0, 1.05, 0], [-.88, 1.3, .1]);
  deux(ba.m, [[.28, 1.66], [.82, 1.66], [.9, 1.58], [.9, .98], [.73, .98], [.73, 1.51], [.28, 1.51]], acier);

  // Le piston et sa tige creuse. Une petite loge, au milieu, abrite la bille du haut.
  const pi = A.piece('piston', [0, 2, 0], [.3, Y + .2, 0]), pg = new T.Group(); pi.m.add(pg);
  deux(pg, [[.09, Y], [.415, Y], [.415, Y + .1], [.38, Y + .14], [.38, Y + .22], [.415, Y + .26], [.415, Y + .36], [.25, Y + .36], [.25, 2.62], [.11, 2.62], [.11, Y + .64], [.19, Y + .52], [.19, Y + .22], [.09, Y + .1]], cuivre);
  const te = A.piece('tete', [0, 2.9, 0], [-.3, 3.1, .2]), tg = new T.Group(); te.m.add(tg);
  const blanc = () => mat.laque(0x6fd3b5);
  deux(tg, [[0, 3.14], [.42, 3.14], [.52, 3.08], [.52, 2.95], [0, 2.95]], blanc);
  deux(tg, [[.11, 2.8], [.52, 2.8], [.52, 2.62], [.11, 2.62]], blanc);
  const paroi = [[.44, 2.95], [.52, 2.95], [.52, 2.8], [.44, 2.8]];
  tg.add(tour(paroi, blanc(), { start: 81 * D, len: 257 * D }), capot(tour(paroi, blanc(), { start: ouv, len: 78 * D, segs: 24 })));
  // Le bec est coupé dans l'axe : on voit le conduit de profil.
  const be = new T.Group(); be.rotation.y = ouv; tg.add(be);
  const bloc = (pts, p, z, m) => mesh(extr(poly(pts), p, 0), m, [0, 0, z]);
  const haut = [[.45, 3.08], [1.6, 3.08], [1.88, 2.88], [1.88, 2.4], [1.78, 2.4], [1.78, 2.82], [1.56, 2.95], [.45, 2.95]], bas = [[.45, 2.8], [1.64, 2.8], [1.64, 2.4], [1.54, 2.4], [1.54, 2.64], [.45, 2.64]];
  const plein = [[.45, 3.08], [1.6, 3.08], [1.88, 2.88], [1.88, 2.4], [1.54, 2.4], [1.54, 2.64], [.45, 2.64]];
  be.add(tranche(bloc(haut, .17, -.17, blanc()), 3, .17), tranche(bloc(bas, .17, -.17, blanc()), 3, .17), bloc(plein, .06, -.18, blanc()), capot(bloc(plein, .18, 0, blanc())));
  // Le savon déjà dans la tige et dans le bec
  const plume = tour([[0, 2.95], [.44, 2.95], [.44, 2.8], [.108, 2.8], [.108, Y + .64], [0, Y + .64]], jus()); tg.add(plume);
  be.add(bloc([[.44, 2.95], [1.56, 2.95], [1.78, 2.82], [1.78, 2.42], [1.64, 2.42], [1.64, 2.8], [.44, 2.8]], .1, -.11, jus()));

  const rs = A.piece('ressort', [1.7, .3, 0], [.34, .1, .1]), sp = mesh(ressort(.335, 1, 5, .03), mat.metal(0xf0f2f5), [0, -.49, 0]); rs.m.add(sp);
  const b1 = A.piece('bille', [1.7, -.5, 0], [.1, -.67, .1]), n1 = mesh(new T.SphereGeometry(.16, 32, 24), laiton()); b1.m.add(n1);
  const b2 = A.piece('clapet', [1.7, 1.6, 0], [.1, Y + .19, .1]), n2 = mesh(new T.SphereGeometry(.125, 32, 24), laiton()); b2.m.add(n2);
  const ch = liquide(n => [[0, -.79], [.1, -.79], [.415, -.44], [.415, n - 1], [0, n - 1]], jus(.32)); cy.m.add(ch);

  // La dose : elle gonfle au bout du bec, tombe, et s'étale.
  const dose = new T.Group(), noix = mesh(new T.SphereGeometry(.2, 32, 24), jus(.85)); dose.add(noix); const fixe = new T.Group(); fixe.rotation.y = ouv; fixe.add(dose); te.m.add(fixe);
  const g1 = gouttes(9, u => [0, -3.3 + 2.45 * u, 0, 1, 0xffffff], .045), g2 = gouttes(7, u => [0, Y + .72 + 1.38 * u, 0, 1, 0xffffff], .045); tu.m.add(g1); pg.add(g2);

  pg.add(pi.ancre); tg.add(te.ancre); n1.add(b1.ancre); b1.ancre.position.set(.05, 0, .1); n2.add(b2.ancre); b2.ancre.position.set(.05, 0, .1);
  return {
    ...A, dedans: ['piston', 'ressort', 'bille', 'clapet', 'tube', 'savon', 'cylindre'], ouvert: { c: [-1.3, .7, 0], t: [8.4, 12] }, mur: -1.5, taille: [4.4, 7.6], centre: [.15, -.25, 0], vue: [.3, .14, 1],
    maj(t, tps, e) {
      const y = -C * (smooth(.07, .38, t) - smooth(.46, .82, t)), presse = smooth(.07, .1, t) * (1 - smooth(.37, .4, t)), monte = smooth(.46, .49, t) * (1 - smooth(.8, .84, t));
      pg.position.y = tg.position.y = y; sp.scale.y = Y + .49 + y;
      n1.position.y = -.67 + .19 * monte; n2.position.y = Y + .19 + y + .15 * presse;
      ch.niveau(Y + y + 1); ch.visible = ch.visible && !(e > .02); plume.visible = !(e > .02);
      const k = smooth(.1, .38, t), f = smooth(.4, .54, t), bec = 2.4 + y - .12 * k, sol = -3.62;
      dose.visible = k > .02 && !(e > .02); const f2 = f * f; dose.position.set(1.71, bec + (sol - bec) * f2, -.04);
      const plat = smooth(.53, .58, t); noix.scale.set(k * (1 + .5 * plat), k * (1 - .5 * plat), k * (1 + .5 * plat));
      g1.anime(tps, monte, .5); g2.anime(tps, presse, .5);
    },
  };
}
