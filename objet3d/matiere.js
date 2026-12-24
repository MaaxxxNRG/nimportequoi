// Le rendu « matières » : les mêmes pièces, en laiton, acier, porcelaine ou tissu, posées sur la feuille.
// Éclairage de studio, réflectances mesurées et faces de coupe peintes d'après Machine Skill
// (AirsupHQ/machine-skill, licence MIT, © 2026 Air Supply Technologies Inc.).
import * as T from 'three';

const M = { // couleur (réflectance linéaire), métal, rugosité, grain, options
  laiton: { c: [.91, .70, .34], m: 1, r: .25, g: 'brosse' }, acier: { c: [.62, .63, .65], m: 1, r: .24, g: 'brosse' }, nickel: { c: [.66, .64, .61], m: 1, r: .33, g: 'brosse' },
  cuivre: { c: [.95, .52, .36], m: 1, r: .26, g: 'brosse' }, bleui: { c: [.10, .20, .62], m: 1, r: .2 }, alu: { c: [.86, .87, .89], m: 1, r: .27, g: 'fonte' },
  ceram: { c: [.86, .86, .84], m: 0, r: .16, o: { clearcoat: 1, clearcoatRoughness: .04 } }, plast: { m: 0, r: .38, g: 'fonte', o: { clearcoat: .25, clearcoatRoughness: .3 } },
  mat: { m: 0, r: .85 }, laque: { m: 0, r: .3, o: { clearcoat: .8, clearcoatRoughness: .12 } }, cafe: { m: 0, r: .95, g: 'marc' }, tissu: { m: 0, r: .92, g: 'tissu', o: { sheen: .5, sheenRoughness: .6 } },
  eau: { m: 0, r: .04, o: { clearcoat: 1, clearcoatRoughness: .02 } }, plein: { m: 0, r: .08, o: { clearcoat: 1, clearcoatRoughness: .03 } },
};
const GRAIN = { brosse: 1, fonte: 2, marc: 3, tissu: 4 };

const OUTILS = `
varying vec3 vPL, vPN; uniform vec3 uObj; uniform float uZ; uniform int uC, uGrain; uniform bool uTeinte;
float hz(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float bz(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hz(i), hz(i + vec3(1,0,0)), f.x), mix(hz(i + vec3(0,1,0)), hz(i + vec3(1,1,0)), f.x), f.y), mix(mix(hz(i + vec3(0,0,1)), hz(i + vec3(1,0,1)), f.x), mix(hz(i + vec3(0,1,1)), hz(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec3 bosse(vec3 n, float h, float k){ vec3 x = dFdx(-vViewPosition), y = dFdy(-vViewPosition), a = cross(y, n), b = cross(n, x); float d = dot(x, a);
  vec3 g = sign(d) * (dFdx(h) * a + dFdy(h) * b); return normalize(abs(d) * n - k * g); }`;

