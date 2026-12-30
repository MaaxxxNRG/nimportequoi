// Fabrique le site : une vraie page par article, par format et par thème.
// Usage : python3 couvertures.py && node construire.mjs [AAAA-MM-JJ]   (sortie dans ./site)
// Pour essayer une autre adresse publique : NQ_SITE=https://mon-domaine.fr node construire.mjs (adresses canoniques, plans du site, flux RSS)
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createContext, runInContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { FICHES } from './textes.js';
import { petit } from './mini.mjs';
const fr = s => String(s ?? '').replace(/ ([?!:;»%€])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
const esc = s => fr(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tit = s => esc(s).replace(/[^\s<>&;]+-[^\s<>&;]+/g, '<span class="ns">$&</span>');
const sur = u => /^https?:\/\//.test(u || '') ? esc(u) : '#';
const BASE = (process.env.NQ_SITE ?? 'https://nimporte-quoi.fr').replace(/\/+$/, '');
const LIENS = { chiffre: 'https://nimporte-quoi.fr', savoir: 'https://claude.ai/artifact/68zmJc2KGDLtVLxSXrTJQm', objet: 'https://claude.ai/artifact/AEpAqvSq4U3djWyxMR1g8n' };

/* ── Dates, à l'heure de Paris ── */
const iso = t => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(t);
const AUJ = process.argv[2] || iso(Date.now());
const jour = (d, o = { day: 'numeric', month: 'long' }) => { const [a, m, j] = d.split('-').map(Number); return new Date(a, m - 1, j).toLocaleDateString('fr-FR', o).replace(/^1 /, '1er '); };
const quand = d => `<time datetime="${d}" data-d>${jour(d)}</time>`;

/* ── Les rubriques : un thème de lecteur, quel que soit le format ── */
const THEMES = [
  ['economie', 'Économie', 'Économie'], ['logement', 'Logement', 'Logement Immobilier Habitat'], ['emploi', 'Emploi', 'Emploi Travail'], ['politique', 'Politique', 'Politique Monde'], ['societe', 'Société', 'Société Éducation Sociologie Transports'],
  ['sante', 'Santé', 'Santé Médecine Corps_humain Psychologie'], ['sciences', 'Sciences', 'Mathématiques Physique Chimie Astronomie Informatique Technologie Biologie Objet'],
  ['nature', 'Nature', 'Zoologie Botanique Géologie Écologie Environnement Géographie'], ['histoire', 'Histoire', 'Histoire Archéologie'], ['culture', 'Culture', 'Culture Cinéma Musique Art Architecture Langue_française Linguistique Gastronomie Sport'],
].map(([id, nom, l]) => ({ id, nom, sujets: l.split(' ').map(x => x.replace('_', ' ')) }));
const ICONE = { actu: '<path d="M13.8 1.5 4.2 13.6h6.2L8.900 22.500 19.800 9.400h-6.700z"/>', episode: '<path d="M6 3.5v17L20 12z"/>', chiffre: '<path d="M3 21V11h4.6v10zM9.7 21V3h4.6v18zM16.4 21v-7H21v7z"/>', savoir: '<path d="M12 2a7.2 7.2 0 0 0-4 13.2V18h8v-2.8A7.2 7.2 0 0 0 12 2zM8.4 19.6h7.2V22H8.4z"/>', objet: '<path fill-rule="evenodd" d="M10 1.8h4l.6 3 2.3 1.3 2.9-1 2 3.5-2.3 2v2.700l2.3 2-2 3.500-2.900-1-2.3 1.3-.6 3h-4l-.6-3-2.3-1.3-2.900 1-2-3.500 2.3-2v-2.700l-2.3-2 2-3.500 2.900 1 2.3-1.3zM12 8.3a3.700 3.700 0 1 0 0 7.400 3.700 3.700 0 0 0 0-7.400z"/>', guide: '<path d="M21.6 6.500a6 6 0 0 1-8.200 6.900L6.200 20.600a2.300 2.300 0 0 1-3.300-3.300l7.200-7.200a6 6 0 0 1 6.900-8.200l-3.500 3.500.6 3.500 3.500.6z"/>' };
// dossier, nom, nom court (menu du téléphone), ce que c'est
const FORMATS = { actu: ['actus', 'Actualité', 'Actu', "Ce que la France cherche aujourd'hui"], episode: ['podcast', 'Le podcast', 'Podcast', "Une question, une enquête"], chiffre: ['chiffres', 'Datactu', 'Datactu', 'Le chiffre du jour'], savoir: ['savoirs', 'Un savoir par jour', 'Savoir', 'Le savoir du jour'], objet: ['objets', 'Explained', 'Explained', "L'objet du jour"], guide: ['guides', 'Toolbox', 'Toolbox', 'Le guide pratique'] };
/* La Toolbox : des guides pratiques longs, rangés par dossier (champ `dossier` de guides.json) */
const DOSSIERS = [['louer', 'Louer un logement'], ['maison', 'Entretenir et réparer la maison'], ['travail', 'Travailler et chercher un emploi'], ['argent', 'Argent, contrats et achats'], ['papiers', 'Papiers et démarches'], ['cuisine', 'Cuisine et conservation'], ['numerique', 'Téléphone et ordinateur'], ['jardin', 'Jardin et balcon']];
const ico = t => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONE[t]}</svg>`;
const themeDe = s => THEMES.find(t => t.sujets.includes(s)) || THEMES.find(t => t.id === 'societe');

/* ── Tous les contenus ── */
/* Le style et le script portent un nom lié à leur contenu : un navigateur ne peut plus mélanger une page neuve et un vieux style */
const NOMME = f => f.replace('.', '-' + createHash('sha256').update(readFileSync(new URL('./' + f, import.meta.url))).digest('hex').slice(0, 8) + '.'), CSS = NOMME('style.css'), JS = NOMME('site.js');
const lire = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');
const F = { window: {}, console: { warn() {} } }; createContext(F); for (const f of ['data.js', 'podcast.js', 'podcast-infos.js']) runInContext(lire(f), F);
const window = F.window, info = n => (window.EP_INFO || {})[n] || {};
const VIDES = new Set('a au aux ce ces d de des du en et l la le les leur ne on ou par pas pour qu que qui s sans se son sa ses sur un une plus chaque dans presque tout c est meme quand mais il y'.split(' '));
const slug = t => { const c = t.split(/ : | ?\? |, | sans /)[0]; if (c.split(' ').length > 4) t = c; const m = t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').split('-'), o = []; for (const w of m) { if ([...o, w].join('-').length > 62) break; o.push(w); } while (o.length > 3 && VIDES.has(o.at(-1))) o.pop(); return o.join('-'); };
const f = (type, id, date, sujet, titre, chapo, d) => ({ type, id, date, sujet, titre, chapo, d, theme: themeDe(sujet), page: `${FORMATS[type][0]}/${d.slug || slug(type === 'objet' ? d.nom : titre)}.html` });
/* titres.json : un titre en phrase complète (et une description) pour les chiffres et les épisodes, dont les textes viennent d'ailleurs. L'adresse de la page, elle, ne bouge pas */
const TITRES = existsSync(new URL('./titres.json', import.meta.url)) ? JSON.parse(lire('titres.json')) : {};
const complet = (d, t, k, titre) => { const o = TITRES[k]?.[t]; return { ...d, slug: d.slug || o?.slug || slug(titre), ...(o?.seo && !d.seo ? { seo: o.seo } : {}), ...(o?.desc ? { desc: o.desc } : {}), ...(o?.inter && d.prose ? { prose: d.prose.map(p => p?.h && o.inter[p.h] ? { ...p, h: o.inter[p.h] } : p) } : {}) }; };
const TOUT = [
  ...JSON.parse(lire('actus.json')).actus.filter(a => a.date <= AUJ).map(a => f('actu', 'actu-' + a.slug, a.date, a.sujet, a.titre, a.chapo, a)),
  ...window.EPISODES.filter(e => e.status === 'en ligne' && e.date <= AUJ).map(e => f('episode', 'episode-' + e.n, e.date, e.theme, TITRES.podcast?.[e.n]?.titre || e.title, e.hook, complet(e, e.n, 'podcast', e.title))),
  ...window.DAYS.filter(d => d.date <= AUJ).map(d => f('chiffre', 'chiffre-' + d.date, d.date, d.theme, TITRES.chiffres?.[d.date]?.titre || d.title, d.lede, complet(d, d.date, 'chiffres', d.title))),
  ...JSON.parse(lire('savoirs.json')).savoirs.filter(s => s.date <= AUJ).map(s => f('savoir', 'savoir-' + s.n, s.date, s.domaine, s.titre, s.chapo, s)),
  ...(existsSync(new URL('./guides.json', import.meta.url)) ? JSON.parse(lire('guides.json')).guides : []).filter(g => g.date <= AUJ).map(g => f('guide', 'guide-' + g.slug, g.date, g.sujet, g.titre, g.chapo, g)),
  ...FICHES.filter(o => !(o.date > AUJ)).map(o => f('objet', 'objet-' + o.id, o.date || '', 'Objet', o.question, o.court, o)),
].sort((a, b) => b.date.localeCompare(a.date));
for (const x of TOUT) if (TOUT.some(y => y !== x && y.page === x.page)) x.page = x.page.replace('.html', '-' + (x.date || x.id) + '.html');
/* themes.json : {"chiffres/xxx.html": "logement"} range une page ailleurs que dans la rubrique de son sujet (un objet, un chiffre ou un épisode sur le logement ou l'emploi) */
const RANGE = existsSync(new URL('./themes.json', import.meta.url)) ? JSON.parse(lire('themes.json')) : {};
for (const x of TOUT) x.theme = THEMES.find(t => t.id === RANGE[x.page]) || x.theme;
let P = ''; // chemin vers la racine depuis la page en cours
const url = x => P + x.page, uFormat = t => P + FORMATS[t][0] + '.html', uTheme = t => `${P}themes/${t.id}.html`;
const de = (t, n = 99, sauf = []) => TOUT.filter(x => x.type === t && !sauf.includes(x)).slice(0, n);

/* ── Les illustrations, tirées du contenu lui-même ── */
/* Les douze couleurs d'« Un savoir par jour » : une par sujet, mêmes règles que la page d'origine */
const TOILES = [['gastronom cuisine aliment', 11], ['zoolog animal biolog botani ecolog nature', 1], ['geograph ocean climat geolog', 2], ['informat technolog numerique internet invention', 3], ['langue francais litterat etymolog linguist', 4], ['mathemat physique logique', 5], ['histoire archeolog', 6], ['psycholog philosoph neuro', 7], ['astronom espace chimie science medecin corps sante', 8], ['art musique cinema peinture architect design mytholog', 9], ['econom politique droit sociolog institution religion', 10], ['sport jeu', 12]];
const sv = d => { const n = plat(d.domaine), t = TOILES.find(t => t[0].split(' ').some(k => n.includes(k))); let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `--cloth:var(--c${(t || TOILES[h % TOILES.length])[1]})`; };
const long = v => v.length > 14 ? 3 : v.length > 8 ? 2 : v.length > 5 ? 1 : 0;
const dx = d => `--fl:${/^#[0-9a-f]{3,8}$/i.test(d.field[0]) ? d.field[0] : '#ffd23f'}`;
const onde = n => Array.from({ length: 46 }, (_, i) => `<i style="height:${Math.round(12 + 88 * Math.abs(Math.sin(i * .9 + n * 2.1) * Math.sin(i * .23 + n)) * Math.sin((i + 1) / 47 * Math.PI))}%"></i>`).join('');
function image(x) {
  const d = x.d;
  if (x.type === 'actu') return `<span class="img ac"><img src="${P}img/actu/${d.slug}.webp" srcset="${P}img/actu/${d.slug}-p.webp 480w, ${P}img/actu/${d.slug}.webp 1280w" sizes="(max-width:760px) 92vw, 420px" alt="" width="1280" height="720" loading="lazy"></span>`;
  if (x.type === 'episode') return `<span class="img ep" style="--x:${[58, 44, 50, 52][d.n % 4]}%;--y:${[-22, -8, -30, 6][d.n % 4]}%"><span class="disque"></span><span class="num">${d.n}</span><span class="onde">${onde(d.n)}</span><svg class="play" viewBox="0 0 10 10" aria-hidden="true"><path d="M1.6.6v8.8L9.2 5z"/></svg></span>`;
  if (x.type === 'chiffre') return `<span class="img ch dx" style="${dx(d)}"><span class="n" data-l="${Math.min(3, Math.floor(d.ig.big.length / 5))}">${esc(d.ig.big)}</span><span class="fiche">${petit(d)}</span></span>`;
  if (x.type === 'savoir') { const v = d.chiffre.valeur; return `<span class="img sa sv" style="${sv(d)}"><span class="n" data-l="${long(v)}">${esc(v)}</span><span class="leg">${esc(d.chiffre.legende)}</span></span>`; }
  if (x.type === 'guide') return `<span class="img gu"><span class="n" data-l="${long(d.visuel.gros)}">${esc(d.visuel.gros)}</span><span class="leg">${esc(d.visuel.legende)}</span></span>`;
  return `<span class="img ob"><img src="${P}img/${esc(d.id)}.webp" alt="" width="1800" height="1200" loading="lazy"></span>`;
}
const meta = x => x.type === 'episode' ? `${x.d.dur}, ${(info(x.d.n).sources || []).length} sources` : x.type === 'objet' ? 'À manipuler en 3D' : x.type === 'guide' ? minutes(x.d) + ' min de lecture' : quand(x.date);
const rub = x => `<span class="rub"><span class="puce f-${x.type}">${ico(x.type)}</span>${x.type === 'savoir' ? `<span class="l">${FORMATS.savoir[1]}</span><span class="c" aria-hidden="true">Savoir</span>` : x.type === 'episode' ? 'Podcast' : FORMATS[x.type][1]}${x.type === 'objet' ? '' : `<i>${x.theme.nom}</i>`}</span>`;
const PAR = () => `Par <a rel="author" href="${P}a-propos.html">Max</a>`;
/* Une seule forme d'article, quatre tailles */
const art = (x, t = 'm', o = {}) => `<article class="a ${t}"><a href="${url(x)}">${o.sans ? '' : image(x)}<span class="txt">${rub(x)}<h3>${tit(x.titre)}</h3>${o.chapo ? `<p>${esc(x.chapo)}</p>` : ''}<small>${meta(x)}</small></span></a></article>`;
const sect = (id, nom, sous, corps, lien, txt) => `<section class="sec" aria-labelledby="s-${id}"><header><h2 id="s-${id}">${id === 'suite' ? nom : `<a href="${lien}">${nom}</a>`}</h2>${sous === null ? '' : `<p>${esc(sous)}</p>`}<a href="${lien}">${txt}</a></header>${corps}</section>`;
const plats = () => (window.SHOW?.links || []).slice(0, -1).map(l => `<a href="${sur(l[1])}">${esc(l[0])}</a>`).join('');

const auHasard = (t = 'Au hasard') => `<button class="hasard"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M3 3h18v18H3zM7.800 6a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600zM16.200 14.400a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600zM12 10.200a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600z"/></svg>${t}</button>`;

/* ── La une : le podcast, l'actu du jour, les trois formats du jour, puis ce qu'on a pu rater ── */
const minutes = d => Math.max(1, Math.round(JSON.stringify([d.chapo, d.essentiel, d.reponse || '', d.corps, d.faq || '']).split(/\s+/).length / 220));
const DISQUE = '<span class="vinyle" aria-hidden="true"><svg viewBox="0 0 10 10"><path d="M1.6.6v8.8L9.2 5z"/></svg></span>';
function vedette(x) {
  const d = x.d;
  return `<section class="une-pod" aria-labelledby="s-une"><a class="tout" href="${url(x)}" tabindex="-1" aria-hidden="true"></a>${DISQUE}<div><p class="k"><a href="${uFormat('episode')}">Le podcast</a>, épisode ${d.n}</p><h2 id="s-une"><a href="${url(x)}">${tit(x.titre)}</a></h2><p class="chap-une">${esc(x.chapo.replace(/\.$/, ''))}</p><p class="act"><a class="b noir" href="${sur(d.url)}">Écouter l'épisode</a><span>${esc(d.dur)}, ${(info(d.n).sources || []).length} sources</span></p></div></section>`;
}
/* Le graphique du chiffre du jour : des barres avec leurs valeurs quand la donnée s'y prête, sinon le nombre et le petit graphique */
function graphe(d) {
  const D = d.data, R = (d.kind === 'bars' ? D.rows.map(r => [r[0], r[2]]) : d.kind === 'parts' ? D.parts : []).filter(r => typeof r[1] === 'number').sort((a, b) => b[1] - a[1]);
  if (R.length < 3 || R.some(r => r[1] < 0)) return `<div class="fiche-j seule"><b>${esc(d.ig.big)}</b><span class="mini">${petit(d)}</span></div>`;
  const g = parseFloat(d.ig.big.replace(/[^\d,]/g, '').replace(',', '.')), k = Math.max(0, R.findIndex(r => r[1] === g)), L = R.slice(0, 7); if (k > 6) L[6] = R[k];
  const u = D.unitShort || '', dec = L.some(r => r[1] % 1) ? (u === '€' ? 2 : 1) : 0, nb = v => v.toLocaleString('fr-FR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  return `<ul class="fiche-j">${L.map(r => `<li${r === R[k] ? ' class="ici"' : ''}><span>${esc(r[0])}</span><i style="width:${Math.max(1, Math.round(r[1] / R[0][1] * 100))}%"></i><b>${nb(r[1])}${u ? '\u00a0' + esc(u) : ''}</b></li>`).join('')}</ul>`;
}
function carteJour(x) {
  const d = x.d, t = x.type, v = t === 'savoir' ? d.chiffre.valeur : '', vieux = x.date && x.date !== AUJ ? `, <span>${quand(x.date)}</span>` : '';
  return `<article class="jour-${t}${t === 'chiffre' ? ' dx clair" style="' + dx(d) : t === 'savoir' ? ' sv" style="' + sv(d) : ''}"><a class="tout" href="${url(x)}" tabindex="-1" aria-hidden="true"></a>${v ? `<b class="n" data-l="${long(v)}">${esc(v)}</b>` : ''}<div><p class="k"><a href="${uFormat(t)}">${FORMATS[t][1]}</a>${t === 'savoir' ? '' : ', ' + bas(FORMATS[t][3])}${vieux}</p><h2><a href="${url(x)}">${tit(x.titre)}</a></h2>${t === 'chiffre' ? graphe(d) : ''}</div>${t === 'objet' ? `<img src="${P}img/${esc(d.id)}.webp" alt="${esc(d.nom)}, vue en coupe" width="1800" height="1200"><span class="go" aria-hidden="true">Manipuler en 3D</span>` : ''}</article>`;
}
const vignette = x => `${P}img/actu/${x.d.slug}-p.webp`;
const actuDuJour = J => `<section class="actu-jour" aria-labelledby="s-actu"><h2 id="s-actu"><a href="${uFormat('actu')}">L'actu du ${jour(J[0].date)}</a></h2><ul>${J.map(x => `<li><a href="${url(x)}"><span><b>${tit(x.titre)}</b><small><i>${x.theme.nom}</i>, ${minutes(x.d)} min</small></span><img src="${vignette(x)}" alt="" width="480" height="270"></a></li>`).join('')}</ul></section>`;
const actusRecentes = L => sect('derniers', "L'actu des derniers jours", null, `<ul class="recentes">${L.map(x => `<li><a href="${url(x)}"><img src="${vignette(x)}" alt="" width="480" height="270" loading="lazy"><span><i>${x.theme.nom}</i><b>${tit(x.titre)}</b><small>${quand(x.date)}</small></span></a></li>`).join('')}</ul>`, uFormat('actu'), 'Toutes les actus');
function accueil() {
  const [ep, ...eps] = de('episode'), O = de('objet'), o = O[0], une = [ep, de('chiffre')[0], de('savoir')[0], o].filter(Boolean), A = de('actu'), J = A.filter(x => x.date === A[0].date).slice(0, 3), duJour = A.filter(x => x.date === A[0].date).length, avant = A.filter(x => !J.includes(x)).slice(0, duJour > 3 ? 9 : 6);
  const jours = [...new Set(TOUT.filter(x => x.type !== 'actu' && x.type !== 'guide' && x.date && x.date < AUJ && !une.includes(x)).map(x => x.date))].slice(0, 3), vus = TOUT.filter(x => x.type === 'objet' && (x === o || jours.includes(x.date))), autres = O.filter(x => !vus.includes(x));
  return `<h1 class="cache">N'importe quoi : l'actu, le podcast et la culture générale du jour</h1>${ep ? vedette(ep) : ''}${J.length ? actuDuJour(J) : ''}<div class="du-jour">${[de('chiffre')[0], o, de('savoir')[0]].filter(Boolean).map(carteJour).join('')}</div>
  ${avant.length ? actusRecentes(avant) : ''}
  ${sect('avant', 'À rattraper', null, `<div class="jours">${jours.map(j => `<div class="j"><h3><span data-h="${j}">${jour(j, { weekday: 'long' }).replace(/^./, c => c.toUpperCase())}</span><small>${jour(j)}</small></h3>${['chiffre', 'savoir', 'objet', 'episode'].flatMap(t => TOUT.filter(x => x.date === j && x.type === t && !une.includes(x))).map(x => art(x, 's')).join('')}</div>`).join('')}</div>`, P + 'recherche.html', 'Tout voir')}
  <section class="pod" aria-labelledby="s-pod"><header><h2 id="s-pod"><a href="${uFormat('episode')}">${ico('episode')}Le podcast</a></h2><p>${esc(window.SHOW?.pitch)}</p></header><div class="grille q3">${eps.slice(0, 3).map(x => art(x, 'm')).join('')}</div><p class="plats"><span>S'abonner</span>${plats()}</p></section>
  ${sect('objets', 'Explained', "Les objets du quotidien, décortiqués pour comprendre ce qu'ils ont dans le ventre.", `<div class="grille q4">${[...autres, ...vus.filter(x => x !== o)].slice(0, 4).map(x => art(x)).join('')}</div>`, uFormat('objet'), 'Tous les objets')}
  ${de('guide').length ? sect('toolbox', 'Toolbox', 'Des guides pratiques pour se dépanner, faire valoir ses droits et payer le juste prix.', rangee(de('guide', 4)), uFormat('guide'), 'Tous les guides') : ''}
  ${sect('themes', 'Choisir un sujet', null, `<ul class="themes">${THEMES.map(t => `<li><a href="${uTheme(t)}">${t.nom}<small>${TOUT.filter(x => x.theme === t).length}</small></a></li>`).join('')}</ul>`, P + 'recherche.html', 'Rechercher')}`;
}

/* ── Une rubrique, ou une recherche ── */
const plat = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function rubrique(nom, sous, L) {
  const [a, ...R] = L; if (!a) return `<header class="titre"><h1>${esc(nom)}</h1><p>Rien pour l'instant.</p></header>`;
  return `<header class="titre"><h1>${esc(nom)}</h1><p>${esc(sous)}</p></header><h2 class="cache">Les derniers articles</h2><div class="duo prem">${art(a, 'l', { chapo: 1 }).replace('loading="lazy"', 'fetchpriority="high"')}<div class="cote">${R.slice(0, 3).map(x => art(x, 's', { chapo: 1 })).join('')}</div></div>${R.length > 3 ? `<div class="grille q4 suite">${R.slice(3).map(x => art(x)).join('')}</div>` : ''}`;
}
/* La Toolbox : le dernier guide en tête, puis tous les guides par dossier */
const rangee = L => `<div class="grille ${L.length < 3 ? 'paire' : 'q4'}">${L.map(x => art(x, 'm', { chapo: 1 })).join('')}</div>`;
const filGuides = L => L.length < 9 ? `<header class="titre"><h1>Toolbox</h1><p>La boîte à outils du quotidien : des guides pratiques, longs et sourcés, avec des modèles et des calculateurs.</p></header><h2 class="cache">Tous les guides</h2>${DOSSIERS.map(d => `<i id="${d[0]}"></i>`).join('')}${rangee(L)}` : `<header class="titre"><h1>Toolbox</h1><p>La boîte à outils du quotidien : des guides pratiques, longs et sourcés, avec des modèles et des calculateurs.</p></header>${L.length > 1 ? `<nav class="saut" aria-label="Dossiers">${DOSSIERS.filter(([k]) => L.some(x => x.d.dossier === k)).map(([k, n]) => `<a href="#${k}" data-va="${k}">${n}</a>`).join('')}</nav>` : ''}${DOSSIERS.map(([k, n]) => [k, n, L.filter(x => x.d.dossier === k)]).filter(d => d[2].length).map(([k, n, G]) => `<section class="sec dossier" aria-labelledby="${k}"><header><h2 id="${k}">${n}</h2></header>${rangee(G.slice(0, 4))}${G.length > 4 ? `<ul class="autres">${G.slice(4).map(x => `<li><a href="${url(x)}">${tit(x.titre)}</a></li>`).join('')}</ul>` : ''}</section>`).join('')}`;
const compte = n => n + (n > 1 ? ' articles' : ' article');
function recherche() {
  return `<header class="titre"><h1>Rechercher</h1><label class="champ" for="q"><span>Un mot, un sujet, un pays</span><input id="q" type="search" placeholder="Netflix, cerveau, logement…"></label></header><p id="q-n" class="nq" aria-live="polite">${compte(TOUT.length)}, du plus récent au plus ancien</p><h2 class="cache">Tous les articles</h2><div class="grille q4" id="q-r">${TOUT.map(x => art(x).replace('<article ', `<article data-q="${esc(plat([x.titre, x.chapo, x.sujet, x.theme.nom, FORMATS[x.type][1], FORMATS[x.type][3], x.d.nom, x.d.court, x.d.summary].filter(Boolean).join(' ')))}" `)).join('')}</div>`;
}

/* ── Un article ── */
const heure = s => [s / 3600, s / 60 % 60, s % 60].map(v => String(Math.floor(v)).padStart(2, '0')).filter((v, i) => i || v !== '00').join(':');
const paras = (L, E = []) => poser(L.map(p => typeof p === 'object' ? `<h2>${tit(p.h)}</h2>` : p.startsWith('## ') ? `<h2>${esc(p.slice(3))}</h2>` : `<p>${riche(p)}</p>`), E);
const srcs = L => L.length ? `<section class="src"><h2>${L.length} source${L.length > 1 ? 's' : ''}</h2><ul>${L.map(([t, u, d]) => `<li>${u ? `<a href="${sur(u)}">${esc(t)}</a>` : esc(t)}${d ? `<span>${esc(d)}</span>` : ''}</li>`).join('')}</ul></section>` : '';
/* encarts.json : au milieu d'une page, un renvoi vers une autre page du site. {"page": [["page visée", "accroche", "début du paragraphe après lequel le poser (facultatif)"]]}.
   Sans troisième valeur, les encarts se répartissent seuls dans le texte. Une liste vide veut dire : rien de pertinent, c'est voulu */
const ENCARTS = existsSync(new URL('./encarts.json', import.meta.url)) ? JSON.parse(lire('encarts.json')) : {}, PAGE = new Map(TOUT.map(x => [x.page, x]));
const encartsDe = x => (ENCARTS[x.page] || []).filter(([v]) => PAGE.has(v) && v !== x.page);
const encart = ([v, a]) => { const y = PAGE.get(v); return `<aside class="enc f-${y.type}" aria-label="Sur le même sujet"><a href="${url(y)}">${image(y)}<span class="te"><small>${ico(y.type)}${FORMATS[y.type][1]}</small><b>${tit(y.type === 'objet' ? y.d.seo?.split(' ? ')[0].concat(' ?') || y.d.nom : y.titre)}</b><span>${esc(a)}</span></span></a></aside>`; };
function poser(B, E) {
  const nu = b => b.replace(/<[^>]+>/g, ''), L = B.map(b => nu(b).length), T = L.reduce((a, b) => a + b, 0) || 1, pris = new Map();
  E.forEach((e, k) => {
    let m = e[2] ? B.findIndex(b => nu(b).startsWith(esc(e[2]))) + 1 : 0, mieux = 9;
    if (!m) for (let i = 1, l = 0; i <= B.length; i++) { l += L[i - 1]; const c = Math.abs(l / T - (k + 1) / (E.length + 1)) + (/^<(h2|h3|figure)/.test(B[i] || '') ? 0 : .06); if (c < mieux && !pris.has(i) && !/^<h[23]/.test(B[i - 1]) && (i < B.length || B.length === 1)) { mieux = c; m = i; } }
    pris.set(m || B.length, (pris.get(m || B.length) || '') + encart(e));
  });
  return B.map((b, i) => b + (pris.get(i + 1) || '')).join('');
}
/* Un article d'actualité : liens dans le texte, tableaux, listes */
/* [texte](https://…) vers l'extérieur, [texte](nq:savoirs/xxx.html) vers une page du site */
const riche = s => esc(s).replace(/\[([^\]]+)\]\(nq:([a-z0-9\/.-]+)\)/g, (_, t, u) => `<a href="${P}${u}">${t}</a>`).replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, (_, t, u) => `<a href="${u}">${t}</a>`).replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0');
const ancre = s => 'p-' + plat(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
const bloc = b => typeof b === 'string' ? (b.startsWith('## ') ? `<h2 id="${ancre(b.slice(3))}">${esc(b.slice(3))}</h2>` : b.startsWith('### ') ? `<h3>${esc(b.slice(4))}</h3>` : `<p>${riche(b)}</p>`)
  : b.table ? `<figure class="tab"><table>${b.legende ? `<caption>${esc(b.legende)}</caption>` : ''}<thead><tr>${b.table[0].map(c => `<th scope="col">${riche(c)}</th>`).join('')}</tr></thead><tbody>${b.table.slice(1).map(l => `<tr>${l.map((c, i) => i ? `<td>${riche(c)}</td>` : `<th scope="row">${riche(c)}</th>`).join('')}</tr>`).join('')}</tbody></table></figure>`
  : b.liste ? `<${b.ordre ? 'ol' : 'ul'} class="pts">${b.liste.map(l => `<li>${riche(l)}</li>`).join('')}</${b.ordre ? 'ol' : 'ul'}>`
  : b.etapes ? `<ol class="pts etapes">${b.etapes.map(([t, p]) => `<li><b>${esc(t)}</b><span>${riche(p)}</span></li>`).join('')}</ol>`
  : b.alerte ? `<aside class="alerte"><b>${esc(b.alerte)}</b><p>${riche(b.texte)}</p></aside>`
  : b.lettre ? `<figure class="lettre"><figcaption>${esc(b.lettre)}</figcaption><div>${b.lignes.map(l => `<p>${esc(l)}</p>`).join('')}</div><button class="b" data-copie hidden>Copier la lettre</button></figure>`
  : b.outil ? OUTILS[b.outil]() : '';
/* Les petits calculateurs de la Toolbox : le formulaire est ici, le calcul dans outils.js. Sans JavaScript, le texte autour suffit */
const menu = (id, nom, L) => `<label for="${id}"><span>${nom}</span><select id="${id}">${L.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('')}</select></label>`, saisie = (id, nom, t, v, plus = '') => `<label for="${id}"><span>${nom}</span><input id="${id}" type="${t}" value="${v}" ${plus}></label>`;
const boite = (id, titre, champs, dit) => `<form class="outil" id="${id}" aria-labelledby="${id}-t"><h3 id="${id}-t">${titre}</h3><div class="champs">${champs}</div><output aria-live="polite">${dit}</output></form>`;
const OUTILS = {
  preavis: () => boite('o-preavis', 'Calculer la fin de mon préavis', menu('op-type', 'Le logement est loué', [['vide', 'vide'], ['meuble', 'meublé']]) + menu('op-motif', 'Mon motif', [['', 'aucun motif particulier'], ['zone', 'logement en zone tendue'], ['mutation', 'mutation'], ['perte', "perte d'emploi, rupture conventionnelle, fin de CDD"], ['nouvel', "nouvel emploi après une perte d'emploi"], ['premier', 'premier emploi'], ['sante', "état de santé incompatible avec le logement"], ['aide', 'RSA ou AAH'], ['social', "logement social obtenu"], ['violences', 'violences dans le couple ou sur un enfant'], ['non', "démission, retraite, activité indépendante"]]) + saisie('op-date', 'Le propriétaire reçoit la lettre le', 'date', AUJ) + saisie('op-loyer', 'Loyer mensuel, charges comprises (€)', 'number', 800, 'min="0" step="10" inputmode="decimal"'), 'Remplissez les champs : la date de fin et le dernier loyer s\'affichent ici.'),
  fuite: () => boite('o-fuite', 'Calculer ce que coûte la fuite', menu('of-debit', 'La fuite', [['50', "invisible, l'eau frémit à peine (50 litres par jour)"], ['384', 'un mince filet (16 litres par heure)'], ['600', 'la chasse coule en continu (25 litres par heure)']]) + saisie('of-prix', "Prix de l'eau (€ par m³)", 'number', '4.89', 'min="0" step="0.01" inputmode="decimal"') + saisie('of-jours', 'Depuis combien de jours', 'number', 30, 'min="1" step="1" inputmode="numeric"'), 'Le coût par jour, par mois et par an s\'affiche ici.'),
};
function corps(x) {
  const d = x.d;
  if (x.type === 'actu') {
    const H = d.corps.filter(b => typeof b === 'string' && b.startsWith('## ')).map(b => b.slice(3));
    return `<section class="ess" aria-labelledby="ess"><h2 id="ess">L'essentiel</h2><ul>${d.essentiel.map(e => `<li>${riche(e)}</li>`).join('')}</ul></section><details class="plan"><summary>Dans cet article</summary><ol>${H.map(h => `<li><button data-va="${ancre(h)}">${esc(h)}</button></li>`).join('')}</ol></details>${poser(d.corps.map(b => (d.infographie && b === '## ' + d.infographie.avant ? `<figure class="info"><img src="${P}img/actu/${d.slug}-info.webp" alt="${esc(d.infographie.alt)}" width="1200" height="675" loading="lazy"></figure>` : '') + bloc(b)), encartsDe(x))}${d.faq?.length ? `<section class="faq"><h2>Les questions qu'on se pose</h2>${d.faq.map(([q, r]) => `<h3>${esc(q)}</h3><p>${riche(r)}</p>`).join('')}</section>` : ''}`;
  }
  if (x.type === 'guide') {
    const H = d.corps.filter(b => typeof b === 'string' && b.startsWith('## ')).map(b => b.slice(3)), Q = 'Questions fréquentes';
    return `<section class="ess" aria-labelledby="ess"><h2 id="ess">La réponse courte</h2><p>${riche(d.reponse)}</p>${d.retenir?.length ? `<ul>${d.retenir.map(e => `<li>${riche(e)}</li>`).join('')}</ul>` : ''}</section><details class="plan" open><summary>Dans ce guide</summary><ol>${[...H, ...(d.faq?.length ? [Q] : [])].map(h => `<li><a href="#${ancre(h)}" data-va="${ancre(h)}">${esc(h)}</a></li>`).join('')}</ol></details>${poser(d.corps.map(bloc), encartsDe(x))}${d.faq?.length ? `<section class="faq"><h2 id="${ancre(Q)}">${Q}</h2>${d.faq.map(([q, r]) => `<h3>${esc(q)}</h3><p>${riche(r)}</p>`).join('')}</section>` : ''}${d.note ? `<p class="note">${riche(d.note)}</p>` : ''}${srcs(d.sources)}`;
  }
  if (x.type === 'chiffre') return paras(d.prose || [], encartsDe(x)) + `<p class="note">${esc(d.caveat || '')}</p>` + srcs((d.sources || []).map(s => [s.t, s.u, s.d]));
  if (x.type === 'savoir') {
    const t = { court: "L'essentiel", detaille: 'Le détail', analyse: "L'analyse" }, K = Object.keys(t), min = k => Math.max(1, Math.round([].concat(d[k]).join(' ').split(/\s+/).length / 200)) + ' min', H = k => [].concat(d[k]).filter(p => p.startsWith('## '));
    return `<div class="som">${K.map((k, i) => `<div data-som="${k}"${i ? ' hidden' : ''}>${H(k).length ? `<p>Dans ce texte</p><ol>${H(k).map((p, n) => `<li><button data-sec="${n}">${esc(p.slice(3))}</button></li>`).join('')}</ol>` : ''}</div>`).join('')}</div><div class="corps"><div class="niv" role="group" aria-label="Niveau de lecture">${K.map((k, i) => `<button data-n="${k}" aria-pressed="${!i}">${t[k]} <small>${min(k)}</small></button>`).join('')}</div>` + K.map((k, i) => `<div class="texte" id="n-${k}"${i ? ' hidden' : ''}>${paras([].concat(d[k]), encartsDe(x).slice(0, i ? 2 : 1))}</div>`).join('') + srcs((d.sources || []).map(s => [s.titre, s.url, s.media])) + '</div>';
  }
  if (x.type === 'episode') { const I = info(d.n), C = I.chapters || [], [e1, ...e2] = encartsDe(x).map(encart); return `<p class="act"><a class="b" href="${sur(d.url)}">Écouter l'épisode</a></p><p>${esc(d.summary)}</p>${C.length ? `<h2>Au programme</h2><ol class="chap">${C.map(c => `<li><time>${heure(c[0])}</time><span>${esc(c[1])}</span></li>`).join('')}</ol>` : ''}${e1 || ''}<h2>Où l'écouter</h2><p class="plats">${plats()}</p>${e2.join('')}` + srcs((I.sources || []).map(s => [s.t, s.u, [s.a, s.e, s.d && String(s.d).slice(0, 4)].filter(Boolean).join(', ')])); }
  return '';
}
/* Le chiffre, présenté comme sur Datactu : couleur du jour, titre affiche, fiche avec le graphique interactif */
const sain = v => typeof v === 'string' ? v.replace(/</g, '‹').replace(/>/g, '›') : Array.isArray(v) ? v.map(sain) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, y]) => [k, k === 'u' && typeof y === 'string' ? sur(y) : sain(y)])) : v;
function champ(x, seul) {
  const d = x.d, f = FORMATS.chiffre, T = seul ? 'h1' : 'h2';
  return `<section class="dx champ-dx bord" style="${dx(d)}"><div class="large"><p class="fil">${seul ? `<a href="${uFormat('chiffre')}"><span class="puce">${ico('chiffre')}</span>${f[1]}</a>` : `<span class="puce">${ico('chiffre')}</span><b>${f[1]}</b> ${f[3]}`}<a href="${uTheme(x.theme)}">${x.theme.nom}</a><span class="quand">${seul ? PAR() + ', le ' + jour(x.date, { day: 'numeric', month: 'long', year: 'numeric' }) : quand(x.date)}</span></p>
<div class="hero-grid"><div class="intro"><p><span class="chip">${esc(d.src[0])}</span></p><${T} class="h1">${seul ? tit(x.titre) : `<a href="${url(x)}">${tit(x.titre)}</a>`}</${T}><p class="lede">${esc(d.lede)}</p><div class="readout" id="readout">${(d.ig.ro || []).map(r => `<div class="ro"><span class="v">${esc(r[0])}</span><span class="l">${esc(r[1])}</span></div>`).join('')}</div><p class="ro-year" id="roYear"></p>${seul ? '' : `<p><a class="suivre" href="${url(x)}">Lire l'explication</a></p>`}</div>
<div class="sheet"><div class="sheet-top"><div class="seg" id="seg" role="group" aria-label="Vue du graphique"></div><div class="legend" id="legend"></div></div><div class="chart" id="chart" tabindex="0"></div><div class="tip" id="tip" role="status"></div><div class="hint"><span id="hint"></span><button class="linkbtn" id="tblBtn" aria-expanded="false">Voir les données</button></div><div class="table-wrap" id="tbl"></div></div></div></div><i id="graphique" hidden></i></section><script type="application/json" id="jour">${JSON.stringify(sain({ kind: d.kind, title: d.title, ig: { ro: d.ig.ro }, data: d.data })).replace(/</g, '\\u003c')}</script>`;
}
const carte = x => `<a class="card" href="${url(x)}" style="${dx(x.d)}"><span class="cb"><span class="cd">${quand(x.date)}, ${esc(x.d.theme.toLowerCase())}</span><span class="ct">${tit(x.titre)}</span></span>${petit(x.d)}<span class="cs">${esc(x.d.src[0])}, ${esc(x.d.card)}</span></a>`;
const filChiffres = L => `<h1 class="cache">Datactu, le chiffre du jour</h1>${champ(L[0])}<section class="dx fil-dx bord"><div class="large"><div class="tete"><h2>Déjà parus</h2><p>Un chiffre par jour, toujours tiré d'une source officielle</p></div><div class="arch-grid">${L.slice(1).map(carte).join('')}</div></div></section>`;

/* Le savoir, imprimé dans la couleur de son sujet, avec son chiffre en guise d'image */
function bandeau(x, seul) {
  const d = x.d, f = FORMATS.savoir, T = seul ? 'h1' : 'h2', v = d.chiffre.valeur;
  return `<section class="sv bandeau bord" style="${sv(d)}"><div class="large"><p class="fil">${seul ? `<a href="${uFormat('savoir')}"><span class="puce">${ico('savoir')}</span>${f[1]}</a>` : `<span class="puce">${ico('savoir')}</span><b>${f[1]}</b> ${f[3]}`}<a href="${uTheme(x.theme)}">${x.theme.nom}</a><span class="quand">${seul ? PAR() + ', le ' + jour(x.date, { day: 'numeric', month: 'long', year: 'numeric' }) : quand(x.date)}</span></p>
<div class="affiche"><div><p class="numero"><b>N°&nbsp;${d.n}</b><span>${esc(d.domaine)}</span></p><${T} class="h1">${seul ? tit(x.titre) : `<a href="${url(x)}">${tit(x.titre)}</a>`}</${T}><p class="chapo">${esc(x.chapo)}</p>${seul ? '' : `<p><a class="suivre" href="${url(x)}">Lire le savoir</a></p>`}</div><div class="chif"><span>Le chiffre</span><b class="n" data-l="${long(v)}">${esc(v)}</b><p>${esc(d.chiffre.legende)}</p></div></div></div></section>`;
}
const filSavoirs = L => `<h1 class="cache">Un savoir par jour</h1>${bandeau(L[0])}<section class="sv parus"><h2>Les numéros parus</h2><ul>${L.slice(1).map(x => `<li class="sv" style="${sv(x.d)}"><a href="${url(x)}"><span class="disque">${x.d.n}</span><span><b>${tit(x.titre)}</b><small>${esc(x.d.domaine)}</small></span>${quand(x.date)}</a></li>`).join('')}</ul></section>`;

/* L'objet, sur la planche d'Explained : modèle 3D à manipuler, étapes, pièces */
const PLANCHE = lire('planche.html');
const bas = s => s[0].toLowerCase() + s.slice(1);
function planche(x) {
  const d = x.d, i = FICHES.indexOf(d), s = FICHES[(i + 1) % FICHES.length], xs = TOUT.find(y => y.d === s);
  return `<div class="ex planche bord" id="ex" data-objet="${d.id}" style="--obj:${d.couleur}">${PLANCHE}<article class="lecture"><p class="fil"><a href="${uFormat('objet')}"><span class="puce">${ico('objet')}</span>${FORMATS.objet[1]}</a></p><h1 id="titre">${tit(d.nom)}</h1><p id="question">${tit(d.question)}</p><p id="court">${esc(d.court)}</p>
<h2>Comment marche ${bas(d.nom)}, étape par étape</h2><ol id="etapes">${d.etapes.map((e, k) => `<li><button id="etape-${k}" data-i="${k}"><b>${esc(e.titre)}</b><span>${esc(e.txt)}</span></button></li>`).join('')}</ol><div id="texte">${d.texte.map(([a, b]) => `<section><h3>${esc(a)}</h3><p>${riche(b)}</p></section>`).join('')}</div>${encartsDe(x).map(encart).join('')}
<h2>Les pièces ${bas(d.nom).replace(/^le /, 'du ').replace(/^(la |l')/, 'de $1')}</h2><ul id="pieces">${Object.entries(d.pieces).map(([id, p]) => `<li><button id="piece-${id}" data-p="${id}" aria-pressed="false"><b>${esc(p[0])}</b><span>${esc(p[1])}</span></button></li>`).join('')}</ul><h2>Sources</h2><ul id="sources">${d.sources.map(([n, u]) => `<li><a href="${sur(u)}">${esc(n)}</a></li>`).join('')}</ul><p class="note">${PAR()}. Modèles simplifiés pour montrer le mécanisme : couleurs et proportions sont adaptées.</p>
<a id="suite" href="${url(xs)}" style="--c:${s.couleur}"><small>Objet suivant</small><b>${tit(s.nom)}</b><span>${tit(s.question)}</span></a></article></div>`;
}
/* Les liens entre pages : ceux des textes (nq:…) et ceux de liens.json, valables dans les deux sens */
const RELIES = new Map(TOUT.map(x => [x.page, new Set()]));
for (const [a, b] of [...TOUT.flatMap(x => [...JSON.stringify(x.d).matchAll(/\]\(nq:([a-z0-9\/.-]+)\)/g)].map(m => [x.page, m[1]])), ...(existsSync(new URL('./liens.json', import.meta.url)) ? JSON.parse(lire('liens.json')) : []), ...Object.keys(ENCARTS).flatMap(p => ENCARTS[p].map(e => [p, e[0]]))]) if (RELIES.has(a) && RELIES.has(b)) { RELIES.get(a).add(b); RELIES.get(b).add(a); }
function article(x) {
  const loin = y => Math.abs(Date.parse(y.date || '2026-12-22') - Date.parse(x.date || '2026-12-22')) + (y.date > x.date ? 1 : 0), pres = L => L.filter(y => y !== x).sort((a, b) => loin(a) - loin(b));
  const vus = new Set(encartsDe(x).map(e => e[0])), voisins = x.type === 'guide' ? pres(TOUT.filter(y => y.type === 'guide' && y.d.dossier === x.d.dossier)).slice(0, 2) : [], hors = L => L.filter(y => !vus.has(y.page)), meme = hors(pres(TOUT.filter(y => y.theme === x.theme && y.type !== x.type))).slice(0, 2), lies = hors(pres(TOUT.filter(y => RELIES.get(x.page).has(y.page)))).sort((a, b) => (a.type === x.type) - (b.type === x.type)).slice(0, 4), suite = [...new Set([...hors(voisins), ...lies, ...meme, ...hors(pres(TOUT.filter(y => y.type === x.type)))])].slice(0, 4), f = FORMATS[x.type];
  const aussi = sect('suite', 'À lire aussi', '', `<div class="grille q4">${suite.map(y => art(y)).join('')}</div>`, uFormat(x.type), { actu: 'Toutes les actus', episode: 'Tous les épisodes', chiffre: 'Tous les chiffres', savoir: 'Tous les savoirs', objet: 'Tous les objets', guide: 'Tous les guides' }[x.type]).replace('</header>', auHasard() + '</header>');
  if (x.type === 'chiffre') return champ(x, 1) + `<section class="dx lire-dx bord" style="${dx(x.d)}"><div class="large deux"><h2>Ce que dit ce chiffre</h2><div class="corps">${corps(x)}</div></div></section>` + aussi;
  if (x.type === 'savoir') return bandeau(x, 1) + `<section class="sv lire-sv" style="${sv(x.d)}">${corps(x)}</section>` + aussi;
  if (x.type === 'objet') return planche(x) + aussi;
  if (x.type === 'actu') { const d = x.d; return `<article class="page"><header class="art"><p class="fil"><a href="${uFormat('actu')}"><span class="puce f-actu">${ico('actu')}</span>${f[1]}</a><a href="${uTheme(x.theme)}">${x.theme.nom}</a></p><h1>${tit(x.titre)}</h1><p class="chapo">${esc(x.chapo)}</p><p class="date">${PAR()}, le <time datetime="${stamp(d.date, d.heure)}">${jour(d.date, { day: 'numeric', month: 'long', year: 'numeric' })} à ${d.heure.replace(':', '\u00a0h\u00a0')}</time>${d.maj ? `, mis à jour le <time datetime="${stamp(...d.maj.split(' '))}">${jour(d.maj.split(' ')[0])} à ${d.maj.split(' ')[1].replace(':', '\u00a0h\u00a0')}</time>` : ''}. ${minutes(d)} min de lecture.</p></header><figure class="grand"><img class="couv" src="${P}img/actu/${d.slug}.webp" alt="${esc(d.photo.alt)}" width="1280" height="720" fetchpriority="high"><figcaption>${esc(d.photo.legende)} Photo : <a href="${sur(d.photo.page)}">${esc(d.photo.auteur)}, ${esc(d.photo.licence)}</a></figcaption></figure><div class="corps actu" id="corps">${corps(x)}</div></article>${aussi}`; }
  if (x.type === 'guide') { const d = x.d, le = (j, h) => `<time datetime="${stamp(j, h)}">${jour(j, { day: 'numeric', month: 'long', year: 'numeric' })}</time>`, D = DOSSIERS.find(k => k[0] === d.dossier); return `<article class="page"><header class="art"><p class="fil"><a href="${uFormat('guide')}"><span class="puce f-guide">${ico('guide')}</span>${f[1]}</a><a href="${uFormat('guide')}#${D[0]}">${D[1]}</a></p><h1>${tit(x.titre)}</h1><p class="chapo">${esc(x.chapo)}</p><p class="date">${PAR()}, le ${le(d.date, d.heure)}${d.maj ? `, mis à jour le ${le(...d.maj.split(' '))}` : ''}. Informations vérifiées le ${jour(d.verifie, { day: 'numeric', month: 'long', year: 'numeric' })}. ${minutes(d)} min de lecture.</p></header><div class="corps actu guide" id="corps">${corps(x)}</div></article>${aussi}`; }
  return `<div class="page"><header class="art"><p class="fil"><a href="${uFormat(x.type)}"><span class="puce f-${x.type}">${ico(x.type)}</span>${f[1]}</a><a href="${uTheme(x.theme)}">${x.theme.nom}</a></p><h1>${tit(x.titre)}</h1><p class="chapo">${esc(x.chapo)}</p><p class="date">${x.date && x.type !== 'objet' ? (x.type === 'episode' ? `${PAR()}. Épisode ${x.d.n}, ` : '') + (x.type === 'episode' ? 'publié le ' : PAR() + ', le ') + jour(x.date, { day: 'numeric', month: 'long', year: 'numeric' }) + (x.type === 'episode' ? ', ' + x.d.dur : '') : 'Explained, planche ' + (FICHES.indexOf(x.d) + 1) + ' sur ' + FICHES.length}</p></header><figure class="grand">${image(x)}</figure><div class="corps" id="corps">${corps(x)}</div></div>${aussi}`;
}

