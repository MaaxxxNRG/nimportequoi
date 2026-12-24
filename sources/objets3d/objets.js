import { T, mat, mesh, cyl, box, poly, extr, tour, liquide, gouttes, ressort, filets, atelier, capot, tranche, axe, clamp, lerp, smooth } from './kit.js';
const PI = Math.PI;

/* ───────────── La serrure ───────────── */
export function serrure() {
  const A = atelier(), R = 1, X = [-1.6, -.75, .1, .95, 1.8];
  const bonne = [.1, -.2, .26, -.06, .16], fausse = [-.2, .22, -.05, .26, -.14], repos = -.42;
  const laiton = () => mat.metal(0xffcf4a, .28), acier = () => mat.metal(0xdfe4ea, .24);

  // La section est dessinée de face puis étirée sur la longueur ; s = +1 moitié arrière, -1 moitié avant.
  const long = (sh, L, m, x0) => tranche(mesh(extr(sh, L, .025), m, [x0, 0, 0], [0, PI / 2, 0]), 2);
  A.root.add(axe([-6, 0, 0], [4.2, 0, 0]));
  const stator = s => {
    const p = new T.Shape(), a0 = Math.asin(.8 / 1.42);
    p.moveTo(0, -1.42);
    for (let i = 1; i <= 40; i++) { const a = -PI / 2 + (PI - a0) * i / 40; p.lineTo(s * Math.cos(a) * 1.42, Math.sin(a) * 1.42); }
    p.lineTo(s * .8, 3.05); p.lineTo(0, 3.05); p.lineTo(0, 1.03);
    for (let i = 1; i <= 40; i++) { const a = PI / 2 - PI * i / 40; p.lineTo(s * Math.cos(a) * 1.03, Math.sin(a) * 1.03); }
    return p;
  };
  const rotor = s => {
    const p = new T.Shape(); p.moveTo(0, -1);
    for (let i = 1; i <= 40; i++) { const a = -PI / 2 + PI * i / 40; p.lineTo(s * Math.cos(a), Math.sin(a)); }
    p.lineTo(0, .5); p.lineTo(s * .15, .5); p.lineTo(s * .15, -.76); p.lineTo(0, -.76); return p;
  };
  const st = A.piece('stator', [0, 0, -1.6], [2.2, 2.6, 0]);
  st.m.add(long(stator(1), 5, mat.metal(0xb9bec6, .36), -2.5));
  st.m.add(capot(long(stator(-1), 5, mat.metal(0xb9bec6, .36), -2.5)));
  X.forEach(x => st.m.add(mesh(box(.5, 1.88, .02), mat.mat(0x23262e), [x, 1.97, 0])));

  const ro = A.piece('rotor', [0, -2.3, 0], [2.3, -.55, 0]);
  ro.m.add(long(rotor(1), 5.2, laiton(), -2.6), capot(long(rotor(-1), 5.2, laiton(), -2.6)));
  X.forEach(x => ro.m.add(mesh(box(.5, .52, .02), mat.mat(0x3a3a3e), [x, .735, 0])));
  ro.m.add(mesh(box(5.1, 1.2, .02), mat.mat(0x3a3a3e), [0, -.13, -.135]));
  const came = A.piece('panneton', [1.3, -2.3, 0], [2.95, .9, 0]);
  came.m.add(mesh(cyl(.8, .34), acier(), [2.85, 0, 0], [0, 0, PI / 2]), mesh(extr(poly([[-.3, .5], [.3, .5], [.22, 1.75], [-.22, 1.75]]), .34, .04), acier(), [2.68, 0, 0], [0, PI / 2, 0]));

  // circlip, vis du panneton, bande qui ferme les puits des ressorts, collerette avant
  came.m.add(mesh(new T.TorusGeometry(1.0, .05, 10, 60, PI * 1.8), acier(), [2.62, 0, 0], [0, PI / 2, 0]));
  for (const z of [-.36, .36]) came.m.add(mesh(cyl(.15, .1), mat.metal(0x8f959e), [3.06, 0, z], [0, 0, PI / 2]), mesh(box(.03, .04, .22), mat.mat(0x23262e), [3.115, 0, z], [.5, 0, 0]));
  st.m.add(mesh(box(4.3, .07, .36), laiton(), [.1, 2.95, 0]));
  const colle = s => { const g = new T.Shape(); g.absarc(0, 0, 1.24, s > 0 ? -PI / 2 : PI / 2, s > 0 ? PI / 2 : PI * 1.5); g.absarc(0, 0, 1.0, s > 0 ? PI / 2 : PI * 1.5, s > 0 ? -PI / 2 : PI / 2, true); return mesh(extr(g, .12, .03), mat.metal(0xb9bec6), [-2.66, 0, 0], [0, PI / 2, 0]); };
  st.m.add(colle(1), capot(colle(-1)));

  const profilCle = c => {
    const pts = [[-2.62, -.74], [-2.62, .5], [-2.2, .5]];
    X.forEach((x, i) => {
      if (i === 0) pts.push([x - .1 - Math.min(.35, .5 - c[0]), Math.min(.5, c[0] + .35)]);
      pts.push([x - .1, c[i]], [x + .1, c[i]]);
      if (i < 4) { const m = (x + X[i + 1]) / 2, d = (c[i + 1] - c[i]) / 2; pts.push([m + clamp(-d, -.3, .3), Math.min(.5, (c[i] + c[i + 1]) / 2 + .32)]); }
    });
    pts.push([2.1, c[4] + .12], [2.62, -.5], [2.45, -.74]); return pts;
  };
  const haut = (pts, x) => { const l = pts.slice(1, -1); if (x > l.at(-1)[0] || x < l[0][0]) return x < l[0][0] ? .5 : -9; for (let i = 1; i < l.length; i++) if (x <= l[i][0]) { const [a, b] = [l[i - 1], l[i]]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0] || 1)); } return -9; };
  const cle = A.piece('cle', [0, -4.7, 0], [-3.9, .95, 0]);
  const tete = new T.Shape(); tete.absarc(0, 0, 1.12, 0, 2 * PI); const trou = new T.Path(); trou.absarc(-.55, 0, .3, 0, 2 * PI); tete.holes.push(trou);
  const cles = [bonne, fausse].map((c, i) => {
    const g = new T.Group(), P = profilCle(c), m = i ? mat.metal(0xff9d8a, .3) : acier();
    g.add(mesh(extr(poly(P), .2, .02), m, [0, 0, -.1]), mesh(extr(tete, .24, .05), m, [-3.65, -.1, -.12]), mesh(box(1, .1, .235), mat.metal(0x8f959e, .4), [-1.5, -.45, 0]), mesh(new T.TorusGeometry(.36, .035, 8, 40), m, [-4.2, -.1, .14]), mesh(new T.TorusGeometry(.92, .025, 8, 70), m, [-3.65, -.1, .15]));
    g.P = P; cle.m.add(g); return g;
  });

  const gr = A.piece('goupille', [0, -1.15, 0], [X[0], .75, .2]), gs = A.piece('contre', [0, .55, 0], [X[0], 1.4, .2]), re = A.piece('ressort', [0, 1.9, 0], [X[4], 2.6, .2]);
  const bas = [], hauts = [], res = [];
  X.forEach((x, i) => {
    const L = 1 - bonne[i], g = new T.Group();
    g.add(mesh(cyl(.2, L - .12), mat.metal(0xff7d3b, .3), [0, .12 + (L - .12) / 2, 0]), mesh(cyl(.2, .12, 40, .08), mat.metal(0xff7d3b, .3), [0, .06, 0]));
    g.position.x = x; gr.m.add(g); bas.push(g);
    const h = mesh(cyl(.2, .8), mat.metal(0x3f6cff, .3), [x, 0, 0]); gs.m.add(h); hauts.push(h);
    const s = mesh(ressort(.15, 1, 9, .024), mat.metal(0xf0f2f5, .25), [x, 0, 0]); re.m.add(s); res.push(s);
  });
  const ligne = mesh(box(5, .035, .03), mat.vif(0xff2d3d), [0, 1.015, .235]); ligne.userData.sansTrait = true; A.root.add(ligne);

  return {
    ...A, dedans: ['goupille', 'contre', 'ressort'], ouvert: { c: [-.6, -.6, 0], t: [8.8, 11.4] }, mur: -1.9, taille: [8.6, 5.6], centre: [-.9, .75, 0], vue: [-.28, .3, 1],
    maj(t, tps, e, faux) {
      cles[0].visible = !faux; cles[1].visible = !!faux;
      const P = cles[faux ? 1 : 0].P, d = lerp(lerp(-5.3, 0, smooth(.04, .5, t)), .4, e);
      const ang = faux ? Math.sin(t * 130) * .045 * smooth(.6, .64, t) * (1 - smooth(.95, 1, t)) : -smooth(.6, .96, t) * 1.45;
      let ok = true;
      X.forEach((x, i) => {
        const y = Math.max(repos, haut(P, x - d)), L = 1 - bonne[i];
        bas[i].position.y = y; if (Math.abs(y + L - 1) > .03) ok = false;
        const b = Math.max(y + L, repos + L); hauts[i].position.y = b + .4;
        res[i].position.y = b + .8; res[i].scale.y = 2.9 - b - .8;
      });
      cle.m.position.x = d; cle.m.rotation.x = ro.m.rotation.x = came.m.rotation.x = gr.m.rotation.x = ang;
      ligne.material.color.set(ok ? 0x12a150 : 0xe8391d); ligne.visible = e < .05;
    },
  };
}

