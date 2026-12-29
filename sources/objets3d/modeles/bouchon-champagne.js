// Le bouchon de champagne : du liège écrasé dans un col trop étroit, du gaz qui pousse, un fil de fer qui retient.
import { T, mat, mesh, cyl, tour, liquide, gouttes, atelier, capot, axe, smooth, lerp } from '../kit.js';
const PI = Math.PI, D = PI / 180, ouv = -22 * D, coupe = { start: 68 * D, len: 270 * D }, part = { start: ouv, len: 90 * D, segs: 24 };
// COL = rayon intérieur du col, LEV = haut du col, BAS = bas du bouchon au départ, H = hauteur du bouchon, R = hauteur des rondelles, NIV = niveau du vin
const COL = .42, LEV = 2.15, BAS = .95, H = 2, R = .5, NIV = .1;

// Rayon du bouchon à la hauteur l quand il est monté de d : serré dans le col, il se détend dès qu'il en sort.
const libre = l => l < 1.05 ? lerp(.6, .54, smooth(0, .9, l)) : lerp(.54, .72, smooth(1.05, 1.5, l)) - .1 * smooth(1.82, 2, l);
const rayon = (l, d) => { const y = BAS + d + l; return lerp(COL - .005, libre(l), smooth(LEV, LEV + .24, y)); };
const profil = (a, b, d) => { const n = 26, p = [[0, a]]; for (let i = 0; i <= n; i++) { const l = lerp(a, b, i / n); p.push([rayon(l, d), l]); } p.push([0, b]); return p; };

