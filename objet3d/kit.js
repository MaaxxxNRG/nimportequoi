// Boîte à outils : matières, volumes coupés net, liquides, particules.
import * as T from 'three';
import { encre, axe } from './rendu.js';
export { T, axe };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

// À chaque couleur du schéma correspond une matière réelle, pour le second rendu (matiere.js).
const METAL = { [0xffcf4a]: 'laiton', [0xff7d3b]: 'cuivre', [0x3f6cff]: 'bleui', [0xb9bec6]: 'nickel', [0xff9d8a]: 'cuivre' };
const en = (t, m) => { m.userData.mt = t; return m; };
// Le blanc et le gris suivent le papier, les couleurs restent : seules les pièces qui comptent en portent.
export const mat = {
  metal: (c) => en(METAL[c] || 'acier', encre(c)), plast: (c) => en('plast', encre(c)), mat: (c) => en('mat', encre(c)), cafe: (c) => en('cafe', encre(c)), tissu: () => en('tissu', encre(0xffffff, { role: 3 })),
  alu: () => en('alu', encre(0xffffff, { plat: true })), ceram: () => en('ceram', encre(0xffffff)), laque: (c) => en('laque', encre(c)),
  eau: (c = 0x3fa2ff, o = .5) => en('eau', encre(c, { role: 0, op: o })), plein: (c) => en('plein', encre(c, { role: 0 })),
  vif: (c) => new T.MeshBasicMaterial({ color: c }),
};
export const tranche = (o, mode, z = 0) => { o.material.uniforms.uC.value = mode; o.material.uniforms.uZ.value = z; return o; };

export function mesh(geo, m, pos, rot) {
  const o = new T.Mesh(geo, m);
  if (pos) o.position.set(...pos);
  if (rot) o.rotation.set(...rot);
  return o;
}
export const cyl = (r, h, s = 56, r2 = r) => new T.CylinderGeometry(r, r2, h, s);
export const box = (x, y, z) => new T.BoxGeometry(x, y, z);

export function poly(pts) { const s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); return s; }
export function extr(shape, depth, bevel = .03) {
  return new T.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 40 });
}

// Solide de révolution dont on retire une part : les tranches sont pleines, comme à la scie.
export function tour(profil, m, { segs = 96, start = 0, len = Math.PI * 2 } = {}) {
  const g = new T.Group();
  const pts = [...profil, profil[0]].map(p => new T.Vector2(Math.max(p[0], .0001), p[1]));
  // arêtes nettes le long du profil, courbe lisse autour
  const geo = m.userData.plat ? new T.LatheGeometry(pts, segs, start, len) : revolution(pts, segs, start, len);
  g.add(mesh(geo, m));
  if (len < Math.PI * 2 - .01) {
    const tr = m.clone(); tr.uniforms.uPlat.value = false; tr.userData.plat = false; tr.uniforms.uC.value = 1;
    for (const phi of [start, start + len]) g.add(mesh(new T.ShapeGeometry(poly(profil)), tr, null, [0, phi - Math.PI / 2, 0]));
  }
  return g;
}
// Surface de révolution d'un seul bloc : une bande par segment du profil, sans créer d'objet intermédiaire.
function revolution(pts, segs, start, len) {
  const n = pts.length - 1, L = segs + 1, P = new Float32Array(n * L * 6), N = new Float32Array(n * L * 6), I = new Uint32Array(n * segs * 6), S = [], C = [];
  for (let i = 0; i < L; i++) { const a = start + i / segs * len; S.push(Math.sin(a)); C.push(Math.cos(a)); }
  let o = 0, q = 0;
  for (let k = 0; k < n; k++) {
    const a = pts[k], b = pts[k + 1], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, nr = (b.y - a.y) / l, ny = (a.x - b.x) / l, base = k * L * 2;
    for (let i = 0; i < L; i++) for (const p of [a, b]) { P[o] = p.x * S[i]; P[o + 1] = p.y; P[o + 2] = p.x * C[i]; N[o] = nr * S[i]; N[o + 1] = ny; N[o + 2] = nr * C[i]; o += 3; }
    for (let i = 0; i < segs; i++) { const v = base + i * 2; I[q++] = v; I[q++] = v + 2; I[q++] = v + 1; I[q++] = v + 3; I[q++] = v + 1; I[q++] = v + 2; }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setIndex(new T.BufferAttribute(I, 1)); return g;
}

// Liquide dont la forme suit le récipient : profil(niveau) redonne la section.
export function liquide(profil, m, opt) {
  const g = new T.Group(); let last = -1;
  g.niveau = n => {
    n = Math.round(n * 200) / 200; g.visible = n > .004;
    if (n === last || !g.visible) return; last = n;
    g.children.slice().forEach(c => { c.geometry.dispose(); g.remove(c); });
    const t = tour(profil(n), m, opt);
    t.children.slice().forEach(c => { c.material = m; g.add(c); });
  };
  return g;
}

// Gouttes qui suivent un trajet : chemin(u, i) -> [x, y, z, taille, couleur]
export function gouttes(n, chemin, r = .05) {
  const im = new T.InstancedMesh(new T.SphereGeometry(r, 10, 8), encre(0xffffff, { goutte: true, role: 0 }), n);
  im.frustumCulled = false; const M = new T.Matrix4(), C = new T.Color();
  im.raycast = () => {}; im.layers.set(1);
  im.anime = (temps, debit = 1, vitesse = .35) => {
    im.visible = debit > .01; if (!im.visible) return;
    for (let i = 0; i < n; i++) {
      const u = (temps * vitesse + i / n) % 1, p = chemin(u, i), s = (i * .618 % 1) < debit ? p[3] : 0;
      M.makeScale(s, s, s).setPosition(p[0], p[1], p[2]); im.setMatrixAt(i, M); im.setColorAt(i, C.set(p[4]));
    }
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  };
  im.anime(0); return im;
}

// Une bague dentée ou filetée : n filets empilés, en profil fermé
export const filets = (r, y, n, pas, h = .035) => Array.from({ length: n }, (_, i) => [[r - .03, y + i * pas], [r + h, y + (i + .5) * pas], [r - .03, y + (i + 1) * pas]]);

export function ressort(r, h, tours, fil) {
  class H extends T.Curve { getPoint(t, o = new T.Vector3()) { const a = t * tours * 2 * Math.PI; return o.set(Math.cos(a) * r, t * h, Math.sin(a) * r); } }
  return new T.TubeGeometry(new H(), tours * 28, fil, 10);
}

// Assemble les pièces d'un objet. ex = déplacement en vue éclatée.
export function atelier() {
  const root = new T.Group(), pieces = [];
  return {
    root, pieces,
    piece(id, ex = [0, 0, 0], ancre = [0, 0, 0]) {
      const g = new T.Group(), dedans = new T.Group(), a = new T.Object3D();
      a.position.set(...ancre); dedans.add(a); g.add(dedans); root.add(g);
      const p = { id, g, m: dedans, ex: new T.Vector3(...ex), ancre: a };
      pieces.push(p); return p;
    },
  };
}
export const capot = o => { o.traverse(c => { if (c.isMesh) c.userData.capot = true; }); return o; };