/* ───────────── La cafetière italienne ───────────── */
export function moka() {
  const A = atelier(), D = PI / 180, ouv = -22 * D, coupe = { start: 68 * D, len: 270 * D }, part = { start: ouv, len: 90 * D };
  const huit = { ...coupe, segs: 6 }, huitP = { ...part, segs: 2 };
  const deux = (p, prof, m, oct) => { p.m.add(tour(prof, m(), oct ? huit : coupe), capot(tour(prof, m(), oct ? huitP : { ...part, segs: 16 }))); };
  const noir = () => mat.plast(0x1a1a1e, .38), sur = (o, phi, r) => { o.position.x = Math.sin(phi) * r; o.position.z = Math.cos(phi) * r; o.rotation.y = phi - PI / 2; return o; };

  const ch = A.piece('chaudiere', [0, -1.5, 0], [-1.12, .6, .3]);
  deux(ch, [[0, 0], [1.32, 0], [1.38, .1], [1.08, 1.72], [1.02, 1.76], [1.02, 1.98], [.93, 1.98], [.93, 1.7], [1.25, .16], [0, .13]], mat.alu, 1);
  filets(1.0, 1.77, 4, .05, .045).forEach(p => deux(ch, p, () => mat.metal(0xb9bec6)));
  const va = A.piece('soupape', [-.9, -1.5, .5], [-1.2, 1.32, .72]);
  const v = new T.Group(); v.add(mesh(cyl(.13, .16, 6), mat.metal(0xffcf4a, .25), [0, 0, 0], [0, 0, PI / 2]), mesh(cyl(.07, .3), mat.metal(0xffcf4a, .25), [.06, 0, 0], [0, 0, PI / 2]), mesh(cyl(.17, .04), mat.metal(0xdfe4ea), [-.08, 0, 0], [0, 0, PI / 2]), mesh(cyl(.03, .1), mat.metal(0xdfe4ea), [.24, 0, 0], [0, 0, PI / 2])); sur(v, -58 * D, 1.17); v.position.y = 1.32; va.m.add(v);
  const eau = A.piece('eau', [0, -1.5, 0], [.55, .5, .55]);
  const L = liquide(n => { const y = .15 + n * 1.0; return [[.17, .15], [1.235, .165], [lerp(1.235, 1.02, n), y], [.17, y]]; }, mat.eau(), coupe); eau.m.add(L);

  const en = A.piece('entonnoir', [0, -.55, 0], [.1, 1.0, .1]);
  deux(en, [[.17, .3], [.17, 1.3], [.88, 1.42], [.88, 1.98], [1.0, 1.98], [1.0, 2.03], [.83, 2.03], [.83, 1.47], [.11, 1.37], [.11, .3]], () => mat.metal(0xe3e6ea, .3));
  const ca = A.piece('mouture', [0, .15, 0], [.5, 1.8, .5]);
  deux(ca, [[0, 1.49], [.82, 1.49], [.82, 1.99], [0, 2.02]], () => mat.cafe(0xa8683f));
  const jo = A.piece('joint', [0, .62, 0], [.7, 2.09, .7]);
  deux(jo, [[.7, 2.03], [1.0, 2.03], [1.0, 2.13], [.7, 2.13]], () => mat.plast(0xf2efe6, .6));
  deux(jo, [[0, 2.09], [.7, 2.09], [.7, 2.12], [0, 2.12]], () => mat.metal(0xb7bcc4, .35));

  const ve = A.piece('verseuse', [0, 1.35, 0], [1.38, 3.4, 0]);
  deux(ve, [[.1, 2.42], [.1, 3.5], [.17, 3.5], [.3, 2.5], [.96, 2.4], [1.36, 3.92], [1.46, 3.92], [1.13, 2.3], [1.13, 1.78], [1.05, 1.78], [1.05, 2.15], [.6, 2.15]], mat.alu, 1);
  const bec = new T.Group(); bec.add(mesh(new T.ConeGeometry(.36, .75, 4), mat.alu(), [0, -.35, 0], [PI, PI / 4, 0])); bec.children[0].scale.set(1.2, 1, .8); sur(bec, 100 * D, 1.36); bec.position.y = 3.93; ve.m.add(bec);
  const an = new T.Shape([[0, 0], [1.05, .12], [1.2, -.05], [.92, -1.75], [.7, -1.72], [.86, -.28], [0, -.32]].map(p => new T.Vector2(...p)));
  const poi = new T.Group(); poi.add(mesh(extr(an, .22, .05), noir(), [0, 0, -.11])); sur(poi, -80 * D, 1.33); poi.position.y = 3.72; ve.m.add(poi);
  const ch2 = new T.Group(); ch2.add(mesh(cyl(.075, .5), mat.metal(0xdfe4ea), [0, 0, 0], [PI / 2, 0, 0]), mesh(box(.3, .1, .3), mat.alu(), [-.12, 0, 0])); sur(ch2, -80 * D, 1.5); ch2.position.y = 4.0; ve.m.add(ch2);
  const riv = new T.Group(); riv.add(mesh(cyl(.06, .3), mat.metal(0xdfe4ea), [.2, 0, 0], [PI / 2, 0, 0])); sur(riv, -80 * D, 1.33); riv.position.y = 3.6; ve.m.add(riv);
  const CO = 0x8a4f2b, cafe = liquide(n => { const y = 2.42 + n * 1.0; return [[.3, 2.5 - .05], [.95, 2.41], [.95 + n * .245, y + .02], [lerp(.29, .19, n), y + .02]]; }, mat.plein(CO), coupe); ve.m.add(cafe);
  A.root.add(axe([0, -.9, 0], [0, 8, 0]));
  const li = A.piece('couvercle', [0, 2.15, 0], [-.6, 4.15, .4]);
  deux(li, [[0, 4.18], [1.44, 3.94], [1.46, 3.99], [1.2, 4.12], [0, 4.3]], mat.alu, 1);
  li.m.add(tour([[0, 4.26], [.14, 4.28], [.12, 4.4], [.25, 4.52], [.24, 4.7], [0, 4.78]], noir()));

  const feu = new T.Group(), fl = []; A.root.add(feu);
  feu.add(mesh(cyl(1.0, .12), mat.mat(0x24252b), [0, -.34, 0]));
  feu.add(mesh(cyl(1.16, .16, 72, 1.02), mat.metal(0x8f959e), [0, -.48, 0]), mesh(cyl(.72, .05), mat.mat(0x3a3b42), [0, -.26, 0]));
  for (let i = 0; i < 4; i++) { const a = -.36 + i * PI / 2, g = new T.Group(); g.add(mesh(extr(poly([[.5, -.02], [1.75, -.02], [1.75, -.6], [1.62, -.6], [1.55, -.14], [.5, -.12]]), .1, .02), mat.mat(0x24252b), [0, 0, -.05])); g.rotation.y = a; feu.add(g); }
  for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * PI, f = mesh(new T.ConeGeometry(.075, .3, 10), mat.vif(i % 2 ? 0x2f7bff : 0x6fc3ff), [Math.sin(a) * .85, -.15, Math.cos(a) * .85]); feu.add(f); fl.push(f); }
  const fle = new T.Group(); A.root.add(fle);
  for (const a of [-12, 22, 58]) { const g = new T.Group(); g.add(mesh(new T.ConeGeometry(.1, .2, 16), mat.vif(0xffe14a), [0, 0, 0], [PI, 0, 0]), mesh(cyl(.035, .2), mat.vif(0xffe14a), [0, .17, 0])); g.position.set(Math.sin(a * D) * .66, 0, Math.cos(a * D) * .66); fle.add(g); }
  const mont = gouttes(110, (u, i) => {
    const a = i * 2.4, r = Math.sqrt(i * .618 % 1);
    if (u < .32) return [Math.sin(a) * .05, lerp(.25, 1.42, u / .32), Math.cos(a) * .05, .8, 0x3fa9ff];
    if (u < .55) { const k = (u - .32) / .23, w = Math.sin(k * PI) * .78 * r; return [Math.sin(a) * w, lerp(1.42, 2.3, k), Math.cos(a) * w, .8, k < .3 ? 0x7a8f9a : 0x7a4422]; }
    if (u < .8) return [Math.sin(a) * .05, lerp(2.3, 3.55, (u - .55) / .25), Math.cos(a) * .05, .8, 0x6b3517];
    const k = (u - .8) / .2, w = .1 + k * .42; return [Math.sin(a) * w, 3.55 + Math.sin(k * PI) * .1 - k * k * .85, Math.cos(a) * w, .85 - k * .3, 0x6b3517];
  }, .055); A.root.add(mont);
  const vap = gouttes(36, (u, i) => { const a = i * 2.4; return [Math.sin(a) * (.05 + u * .5), 3.5 + u * .55, Math.cos(a) * (.05 + u * .5), 1.4 * Math.sin(u * PI), 0xffffff]; }, .06);  A.root.add(vap);

  return {
    ...A, dedans: ['eau', 'entonnoir', 'mouture', 'joint'], ouvert: { c: [0, 2.7, 0], t: [4.6, 9.4] }, sol: -.6, taille: [4.4, 5.6], centre: [0, 2.15, 0], vue: [.42, .3, 1],
    maj(t, tps, e) {
      const m = smooth(.4, .88, t), ferme = e < .04, chauffe = smooth(.1, .16, t);
      L.niveau(1 - m * .92); cafe.niveau(m * .8); eau.m.visible = true;
      feu.visible = ferme; fl.forEach((f, i) => { f.visible = chauffe > .02; const s = chauffe * (1 + .18 * Math.sin(tps * 11 + i * 1.7)); f.scale.set(1, Math.max(.01, s), 1); });
      const p = smooth(.2, .38, t) * (1 - smooth(.9, .97, t)); fle.visible = ferme && p > .05;
      fle.children.forEach((f, i) => { f.position.y = .15 + (1 - m * .92) + .16 + .05 * Math.sin(tps * 5 + i); f.scale.setScalar(.6 + .4 * p); });
      mont.anime(tps, ferme ? smooth(.4, .45, t) * (1 - smooth(.9, .96, t)) : 0, .3);
      vap.anime(tps, ferme ? smooth(.86, .92, t) : 0, .8);
    },
  };
}

