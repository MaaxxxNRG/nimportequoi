import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { dessinateur } from './rendu.js';
import { studio } from './matiere.js';
import * as O from './objets.js';
import { FICHES } from './textes.js';
import { clamp, lerp } from './kit.js';

const $ = i => document.getElementById(i), h = document.documentElement;
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FAB = { serrure: O.serrure, cafetiere: O.moka, 'chasse-eau': O.chasse, 'fermeture-eclair': O.zip };

/* ── État ── */
let F = null, M = null, t = 0, joue = false, eclate = 0, eclateC = 0, coupe = 1, coupeC = 1, noms = true, option = false, choisi = null, reel = false, plateau = null;
let sale = true, vol = null, aller = null, visible = true, tps = 0, W = 0, H = 0, tags = {};
const cache = {};

/* ── Texte ── */
$('onglets').innerHTML = FICHES.map(f => `<a href="#${f.id}" style="--c:${f.couleur}">${esc(f.nom)}</a>`).join('');
const insec = x => typeof x === 'string' ? x.replace(/ ([?!:;»%])/g, '\u00a0$1').replace(/« /g, '«\u00a0') : Array.isArray(x) ? x.map(insec) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, /^(id|couleur)$/.test(k) ? v : insec(v)])) : x;
FICHES.forEach((f, i) => { FICHES[i] = insec(f); });
function ecrire(f) {
  $('titre').textContent = f.nom; $('question').textContent = f.question; $('court').textContent = f.court;
  $('etapes').innerHTML = f.etapes.map((e, i) => `<li><button id="etape-${i}" data-i="${i}"><b>${esc(e.titre)}</b><span>${esc(e.txt)}</span></button></li>`).join('');
  $('texte').innerHTML = f.texte.map(([a, b]) => `<section><h3>${esc(a)}</h3><p>${esc(b)}</p></section>`).join('');
  $('pieces').innerHTML = Object.entries(f.pieces).map(([id, p]) => `<li><button id="piece-${id}" data-p="${id}" aria-pressed="false"><b>${esc(p[0])}</b><span>${esc(p[1])}</span></button></li>`).join('');
  $('sources').innerHTML = f.sources.map(([n, u]) => `<li><a href="${u}">${esc(n)}</a></li>`).join('');
  $('reperes').innerHTML = f.etapes.map(e => `<i style="left:${e.t * 100}%"></i>`).join('');
  const s = FICHES[(FICHES.indexOf(f) + 1) % FICHES.length];
  $('suite').href = '#' + s.id; $('suite').style.setProperty('--c', s.couleur); $('suite').querySelector('b').textContent = s.nom; $('suite').querySelector('span').textContent = s.question;
  $('option').hidden = !f.option; if (f.option) { $('option').textContent = f.option.nom; $('option').title = f.option.aide; }
  document.querySelectorAll('#onglets a').forEach(a => { const on = a.hash === '#' + f.id; on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); if (on) $('onglets').scrollTo({ left: a.offsetLeft - 40 }); });
  h.style.setProperty('--obj', f.couleur); $('planche').textContent = `Planche ${FICHES.indexOf(f) + 1} sur ${FICHES.length}`;
}

/* ── Scène ── */
const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 100), toile = $('toile');
let R, ctl, plume;
try {
  R = new T.WebGLRenderer({ canvas: toile, antialias: true, alpha: true });
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); plume = dessinateur(R);
  ctl = new OrbitControls(cam, toile); ctl.enableDamping = true; ctl.dampingFactor = .09; ctl.enablePan = false; ctl.minPolarAngle = .25; ctl.maxPolarAngle = 1.75;
  toile.style.touchAction = 'pan-y'; // au doigt : à l'horizontale on tourne, à la verticale la page défile
  ctl.addEventListener('change', () => { sale = true; }); ctl.addEventListener('start', () => { vol = null; });
} catch (e) { R = null; $('panne').hidden = false; }
function charger(id) {
  if (cache[id]) return cache[id];
  const m = FAB[id](), capots = [];
  m.pieces.forEach(p => {
    const vus = new Map(); let ouverts = 0; // chaque pièce possède ses matières, pour s'allumer seule
    p.m.traverse(c => {
      if (!c.isMesh) return;
      if (!vus.has(c.material)) vus.set(c.material, c.parent.niveau ? c.material : c.material.clone());
      c.material = vus.get(c.material); if (!c.userData.capot) ouverts++;
    });
    p.mats = [...vus.values()]; p.cache = !ouverts;
    p.m.traverse(c => { if (c.userData.capot) { c.material = c.material.clone(); capots.push(c); p.mats.push(c.material); } });
  });
  m.capots = capots; m.maj(0, 0, 0, false);
  return cache[id] = m;
}

