// Le dessin au trait : aplats sans lumière, tranches hachurées, puis contours calculés à l'écran.
import * as T from 'three';

const SOMMET = `
#include <common>
#include <color_pars_vertex>
varying vec3 vN, vV, vL, vN0;
void main(){
  #include <color_vertex>
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <project_vertex>
  vN = transformedNormal; vV = -mvPosition.xyz; vL = position; vN0 = normal;
}`;
const NORMALE = `
vec3 n = uPlat ? normalize(cross(dFdx(-vV), dFdy(-vV))) : normalize(vN) * (gl_FrontFacing ? 1. : -1.);
if (dot(n, vV) < 0.) n = -n;`;
const APLAT = `
#include <common>
#include <color_pars_fragment>
varying vec3 vN, vV, vL, vN0;
uniform vec3 uCol, uPapier, uEncre, uObj, uRouge;
uniform float uOp, uZ, uNuit, uSel; uniform int uRole, uC; uniform bool uPlat, uGoutte;
void main(){
  ${NORMALE}
  vec3 c = uRole == 1 ? uPapier : uRole == 2 ? mix(uPapier, uEncre, .3) : uRole == 3 ? uObj : uCol;
  #if defined(USE_COLOR) || defined(USE_INSTANCING_COLOR)
    c = vColor;
  #endif
  bool tranche = uC == 1 || (uC == 2 && abs(vL.x) < .04 && abs(vN0.x) > .9) || (uC == 3 && vN0.z > .9 && vL.z > uZ - .01);
  if (tranche && uRole == 1) c = uObj;
  if (uRole != 1 || tranche) c = mix(c, uPapier, uNuit * .5);
  if (uGoutte) c = mix(c, uEncre, .55 * step(n.z, .5));
  else if (!tranche) c = mix(c, uEncre, .11 * smoothstep(.1, -.05, dot(n, normalize(vec3(-.35, .75, .6))) - .25) + .05 * step(n.y, -.3));
  if (tranche) {
    vec2 p = uC == 2 ? vL.zy * vec2(-1., 1.) : vL.xy;
    float d = (p.x + p.y) * (uRole == 1 ? 6. : 9.), f = abs(fract(d) - .5) / max(fwidth(d), 1e-4);
    c = mix(c, uEncre, .8 * (1. - smoothstep(.35, 1.05, f)));
  }
  c = mix(c, uRouge, uSel * .72);
  gl_FragColor = vec4(c, uOp);
  #include <colorspace_fragment>
}`;
const RELIEF = `
varying vec3 vN, vV; uniform float uId; uniform bool uPlat;
void main(){ ${NORMALE} gl_FragColor = vec4(n.xy, vV.z, uId); }`;
const TRAITS = `
varying vec2 vUv; uniform sampler2D tG; uniform vec2 uPx; uniform vec3 uEncre;
float bord(vec2 u, float r, bool fort){
  vec4 o = texture2D(tG, u); float e = 0.;
  for (int i = 0; i < 2; i++) {
    vec2 s = (i == 0 ? vec2(1., 0.) : vec2(0., 1.)) * uPx * r;
    vec4 a = texture2D(tG, u - s), b = texture2D(tG, u + s);
    if (fort) {
      if (abs(a.w - o.w) > .4 || abs(b.w - o.w) > .4) e = 1.;
      if (o.w > .5 && a.w > .5 && b.w > .5 && abs(a.z + b.z - 2. * o.z) > (.03 + .002 * o.z) / max(.08, sqrt(max(0., 1. - dot(o.xy, o.xy))))) e = 1.;
    } else if (max(length(a.xy - o.xy), length(b.xy - o.xy)) > .34) e = 1.;
  }
  return e;
}
void main(){
  float k = 0.;
  for (int i = 0; i < 4; i++) {
    vec2 j = vUv + (vec2(i == 0 || i == 3 ? .25 : -.25, i < 2 ? .25 : -.25)) * uPx * .7;
    k += max(bord(j, .8, true), bord(j, .5, false) * .85);
  }
  gl_FragColor = vec4(uEncre, k / 4.);
  #include <colorspace_fragment>
}`;

