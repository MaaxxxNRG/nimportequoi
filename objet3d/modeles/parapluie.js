// Le parapluie : un anneau qui monte, des fourchettes qui poussent, des baleines que la toile courbe. Une rafale retourne le bout des baleines.
import { T, mat, mesh, cyl, box, poly, extr, tour, gouttes, atelier, capot, lerp, smooth } from '../kit.js';
const PI = Math.PI, D = PI / 180, N = 8;
// Une baleine : A du sommet à l'articulation, B de l'articulation à la pointe. S = la fourchette, HY = hauteur du sommet, R0 et R1 = rayons des charnières
const A = 1.5, B = 1.65, S = 1.62, HY = 2.55, R0 = .13, R1 = .24, SEG = 6;
const cleSur = (C, t) => { let i = 1; while (i < C.length - 1 && t > C[i][0]) i++; const a = C[i - 1], b = C[i], k = smooth(a[0], b[0], t); return a.slice(1).map((v, j) => lerp(v, b[j + 1], k)); };
// moment, angle du bras intérieur, angle de la pointe (0 = vers le bas, 90 = à l'horizontale)
const TEMPS = [[0, 5, 1], [.07, 5, 1], [.4, 74, 48], [.64, 74, 48], [.7, 74, 60], [.745, 74, 128], [.84, 74, 128], [.9, 48, 100], [.925, 44, 34], [1, 74, 48]];

