// L'interrupteur à bascule : un piston à ressort glisse sur un balancier de cuivre et le fait basculer d'un coup.
import { T, mat, mesh, cyl, box, poly, extr, ressort, gouttes, atelier, capot, lerp, smooth } from '../kit.js';
const PI = Math.PI, D = PI / 180;
// P = pivot de la touche, Q = appui du balancier, AL = inclinaison de la touche, BE = inclinaison du balancier, R = bout rond du piston, H = épaisseur du balancier
const P = .7, Q = -1.25, AL = 16 * D, BE = 13 * D, R = .15, H = .09, K = (P - Q) * Math.cos(BE) - H - R;

export default function interrupteur() {
  const A = atelier(), blanc = () => mat.plast(0xe9ecf1), cuivre = () => mat.metal(0xff7d3b), laiton = () => mat.metal(0xffcf4a), acier = () => mat.metal(0xdfe4ea), argent = () => mat.metal(0xb9bec6);
  const long = (pts, m, z0, z1, b = .015) => mesh(extr(poly(pts), z1 - z0, b), m, [0, 0, z0]);

  // Le boîtier encastré dans le mur : deux côtés, un fond, un dos, et une façade qu'on enlève
  const bo = A.piece('boitier', [0, -2.3, 0], [-1.98, -1.2, 1.1]);
  for (const s of [-1, 1]) bo.m.add(mesh(box(.12, 2.75, 2.5), blanc(), [s * 2.02, -.87, 0]));
  bo.m.add(mesh(box(4.16, .14, 2.5), blanc(), [0, -2.3, 0]), mesh(box(4.16, 2.75, .1), blanc(), [0, -.87, -1.25]), capot(mesh(box(4.16, 2.75, .1), blanc(), [0, -.87, 1.25])));
  bo.m.add(mesh(box(.36, .68, 1), blanc(), [-1.2, -1.89, 0]));
  const pq = A.piece('plaque', [0, 3.1, 0], [-2.6, .68, 1.2]);
  for (const s of [-1, 1]) pq.m.add(mesh(box(.85, .14, 4), mat.ceram(), [s * 2.5, .6, 0]));
  pq.m.add(mesh(box(4.1, .14, .68), mat.ceram(), [0, .6, -1.66]), capot(mesh(box(4.1, .14, .68), mat.ceram(), [0, .6, 1.66])));

  // La touche : une coque basculante avec un fourreau au milieu, où se loge le ressort
  const to = A.piece('touche', [0, 2.1, 0], [-1.3, 1.25, .5]), g1 = new T.Group(); g1.position.y = P; to.m.add(g1);
  const coque = [[-1.82, .1], [-1.8, .46], [-.9, .33], [0, .28], [.9, .33], [1.8, .46], [1.82, .1], [1.68, .1], [1.66, .2], [.36, .1], [.36, -.95], [.22, -.95], [.22, .08], [-.22, .08], [-.22, -.95], [-.36, -.95], [-.36, .1], [-1.66, .2], [-1.68, .1]];
  const jaune = () => mat.laque(0xffd84a); g1.add(long(coque, jaune(), -1.05, 0), capot(long(coque, jaune(), 0, 1.05)));
  for (const s of [-1, 1]) { const o = mesh(cyl(.13, .2), acier(), [0, 0, s * 1.14], [PI / 2, 0, 0]); g1.add(s > 0 ? capot(o) : o); }

  // Le ressort et le piston vivent dans le fourreau : ils tournent avec la touche
  const re = A.piece('ressort', [-3.5, 1, 0], [.3, .35, .2]), g2 = new T.Group(); g2.position.y = P; re.m.add(g2);
  const sp = mesh(ressort(.155, 1, 7, .03), mat.metal(0x3f6cff)); g2.add(sp);
  const pi = A.piece('piston', [-3.5, -.6, 0], [.2, -.75, .2]), g3 = new T.Group(), tige = new T.Group(); g3.position.y = P; g3.add(tige); pi.m.add(g3);
  tige.add(mesh(new T.SphereGeometry(R, 32, 24), acier()), mesh(cyl(.15, .72), acier(), [0, .36, 0]));

  // Le balancier, posé sur l'arête du pied
  const ba = A.piece('balancier', [3.6, .9, 0], [-.7, Q + .2, .3]), g4 = new T.Group(); g4.position.y = Q; ba.m.add(g4);
  g4.add(mesh(box(2.9, H, .6), cuivre(), [0, H / 2, 0]), mesh(cyl(.17, .09), argent(), [1.2, -.045, 0]));
  const pd = A.piece('pied', [0, -3.9, 0], [0, -1.8, .35]);
  pd.m.add(long([[-.16, -2.23], [.16, -2.23], [.16, -1.5], [0, Q], [-.16, -1.5]], laiton(), -.34, .34), mesh(box(.5, .1, .7), laiton(), [0, -2.18, 0]));
  const fx = A.piece('contact', [3.6, -.9, 0], [1.3, -1.9, .35]);
  const px = 1.2 * Math.cos(BE) - .09 * Math.sin(BE), py = Q - 1.2 * Math.sin(BE) - .09 * Math.cos(BE), pad = mesh(cyl(.17, .09), argent(), [px - .045 * Math.sin(BE), py - .045 * Math.cos(BE), 0], [0, 0, -BE]);
  fx.m.add(pad, long([[px - .24, -2.23], [px + .22, -2.23], [px + .22, py - .14], [px - .24, py - .05]], laiton(), -.3, .3));

  // Les fils et la lampe
  const fil = (pts, c, r = .085) => { const k = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), false, 'catmullrom', .2); return [k, mesh(new T.TubeGeometry(k, 90, r, 12), mat.plast(c))]; };
  const fi = A.piece('fils', [0, -3.2, 0], [3.2, -3.1, .1]), LX = 4.5;
  const [k1, f1] = fil([[-3.9, -3.1, 0], [-.6, -3.1, 0], [-.05, -2.95, 0], [0, -2.25, 0]], 0xff3b30), [k2, f2] = fil([[px, -2.25, 0], [px + .05, -2.95, 0], [px + .6, -3.1, 0], [LX - .7, -3.1, 0], [LX - .15, -2.9, 0], [LX - .1, -1.1, 0]], 0xff7d3b), [, f3] = fil([[LX + .12, -1.1, 0], [LX + .17, -2.9, 0], [LX + .7, -3.1, 0], [LX + 1.6, -3.1, 0]], 0x3f6cff);
  fi.m.add(f1, f2, f3);
  const la = A.piece('lampe', [1.4, 1.2, 0], [LX + .7, .9, .5]);
  const G = y => new T.Vector2(y[0], y[1]), verre = [[.3, -.35], [.34, -.05], [.62, .35], [.82, .8], [.8, 1.2], [.58, 1.56], [.25, 1.72], [.001, 1.75]].map(G);
  const ampoule = m => mesh(new T.LatheGeometry(new T.SplineCurve(verre).getPoints(40), 56), m, [LX, 0, 0]);
  const verreM = (c, o) => { const m = mat.eau(c, o); m.userData.mt = 'plast'; return m; }, eteint = ampoule(verreM(0xdfe8f5, .35)), allume = ampoule(verreM(0xffc800, .9)); la.m.add(eteint, allume);
  la.m.add(mesh(cyl(.33, .6), argent(), [LX, -.62, 0]), mesh(cyl(.4, .2), mat.plast(0x23262e), [LX, -1, 0]));
  const rayons = new T.Group(); for (let i = 0; i < 9; i++) { const a = -40 * D + i * 32.5 * D; rayons.add(mesh(box(.42, .07, .07), mat.plein(0xffc800), [LX + Math.cos(a) * 1.35, .95 + Math.sin(a) * 1.35, 0], [0, 0, a])); } la.m.add(rayons);

  // Le courant : des points qui suivent le cuivre, devant les fils pour rester visibles. L'étincelle naît entre les deux pastilles.
  const V = new T.Vector3(), co = gouttes(44, u => {
    if (u < .38) k1.getPointAt(u / .38, V); else if (u < .46) V.set(0, lerp(-2.25, Q + .05, (u - .38) / .08), .3); else if (u < .58) { const k = (u - .46) / .12; V.set(px * k, Q + (py - Q) * k + .05, .26); } else if (u < .64) V.set(px, lerp(py, -2.25, (u - .58) / .06), .26); else k2.getPointAt((u - .64) / .36, V);
    return [V.x, V.y, Math.max(V.z, .12), 1, 0xffe14a];
  }, .085); A.root.add(co);
  const et = new T.Group(), pic = Array.from({ length: 16 }, (_, i) => { const r = i % 2 ? .07 : .2, a = i * PI / 8; return [Math.cos(a) * r, Math.sin(a) * r]; });
  et.add(mesh(extr(poly(pic), .05, 0), mat.plein(0x35c2ff))); et.position.set(px + .02, py + .12, .25); A.root.add(et);

  g1.add(to.ancre); to.ancre.position.set(-1.3, .4, .5); g2.add(re.ancre); re.ancre.position.set(.16, -.45, .15); tige.add(pi.ancre); pi.ancre.position.set(.14, .1, .14); g4.add(ba.ancre); ba.ancre.position.set(-.9, .1, .3);
  // [moment, touche de -1 (éteint) à 1 (allumé), balancier de -1 à 1]
  const C = [[0, -1, -1], [.06, -1, -1], [.25, -.08, -1], [.29, .1, -1], [.32, .75, 1], [.36, 1, 1], [.62, 1, 1], [.8, .08, 1], [.84, -.1, 1], [.87, -.75, -1], [.91, -1, -1], [1, -1, -1]];
  const lit = t => { let i = 1; while (i < C.length - 1 && t > C[i][0]) i++; const a = C[i - 1], b = C[i], k = smooth(a[0], b[0], t); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; };
  return {
    ...A, dedans: ['ressort', 'piston', 'balancier', 'pied', 'contact'], ouvert: { c: [1.2, -.6, 0], t: [13.6, 11.4] }, mur: -1.7, taille: [10.3, 6.5], centre: [1, -.55, 0], vue: [.16, .2, 1],
    maj(t, tps, e) {
      const [a, b] = lit(t), f = a * AL, s = -b * BE, l = ((P - Q) * Math.cos(s) - H - R) / Math.cos(f - s), on = b > .97;
      g1.rotation.z = g2.rotation.z = g3.rotation.z = f; tige.position.y = -l;
      const bas = -l + .72; sp.position.y = bas; sp.scale.y = .06 - bas; g4.rotation.z = s;
      allume.visible = rayons.visible = on; eteint.visible = !on; co.anime(tps || t * 12, on && e < .05 ? 1 : 0, .16);
      et.visible = e < .05 && t > .842 && t < .864;
    },
  };
}
