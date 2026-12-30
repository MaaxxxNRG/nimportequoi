// Le sablier : deux ampoules, un col étroit. Le volume de sable qui passe est le même à chaque instant, les surfaces sont calculées à partir de lui.
import { T, mat, mesh, cyl, tour, gouttes, atelier, capot, axe, clamp } from '../kit.js';
const PI = Math.PI, D = PI / 180, ouv = -22 * D, coupe = { start: 68 * D, len: 270 * D }, part = { start: ouv, len: 90 * D, segs: 24 };
// P = pente du sable au repos, Y0 = niveau de départ, DEB et FIN = moments où le sable coule
const P = Math.tan(31 * D), Y0 = 1.75, DEB = .05, FIN = .95, SABLE = 0xffb52e;

// Paroi intérieure de l'ampoule du haut : du col (y = 0) au sommet. Celle du bas est son reflet.
const MUR = new T.SplineCurve([[.12, 0], [.17, .16], [.42, .48], [.86, .98], [1.17, 1.5], [1.24, 2], [1.08, 2.45], [.66, 2.76], [.3, 2.86], [.001, 2.88]].map(p => new T.Vector2(...p))).getPoints(72);
const VENTRE = MUR.reduce((a, p, i) => p.x > MUR[a].x ? i : a, 0), BAS = MUR.slice(0, VENTRE + 1), HAUT = MUR.slice(VENTRE);
const cherche = (L, r) => { for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i]; if ((a.x - r) * (b.x - r) <= 0 && a.x !== b.x) return a.y + (b.y - a.y) * (r - a.x) / (b.x - a.x); } return r < L[0].x ? L[0].y : L[L.length - 1].y; };
const N = 60, RM = MUR[VENTRE].x, RS = Array.from({ length: N + 1 }, (_, i) => i / N * RM), sol = RS.map(r => r <= .12 ? 0 : cherche(BAS, r)), fond = RS.map(r => -cherche(HAUT, r));
const dessus = c => RS.map(r => Math.min(Y0, c + r * P)), tas = c => RS.map(r => c - r * P);
const volume = (s, f) => { let v = 0; for (let i = 1; i <= N; i++) { const h = (Math.max(0, s[i] - f[i]) + Math.max(0, s[i - 1] - f[i - 1])) / 2; v += h * PI * (RS[i] ** 2 - RS[i - 1] ** 2); } return v; };
const inverse = (g, v, a, b) => { for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (g(m) < v) a = m; else b = m; } return (a + b) / 2; };
const PLEIN = volume(dessus(Y0), sol);
// Contour fermé entre le fond f et la surface s
const contour = (s, f) => { let k = 0; while (k < N && s[k + 1] > f[k + 1]) k++; const p = []; for (let i = 0; i <= k; i++) p.push([RS[i], f[i]]); if (k < N) { const a = s[k] - f[k], b = f[k + 1] - s[k + 1], u = a / (a + b); p.push([RS[k] + (RS[k + 1] - RS[k]) * u, f[k] + (f[k + 1] - f[k]) * u]); } for (let i = k; i >= 0; i--) p.push([RS[i], Math.max(s[i], f[i] + .002)]); return leger(p); };
// Les points alignés ne changent rien à la forme : on les retire, le sable se recalcule bien plus vite.
const leger = p => { const o = [p[0]]; for (let a = 0; a < p.length - 1;) { let b = a + 1; for (let c = a + 2; c < p.length; c++) { const [x, y] = p[a], dx = p[c][0] - x, dy = p[c][1] - y, l = Math.hypot(dx, dy) || 1e-9; let ok = true; for (let i = a + 1; i < c && ok; i++) ok = Math.abs((p[i][0] - x) * dy - (p[i][1] - y) * dx) / l < .003; if (!ok) break; b = c; } o.push(p[b]); a = b; } return o; };

