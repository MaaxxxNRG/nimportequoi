// Le cadenas à code : une anse à ergots, trois disques fendus. Tout s'ouvre quand les fentes s'alignent.
import { T, mat, mesh, cyl, box, poly, extr, tour, tranche, ressort, atelier, capot, axe, smooth } from '../kit.js';
const PI = Math.PI, D = PI / 180, ouv = -22 * D, coupe = { start: 68 * D, len: 270 * D }, part = { start: ouv, len: 90 * D, segs: 24 };
// X = écart des deux jambes, L = course de l'anse, R = rayon des molettes, C = le code, N = crans à tourner pour chaque molette
const X = 1.75, L = .6, R = .98, C = [4, 7, 1], N = [3, -4, 2], Y = [1, 0, -1], CRAN = 36 * D;
// Quels traits allumer pour écrire chaque chiffre : haut, haut droit, bas droit, bas, bas gauche, haut gauche, milieu
const SEG = ['1111110', '0110000', '1101101', '1111001', '0110011', '1011011', '1011111', '1110000', '1111111', '1111011'];
const PLACE = [[0, .2, 1], [.1, .1, 0], [.1, -.1, 0], [0, -.2, 1], [-.1, -.1, 0], [-.1, .1, 0], [0, 0, 1]];

export default function cadenasCode() {
  const A = atelier();
  const acier = () => mat.metal(0xdfe4ea), cuivre = () => mat.metal(0xff7d3b), bleu = () => mat.metal(0x3f6cff), laque = () => mat.laque(0xff8a80);
  A.root.add(axe([0, -3.4, 0], [0, 4.9, 0]));

  // Le boîtier : un C vu de face. La tranche du milieu porte les trous des deux jambes et le logement du ressort.
  const bo = A.piece('boitier', [1.9, -.3, -.4], [1.95, -.4, .1]);
  const plein = [[-.72, -3.05], [2.25, -3.05], [2.25, 2.66], [-.72, 2.66], [-.72, 1.66], [1.1, 1.66], [1.1, -1.5], [-.72, -1.5]];
  const t = .21, bas = [[-.72, -3.05], [2.25, -3.05], [2.25, 2.66], [X + t, 2.66], [X + t, 2.12], [X - t, 2.12], [X - t, 2.66], [t, 2.66], [t, 1.66], [1.1, 1.66], [1.1, -1.5], [.3, -1.5], [.3, -2.88], [-.3, -2.88], [-.3, -1.5], [-.72, -1.5]];
  const coin = [[-.72, 1.66], [-t, 1.66], [-t, 2.66], [-.72, 2.66]];
  // Trois couches soudées en un seul volume : pas de fausse jointure sur les côtés.
  const bloc = (L, haut) => {
    const P = [], N = []; for (const [f, z, e] of L) { const g = extr(poly(f), e, 0).translate(0, 0, z); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); g.dispose(); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    const o = mesh(g, laque()); return haut ? tranche(o, 3, 0) : o;
  };
  bo.m.add(bloc([[plein, -.72, .42], [bas, -.3, .3], [coin, -.3, .3]], true), capot(bloc([[bas, 0, .3], [coin, 0, .3], [plein, .3, .42]])));

  // L'anse et ses ergots ne font qu'un.
  const an = A.piece('anse', [0, 1.9, 0], [X, 3.4, .15]), ag = new T.Group(); an.m.add(ag);
  ag.add(mesh(cyl(.17, 5.85, 40), acier(), [0, .525, 0]), mesh(cyl(.17, 1.27, 40), acier(), [X, 2.815, 0]), mesh(new T.TorusGeometry(X / 2, .17, 20, 56, PI), acier(), [X / 2, 3.45, 0]));
  const er = A.piece('ergots', [0, 1.9, 0], [.05, -.12, .5]), eg = new T.Group(); er.m.add(eg);
  for (const y of Y) eg.add(mesh(box(.2, .2, .42), cuivre(), [0, y - .12, .35]));

  // Un disque fendu : un anneau bleu avec une entaille de part en part, au rayon de l'ergot.
  const w = .14, r0 = .22, r1 = .775, a0 = Math.asin(w / r0), a1 = Math.asin(w / r1), P = [];
  for (let i = 0; i <= 60; i++) { const a = a1 + (2 * PI - 2 * a1) * i / 60; P.push([Math.sin(a) * r1, -Math.cos(a) * r1]); }
  for (let i = 60; i >= 0; i--) { const a = a0 + (2 * PI - 2 * a0) * i / 60; P.push([Math.sin(a) * r0, -Math.cos(a) * r0]); }
  const di = A.piece('disques', [-1.7, .3, 0], [-.45, 1.3, .3]), mo = A.piece('molettes', [-4.1, .3, 0], [-.8, -.2, .5]), ch = A.piece('chiffres', [-4.1, .3, 0], [-.55, -1, .85]), G = [], num = [];
  const couronne = [[.78, -.42], [R - .05, -.42], [R, -.37], [R, .37], [R - .05, .42], [.78, .42]]; let temoin;
  const noir = mat.plein(0x1b1c20);
  Y.forEach((y, k) => {
    const g = new T.Group(), c = new T.Group(); g.position.y = c.position.y = y; di.m.add(g); ch.m.add(c); G.push([g, c]);
    g.add(mesh(extr(poly(P), .3, 0), bleu(), [0, 0, 0], [-PI / 2, 0, 0]));
    const f = capot(tour(couronne, mat.ceram(), part)), d = tour(couronne, mat.ceram(), coupe); f.position.y = d.position.y = y; mo.m.add(d, f); temoin ||= f.children[0];
    for (let n = 0; n < 10; n++) { // le chiffre du code est en face quand la molette est à zéro cran
      const q = new T.Group(), a = (n - C[k]) * CRAN; q.rotation.y = a; c.add(q); num.push([q, k, a]);
      [...SEG[n]].forEach((s, i) => { if (s === '1') { const [px, py, h] = PLACE[i]; q.add(mesh(h ? box(.2, .05, .03) : box(.05, .2, .03), noir, [px, py, R + .004])); } });
    }
  });

  const rs = A.piece('ressort', [0, -1.2, 0], [.2, -2.65, .1]), sp = mesh(ressort(.2, 1, 5, .035), mat.metal(0xf0f2f5), [0, -2.85, 0]); rs.m.add(sp);
  ag.add(an.ancre); eg.add(er.ancre);
  const M = [[.06, .2], [.33, .44], [.46, .57]]; // chaque molette se cale à son tour
  return {
    ...A, dedans: ['disques', 'ergots', 'ressort'], ouvert: { c: [-.5, .9, 0], t: [9.4, 11.6] }, mur: -1.2, taille: [4.2, 8.4], centre: [.6, .9, 0], vue: [.3, .42, 1],
    maj(t) {
      const l = L * smooth(.63, .74, t), v = 125 * D * smooth(.8, .97, t);
      ag.position.y = eg.position.y = l; ag.rotation.y = eg.rotation.y = v; sp.scale.y = .4 + l;
      const reste = M.map(([a, b], k) => { const x = Math.abs(N[k]) * (1 - (t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a))), e = Math.floor(x); return Math.sign(N[k]) * (e + smooth(.25, .75, x - e)) * CRAN; });
      G.forEach(([g, c], k) => { g.rotation.y = c.rotation.y = reste[k]; });
      const ferme = temoin.visible;
      for (const [q, k, a] of num) { let x = (a + reste[k]) % (2 * PI); if (x > PI) x -= 2 * PI; if (x < -PI) x += 2 * PI; q.visible = ferme || x < ouv - .13 || x > 68 * D + .13; }
    },
  };
}