const rayon = () => { // distance qui fait tenir l'objet dans le cadre
  const [w, ht] = eclate ? M.ouvert.t : M.taille, k = Math.tan(cam.fov * Math.PI / 360);
  return Math.max(ht / 2 / k / .69, w / 2 / (k * cam.aspect) / (W > 620 ? .74 : .92));
};
function viser(v, net) {
  const d = new T.Vector3(...(v?.d || M.vue)).normalize(), c = new T.Vector3(...(v?.c || (eclate ? M.ouvert.c : M.centre)));
  const r = rayon(); c.y -= r * (v?.z || 1) * .008; // laisse la place aux commandes, en bas
  const pos = c.clone().addScaledVector(d, r * (v?.z || 1));
  ctl.minDistance = 2.5; ctl.maxDistance = r * 1.7;
  if (net || calme) { cam.position.copy(pos); ctl.target.copy(c); ctl.update(); vol = null; }
  else vol = { k: 0, p0: cam.position.clone(), c0: ctl.target.clone(), p1: pos, c1: c };
  sale = true;
}

// Papier, encre et couleur du sujet suivent le thème de la page.
function teinter() {
  if (!M) return; const st = getComputedStyle(h), v = n => new T.Color(st.getPropertyValue(n).trim()), P = v('--page'), E = v('--encre'), C = new T.Color(F.couleur), N = st.getPropertyValue('--nuit').trim() === '1' ? 1 : 0;
  plume.encre.copy(E);
  M.root.traverse(o => { const u = o.material?.uniforms; if (u?.uPapier) { u.uPapier.value.copy(P); u.uEncre.value.copy(E); u.uObj.value.copy(C); u.uNuit.value = N; } });
  sale = true;
}
new MutationObserver(teinter).observe(h, { attributes: true, attributeFilter: ['data-theme', 'data-mode'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', teinter);

let demande = ''; // chaque nouvel objet a son fichier dans modeles/, chargé seulement quand on l'ouvre
function ouvrir(id, premier) {
  const f = FICHES.find(f => f.id === id) || FICHES[0]; demande = f.id;
  if (!FAB[f.id] && R) { import(`./modeles/${f.id}.js`).then(m => { FAB[f.id] = m.default; if (demande === f.id) ouvrir(id, premier); }, () => { $('panne').hidden = false; }); if (F) return; }
  F = f; ecrire(F); if (!FAB[f.id] && R) return;
  eclate = eclateC = 0; coupe = coupeC = 1; option = false; choisi = null; aller = null;
  document.title = premier && !location.hash ? 'Explained' : F.nom + ' | Explained';
  if (!premier) scrollTo({ top: 0, behavior: 'instant' });
  if (!R) { regler(0); return; }
  if (M) scene.remove(M.root);
  M = charger(F.id); scene.add(M.root); teinter();
  etiquettes(); allumer(null); viser(null, true); regler(0);
  joue = !calme; bouton();
}

/* ── Commandes ── */
function bouton() {
  $('lire').setAttribute('aria-label', joue ? 'Mettre en pause' : 'Lancer le mécanisme'); $('lire').dataset.joue = joue;
  for (const [i, v] of [['coupe', coupe], ['eclate', eclate], ['noms', noms], ['matiere', reel], ['option', option]]) $(i).setAttribute('aria-pressed', !!v);
  sale = true;
}
function regler(v) {
  t = clamp(v); const r = $('temps'); if (Math.abs(r.value - t * 1000) > .5) r.value = t * 1000;
  r.style.setProperty('--v', t * 100 + '%');
  let i = 0; F.etapes.forEach((e, k) => { if (t >= e.t - .06) i = k; });
  if ($('legende').dataset.k !== F.id + i) {
    $('legende').dataset.k = F.id + i; $('legende').textContent = F.etapes[i].titre; r.setAttribute('aria-valuetext', F.etapes[i].titre);
  }
  document.querySelectorAll('#etapes button').forEach((b, k) => { if (k === i) { if (!b.hasAttribute('aria-current')) b.setAttribute('aria-current', 'step'); } else b.removeAttribute('aria-current'); });
  sale = true;
}
if (R) {
  $('lire').onclick = () => { aller = null; if (!joue && t >= .995) regler(0); joue = !joue; if (joue && eclate) { eclate = 0; viser(); } bouton(); };
  $('temps').oninput = e => { joue = false; aller = null; bouton(); regler(e.target.value / 1000); };
  $('coupe').onclick = () => { coupe = coupe ? 0 : 1; bouton(); };
  $('eclate').onclick = () => { eclate = eclate ? 0 : 1; if (eclate) joue = false; if (F.id === 'fermeture-eclair') coupe = eclate ? 0 : 1; bouton(); viser(); };
  $('noms').onclick = () => { noms = !noms; bouton(); };
  $('matiere').onclick = () => { reel = !reel; if (reel) plateau ||= studio(R); bouton(); };
  $('option').onclick = () => { option = !option; if (eclate) { eclate = 0; viser(); } regler(0); joue = !calme; if (calme) regler(F.id === 'serrure' ? .8 : .48); bouton(); };
  $('recentrer').onclick = () => viser();
  $('etapes').onclick = e => { const b = e.target.closest('button'); if (!b) return; const s = F.etapes[b.dataset.i]; eclate = 0; coupe = 1; joue = false; aller = { a: t, b: s.t, k: 0 }; bouton(); viser(s.vue); };
  $('pieces').onclick = e => { const b = e.target.closest('button'); if (b) allumer(choisi === b.dataset.p ? null : b.dataset.p); };
}

/* ── Pièces : allumage et noms ── */
function etiquettes() {
  $('noms-couche').innerHTML = ''; $('fils').innerHTML = ''; tags = {};
  M.pieces.forEach(p => {
    if (!F.pieces[p.id]) return;
    const b = document.createElement('button'); b.textContent = F.pieces[p.id][0]; b.tabIndex = -1; b.onclick = () => allumer(choisi === p.id ? null : p.id);
    const l = document.createElementNS('http://www.w3.org/2000/svg', 'polyline'), c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('r', 2.5);
    $('noms-couche').append(b); $('fils').append(l, c); tags[p.id] = { b, l, c, p };
  });
}
function allumer(id) {
  choisi = id; const f = id && F.pieces[id];
  M?.pieces.forEach(p => p.mats.forEach(m => { if (m.uniforms) m.uniforms.uSel.value = p.id === id || (id === 'ruban' && p.id === 'ruban2') ? 1 : 0; }));
  document.querySelectorAll('#pieces button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === id));
  $('carte').hidden = !f; if (f) { $('carte').querySelector('b').textContent = f[0]; $('carte').querySelector('p').textContent = f[1]; }
  sale = true;
}
$('carte').querySelector('button').onclick = () => allumer(null);
const V = new T.Vector3(); let petit = false;
function placerNoms() {
  const large = W > 620, cotes = { g: [], d: [] };
  if ($('noms-couche').classList.toggle('petit', !large) !== petit) { petit = !large; Object.values(tags).forEach(g => { g.w = 0; }); }
  Object.entries(tags).forEach(([id, g]) => {
    const on = noms && g.p.m.visible && !(g.p.cache && coupeC > .5) && !(coupeC < .5 && eclateC < .3 && M.dedans.includes(id));
    g.b.hidden = !on; g.l.style.display = g.c.style.display = on ? '' : 'none'; if (!on) return;
    g.p.ancre.getWorldPosition(V).project(cam); g.x = (V.x + 1) / 2 * W; g.y = (1 - V.y) / 2 * H; g.b.setAttribute('aria-pressed', id === choisi);
    if (g.x < -20 || g.x > W + 20 || g.y < 20 || g.y > H - 100) { g.b.hidden = true; g.l.style.display = g.c.style.display = 'none'; return; }
    cotes[g.x < W / 2 ? 'g' : 'd'].push(g);
  });
  const carte = $('carte').hidden ? 0 : $('carte').offsetTop + $('carte').offsetHeight + 24;
  for (const k in cotes) {
    const L = cotes[k].sort((a, b) => a.y - b.y), pas = large ? 36 : 27, haut = k === 'd' && carte ? carte : large ? 130 : 96, bas = H - 160; let y = haut;
    L.forEach(g => { g.ty = Math.max(y, clamp(g.y, haut, bas)); y = g.ty + pas; });
    let lim = bas; for (let i = L.length - 1; i >= 0; i--) { L[i].ty = Math.min(L[i].ty, lim); lim = L[i].ty - pas; }
    L.forEach(g => {
      const w = g.w ||= g.b.offsetWidth, m = large ? 16 : 6, bx = k === 'g' ? m : W - m - w, fx = k === 'g' ? bx + w : bx, s = k === 'g' ? 14 : -14;
      g.b.style.transform = `translate(${bx}px,${g.ty - 24}px)`; g.l.setAttribute('points', `${k === 'g' ? bx : bx + w},${g.ty} ${fx + s},${g.ty} ${g.x},${g.y}`); g.c.setAttribute('cx', g.x); g.c.setAttribute('cy', g.y);
    });
  }
}
document.fonts?.ready.then(() => { Object.values(tags).forEach(g => { g.w = 0; }); sale = true; });

/* Toucher une pièce directement sur l'objet */
let appui = null; const ray = new T.Raycaster();
const pieceDe = o => { for (; o; o = o.parent) { const p = M.pieces.find(p => p.m === o); if (p) return p.id; } };
const vu = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
toile.addEventListener('pointerdown', e => { appui = [e.clientX, e.clientY]; });
toile.addEventListener('pointerup', e => {
  if (!appui || Math.hypot(e.clientX - appui[0], e.clientY - appui[1]) > 6 || !M) return;
  const r = toile.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam);
  let id = null; for (const x of ray.intersectObjects(M.root.children, true)) { const p = vu(x.object) && pieceDe(x.object); if (!p) continue; id = p === 'ruban2' ? 'ruban' : p; if (id !== 'eau') break; }
  allumer(id === choisi ? null : id);
});
toile.addEventListener('keydown', e => { const k = { ArrowLeft: -.12, ArrowRight: .12 }[e.key]; if (!k || !ctl) return; e.preventDefault(); const o = cam.position.clone().sub(ctl.target).applyAxisAngle(new T.Vector3(0, 1, 0), k); cam.position.copy(ctl.target).add(o); vol = null; sale = true; });

/* ── Boucle : on ne dessine que si quelque chose change ── */
const taille = new ResizeObserver(() => {
  const r = $('scene').getBoundingClientRect(); if (!R || !r.width || (r.width === W && r.height === H)) return;
  W = r.width; H = r.height; finesse(); cam.aspect = W / H; cam.updateProjectionMatrix(); if (M) viser(null, true);
}); taille.observe($('scene'));
const guet = new IntersectionObserver(e => { visible = e.at(-1).isIntersecting; sale = true; }); guet.observe($('scene'));
let avant = 0;
// Si l'animation saccade (moins de 40 images par seconde), on dessine un peu moins fin. Si ça n'y change rien, on revient en arrière.
let q = 1, qAvant = 1, essai = 0, stable = false, nb = 0, somme = 0, dessine = false;
function finesse() { R.setPixelRatio(Math.max(1, Math.min(devicePixelRatio, 2) * q)); R.setSize(W, H, false); plume.taille(W, H, q); sale = true; }
function mesurer(ms) {
  if (stable) return; if (ms > 1000 || !dessine) { nb = somme = 0; return; }
  somme += ms; if (++nb < 40) return; const m = somme / nb; nb = somme = 0;
  if (essai && m > essai * .9) { q = qAvant; stable = true; finesse(); return; }
  essai = 0; if (m > 25 && q > .5) { essai = m; qAvant = q; q *= .75; finesse(); }
}
function image(n) { requestAnimationFrame(image); const dt = Math.min(.05, (n - avant) / 1000); if (visible) { mesurer(n - avant); dessine = false; } avant = n; if (visible) pas(dt); }
function pas(dt) {
  if (!M || !W) return;
  tps += dt;
  if (joue) { regler(t + dt / F.duree); if (t >= 1) { joue = false; bouton(); } }
  if (aller) { aller.k = calme ? 1 : Math.min(1, aller.k + dt / .9); regler(lerp(aller.a, aller.b, 1 - Math.pow(1 - aller.k, 3))); if (aller.k >= 1) aller = null; }
  if (vol) { vol.k = Math.min(1, vol.k + dt / .9); const k = 1 - Math.pow(1 - vol.k, 4); cam.position.lerpVectors(vol.p0, vol.p1, k); ctl.target.lerpVectors(vol.c0, vol.c1, k); if (vol.k >= 1) vol = null; sale = true; }
  if (eclate !== eclateC || coupe !== coupeC) sale = true;
  const v = calme ? 1 : 1 - Math.exp(-dt * 7);
  eclateC = Math.abs(eclate - eclateC) < .002 ? eclate : lerp(eclateC, eclate, v); coupeC = Math.abs(coupe - coupeC) < .004 ? coupe : lerp(coupeC, coupe, v);
  ctl.update();
  const coule = !calme && t > .1 && t < .999 && (F.id === 'cafetiere' || F.id === 'chasse-eau' || F.coule);
  if (sale || coule) { sale = false; dessine = true; rendre(); }
}
function rendre() {
  M.maj(t, tps, eclateC, option);
  M.pieces.forEach(p => p.g.position.copy(p.ex).multiplyScalar(eclateC));
  const o = 1 - coupeC; M.capots.forEach(c => { c.visible = o > .02; c.material.transparent = o < .99; c.material.uniforms.uOp.value = o; });
  if (reel) plateau.rendre(scene, cam, M, F && getComputedStyle($('ex') || h).getPropertyValue('--nuit').trim() === '1'); else { R.setRenderTarget(null); plume.rendre(scene, cam); }
  placerNoms();
  $('vue').textContent = eclate ? 'Vue éclatée' : coupe ? 'Vue en coupe' : 'Vue extérieure';
}

/* ── Thème : jour, nuit, système ── */
const mode = m => { if (m) h.dataset.mode = m; else delete h.dataset.mode; document.querySelectorAll('#theme button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === (m || ''))); };
let garde = ''; try { garde = localStorage.getItem('explained-theme') || ''; } catch (e) {} mode(garde);
$('theme').onclick = e => { const b = e.target.closest('button'); if (!b) return; mode(b.dataset.m); try { localStorage.setItem('explained-theme', b.dataset.m); } catch (e) {} };

addEventListener('hashchange', () => { const id = location.hash.slice(1); if (FICHES.some(f => f.id === id)) ouvrir(id); });
$('attente').hidden = true; ouvrir(location.hash.slice(1), true); requestAnimationFrame(image);

// Accès pour les vérifications
window.__ex = { ouvrir, pas, regler: v => { joue = false; aller = null; bouton(); regler(v); }, etat: (c, e, o) => { coupe = coupeC = c; eclate = eclateC = e; option = !!o; bouton(); viser(null, true); }, viser: i => viser(F.etapes[i].vue, true), fige: b => { visible = !b; }, allumer };