/* ───────────── La chasse d'eau ───────────── */
export function chasse() {
  const A = atelier(), arr = { start: PI / 2, len: PI }, av = { start: -PI / 2, len: PI }, BX = 1.05, HAUT = 1.32;
  const ta = A.piece('reservoir', [0, 0, -1.7], [-2.6, 3.0, 0]);
  const mur = (x, y, z, p) => tranche(mesh(extr(poly([[-x / 2, -y / 2], [x / 2, -y / 2], [x / 2, y / 2], [-x / 2, y / 2]]), z, .02), mat.ceram(), p), 3, z);
  ta.m.add(tranche(mur(2.1, 2.5, .14, [-1.6, 3.55, -1.1]), 0), mur(.14, 2.5, 2, [-2.6, 3.55, -1]), mur(.14, 2.5, 2, [-.6, 3.55, -1]));
  const fond = new T.Shape(); fond.moveTo(-1, -1); fond.lineTo(1, -1); fond.lineTo(1, 1); fond.lineTo(-1, 1); const tr = new T.Path(); tr.absarc(.35, 0, .3, 0, 2 * PI); fond.holes.push(tr);
  ta.m.add(mesh(extr(fond, .14, 0), mat.ceram(), [-1.6, 2.32, 0], [-PI / 2, 0, 0]), capot(tranche(mur(2.1, 2.5, .14, [-1.6, 3.55, .98]), 0)));
  const co = A.piece('couvercle', [0, 1.1, 0], [-2.4, 4.95, .6]);
  co.m.add(mesh(extr(poly([[-1.13, -.09], [1.13, -.09], [1.13, .09], [-1.13, .09]]), 2.36, .05), mat.ceram(), [-1.6, 4.92, -1.18]));
  const bo = A.piece('bouton', [0, 1.6, 0], [-1.25, 5.06, .1]);
  const demi = (s, k) => { const g = new T.Shape(); g.absarc(0, 0, .32, s, s + PI); return mesh(extr(g, .14, .02), mat.metal(0xe9edf2, .15), [-1.25 + k, 5.0, 0], [-PI / 2, 0, 0]); };
  const petit = demi(PI / 2, -.015), gros = demi(-PI / 2, .015); petit.scale.set(.85, .85, 1); bo.m.add(petit, gros);

  const me = A.piece('mecanisme', [0, .55, 1.3], [-1.05, 3.9, .1]);
  me.m.add(mesh(cyl(.2, 1.9), mat.plast(0xf4f6f8), [-1.25, 3.7, 0]), mesh(cyl(.27, .5), mat.plast(0x2b59d9), [-1.25, 3.15, 0]), mesh(cyl(.09, .5), mat.plast(0xdfe4ea), [-1.25, 4.8, 0]));
  const cl = A.piece('clapet', [0, .1, 1.3], [-.95, 2.55, .2]);
  cl.m.add(mesh(cyl(.42, .1), mat.plast(0xe5312b, .6), [-1.25, 2.53, 0]), mesh(cyl(.16, .25), mat.plast(0xf4f6f8), [-1.25, 2.68, 0]));
  const ro = A.piece('robinet', [0, .3, 1.6], [-2.15, 4.35, .1]);
  ro.m.add(mesh(cyl(.09, 2.0), mat.plast(0xdfe4ea), [-2.15, 3.45, 0]), mesh(cyl(.19, .34), mat.plast(0x3a3f4a), [-2.15, 4.45, 0]), mesh(cyl(.055, 1.1), mat.plast(0xdfe4ea), [-1.98, 3.9, 0]), mesh(cyl(.12, .5), mat.metal(0xffcf4a, .3), [-2.15, 2.2, 0]));
  const fo = A.piece('flotteur', [-.1, -.1, 1.6], [-2.4, 0, .15]);
  fo.m.add(mesh(cyl(.27, .42), mat.plast(0xff7a1a), [-2.15, 0, 0]));
  const ea = A.piece('eau', [0, 0, 0], [-.95, 2.62, .95]);
  const eau = mesh(box(1.83, 1, 1.94), mat.eau(), [-1.6, 0, 0]); eau.renderOrder = 2; ea.m.add(eau);

  const cu = A.piece('cuvette', [.9, -.2, 0], [2.0, 2.1, 0]);
  const pc = [[.3, .74], [.36, .72], [.62, 1.0], [1.12, 1.85], [1.2, 2.18], [1.2, 2.3], [.98, 2.3], [.98, 2.18], [.9, 1.9], [.5, 1.12], [.3, .95]];
  const cAr = tour(pc, mat.ceram(), arr), cAv = capot(tour(pc, mat.ceram(), av));
  [cAr, cAv].forEach(o => { o.position.x = BX; o.scale.x = 1.12; cu.m.add(o); });
  const pied = new T.Shape([[-1.5, -.35], [1.55, -.35], [1.5, -.1], [1.25, .6], [1.42, .84], [.74, .84], [.36, 1.3], [-.08, 1.98], [-.45, 2.28], [-2.3, 2.28], [-2.2, 1.9], [-1.5, 1.4]].map(p => new T.Vector2(...p)));
  cu.m.add(tranche(mesh(extr(pied, .3, .03), mat.ceram(), [0, 0, -.98]), 3, .3)); A.root.add(axe([BX, -.2, 0], [BX, 3.1, 0]));
  cu.m.add(capot(mesh(extr(pied, 1.3, .1), mat.ceram(), [0, 0, -.65])));
  cu.m.add(mesh(box(3.7, .1, 2.3), mat.mat(0x34353d), [0, -.42, 0]));
  // l'abattant et ses charnières, le joint du clapet, les bagues du mécanisme
  const pl = [[.8, 2.33], [1.24, 2.33], [1.25, 2.4], [1.16, 2.47], [.88, 2.47], [.8, 2.41]], as = [tour(pl, mat.plast(0xf4f6f8), arr), capot(tour(pl, mat.plast(0xf4f6f8), av))];
  as.forEach(o => { o.position.x = BX; o.scale.x = 1.12; cu.m.add(o); });
  for (const z of [-.42, .42]) cu.m.add((z > 0 ? capot : x => x)(mesh(cyl(.09, .26), mat.metal(0xdfe4ea), [BX - 1.3, 2.42, z], [PI / 2, 0, 0])));
  cl.m.add(mesh(new T.TorusGeometry(.33, .035, 10, 48), mat.mat(0x23262e), [-1.25, 2.475, 0], [PI / 2, 0, 0]));
  for (const y of [3.5, 3.9, 4.3]) me.m.add(mesh(cyl(.225, .05), mat.plast(0xdfe4ea), [-1.25, y, 0]));
  ro.m.add(mesh(cyl(.17, .1, 6), mat.metal(0xffcf4a), [-2.15, 2.5, 0]), mesh(box(.5, .06, .1), mat.plast(0xdfe4ea), [-1.98, 4.58, 0]), mesh(cyl(.04, .4), mat.plast(0xdfe4ea), [-1.76, 4.4, 0]));

  const C = pts => new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], 0)), false, 'catmullrom', .5);
  const sc = C([[BX + .02, 1.02], [1.0, .74], [.8, .5], [.47, .42], [.06, .6], [-.2, .96], [-.55, 1.12], [-.88, .86], [-.98, .4], [-.98, -.36]]);
  const si = A.piece('siphon', [.9, -.2, 1.3], [-.35, .75, .1]);
  const tube = (c, r, m) => { const g = mesh(new T.TubeGeometry(c, 90, r, 28), m); return g; };
  const dos = mat.ceram(); dos.side = T.BackSide; si.m.add(tube(sc, .3, dos));
  const ext = mat.ceram(); ext.side = T.BackSide; si.m.add(tube(sc, .36, ext));
  const garde = new T.CatmullRomCurve3(Array.from({ length: 14 }, (_, i) => sc.getPointAt(i / 13 * .56))); const ga = tube(garde, .27, mat.eau()); si.m.add(ga);
  const pipe = C([[-1.25, 2.36], [-1.25, 2.05], [-.9, 1.86], [-.4, 1.9], [-.1, 2.12]]); si.m.add(tube(pipe, .2, dos), tube(pipe, .26, ext));
  const bas = liquide(n => { const y = .95 + n * .75, r = y < 1.12 ? lerp(.3, .5, (y - .95) / .17) : lerp(.5, .9, (y - 1.12) / .78); return [[0, .93], [.29, .93], [r - .01, y], [0, y]]; }, mat.eau(), { segs: 40 });
  bas.position.x = BX; bas.scale.x = 1.12; cu.m.add(bas);

  const bleu = 0x4db4ff, V = new T.Vector3();
  const fl = gouttes(260, (u, i) => {
    const a = i * 2.4, r = .14 * Math.sqrt(i * .618 % 1), dx = Math.cos(a) * r, dz = Math.sin(a) * r;
    if (u < .3) { pipe.getPointAt(u / .3, V); return [V.x + dx, V.y + dz * .7, dz, 1, bleu]; }
    if (u < .66) { const k = (u - .3) / .36, th = PI + (i % 2 ? 1 : -1) * k * (2 + (i % 7) * .3), R = lerp(.95, .22, k); return [BX + Math.cos(th) * R * 1.1, lerp(2.1, .95, Math.pow(k, .8)), Math.sin(th) * R, 1.15, k > .8 ? bleu : 0xbfe6ff]; }
    sc.getPointAt((u - .66) / .34, V); return [V.x + dx, V.y + dz * .8, dz, 1.1, bleu];
  }, .055); A.root.add(fl);
  const re = gouttes(40, (u, i) => [-1.98 + Math.sin(i * 2.4) * .04, lerp(3.4, 2.5, u), Math.cos(i * 2.4) * .04, 1, 0xbfe6ff], .045); A.root.add(re);

  return {
    ...A, dedans: ['robinet', 'flotteur', 'mecanisme', 'clapet', 'eau', 'siphon'], ouvert: { c: [.1, 2.75, 0], t: [6.4, 8.2] }, sol: -.48, taille: [5.6, 6.1], centre: [-.2, 2.25, 0], vue: [.2, .2, 1],
    maj(t, tps, e, trois) {
      const plein = 4.28, vide = trois ? 3.45 : 2.68, vid = smooth(.16, .46, t), rem = smooth(.52, .94, t), n = lerp(lerp(plein, vide, vid), plein, rem);
      const h = n - 2.47; eau.scale.y = h; eau.position.y = 2.47 + h / 2; ea.m.visible = e < .3; fo.m.position.y = n - .12;
      const app = smooth(.06, .11, t) * (1 - smooth(.2, .26, t)); (trois ? petit : gros).position.y = 5.0 - app * .12; (trois ? gros : petit).position.y = 5.0;
      const lev = smooth(.09, .14, t) * (1 - smooth(.43, .47, t)); cl.m.position.y = lev * .32; me.m.position.y = lev * .1;
      const ferme = e < .04 ? 1 : 0, d = smooth(.13, .18, t) * (1 - smooth(.44, .52, t));
      fl.anime(tps, ferme * d, .75); re.anime(tps, ferme * smooth(.2, .25, t) * (1 - smooth(.91, .94, t)), 1.6);
      bas.niveau(.47 + .3 * smooth(.16, .24, t) * (1 - smooth(.3, .4, t)) - .44 * smooth(.38, .47, t) * (1 - smooth(.5, .66, t)));
      ga.visible = true;
    },
  };
}