const U = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }]));
export function encre(hex, o = {}) {
  const c = new T.Color(hex), s = {}; c.getHSL(s, T.SRGBColorSpace); const max = Math.max(...c.clone().convertLinearToSRGB().toArray()), min = Math.min(...c.clone().convertLinearToSRGB().toArray());
  const gris = (max - min) / (max || 1) < .3, role = o.role ?? (gris ? (s.l < .35 ? 2 : 1) : 0);
  const m = new T.ShaderMaterial({
    vertexShader: SOMMET, fragmentShader: APLAT, side: o.side ?? T.DoubleSide, transparent: o.op < 1, depthWrite: !(o.op < 1),
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
    uniforms: U({ uCol: c, uPapier: new T.Color(1, 1, 1), uEncre: new T.Color(0), uObj: new T.Color(0x8fb0ff), uRouge: new T.Color(0xe8391d), uOp: o.op ?? 1, uZ: o.z ?? 0, uNuit: 0, uSel: 0, uRole: role, uC: o.coupe ?? 0, uPlat: !!o.plat, uGoutte: !!o.goutte }),
  });
  m.userData = { plat: !!o.plat, sansTrait: o.op < 1 || !!o.goutte };
  return m;
}

export function dessinateur(R) {
  const G = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false });
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: TRAITS, transparent: true, depthTest: false, depthWrite: false, uniforms: U({ tG: G.texture, uPx: new T.Vector2(), uEncre: new T.Color(0) }) }));
  q.frustumCulled = false; const Q = new T.Scene(); Q.add(q); const vide = new T.Color(0); let id = 0;
  return {
    encre: q.material.uniforms.uEncre.value,
    taille(w, h, fin = 1) { const k = Math.max(1, Math.min(2.5, Math.max(2, devicePixelRatio)) * fin); G.setSize(w * k, h * k); q.material.uniforms.uPx.value.set(1 / w, 1 / h); },
    rendre(scene, cam) {
      const rang = [];
      scene.traverse(o => { // passe 1 : relief (normale, distance, numéro de pièce)
        if (!o.isMesh && !o.isLine) return;
        const m = o.material, cache = o.isLine || m.userData.sansTrait || o.userData.sansTrait || (m.uniforms && m.uniforms.uOp.value < .5);
        rang.push([o, m, o.visible]);
        if (cache) { o.visible = false; return; }
        o.userData.relief ||= new T.ShaderMaterial({ vertexShader: SOMMET, fragmentShader: RELIEF, side: m.side, uniforms: U({ uId: ++id, uPlat: !!m.userData.plat }) });
        o.material = o.userData.relief;
      });
      cam.layers.set(0); R.autoClear = true; R.setClearColor(vide, 0); R.setRenderTarget(G); R.render(scene, cam); R.setRenderTarget(null);
      rang.forEach(([o, m, v]) => { o.material = m; o.visible = v; });
      R.render(scene, cam); // passe 2 : aplats
      R.autoClear = false; R.render(Q, cam); // passe 3 : traits
      cam.layers.set(1); R.render(scene, cam); // passe 4 : gouttes
      cam.layers.set(0); R.autoClear = true;
    },
  };
}
// Trait d'axe des dessinateurs : long, court, long.
export function axe(a, b) {
  const A = new T.Vector3(...a), B = new T.Vector3(...b), L = A.distanceTo(B), d = B.clone().sub(A).normalize(), p = [];
  for (let s = 0; s < L; s += .56) for (const [x, y] of [[0, .34], [.42, .48]]) p.push(A.clone().addScaledVector(d, s + x), A.clone().addScaledVector(d, Math.min(L, s + y)));
  return new T.LineSegments(new T.BufferGeometry().setFromPoints(p), new T.LineBasicMaterial({ color: 0xe8391d }));
}