export default function sablier() {
  const A = atelier(), deux = (g, prof, m) => { const L = [tour(prof, m(), coupe), capot(tour(prof, m(), part))]; g.add(...L); return L; };
  const bois = () => mat.laque(0xe0703a), laiton = () => mat.metal(0xffcf4a), sable = () => mat.mat(SABLE), essai = mat.mat(0xffffff);
  A.root.add(axe([0, -3.9, 0], [0, 3.9, 0]));

  // Le verre : la paroi du haut, son reflet, et une épaisseur constante
  const dehors = MUR.map((p, i) => { const a = MUR[Math.max(0, i - 1)], b = MUR[Math.min(MUR.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y); return i ? [Math.max(.001, p.x + (b.y - a.y) / l * .075), p.y - (b.x - a.x) / l * .075] : [.2, 0]; }).filter((p, i) => !i || p[1] > .02);
  const ve = A.piece('verre', [2.7, 0, 0], [1.2, 1.9, .3]);
  for (const s of [1, -1]) { const p = [...MUR.map(q => [q.x, q.y * s]), ...dehors.map(q => [q[0], q[1] * s]).reverse()]; deux(ve.m, s > 0 ? p.reverse() : p, () => mat.ceram()); }
  const bg = A.piece('bague', [2.7, 0, 0], [.36, 0, .2]);
  deux(bg.m, [[.21, -.13], [.21, .13], [.36, .13], [.4, .07], [.4, -.07], [.36, -.13]], laiton);

  const pl = A.piece('plateaux', [-2.9, 0, 0], [-1.2, 3.12, .9]);
  for (const s of [1, -1]) pl.m.add(mesh(cyl(1.72, .2), bois(), [0, s * 3.08, 0]), mesh(cyl(1.56, .1), bois(), [0, s * 3.22, 0]));
  const mo = A.piece('montants', [-2.9, 0, 0], [-1.42, -.6, .5]);
  for (const a of [113, 203, 293]) { const x = Math.sin(a * D) * 1.5, z = Math.cos(a * D) * 1.5; mo.m.add(mesh(cyl(.075, 5.96), bois(), [x, 0, z])); for (const y of [-2.6, 0, 2.6]) mo.m.add(mesh(cyl(.13, .16), bois(), [x, y, z])); }

  const sh = A.piece('reserve', [0, 0, 0], [-.55, 1.25, .5]), hs = deux(sh.m, contour(dessus(Y0), sol), sable);
  const sb = A.piece('tas', [0, 0, 0], [-.5, -2.45, .5]), bs = deux(sb.m, contour(tas(-2.5), fond), sable);
  const refait = (L, c) => L.forEach((g, i) => tour(c, essai, i ? part : coupe).children.forEach((n, k) => { g.children[k].geometry.dispose(); g.children[k].geometry = n.geometry; }));

  // Les grains qui se lâchent, juste au-dessus du col
  const zo = A.piece('zone', [0, 0, 0], [.13, .26, .16]);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 7; k++) { const e = (8 + 25 * i) * D, a = ouv + (6 + 13 * k) * D, r = .185; if (i === 3 && k) continue; zo.m.add(mesh(new T.SphereGeometry(.036, 14, 10), mat.plein(0x3f6cff), [Math.sin(a) * Math.cos(e) * r, .06 + Math.sin(e) * r, Math.cos(a) * Math.cos(e) * r])); }
  const fi = A.piece('filet', [0, 0, 0], [.08, -.75, .1]), jet = mesh(cyl(.045, 1, 20), sable()); fi.m.add(jet);
  let pointe = -2.8; const pluie = gouttes(22, (u, i) => [.05 * Math.sin(i * 2.4), .04 + (pointe - .04) * u * u, .05 * Math.cos(i * 2.4), 1, i % 3 ? 0xffb52e : 0xff7d3b], .04); fi.m.add(pluie);

  let vu = -1;
  return {
    ...A, dedans: ['reserve', 'tas', 'filet', 'zone'], ouvert: { c: [0, 0, 0], t: [9.6, 7.6] }, mur: -1.75, taille: [4.2, 7.3], centre: [0, 0, 0], vue: [.3, .16, 1],
    maj(t, tps) {
      const k = clamp((t - DEB) / (FIN - DEB)), coule = t > DEB && t < FIN;
      if (Math.abs(k - vu) > .003 || (k !== vu && (k === 0 || k === 1))) {
        vu = k; const reste = PLEIN * (1 - k), passe = PLEIN - reste;
        sh.m.visible = reste > .004; if (sh.m.visible) refait(hs, contour(dessus(inverse(c => volume(dessus(c), sol), reste, -1, Y0)), sol));
        sb.m.visible = passe > .004; pointe = -2.86; if (sb.m.visible) { pointe = inverse(c => volume(tas(c), fond), passe, -2.9, 0); refait(bs, contour(tas(pointe), fond)); }
      }
      zo.m.visible = t < FIN; fi.m.visible = coule;
      if (coule) { jet.scale.y = .1 - pointe; jet.position.y = (.1 + pointe) / 2; pluie.anime(tps, 1, .9); }
    },
  };
}