export default function parapluie() {
  const At = atelier(), acier = () => mat.metal(0xdfe4ea), bleu = () => mat.metal(0x3f6cff), cuivre = () => mat.metal(0xff7d3b);
  const cache = k => k === 0 || k === 1 || k === 7; // les pans de devant, retirés dans la vue en coupe
  const AZ = k => (k + .5) * 2 * PI / N + 17 * D;

  const mat0 = At.piece('mat', [0, 0, 0], [.07, -1.2, .05]);
  mat0.m.add(mesh(cyl(.075, 5.3), acier(), [0, .2, 0]), mesh(cyl(.02, .42, 24, .06), acier(), [0, 3.04, 0]));
  const poi = At.piece('poignee', [0, -1.1, 0], [.16, -2.8, 0]), bois = () => mat.laque(0xe0703a);
  class Crosse extends T.Curve { getPoint(u, o = new T.Vector3()) { const l = u * 2.3; if (l < .75) return o.set(0, -2.35 - l, 0); const a = (l - .75) / .47; return o.set(.47 - Math.cos(a) * .47, -3.1 - Math.sin(a) * .47, 0); } }
  poi.m.add(mesh(new T.TubeGeometry(new Crosse(), 60, .145, 24), bois()), mesh(new T.SphereGeometry(.145, 24, 16), bois(), new Crosse().getPoint(1).toArray()), mesh(cyl(.17, .12), mat.metal(0xffcf4a), [0, -2.36, 0]));

  const no = At.piece('noix', [0, 1.1, 0], [.15, HY + .1, .1]);
  no.m.add(tour([[.075, HY - .1], [.19, HY - .1], [.19, HY + .1], [.12, HY + .2], [.075, HY + .2]], mat.metal(0xffcf4a)));
  const co = At.piece('coulisseau', [0, -.9, 0], [.2, -.12, .1]), cg = new T.Group(); co.m.add(cg);
  cg.add(tour([[.095, -.62], [.17, -.62], [.17, -.1], [.25, -.06], [.25, .08], [.095, .08]], bleu())); cg.add(co.ancre);
  // Le cran : un petit coin à ressort logé dans le mât, juste sous l'anneau une fois le parapluie ouvert
  const cr = At.piece('cran', [1.3, -.4, 0], [.2, 0, .05]), dent = mesh(extr(poly([[0, 0], [.14, 0], [.03, .34], [0, .34]]), .07, .008), mat.plein(0xd6247f)); cr.m.add(dent); dent.add(cr.ancre);
  dent.rotation.y = -35 * D;

  // Baleines et fourchettes
  const ba = At.piece('baleines', [0, .55, 0], [0, 0, 0]), fo = At.piece('fourchettes', [0, -.3, 0], [0, 0, 0]), mb = acier(), mf = cuivre(), ma = mat.metal(0xffcf4a);
  const tige = cyl(.032, 1, 12), tigeF = cyl(.036, 1, 12), rot = new T.SphereGeometry(.06, 14, 10), bras = [];
  for (let k = 0; k < N; k++) {
    const g = new T.Group(), h = new T.Group(); g.rotation.y = h.rotation.y = AZ(k); ba.m.add(g); fo.m.add(h);
    const L = Array.from({ length: SEG + 1 }, () => { const o = mesh(tige, mb); g.add(o); return o; }), f = mesh(tigeF, mf), j = mesh(rot, ma), p = mesh(rot, ma); g.add(p); h.add(f, j);
    bras.push({ L, f, j, p });
  }
  bras[0].L[2].add(ba.ancre); bras[7].f.add(fo.ancre);
  const pose = (o, z0, y0, z1, y1) => { o.position.set(0, (y0 + y1) / 2, (z0 + z1) / 2); o.scale.y = Math.hypot(z1 - z0, y1 - y0); o.rotation.x = Math.atan2(z1 - z0, y1 - y0); };

  // La toile : huit pans, dont seuls les sommets bougent
  const NU = 8, NV = 9, to = At.piece('toile', [0, 1.7, 0], [0, 0, 0]), pans = [];
  for (let k = 0; k < N; k++) {
    const g = new T.BufferGeometry(), I = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array((NU + 1) * NV * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array((NU + 1) * NV * 3), 3));
    for (let i = 0; i < NV - 1; i++) for (let u = 0; u < NU; u++) { const q = i * (NU + 1) + u; I.push(q, q + NU + 1, q + 1, q + 1, q + NU + 1, q + NU + 2); }
    g.setIndex(I); const o = mesh(g, mat.mat(k % 2 ? 0xffd84a : 0xff8a80)); o.frustumCulled = false; to.m.add(cache(k) ? capot(o) : o); pans.push(o);
  }
  pans[2].add(to.ancre);
  const ve = At.piece('vent', [0, 0, 0], [1.2, -.6, 1]), air = gouttes(46, (u, i) => { const a = i * 2.4, r = .35 + 2.1 * Math.sqrt((i * .618) % 1); return [Math.sin(a) * r, -2.3 + 3.6 * u, Math.cos(a) * r, .5 + Math.sin(u * PI), i % 3 ? 0x3fa2ff : 0x8fd3ff]; }, .055); ve.m.add(air);

  // Profil commun aux baleines et à la toile : NV points [rayon, hauteur], droit jusqu'à l'articulation puis courbé
  const P = Array.from({ length: SEG + 2 }, () => [0, 0]);
  const profil = (th, ph) => {
    P[0][0] = R0; P[0][1] = HY; P[1][0] = R0 + A * Math.sin(th); P[1][1] = HY - A * Math.cos(th);
    for (let i = 0; i < SEG; i++) { const a = lerp(th, ph, Math.min(1, (i + .7) / 3)); P[i + 2][0] = P[i + 1][0] + B / SEG * Math.sin(a); P[i + 2][1] = P[i + 1][1] - B / SEG * Math.cos(a); }
  };
  const Q = Array.from({ length: NV }, () => [0, 0]);
  return {
    ...At, dedans: ['coulisseau', 'fourchettes', 'cran', 'baleines'], ouvert: { c: [0, -.2, 0], t: [7.4, 9.8] }, mur: -3.4, taille: [6.6, 8.3], centre: [0, .25, 0], vue: [.3, -.12, 1],
    maj(t, tps) {
      const [d1, d2] = cleSur(TEMPS, t), th = d1 * D, ph = d2 * D, ouv = smooth(6, 70, d1); profil(th, ph);
      const jz = P[1][0], jy = P[1][1], yr = jy - Math.sqrt(S * S - (jz - R1) ** 2); cg.position.y = yr;
      for (const b of bras) { b.L.forEach((o, i) => pose(o, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1])); b.j.position.set(0, jy, jz); b.p.position.set(0, P[SEG + 1][1], P[SEG + 1][0]); pose(b.f, R1, yr, jz, jy); }
      // le cran rentre dans le mât au passage de l'anneau et ressort dessous
      { const dedans = smooth(CRAN - .2, CRAN - .08, yr + .08) * (1 - smooth(CRAN + .28, CRAN + .35, yr - .62)), x = lerp(.05, -.07, dedans); dent.position.set(x * Math.cos(35 * D), CRAN, x * Math.sin(35 * D)); }
      // la toile
      for (let i = 0; i < NV; i++) { if (i < 3) { const k = i / 3; Q[i][0] = lerp(P[0][0], jz, k); Q[i][1] = lerp(HY, jy, k); } else { Q[i][0] = P[i - 2][0]; Q[i][1] = P[i - 2][1]; } }
      for (let k = 0; k < N; k++) {
        const g = pans[k].geometry, a = g.attributes.position.array, a0 = AZ(k); let o = 0;
        for (let i = 0; i < NV; i++) for (let u = 0; u <= NU; u++) {
          const w = u / NU, x = 2 * w - 1, az = a0 + w * 2 * PI / N, creux = Math.cos(PI / N) / Math.cos(x * PI / N), pli = (1 - x * x) * (1 - ouv) * .24 * Math.sqrt(i / NV);
          const r = Q[i][0] * lerp(1, creux, ouv) + .035 + pli; a[o++] = Math.sin(az) * r; a[o++] = Q[i][1] + .045; a[o++] = Math.cos(az) * r;
        }
        if (k === 2) { const m = (5 * (NU + 1) + 4) * 3; to.ancre.position.set(a[m], a[m + 1], a[m + 2]); }
        g.attributes.position.needsUpdate = true; g.computeVertexNormals();
      }
      const souffle = smooth(.6, .66, t) * (1 - smooth(.82, .86, t)); ve.m.visible = souffle > .02; if (ve.m.visible) air.anime(tps, souffle, 1.1);
    },
  };
}
// Hauteur du cran : juste sous le bas de l'anneau quand le parapluie est ouvert
const CRAN = (() => { const th = 74 * D, z = R0 + A * Math.sin(th), y = HY - A * Math.cos(th); return y - Math.sqrt(S * S - (z - R1) ** 2) - .62 - .36; })();