/* ── L'heure de Paris, avec son décalage, pour les moteurs ── */
const stamp = (d, h = '08:00') => { const t = new Date(`${d}T${h}:00Z`), z = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Paris', timeZoneName: 'longOffset' }).formatToParts(t).find(p => p.type === 'timeZoneName').value.replace('GMT', '') || '+00:00'; return `${d}T${h}:00${z}`; };


/* Mentions légales : reprises de datactu.fr, même éditeur, même hébergeur */
const lien = (t, u) => `[${t}](${u})`;
const apropos = () => `<div class="page"><header class="art"><h1>À propos</h1><p class="chapo">N'importe quoi est un média en ligne qui parle de tout : d'actu, de chiffres, de poulpes, de serrures. Avec une règle, jamais sans sources.</p></header><div class="corps"><h2 id="max">Qui est derrière</h2><p>Je m'appelle Max et je suis journaliste. J'ai réuni ici mes projets, qui vivaient chacun de leur côté : un podcast d'enquête, un chiffre par jour, un savoir par jour et des objets démontés en 3D. Depuis, l'actualité s'est ajoutée.</p><p>Le nom dit l'idée. On peut s'intéresser le même jour au prix des courses, à un Stradivarius et à un cadenas, et tout prendre au sérieux.</p><h2>Ce qu'on trouve sur le site</h2><ul class="pts"><li><a href="${uFormat('actu')}">Actualité</a> : des articles matin, midi et fin d'après-midi, sur ce qui occupe la France ce jour-là.</li><li><a href="${uFormat('episode')}">Le podcast</a> : une question simple, une longue enquête, le lundi et le jeudi.</li><li><a href="${uFormat('chiffre')}">Datactu</a> : un chiffre tiré de données publiques, avec son graphique.</li><li><a href="${uFormat('savoir')}">Un savoir par jour</a> : de la culture générale puisée dans la recherche, à lire en une, trois ou cinq minutes.</li><li><a href="${uFormat('objet')}">Explained</a> : un objet du quotidien à démonter en 3D.</li><li><a href="${uFormat('guide')}">La Toolbox</a> : des guides pratiques pour se dépanner, écrire une lettre ou vérifier ses droits.</li></ul><h2>Une erreur, une question ?</h2><p>Écrivez à <a href="mailto:contact@nimporte-quoi.fr">contact@nimporte-quoi.fr</a> en indiquant la page. Une erreur confirmée est corrigée, et la date de la correction est affichée.</p><p>L'éditeur, l'hébergeur et les données personnelles sont détaillés dans les <a href="${P}mentions-legales.html">mentions légales</a>.</p></div></div>`;
const mentions = () => `<div class="page"><header class="art"><h1>Mentions légales</h1><p class="date">Mises à jour le 30 décembre 2026.</p></header><div class="corps">${['## Éditeur', "N'importe quoi est un site personnel, édité à titre non professionnel. Il rassemble des articles d'actualité, le podcast N'importe quoi, Datactu, Un savoir par jour, Explained et la Toolbox. Il ne vend rien et n'affiche pas de publicité.", "Comme le permet la loi n° 2004-575 du 21 juin 2004 pour la confiance dans l'économie numérique (LCEN), l'éditeur a choisi de rester anonyme. Ses informations d'identification ont été communiquées à l'hébergeur ci-dessous.", 'CONTACT', '## Hébergeur', "GitHub, Inc. (service GitHub Pages), 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis. Téléphone : +1 877 448 4820. " + lien('pages.github.com', 'https://pages.github.com') + '.', '## Erreurs et droit de réponse', "Une erreur, un droit de réponse ? Écrivez à l'adresse de contact en indiquant l'article. La correction est datée et affichée.", '## Photos et images', "Les photos de Une viennent de banques d'images libres (Unsplash, Pixabay, Wikimedia Commons). L'auteur et la licence sont indiqués sous chaque photo, qui peut avoir été recadrée. Une photo d'illustration est signalée comme telle. Les infographies, les graphiques et les modèles 3D sont faits pour le site.", "Les marques citées appartiennent à leurs propriétaires. Elles apparaissent pour informer, sans partenariat.", '## Réutiliser les contenus', "Les textes, graphiques, modèles et épisodes sont la propriété de leur auteur. Une courte citation avec un lien est la bienvenue. Pour une reprise plus longue, écrivez à l'adresse de contact.", '## Données personnelles', "Le site ne demande aucun compte, n'utilise aucun cookie publicitaire ni de mesure d'audience, et ne collecte aucune donnée personnelle. Le seul réglage gardé en mémoire, sur votre appareil, est le mode jour ou nuit.", "Comme tout serveur web, celui de l'hébergeur reçoit l'adresse IP des visiteurs pour afficher les pages. Les polices viennent de Google Fonts et le moteur 3D de jsDelivr : ces services reçoivent aussi cette adresse. Les liens vers les réseaux sociaux et les plateformes d'écoute mènent à des sites qui ont leurs propres règles.", lien('Confidentialité chez GitHub', 'https://docs.github.com/fr/site-policy/privacy-policies/github-general-privacy-statement') + ', ' + lien('chez Google Fonts', 'https://developers.google.com/fonts/faq/privacy') + ', ' + lien('chez jsDelivr', 'https://www.jsdelivr.com/terms/privacy-policy-jsdelivr-net') + '.', '## Responsabilité', "Les informations sont vérifiées auprès de plusieurs sources, mais une erreur reste possible. Les articles de santé, de droit ou d'argent informent : ils ne remplacent pas l'avis d'un professionnel."].map(bloc).join('').replace('<p>CONTACT</p>', '<p>Contact : <a href="mailto:contact@nimporte-quoi.fr">contact@nimporte-quoi.fr</a></p>')}</div></div>`;

/* ── L'habillage commun ── */
const court = (t, n) => { t = String(t).replace(/\s+/g, ' ').trim(); return t.length <= n ? t : t.slice(0, t.lastIndexOf(' ', n - 1)).replace(/[,;:.]$/, '') + '…'; };
/* Des phrases entières tant qu'elles tiennent, sinon une coupe propre */
const phrase = (t, n = 160) => { t = String(t).replace(/\s+/g, ' ').trim(); const P = t.match(/[^.?!]+[.?!]+(?=\s|$)|.+$/g) || [t]; let o = ''; for (const p of P) { if ((o + p).length > n) break; o += p; } return o.trim().length >= 70 || o.trim() === t ? o.trim() : court(t, n); };
/* Depuis le 31 décembre 2026, le chiffre du jour est publié ici et nulle part ailleurs : chaque page est sa propre adresse canonique */
const origine = () => '';
const nomPartage = x => !x ? 'site.jpg' : `${x.type}-${x.type === 'episode' ? x.d.n : x.type === 'savoir' ? x.d.n : x.type === 'chiffre' ? x.date : x.type === 'guide' ? x.d.slug : x.d.id}.jpg`;
const EDITEUR = { '@type': 'Organization', '@id': BASE + '/#editeur', name: "N'importe quoi", url: BASE + '/', logo: { '@type': 'ImageObject', url: BASE + '/icones/icone-512.png', width: 512, height: 512 } };
const RESEAUX = ['https://www.youtube.com/@npquoipodcast', 'https://www.instagram.com/nimp.quoi/', 'https://www.tiktok.com/@npquoi', 'https://open.spotify.com/show/3IyTiTmLybOb2QWcEpgfv9', 'https://podcasts.apple.com/fr/podcast/n-importe-quoi/id6846535528'];
const AUTEUR = { '@type': 'Person', '@id': BASE + '/a-propos.html#max', name: 'Max', jobTitle: 'Journaliste', url: BASE + '/a-propos.html' };
const SERIE = () => ({ '@type': 'PodcastSeries', '@id': BASE + '/podcast.html#serie', name: "N'importe quoi", description: window.SHOW.pitch, url: BASE + '/podcast.html', inLanguage: 'fr' });
function donnees({ titre, desc, x, chemin, liste, image: im, ici }) {
  const G = [], fil = L => G.push({ '@type': 'BreadcrumbList', itemListElement: [['Accueil', BASE + '/'], ...L].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });
  if (chemin === 'index.html') G.push({ '@type': 'WebSite', '@id': BASE + '/#site', name: "N'importe quoi", url: BASE + '/', description: desc, inLanguage: 'fr', publisher: { '@id': EDITEUR['@id'] } }, { ...EDITEUR, sameAs: RESEAUX });
  else if (chemin === 'a-propos.html') { G.push({ '@type': 'AboutPage', name: titre, description: desc, url: ici, inLanguage: 'fr', isPartOf: { '@id': BASE + '/#site' }, mainEntity: AUTEUR }, { ...EDITEUR, sameAs: RESEAUX, founder: { '@id': AUTEUR['@id'] } }); fil([[titre, ici]]); }
  else if (x) {
    const d = x.d, pub = x.type === 'actu' || x.type === 'guide' ? stamp(x.date, d.heure) : x.date ? stamp(x.date, '07:30') : undefined, src = (x.type === 'actu' ? [...JSON.stringify(d.corps).matchAll(/\]\((https:[^)\s]+)\)/g)].map(m => [0, m[1]]) : d.sources || info(d.n).sources || []).map(s => Array.isArray(s) ? s[1] : s.url || s.u).filter(u => /^https?:/.test(u || ''));
    const base = { url: ici, mainEntityOfPage: ici, description: desc, inLanguage: 'fr', image: [im], datePublished: pub, publisher: EDITEUR };
    if (x.type === 'episode') G.push({ '@type': 'PodcastEpisode', ...base, author: AUTEUR, name: x.titre, episodeNumber: d.n, timeRequired: d.secs ? `PT${Math.round(d.secs / 60)}M` : undefined, associatedMedia: /^https:/.test(d.audio || '') ? { '@type': 'AudioObject', contentUrl: d.audio } : undefined, partOfSeries: SERIE(), citation: src, sameAs: d.url });
    else G.push({ '@type': x.type === 'actu' ? 'NewsArticle' : 'Article', ...base, headline: x.type === 'objet' ? `${d.nom} : ${d.question}` : x.titre, dateModified: d.maj ? stamp(...d.maj.split(' ')) : pub, author: AUTEUR, articleSection: x.type === 'objet' ? 'Explained' : x.type === 'guide' ? 'Toolbox' : x.theme.nom, keywords: x.type === 'actu' ? d.tendance.recherche : x.type === 'guide' ? d.recherche : x.sujet, isAccessibleForFree: true, citation: src });
    fil([[FORMATS[x.type][1], `${BASE}/${FORMATS[x.type][0]}.html`], [x.type === 'objet' ? d.nom : x.titre, ici]]);
  } else if (liste) {
    G.push({ '@type': 'CollectionPage', name: titre, description: desc, url: ici, inLanguage: 'fr', isPartOf: { '@id': BASE + '/#site' }, mainEntity: { '@type': 'ItemList', itemListElement: liste.slice(0, 30).map((y, i) => ({ '@type': 'ListItem', position: i + 1, url: `${BASE}/${y.page}`, name: y.titre })) } });
    if (chemin === 'podcast.html') G.push({ ...SERIE(), image: im, sameAs: window.SHOW.links.map(l => l[1]), publisher: EDITEUR });
    fil([[titre, ici]]);
  }
  return G.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': G }).replace(/</g, '\\u003c')}</script>\n` : '';
}
function habiller({ titre, desc, vue, actif = '', x, chemin, liste, cache, nom }) {
  // Le nom du site n'est ajouté que s'il reste de la place : Google coupe vers 60 signes
  const brut = titre || "N'importe quoi", t = esc(titre && titre.length <= 45 ? titre + " | N'importe quoi" : brut), dd = phrase(desc), d = esc(dd);
  const ici = BASE && BASE + '/' + chemin.replace(/index\.html$/, ''), canon = origine(x) || ici;
  const im = x?.type === 'actu' ? [`${BASE || '..'}/img/actu/${x.d.slug}.webp`, 1280, 720, x.d.photo.alt] : BASE ? [`${BASE}/partage/${nomPartage(x)}`, 1200, 675, x ? x.titre : "N'importe quoi, on parle de tout, jamais sans sources"] : null;
  const ld = BASE && !cache ? donnees({ titre: nom || titre, desc: dd, x, chemin, liste, image: im[0], ici }) : '';
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t}</title>
${chemin !== 'index.html' ? '' : `<meta name="claude:search" content="N'importe quoi, un média en ligne : à la une, des articles d'actualité matin, midi et fin d'après-midi, choisis avec Google Trends, le dernier épisode du podcast d'enquête, puis Datactu (le chiffre du jour), Un savoir par jour, Explained (des objets à manipuler en 3D) et la Toolbox (guides pratiques avec calculateurs et modèles de lettres). Rubriques par thème (économie, logement, emploi, politique, société, santé, sciences, nature, histoire, culture), une page par article avec ses sources, recherche. Illustrations tirées des données, titres condensés, un orange vif, mode jour, nuit ou système.">\n`}<meta name="description" content="${d}">
<meta property="og:title" content="${esc(x ? (x.type === 'objet' ? titre : x.titre) : brut)}"><meta property="og:description" content="${d}"><meta property="og:type" content="${x ? 'article' : 'website'}"><meta property="og:site_name" content="N'importe quoi"><meta property="og:locale" content="fr_FR"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${P}icones/icone-48.png" sizes="48x48" type="image/png"><link rel="icon" href="${P}icones/icone.svg" sizes="any" type="image/svg+xml"><link rel="apple-touch-icon" href="${P}icones/icone-180.png"><link rel="manifest" href="${P}icones/site.webmanifest">
<meta name="robots" content="${cache ? 'noindex, follow' : 'max-image-preview:large, max-snippet:-1'}">
${ici && chemin !== '404.html' ? `<link rel="canonical" href="${canon}"><meta property="og:url" content="${canon}"><link rel="alternate" type="application/rss+xml" title="N'importe quoi, l'actualité" href="${BASE}/flux.xml">\n` : ''}${im ? `<meta property="og:image" content="${im[0]}"><meta property="og:image:width" content="${im[1]}"><meta property="og:image:height" content="${im[2]}"><meta property="og:image:alt" content="${esc(im[3])}">\n` : ''}${x?.date ? `<meta property="article:published_time" content="${stamp(x.date, x.d.heure || '07:30')}">\n` : ''}${ld}<script>try{var m=localStorage.getItem('nq-theme');if(m)document.documentElement.dataset.mode=m}catch(e){}</script>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=League+Gothic&family=Big+Shoulders+Display:wght@800&family=Gloock&family=Golos+Text:wght@400..700${x?.type === 'savoir' ? '&family=Literata:opsz,wght@7..72,400..700' : ''}${x?.type === 'objet' ? '&family=National+Park:wght@400..700' : ''}&display=swap" rel="stylesheet">
<link href="${P}${CSS}" rel="stylesheet">
</head>
<body data-racine="${P}"${actif === 'chiffre' && !x ? ' class="nu"' : ''}>
<header class="nav"><div class="large"><a class="logo" href="${P || './'}">N'importe quoi</a><div id="volet"><nav id="nav" aria-label="Formats"><a href="${P || './'}"${actif === 'une' ? ' aria-current="page"' : ''}>Aujourd'hui</a>${Object.entries(FORMATS).map(([t, f]) => `<a class="f-${t}" href="${uFormat(t)}"${actif === t ? ' aria-current="page"' : ''}>${ico(t)}<span class="long">${f[1]}</span><span class="bref" aria-hidden="true">${f[2]}</span></a>`).join('')}</nav>${auHasard("Lire n'importe quoi")}</div><a class="loupe" href="${P}recherche.html" aria-label="Rechercher"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="7"/><path d="M16 16l5.5 5.5"/></svg></a><button id="menu" aria-expanded="false" aria-controls="volet">Menu</button></div></header>
<main id="vue">${vue()}</main>
<footer><div class="large"><div><p class="grosse">On parle de tout. Jamais sans sources.</p><div id="theme" role="group" aria-label="Affichage"><button data-m="light">Jour</button><button data-m="dark">Nuit</button><button data-m="">Système</button></div></div><div><b>Formats</b><ul><li><a href="${uFormat('actu')}">Actualité</a></li><li><a href="${uFormat('episode')}">Le podcast</a></li><li><a href="${uFormat('chiffre')}">Datactu</a></li><li><a href="${uFormat('savoir')}">Un savoir par jour</a></li><li><a href="${uFormat('objet')}">Explained</a></li><li><a href="${uFormat('guide')}">Toolbox</a></li><li><a href="${P}a-propos.html">À propos</a></li><li><a href="${P}mentions-legales.html">Mentions légales</a></li></ul></div><div><b>Écouter</b><ul><li><a href="https://open.spotify.com/show/3IyTiTmLybOb2QWcEpgfv9">Spotify</a></li><li><a href="https://podcasts.apple.com/fr/podcast/n-importe-quoi/id6846535528">Apple Podcasts</a></li><li><a href="https://smartlink.ausha.co/n-importe-quoi">Toutes les plateformes</a></li></ul></div><div><b>Suivre</b><ul><li><a href="https://www.instagram.com/nimp.quoi/">Instagram</a></li><li><a href="https://www.tiktok.com/@npquoi">TikTok</a></li><li><a href="https://www.youtube.com/@npquoipodcast">YouTube</a></li></ul></div></div></footer>
<script src="${P}pages.js"></script><script src="${P}${JS}"></script>${actif === 'chiffre' ? `<script src="${P}graphique.js"></script>` : ''}${x?.type === 'objet' ? `
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"}}</script><link rel="modulepreload" href="https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js">${['app', 'kit', 'rendu', 'matiere', 'objets', 'textes'].map(f => `<link rel="modulepreload" href="${P}objet3d/${f}.js">`).join('')}<script type="module" src="${P}objet3d/app.js"></script>` : ''}${x?.type === 'guide' ? `<script src="${P}outils.js"></script>` : ''}
</body>
</html>
`;
}

/* ── Écriture ── */
const S = new URL('./site/', import.meta.url); rmSync(S, { recursive: true, force: true });
for (const d of ['', 'img', 'atelier', 'themes', ...Object.values(FORMATS).map(f => f[0])]) mkdirSync(new URL(d + '/', S), { recursive: true });
/* Adresses sans « .html » (demande de Max, 30 décembre 2026) : les fichiers gardent leur nom, GitHub les sert aussi sans l'extension. Les liens de l'aperçu Claude sont complétés par site.js */
const nue = t => (BASE ? t.replace(new RegExp(BASE.replace(/[.]/g, '\\.') + '/([\\w./-]+?)\\.html(?!</guid>)', 'g'), BASE + '/$1') : t).replace(/(href=")((?!https?:|\/\/)[\w./-]+?)\.html(?=["#])/g, '$1$2');
const ecrire = (chemin, o) => { P = chemin.includes('/') ? '../' : ''; writeFileSync(new URL(chemin, S), nue(habiller({ ...o, chemin }))); };
ecrire('index.html', { titre: "N'importe quoi : actus, podcast et culture générale", desc: "Des actus décryptées matin, midi et soir, un chiffre et un savoir de culture générale par jour. Et un podcast d'enquête. On parle de tout, jamais sans sources.", vue: accueil, actif: 'une' });
ecrire('recherche.html', { titre: 'Rechercher', desc: "Tous les épisodes, chiffres, savoirs et objets de N'importe quoi.", vue: recherche, cache: 1 });
ecrire('a-propos.html', { titre: 'À propos', desc: "Qui est derrière N'importe quoi, le média de Max, journaliste : les rubriques du site et comment signaler une erreur.", vue: apropos });
ecrire('mentions-legales.html', { titre: 'Mentions légales', desc: "Éditeur, hébergeur, contact, crédits photo et données personnelles du site N'importe quoi.", vue: mentions });
for (const x of TOUT) ecrire(x.page, { titre: x.d.seo || x.titre, desc: x.d.desc || (x.type === 'episode' ? x.chapo + ' ' + x.d.summary : x.type === 'chiffre' ? x.titre.replace(/[.?!]?$/, m => m || '.') + ' ' + x.chapo : x.type === 'objet' ? x.titre + ' ' + x.chapo : x.chapo), vue: () => article(x), actif: x.type, x });
for (const [t, f] of Object.entries(FORMATS)) { const L = de(t, 999), p = t === 'episode'; ecrire(f[0] + '.html', { titre: { actu: "Actualité du jour : ce que la France cherche", episode: "Podcast N'importe quoi : tous les épisodes", chiffre: 'Datactu : le chiffre du jour, en graphique', savoir: 'Un savoir par jour : culture générale sourcée', objet: 'Explained : comment marchent les objets, en 3D', guide: 'Toolbox : guides pratiques du quotidien' }[t], nom: f[1], liste: L, desc: { actu: "L'actualité que la France cherche sur Google, matin, midi et soir : les faits, les chiffres, ce qu'on ne sait pas encore, et toutes les sources.", episode: "Jeux vidéo, Père Noël, tricot, Netflix : " + window.SHOW.pitch[0].toLowerCase() + window.SHOW.pitch.slice(1) + ' Un nouvel épisode le lundi et le jeudi.', chiffre: "Chaque jour, un chiffre tiré de données publiques (Insee, Eurostat, ministères) : un graphique à explorer, l'explication et les sources.", savoir: "Chaque jour, un savoir de culture générale tiré de travaux de recherche, à lire en une, trois ou cinq minutes. Sciences, histoire, langue, animaux.", objet: 'Des objets du quotidien décortiqués en 3D, pièce par pièce, pour comprendre comment ils marchent.', guide: "Logement, travail, argent, maison : des guides pratiques complets et sourcés, avec des étapes claires, des modèles de lettres et des calculateurs." }[t], actif: t, vue: () => t === 'chiffre' ? filChiffres(L) : t === 'savoir' ? filSavoirs(L) : t === 'guide' ? filGuides(L) : rubrique(f[1], p ? window.SHOW.pitch : { actu: "Les sujets que la France cherche le plus, expliqués et sourcés, matin, midi et soir.", savoir: 'Chaque jour, un savoir de culture générale tiré de travaux de recherche.', objet: "Les objets du quotidien, décortiqués pour comprendre ce qu'ils ont dans le ventre." }[t], L) + (p ? `<p class="plats seuls"><span>S'abonner</span>${plats()}</p>` : '') }); }
const SUJETS = {
  economie: ['prix, épargne et consommation', "Prix, épargne, soldes, énergie : l'économie du quotidien expliquée avec des chiffres officiels, des enquêtes et leurs sources."],
  logement: ['prix, DPE et chauffage', "Prix de l'immobilier, diagnostic énergétique, chauffage, objets de la maison : le logement expliqué avec des chiffres officiels et leurs sources."],
  emploi: ['salaires, chômage et droit du travail', "Smic, chômage, temps de travail, licenciement, titres-restaurant : l'emploi raconté avec des chiffres officiels, des décisions de justice et leurs sources."],
  politique: ['votes, budgets et monde', "Votes, budgets, relations internationales : des faits et des chiffres vérifiés sur la politique, sans parti pris et avec toutes les sources."],
  societe: ['transports, école et vie quotidienne', "Transports, école, famille, habitudes : ce que les chiffres et la recherche disent de la vie en société, sources à l'appui."],
  sante: ['corps, maladies et cerveau', "Grippe, hôpital, cerveau, corps humain : des articles de santé et de psychologie sourcés, à lire sans jargon. Ils ne remplacent pas un avis médical."],
  sciences: ['physique, espace et technologie', "Physique, chimie, astronomie, maths, objets démontés en 3D : les sciences expliquées simplement, à partir de travaux de recherche."],
  nature: ['animaux, plantes et climat', "Poulpes, corneilles, arbres, neige, volcans : ce que la recherche a découvert sur les animaux, les plantes et la planète."],
  histoire: ['idées reçues et découvertes', "Vikings, pyramides, calendrier, sommeil d'autrefois : des histoires vraies et des idées reçues corrigées par les historiens."],
  culture: ['musique, cinéma, langue et cuisine', "Musique, cinéma, art, langue française, cuisine : la culture racontée par des études, des chiffres et un podcast d'enquête."],
};
for (const t of THEMES) { const L = TOUT.filter(x => x.theme === t); ecrire(`themes/${t.id}.html`, { titre: `${t.nom} : ${SUJETS[t.id][0]}`, nom: t.nom, liste: L, desc: SUJETS[t.id][1], vue: () => rubrique(t.nom, compte(L.length), L) }); }
/* ── Réservé au site public (GitHub) : jamais envoyé dans l'artefact ── */
const GITHUB = f => /^(partage\/|404\.html$|llms\.txt$)/.test(f), DEJA = existsSync(new URL('./empreintes.json', import.meta.url)) ? JSON.parse(lire('empreintes.json')) : {};
if (BASE) {
  const C = Object.fromEntries([...lire('style.css').matchAll(/--(c\d+):(#[0-9a-f]{6})/g)].map(m => [m[1], m[2]])), clair = d => (/^#[0-9a-f]{6}$/i.test(d.field[0]) ? d.field[0] : '#ffd23f');
  const L = [{ f: 'site.jpg', type: 'site', titre: 'On parle de tout. Jamais sans sources.' }, ...TOUT.filter(x => x.type !== 'actu').map(x => ({ f: nomPartage(x), type: x.type, nom: FORMATS[x.type][1], titre: x.type === 'objet' ? x.d.seo?.split(' ? ')[0].concat(' ?') || x.d.nom : x.titre, gros: x.type === 'guide' ? x.d.visuel.gros : x.type === 'episode' ? String(x.d.n) : x.type === 'chiffre' ? x.d.ig.big : x.type === 'savoir' ? x.d.chiffre.valeur : '', coul: x.type === 'savoir' ? C[sv(x.d).match(/c\d+/)[0]] : x.type === 'chiffre' ? clair(x.d) : x.type === 'guide' ? '#cbbcff' : '', sur: x.type === 'chiffre' || x.type === 'guide' ? '#121110' : '', img: x.d.id + '.webp' }))].filter(l => !DEJA['partage/' + l.f] && !(l.type === 'objet' && !existsSync(new URL('./img/' + l.img, import.meta.url))));
  try { execFileSync('python3', [fileURLToPath(new URL('./partage.py', import.meta.url))], { input: JSON.stringify(L), stdio: ['pipe', 'inherit', 'inherit'] }); mkdirSync(new URL('partage/', S), { recursive: true }); for (const l of L) cpSync(new URL('./partage/' + l.f, import.meta.url), new URL('partage/' + l.f, S)); if (L.length) console.log(L.length, 'image(s) de partage'); }
  catch (e) { console.log('ATTENTION, images de partage non faites :', e.message); }
  P = new URL(BASE).pathname.replace(/\/$/, '') + '/';
  writeFileSync(new URL('404.html', S), nue(habiller({ titre: 'Page introuvable', desc: "Cette page n'existe pas ou a changé d'adresse.", chemin: '404.html', cache: 1, vue: () => `<header class="titre"><h1>Cette page n'existe pas</h1><p>Elle a peut-être changé d'adresse. Voici de quoi lire quand même.</p></header><h2 class="cache">Les derniers articles</h2><div class="grille q4">${[de('actu')[0], de('savoir')[0], de('objet')[0], de('episode')[0]].map(x => art(x)).join('')}</div>` })));
  P = '';
  const l = x => `- [${x.d.seo || x.titre}](${BASE}/${x.page}): ${phrase(x.d.desc || x.chapo, 150)}`;
  writeFileSync(new URL('llms.txt', S), nue(`# N'importe quoi\n\n> Média en ligne en français : des articles d'actualité trois fois par jour, un chiffre, un savoir de culture générale, des objets expliqués en 3D, des guides pratiques et un podcast d'enquête. Chaque page cite ses sources.\n\nAuteur : Max, journaliste. À propos et contact : ${BASE}/a-propos.html\n\n${[['actu', 12], ['chiffre', 40], ['savoir', 60], ['guide', 200], ['objet', 40], ['episode', 40]].map(([t, n]) => `## ${FORMATS[t][1]}\n\n${de(t, n).map(l).join('\n')}`).join('\n\n')}\n`));
}
/* Le carnet d'adresses pour écrire des liens internes : une page par ligne, reliées ou non */
writeFileSync(new URL('./pages-du-site.txt', import.meta.url), TOUT.map(x => `${x.page} | ${FORMATS[x.type][1]} | ${x.theme.nom} | ${x.type === 'objet' ? x.d.nom : x.titre} | ${RELIES.get(x.page).size} lien(s) | ${ENCARTS[x.page] ? encartsDe(x).length + ' encart(s)' : 'SANS ENCART'}`).join('\n') + '\n');
writeFileSync(new URL('pages.js', S), 'window.PAGES=' + JSON.stringify(TOUT.map(x => x.page)) + ';\n');
for (const [f, n] of [['style.css', CSS], ['site.js', JS]]) cpSync(new URL('./' + f, import.meta.url), new URL(n, S));
for (const f of ['style.css', 'site.js', 'graphique.js', 'geo.js', 'data.js', 'podcast.js', 'podcast-infos.js', 'savoirs.json', 'actus.json', 'guides.json', 'outils.js']) if (existsSync(new URL('./' + f, import.meta.url))) cpSync(new URL('./' + f, import.meta.url), new URL(f, S));
if (existsSync(new URL('./icones/', import.meta.url))) cpSync(new URL('./icones/', import.meta.url), new URL('icones/', S), { recursive: true });
if (existsSync(new URL('./img/', import.meta.url))) cpSync(new URL('./img/', import.meta.url), new URL('img/', S), { recursive: true });
console.log(TOUT.length + ' articles,', TOUT.length + 2 + Object.keys(FORMATS).length + THEMES.length + 2, 'pages');
if (existsSync(new URL('./objet3d/', import.meta.url))) { cpSync(new URL('./objet3d/', import.meta.url), new URL('objet3d/', S), { recursive: true }); }
mkdirSync(new URL('objet3d/', S), { recursive: true }); cpSync(new URL('./textes.js', import.meta.url), new URL('objet3d/textes.js', S));

/* ── Pour les moteurs, dès que le site a une adresse publique ── */
if (BASE) {
  const x8 = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), A = de('actu'), rec = A.filter(x => Date.now() - Date.parse(stamp(x.date, x.d.heure)) < 2 * 864e5), ec = (f, t) => writeFileSync(new URL(f, S), nue(t));
  ec('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${BASE}/sitemap.xml\nSitemap: ${BASE}/sitemap-actus.xml\n`);
  ec('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['', 'a-propos.html', 'mentions-legales.html', ...Object.values(FORMATS).map(f => f[0] + '.html'), ...THEMES.map(t => `themes/${t.id}.html`)].map(p => { const L = !p ? TOUT : p.startsWith('themes/') ? TOUT.filter(x => p === `themes/${x.theme.id}.html`) : TOUT.filter(x => p === FORMATS[x.type][0] + '.html'), d = L.find(x => x.date)?.date; return `<url><loc>${BASE}/${p}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`; }).join('')}${TOUT.filter(x => !origine(x)).map(x => `<url><loc>${BASE}/${x.page}</loc>${x.date ? `<lastmod>${x.d.maj ? x.d.maj.split(' ')[0] : x.date}</lastmod>` : ''}</url>`).join('')}</urlset>\n`);
  ec('sitemap-actus.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">${rec.map(x => `<url><loc>${BASE}/${x.page}</loc><news:news><news:publication><news:name>N'importe quoi</news:name><news:language>fr</news:language></news:publication><news:publication_date>${stamp(x.date, x.d.heure)}</news:publication_date><news:title>${x8(x.titre)}</news:title></news:news></url>`).join('')}</urlset>\n`);
  ec('flux.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>N'importe quoi, l'actualité</title><link>${BASE}/actus.html</link><description>L'actualité matin, midi et soir, sourcée.</description><language>fr</language>${A.slice(0, 60).map(x => `<item><title>${x8(x.titre)}</title><link>${BASE}/${x.page}</link><guid isPermaLink="false">${BASE}/${x.page}</guid><pubDate>${new Date(stamp(x.date, x.d.heure)).toUTCString()}</pubDate><description>${x8(x.d.desc)}</description></item>`).join('')}</channel></rss>\n`);
}

/* ── L'atelier : tout ce qu'il faut pour refaire le site ailleurs, et l'empreinte de chaque fichier pour ne renvoyer que ce qui a changé ── */
const ici = f => new URL('./' + f, import.meta.url), sources = ['construire.mjs', 'mini.mjs', 'textes.js', 'planche.html', 'style.css', 'site.js', 'couvertures.py', 'vignette.py', 'verifier.py', 'partage.py', 'liens.json', 'encarts.json', 'themes.json', 'titres.json', 'relire.py', 'MODE-D-EMPLOI.md', 'titre.ttf', 'guides.json', 'outils.js'];
writeFileSync(new URL('atelier/atelier.json', S), JSON.stringify(Object.fromEntries(sources.map(f => [f, readFileSync(ici(f)).toString('base64')]))));
const sha = u => createHash('sha256').update(readFileSync(u)).digest('hex'), parcours = d => readdirSync(new URL(d, S), { withFileTypes: true }).flatMap(e => e.isDirectory() ? parcours(d + e.name + '/') : [d + e.name]);
const EMP = 'atelier/empreintes.json', avant = existsSync(ici('empreintes.json')) ? JSON.parse(readFileSync(ici('empreintes.json'))) : {}, main = Object.fromEntries(parcours('./').map(f => f.slice(2)).filter(f => f !== EMP).sort().map(f => [f, sha(new URL(f, S))]));
writeFileSync(new URL(EMP, S), JSON.stringify({ ...avant, ...main })); // un fichier absent ici (3D, cartes) reste tel quel en ligne
const change = [...Object.keys(main).filter(f => main[f] !== avant[f] && !GITHUB(f)), EMP]; writeFileSync(ici('a-publier.json'), JSON.stringify(change.map(f => ({ as: f, path: fileURLToPath(new URL(f, S)) }))));
console.log(change.length + ' fichiers à envoyer (liste dans a-publier.json)');
