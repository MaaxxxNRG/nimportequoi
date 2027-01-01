// Le tampon dateur auto-encreur : on appuie, la platine quitte l'encreur, fait demi-tour autour de son axe et frappe le papier.
import { T, mat, mesh, cyl, box, poly, extr, ressort, atelier, capot, axe, smooth } from '../kit.js';
const PI = Math.PI;
// HAUT et BAS = hauteur de l'axe au repos et à l'impression, MI = hauteur du téton, PIV = rivet du levier, INC = inclinaison maximale du levier
const HAUT = 3.05, BAS = .76, MI = (HAUT + BAS) / 2, PIV = .4, INC = .24;
const bosse = y => { const k = Math.min(1, Math.abs(y - MI) / .85); return 1 - k * k * (3 - 2 * k); };
const pente = y => INC * bosse(y);                                       // inclinaison du levier quand l'axe est à la hauteur y
const teton = y => { const a = pente(y), l = MI - PIV; return [-Math.sin(a) * l, PIV + Math.cos(a) * l]; };
const tourne = y => { const [x, h] = teton(y); const a = Math.atan2(h - y, x) + PI / 2; return a > 1 ? a - 2 * PI : a; }; // la fourche vise toujours le téton

// Les chiffres en relief, sur une grille de 3 x 5
const L = { 1: '010110010010111', J: '001001001101010', A: '010101111101101', N: '111101101101101', V: '101101101101010', 2: '110001010100111', 0: '111101101101111', 7: '111001010010010', ' ': '000000000000000' };
function texte(mot, c, ep, m) {
  const f = []; let x = 0;
  for (const l of mot) { const g = L[l]; for (let i = 0; i < 15; i++) if (g[i] === '1') { const a = x + i % 3 * c, b = (4 - Math.floor(i / 3)) * c; f.push(poly([[a, b], [a + c, b], [a + c, b + c], [a, b + c]])); } x += (l === ' ' ? 2 : 4) * c; }
  const geo = new T.ExtrudeGeometry(f, { depth: ep, bevelEnabled: false }); geo.translate(-(x - c) / 2, -2.5 * c, 0); return mesh(geo, m);
}