function fabrique(s) {
  const u = s.uniforms, d = M[s.userData.mt] || M.mat, m = new T.MeshPhysicalMaterial({ metalness: d.m, roughness: d.r, side: s.side, shadowSide: T.DoubleSide, flatShading: !!s.userData.plat, transparent: s.transparent, depthWrite: s.depthWrite, ...d.o });
  if (u.uGoutte.value) { m.color.set(0xffffff); m.roughness = .06; }
  else if (d.c) m.color.setRGB(...d.c); else m.color.copy(u.uRole.value === 3 ? u.uObj.value : u.uCol.value);
  if (s.userData.mt === 'eau') m.color.set(0x5bb4f5);
  const fixe = { uGrain: { value: GRAIN[d.g] || 0 }, uTeinte: { value: u.uRole.value === 1 } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, fixe, { uObj: u.uObj, uZ: u.uZ, uC: u.uC });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPL, vPN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPL = position; vPN = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + OUTILS)
      .replace('#include <color_fragment>', `#include <color_fragment>
        bool coupe = uC == 1 || (uC == 2 && abs(vPL.x) < .04 && abs(vPN.x) > .9) || (uC == 3 && vPN.z > .9 && vPL.z > uZ - .01);
        if (coupe) { // face sciée : peinte à la couleur du sujet, ou métal frais, avec de fines hachures
          vec2 q = uC == 2 ? vPL.zy * vec2(-1., 1.) : vPL.xy; float e = (q.x + q.y) * 6., f = abs(fract(e) - .5) / max(fwidth(e), 1e-4);
          diffuseColor.rgb = (uTeinte ? uObj * .92 : mix(diffuseColor.rgb, vec3(1.), .18)) * (1. - .42 * (1. - smoothstep(.3, 1.1, f)));
        }
        if (uGrain == 3 && !coupe) diffuseColor.rgb *= .16 + .5 * bz(vPL * 42.);
        if (uGrain == 4) diffuseColor.rgb *= .94 + .1 * sin(vPL.x * 70.) * sin(vPL.y * 70.) * smoothstep(1.6, .4, fwidth(vPL.y) * 70.);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        if (uGrain == 1) roughnessFactor *= .78 + .5 * bz(vPL * vec3(5., 60., 60.));
        if (uGrain == 2) roughnessFactor *= .82 + .4 * bz(vPL * 26.);
        if (coupe) roughnessFactor = .52;`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (coupe) metalnessFactor = uTeinte ? 0. : metalnessFactor * .5;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (uGrain == 2 && !coupe) normal = bosse(normal, bz(vPL * 34.), .0009);
        if (uGrain == 3) normal = bosse(normal, bz(vPL * 42.) + .5 * bz(vPL * 90.), .02);
        if (uGrain == 4) normal = bosse(normal, sin(vPL.x * 70.) * sin(vPL.y * 70.) * smoothstep(1.6, .4, fwidth(vPL.y) * 70.), .005);`);
  };
  m.customProgramCacheKey = () => 'matiere';
  return m;
}

// Une boîte à lumière : grand plafonnier, bande chaude à gauche, liserés froids, et des drapeaux noirs pour sculpter les métaux.
function plateau(R) {
  const s = new T.Scene(), pan = (w, h, x, y, z, k, t = [1, 1, 1]) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(...t).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  const ciel = new T.SphereGeometry(30, 48, 32), py = ciel.attributes.position, tons = [];
  for (let i = 0; i < py.count; i++) { const k = T.MathUtils.smoothstep(py.getY(i), -16, 20), v = .16 + .95 * k; tons.push(v, v * .99, v * .97); }
  ciel.setAttribute('color', new T.Float32BufferAttribute(tons, 3)); s.add(new T.Mesh(ciel, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  pan(14, 10, 0, 14, 2, 2.6); pan(4, 14, -12, 4, 8, 4.5, [1, .96, .9]); pan(2.2, 14, 13, 5, -6, 6, [.88, .94, 1]); pan(2.2, 14, -11, 5, -9, 3.5); pan(9, 7, -5, 5, 13, 2.7, [1, .98, .95]); pan(5, 9, 7, 3, 13, 1.5, [.94, .97, 1]);
  pan(5, 16, 12, 4, 7, .02); pan(4, 16, -13, 4, -2, .02); pan(16, 3, 0, -1, -14, .03); pan(1.2, 12, 2.2, 3, 12, .03); pan(18, 1.6, 0, -2.4, 11, .12);
  const p = new T.PMREMGenerator(R), t = p.fromScene(s, .02).texture; p.dispose(); return t;
}

export function studio(R) {
  const env = plateau(R), decor = new T.Group(), cle = new T.DirectionalLight(0xfff3e6, 2.3), lis = new T.DirectionalLight(0xdbe8ff, .9);
  cle.castShadow = true; cle.shadow.mapSize.set(1024, 1024); cle.shadow.radius = 9; cle.shadow.blurSamples = 20; cle.shadow.bias = -.0006; cle.shadow.normalBias = .03; lis.position.set(5, 3, -6);
  const feuille = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ opacity: .26 })); feuille.receiveShadow = true;
  decor.add(cle, cle.target, lis, feuille); R.shadowMap.type = T.VSMShadowMap;
  const rouge = new T.Color(0xe8391d);
  return {
    rendre(scene, cam, objet, nuit) {
      const [w, h] = objet.taille, c = objet.centre, k = Math.max(w, h) * .95, sc = cle.shadow.camera, mur = objet.mur;
      cle.target.position.set(...c); cle.position.set(c[0] - 3.2, c[1] + 8, c[2] + 7.5); sc.left = sc.bottom = -k; sc.right = sc.top = k; sc.near = .5; sc.far = 28; sc.updateProjectionMatrix();
      if (mur !== undefined) { feuille.rotation.x = 0; feuille.position.set(c[0], c[1], mur); } else { feuille.rotation.x = -Math.PI / 2; feuille.position.set(c[0], objet.sol, c[2]); }
      feuille.material.opacity = nuit ? .5 : .24;
      const rang = [];
      scene.traverse(o => {
        if (!o.isMesh) return; const s = o.material; if (!s.uniforms?.uRole) return;
        const m = o.userData.reel ||= fabrique(s), u = s.uniforms, op = u.uOp.value; rang.push([o, s, o.visible]);
        if (m.transparent !== op < .99) { m.transparent = op < .99; m.depthWrite = op >= .99; m.needsUpdate = true; }
        m.opacity = s.userData.mt === 'eau' ? .5 : op; m.emissive.copy(rouge).multiplyScalar(u.uSel.value * .55);
        o.material = m; o.castShadow = op > .6 && !u.uGoutte.value && s.userData.mt !== 'eau'; o.receiveShadow = true;
      });
      scene.add(decor); scene.environment = env; scene.environmentIntensity = 1;
      R.shadowMap.enabled = true; R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.02; R.autoClear = true; R.setClearColor(0, 0);
      cam.layers.enable(1); R.render(scene, cam); cam.layers.set(0);
      R.toneMapping = T.NoToneMapping; R.shadowMap.enabled = false; scene.environment = null; scene.remove(decor);
      rang.forEach(([o, s]) => { o.material = s; });
    },
  };
}