export default function bouchonChampagne() {
  const A = atelier(), deux = (g, prof, m) => { const a = tour(prof, m(), coupe), b = capot(tour(prof, m(), part)); g.add(a, b); return [a, b]; };
  const acier = () => mat.metal(0xdfe4ea);
  A.root.add(axe([0, -4.1, 0], [0, 5.5, 0]));

  const bt = A.piece('bouteille', [-2.1, 0, 0], [-1.1, -1.7, .4]);
  deux(bt.m, [[0, -3.2], [.8, -3.5], [1.05, -3.7], [1.45, -3.7], [1.55, -3.58], [1.55, -2.2], [1.3, -1.4], [.82, -.6], [.65, .1], [.62, 1.55], [.76, 1.6], [.76, 1.85], [.65, 1.92], [.62, LEV], [COL, LEV], [COL, 0], [.6, -.65], [1.08, -1.45], [1.32, -2.25], [1.32, -3.4], [1.15, -3.5], [.92, -3.32], [0, -2.98]], () => mat.laque(0x7ccf8a));
  const vi = A.piece('vin', [2.1, 0, 0], [.75, -2.4, .35]), teinte = m => { m.userData.mt = 'plein'; return m; }, jus = () => teinte(mat.eau(0xffc23a, .55)); // garde sa couleur dans le rendu « Matières »
  const bain = tour([[0, -2.97], [.92, -3.31], [1.15, -3.49], [1.31, -3.39], [1.31, -2.25], [1.07, -1.45], [.59, -.65], [.415, 0], [.415, NIV], [0, NIV]], jus(), coupe); bain.children.forEach(c => { c.material = jus(); }); vi.m.add(bain);

  const ga = A.piece('gaz', [0, .45, 0], [.2, .5, .1]);
  const ch = liquide(n => [[0, NIV + .005], [.415, NIV + .005], [.415, n - 1], [0, n - 1]], teinte(mat.eau(0xff6a5a, .3)), coupe); ga.m.add(ch);
  let hautGaz = BAS;
  const agite = gouttes(16, (u, i) => { const a = i * 2.4 + u * 2 * PI * (i % 2 ? 1 : -1), r = .08 + .27 * Math.abs(Math.sin(i * 1.7 + u * 2 * PI)); return [Math.sin(23 * D) * .12 + Math.cos(a) * r * .8, NIV + .1 + (hautGaz - NIV - .2) * (.5 + .5 * Math.sin(i * 2.1 + u * 4 * PI)), .16 + .08 * Math.sin(a), 1, 0xff4b3a]; }, .034);
  ga.m.add(agite);

  const bo = A.piece('bouchon', [0, 1.7, 0], [.35, 1.6, .3]), bg = new T.Group(); bo.m.add(bg);
  const ro = A.piece('rondelles', [0, 1.05, 0], [.2, .25, .2]), rg = new T.Group(); ro.m.add(rg);
  const paires = [[deux(bg, profil(R, H, 0), () => mat.mat(0xf0b26a)), R, H], [deux(rg, profil(.25, R, 0), () => mat.mat(0xd9813f)), .25, R], [deux(rg, profil(0, .25, 0), () => mat.mat(0xe79a55)), 0, .25]];
  const essai = mat.mat(0xffffff); let vu = 0;
  const detend = d => { // même maillage, nouvelle silhouette
    d = Math.round(d * 100) / 100; if (d === vu) return; vu = d;
    for (const [ps, a, b] of paires) ps.forEach((g, i) => tour(profil(a, b, d), essai, i ? part : coupe).children.forEach((c, k) => { g.children[k].geometry.dispose(); g.children[k].geometry = c.geometry; }));
  };

  const mu = A.piece('muselet', [0, 3.3, 0], [-.8, 2.3, .2]), mg = new T.Group(); mu.m.add(mg);
  for (let k = 0; k < 4; k++) {
    const a = (20 + 90 * k) * D, pt = (r, y) => new T.Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
    mg.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3([pt(.4, 3.03), pt(.68, 2.96), pt(.79, 2.7), pt(.8, 2.2), pt(.81, 1.75), pt(.72, 1.5)]), 40, .03, 8), acier()));
  }
  mg.add(mesh(new T.TorusGeometry(.72, .032, 10, 64), acier(), [0, 1.5, 0], [PI / 2, 0, 0]), mesh(new T.TorusGeometry(.4, .03, 10, 48), acier(), [0, 3.03, 0], [PI / 2, 0, 0]));
  const boucle = mesh(new T.TorusGeometry(.13, .028, 10, 32), acier(), [-.92, 1.5, 0], [PI / 2, 0, 0]); boucle.scale.set(1.5, 1, 1); mg.add(boucle);
  const pl = A.piece('plaque', [0, 3.8, 0], [.1, 3.02, .3]), pg = new T.Group(); pl.m.add(pg);
  pg.add(tour([[0, 2.965], [.5, 2.965], [.55, 2.91], [.58, 2.93], [.52, 3.01], [0, 3.01]], mat.laque(0xff5a5f)));

  // Après le pop : le brouillard au bout du col, puis les bulles dans le vin.
  const brume = gouttes(46, (u, i) => { const a = i * 2.4, r = .1 + (.25 + .75 * (i % 5) / 5) * u; return [Math.cos(a) * r, LEV - .5 + 1.75 * u, Math.sin(a) * r, 1.6 * Math.sin(PI * Math.min(1, u * 1.1)) + .01, 0xcfe0f5]; }, .055); A.root.add(brume);
  const bulles = gouttes(44, (u, i) => { const s = i % 2, r0 = .15 + .95 * ((i * .37) % 1), y = lerp(-2.9, NIV - .05, u), m = y < -2.25 ? 1.2 : y < -1.45 ? lerp(1.2, .97, (y + 2.25) / .8) : y < -.65 ? lerp(.97, .5, (y + 1.45) / .8) : lerp(.5, .34, Math.min(1, (y + .65) / .65)), r = Math.min(r0, m), a = s ? 66 * D : -20 * D; return [Math.sin(a) * r, y, Math.cos(a) * r, .6 + .7 * u, 0xffffff]; }, .034); vi.m.add(bulles);

  bg.add(bo.ancre); rg.add(ro.ancre); mg.add(mu.ancre); pg.add(pl.ancre);
  return {
    ...A, dedans: ['vin', 'gaz', 'rondelles'], ouvert: { c: [0, 1.6, 0], t: [8.6, 12.8] }, mur: -1.7, taille: [5.8, 9.4], centre: [-.55, .72, 0], vue: [.3, .14, 1],
    maj(t, tps, e) {
      const u = smooth(.12, .22, t), v = smooth(.2, .34, t), ec = e > .02, k = 1 - e; // en vue éclatée, tout repart de la bouteille fermée
      const mx = -2.75 * v * k, my = (1.7 * u * (1 - v) - 5.17 * v) * k;
      for (const g of [mg, pg]) { g.position.set(mx, my, 0); g.scale.set(1 + .22 * u * k, 1, 1 + .22 * u * k); }
      const saut = smooth(.6, .68, t) * k, d = .95 * smooth(.42, .6, t) * k + 1.35 * saut; detend(d);
      for (const g of [bg, rg]) { g.position.set(.25 * saut, BAS + d, 0); g.rotation.z = -.16 * saut; }
      hautGaz = Math.min(BAS + d, LEV); const plein = ec ? 1 : 1 - smooth(.6, .64, t);
      ch.niveau(hautGaz + 1); ch.visible = ch.visible && plein > .5; agite.anime(tps, plein > .5 ? 1 : 0, .22);
      brume.anime(tps, !ec ? smooth(.6, .65, t) * (1 - smooth(.8, .97, t)) : 0, .5);
      bulles.anime(tps, smooth(.62, .85, t), .28);
    },
  };
}