/* ───────────── La fermeture éclair ───────────── */
export function zip() {
  const A = atelier(), P = .27, N = 21, Y0 = -2.75, W = 1.35, CR = .15;
  const ecart = d => smooth(-.32, .85, d) * .52 + Math.pow(Math.max(0, d - .35), 1.6) * .17;
  const rec = d => -Math.pow(Math.max(0, d - .5), 1.5) * .07;
  const laiton = () => mat.metal(0xffcf4a, .26);

  const ru = [-1, 1].map(s => {
    const p = A.piece(s < 0 ? 'ruban' : 'ruban2', [s * 1.1, 0, 0], [s * 1.2, -1.9, .05]);
    const g = new T.PlaneGeometry(W, 6.2, 8, 90), m = mat.tissu();
    const o = mesh(g, m); o.base = g.attributes.position.array.slice(); p.m.add(o);
    const b = mesh(new T.CapsuleGeometry(.055, 6.1, 4, 10, 1), mat.mat(0xf4efe2)); b.visible = false; p.m.add(b);
    return { s, o };
  });
  // Une dent : une pince sur le ruban, une tête avec sa bosse dessus et son creux dessous.
  const tete = new T.Shape(); tete.moveTo(-.34, -.075); tete.lineTo(.0, -.055); tete.quadraticCurveTo(.03, -.075, .06, -.055); tete.quadraticCurveTo(.1, -.01, .15, -.055); tete.lineTo(.17, 0); tete.lineTo(.15, .055);
  tete.quadraticCurveTo(.1, .115, .05, .055); tete.lineTo(-.34, .075); tete.closePath();
  const gd = extr(tete, .3, .018); gd.translate(0, 0, -.15);
  const de = A.piece('dents', [0, 0, 0], [-.3, -1.1, .15]), rows = [-1, 1].map(s => {
    const im = new T.InstancedMesh(gd, laiton(), N); im.frustumCulled = false; de.m.add(im); return { s, im };
  });
  const cu = A.piece('curseur', [0, 0, 0], [.55, .1, .3]), co = A.piece('coin', [0, 0, .9], [0, .55, .2]), ti = A.piece('tirette', [0, 0, 2.6], [.1, -.75, .55]);
  const pl = new T.Shape(); pl.moveTo(-.44, -.62); pl.lineTo(.44, -.62); pl.bezierCurveTo(.46, 0, .98, .1, .95, .72); pl.quadraticCurveTo(.5, .86, 0, .7); pl.quadraticCurveTo(-.5, .86, -.95, .72); pl.bezierCurveTo(-.98, .1, -.46, 0, -.44, -.62);
  const ac = () => mat.metal(0xe9ecf1, .2);
  cu.m.add(mesh(extr(pl, .08, .025), ac(), [0, 0, -.36]));
  const face = capot(mesh(extr(pl, .08, .025), ac(), [0, 0, .24])); const avp = A.piece('platine', [0, 0, 1.7], [.6, .55, .3]); avp.m.add(face);
  for (const s of [-1, 1]) {
    const c = new T.CatmullRomCurve3([[.44, -.6], [.47, -.25], [.68, .12], [.9, .42], [.95, .7]].map(p => new T.Vector3(s * p[0], p[1], 0)));
    const g = mesh(new T.TubeGeometry(c, 30, .05, 10), ac(), [0, 0, -.2]); g.scale.z = 1.6; cu.m.add(g);
  }
  const w = new T.Shape(); w.moveTo(0, .1); w.quadraticCurveTo(.03, .35, .2, .64); w.quadraticCurveTo(.1, .74, 0, .72); w.quadraticCurveTo(-.1, .74, -.2, .64); w.quadraticCurveTo(-.03, .35, 0, .1);
  co.m.add(mesh(extr(w, .5, .02), mat.laque(0xff4f3a), [0, 0, -.26]));
  const pont = capot(mesh(new T.TorusGeometry(.2, .055, 10, 24, PI), ac(), [0, .05, .33], [0, 0, 0])); pont.rotation.set(0, PI / 2, PI / 2); pont.rotation.order = 'YXZ'; pont.rotation.set(0, -PI / 2, 0); ti.m.add(pont);
  const ts = new T.Shape(); ts.moveTo(-.16, .1); ts.lineTo(.16, .1); ts.lineTo(.27, -1.2); ts.quadraticCurveTo(0, -1.5, -.27, -1.2); ts.closePath(); const th = new T.Path(); th.absellipse(0, -1.02, .13, .17, 0, 2 * PI); ts.holes.push(th); const th2 = new T.Path(); th2.absellipse(0, -.05, .09, .07, 0, 2 * PI); ts.holes.push(th2);
  ti.m.add(capot(mesh(extr(ts, .06, .02), ac(), [0, .08, .47], [-.1, 0, 0])));
  const bu = mesh(extr(poly([[-.3, -.16], [.3, -.16], [.3, .16], [-.3, .16]]), .4, .04), laiton(), [0, Y0 - .28, -.2]); de.m.add(bu);

  A.root.add(axe([0, -3.5, .01], [0, 3.3, .01]));
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(1, 1, 1), DEMI = new T.Quaternion().setFromEuler(new T.Euler(0, PI, 0)), V = new T.Vector3();
  return {
    ...A, dedans: ['coin'], ouvert: { c: [0, 0, .5], t: [6.6, 7.4] }, mur: -.9, taille: [4.2, 6.2], centre: [0, -.05, 0], vue: [-.3, .1, 1],
    maj(t) {
      const y = lerp(-2.0, 2.05, smooth(.03, .97, t)); [cu, co, ti, avp].forEach(p => p.m.position.y = y);
      rows.forEach(({ s, im }) => {
        for (let i = 0; i < N; i++) {
          const yy = Y0 + (i + (s > 0 ? .5 : 0)) * P, d = yy - y, x = ecart(d), pente = (ecart(d + .05) - ecart(d - .05)) / .1;
          E.set(0, 0, -s * Math.atan(pente) * .9); Q.setFromEuler(E); if (s > 0) Q.multiply(DEMI); V.set(s * x, yy, rec(d));
          M.compose(V, Q, S); im.setMatrixAt(i, M);
        }
        im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
      });
      ru.forEach(({ s, o }) => {
        const a = o.geometry.attributes.position, b = o.base;
        for (let i = 0; i < a.count; i++) {
          const yy = b[i * 3 + 1], d = yy - y, k = b[i * 3] / W + .5, c = s > 0 ? k : 1 - k;
          a.setXYZ(i, s * (CR + .08 + ecart(d) + c * W), yy, rec(d) - Math.pow(c, 2) * .12 * clamp(d + .5, 0, 3));
        }
        a.needsUpdate = true; o.geometry.computeVertexNormals(); o.geometry.computeBoundingSphere();
      });
    },
  };
}