export default function tamponDateur() {
  const A = atelier(), acier = () => mat.metal(0xdfe4ea), laiton = () => mat.metal(0xffcf4a), cuivre = () => mat.metal(0xff7d3b), bleu = () => mat.metal(0x3f6cff), gris = () => mat.plast(0xe9ecf1);
  const long = (pts, m, z0, z1) => mesh(extr(poly(pts), z1 - z0, .015), m, [0, 0, z0]);
  A.root.add(axe([0, -.5, 0], [0, 8, 0]));

  const pa = A.piece('papier', [0, -1.1, 0], [1.9, .05, 1.6]), pg = new T.Group(); pa.m.add(pg);
  pg.add(mesh(box(4.4, .05, 4.2), mat.ceram(), [0, -.035, 0]));
  const trace = texte('1 JAN 2027', .065, .012, mat.plein(0x2f55ff)); trace.rotation.set(-PI / 2, 0, PI / 2); trace.position.y = -.008; pg.add(trace);

  // Le boîtier : deux longs côtés, un fond percé d'une rainure, un plafond qui porte l'encreur
  const bo = A.piece('boitier', [-3.6, 0, 0], [-1.42, .7, .6]);
  for (const s of [-1, 1]) bo.m.add(long([[s * 1.36, .02], [s * 1.46, .02], [s * 1.46, 4.42], [s * 1.36, 4.42]], gris(), -1.6, 1.6));
  bo.m.add(mesh(box(2.72, .1, 3.2), gris(), [0, 4.37, 0]));
  const fond = (z, c) => { for (const s of [-1, 1]) { const o = mesh(box(1.3, 4.4, .07), gris(), [s * .81, 2.22, z]); bo.m.add(c ? capot(o) : o); } };
  fond(-1.64); fond(1.68, true);

  const en = A.piece('encreur', [-3.6, 1.6, 0], [-.9, 4.02, 1.1]);
  en.m.add(mesh(box(2.4, .26, 2.9), mat.plast(0x23262e), [0, 4.17, 0]), mesh(box(2.2, .2, 2.7), mat.mat(0x2f55ff), [0, 3.94, 0]));

  // Le capuchon : on appuie dessus, ses deux bras poussent l'axe
  const ca = A.piece('capuchon', [0, 2, 0], [-1.2, 7.3, .6]), cg = new T.Group(); ca.m.add(cg);
  const coque = [[-1.66, 4.7], [-1.53, 4.7], [-1.53, 7.25], [1.53, 7.25], [1.53, 4.7], [1.66, 4.7], [1.66, 7.28], [1.5, 7.5], [-1.5, 7.5], [-1.66, 7.28]];
  cg.add(long(coque, mat.laque(0xff8a80), -1.95, .1), capot(long(coque, mat.laque(0xff8a80), .1, 1.95)));
  for (const s of [-1, 1]) { const o = mesh(box(.4, 4.45, .1), mat.laque(0xff8a80), [0, 5.05, s * 1.83]); cg.add(s > 0 ? capot(o) : o); }
  for (const s of [-1, 1]) { const o = mesh(box(3.3, 2.55, .08), mat.laque(0xff8a80), [0, 5.98, s * 1.95]); cg.add(s > 0 ? capot(o) : o); }
  const re = A.piece('ressort', [3.2, 1.6, 0], [.5, 5.9, .3]), sp = mesh(ressort(.5, 1, 6, .05), mat.metal(0xf0f2f5), [0, 4.45, 0]); re.m.add(sp); sp.add(re.ancre); re.ancre.position.set(.45, .55, .2);

  // La platine : l'axe, la fourche et la plaque. Face vers le haut au repos.
  const pl = A.piece('platine', [3.4, -.2, 0], [.72, HAUT + .6, 1]), g1 = new T.Group(); pl.m.add(g1);
  const ax = A.piece('axe', [3.4, -1.6, 1.2], [.1, HAUT, 1.95]), g2 = new T.Group(); ax.m.add(g2);
  g2.add(mesh(cyl(.11, .95), laiton(), [0, 0, 1.47], [PI / 2, 0, 0]), mesh(cyl(.11, .95), laiton(), [0, 0, -1.47], [PI / 2, 0, 0]));
  const joue = [[-.3, -.3], [.3, -.3], [.74, .48], [.74, .62], [-.74, .62], [-.74, .48]];
  g1.add(long(joue, acier(), -1.14, -1.06), capot(long(joue, acier(), 1.02, 1.1)));
  for (const s of [-1, 1]) g1.add(mesh(box(.44, .14, 2.2), acier(), [s * .52, .55, 0]));
  g1.add(long([[-.25, .26], [-.25, -1.24], [-.105, -1.24], [-.105, -.16], [.105, -.16], [.105, -1.24], [.25, -1.24], [.25, .26]], laiton(), 1.36, 1.46));

  // Les bandes de caoutchouc : jour, mois, année. Elles font le tour d'une molette.
  const ba = A.piece('bandes', [3.4, 1.3, 0], [0, HAUT + .2, .9]), g3 = new T.Group(); ba.m.add(g3);
  const boucle = r => { const P = []; for (let i = 0; i <= 24; i++) { const a = PI + PI * i / 24; P.push([Math.cos(a) * r, Math.sin(a) * r]); } P.push([.26, .68 - .36 + r - .02], [-.26, .68 - .36 + r - .02]); return P; };
  for (const [z, l] of [[-.72, .6], [-.02, .62], [.5, .2], [.8, .2]]) {
    const s = poly(boucle(.34)); s.holes.push(new T.Path(boucle(.28).map(p => new T.Vector2(...p)).reverse()));
    g3.add(mesh(extr(s, l, 0), mat.mat(0xff7d3b), [0, 0, z - l / 2]), mesh(cyl(.27, l * .96), acier(), [0, 0, z], [PI / 2, 0, 0]), mesh(cyl(.4, .05, 18), bleu(), [0, 0, z + l / 2 + .03], [PI / 2, 0, 0]));
  }
  const relief = texte('1 JAN 2027', .065, .1, mat.mat(0xff7d3b)); relief.rotation.set(-PI / 2, 0, PI / 2); relief.scale.y = -1; relief.position.y = .645; g3.add(relief);

  // Le levier à rainure coudée, et son téton qui force la platine à tourner
  const le = A.piece('levier', [0, -.2, 2.6], [-.5, .9, 1.5]), g4 = new T.Group(); g4.position.y = PIV; le.m.add(g4);
  const bord = s => Array.from({ length: 41 }, (_, i) => { const y = BAS - .02 + (HAUT - BAS + .04) * i / 40, a = pente(y); return [Math.sin(a) * (y - PIV) + s * .125, Math.cos(a) * (y - PIV)]; });
  const lame = new T.Shape(); [[-.38, -.2], [.38, -.2], [.55, .9], [.72, 1.5], [.55, 2.1], [.38, 2.95], [-.38, 2.95], [-.5, 1.5]].forEach((p, i) => i ? lame.lineTo(...p) : lame.moveTo(...p)); lame.closePath();
  lame.holes.push(new T.Path([...bord(1), ...bord(-1).reverse()].map(p => new T.Vector2(...p))));
  g4.add(mesh(extr(lame, .07, .01), bleu(), [0, 0, 1.2]), mesh(cyl(.1, .3), acier(), [0, 0, 1.3], [PI / 2, 0, 0]));
  const te = A.piece('teton', [0, -.2, 2.6], [-.1, MI, 1.5]), g5 = new T.Group(), ecrou = mesh(box(.19, .19, .34), mat.metal(0xff3b30), [0, 0, 1.38]); g5.add(ecrou); te.m.add(g5);

  const appui = t => smooth(.05, .45, t) * (1 - smooth(.56, .84, t));
  g1.add(pl.ancre); pl.ancre.position.y = .6; g2.add(ax.ancre); ax.ancre.position.set(.05, 0, 1.95); g3.add(ba.ancre); ba.ancre.position.y = .2; cg.add(ca.ancre); g5.add(te.ancre); te.ancre.position.set(0, 0, 1.56);
  return {
    ...A, dedans: ['encreur', 'ressort', 'platine', 'axe', 'bandes', 'levier', 'teton'], ouvert: { c: [0, 4.3, 0], t: [10.5, 13.2] }, mur: -2.1, taille: [4.8, 9], centre: [.1, 3.4, 0], vue: [.34, .16, 1],
    maj(t) {
      const k = appui(t), y = HAUT + (BAS - HAUT) * k, a = tourne(y), [tx, ty] = teton(y);
      for (const g of [g1, g2, g3]) { g.position.y = y; g.rotation.z = a; }
      cg.position.y = y - HAUT; sp.scale.y = 7.22 - 4.45 + y - HAUT;
      g4.rotation.z = pente(y); g5.position.set(tx, ty, 0); ecrou.rotation.z = a;
      trace.visible = t > .45; pg.position.x = 2.9 * smooth(.85, .98, t);
    },
  };
}
