// Fabrique le site : une vraie page par article, par format et par thème.
// Usage : python3 couvertures.py && node construire.mjs [AAAA-MM-JJ]   (sortie dans ./site)
// Quand le site aura son adresse publique : NQ_SITE=https://mon-domaine.fr node construire.mjs (adresses canoniques, plans du site, flux RSS)
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createContext, runInContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { FICHES } from './textes.js';
import { petit } from './mini.mjs';
const fr = s => String(s ?? '').replace(/ ([?!:;»%€])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
const esc = s => fr(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tit = s => esc(s).replace(/[^\s<>&;]+-[^\s<>&;]+/g, '<span class="ns">$&</span>');
const sur = u => /^https?:\/\//.test(u || '') ? esc(u) : '#';
const BASE = (process.env.NQ_SITE ?? 'https://maaxxxnrg.github.io/nimportequoi').replace(/\/+$/, '');
const LIENS = { chiffre: 'https://datactu.fr', savoir: 'https://claude.ai/artifact/68zmJc2KGDLtVLxSXrTJQm', objet: 'https://claude.ai/artifact/AEpAqvSq4U3djWyxMR1g8n' };

/* ── Dates, à l'heure de Paris ── */
const iso = t => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(t);
const AUJ = process.argv[2] || iso(Date.now());
const jour = (d, o = { day: 'numeric', month: 'long' }) => { const [a, m, j] = d.split('-').map(Number); return new Date(a, m - 1, j).toLocaleDateString('fr-FR', o).replace(/^1 /, '1er '); };
const quand = d => `<time datetime="${d}" data-d>${jour(d)}</time>`;

/* ── Les rubriques : un thème de lecteur, quel que soit le format ── */
const THEMES = [
  ['economie', 'Économie', 'Économie Travail Logement'], ['politique', 'Politique', 'Politique Monde'], ['societe', 'Société', 'Société Éducation Sociologie Transports'],
  ['sante', 'Santé', 'Santé Médecine Corps_humain Psychologie'], ['sciences', 'Sciences', 'Mathématiques Physique Chimie Astronomie Informatique Technologie Biologie Objet'],
  ['nature', 'Nature', 'Zoologie Botanique Géologie Écologie Environnement Géographie'], ['histoire', 'Histoire', 'Histoire Archéologie'], ['culture', 'Culture', 'Culture Cinéma Musique Art Architecture Langue_française Linguistique Gastronomie Sport'],
].map(([id, nom, l]) => ({ id, nom, sujets: l.split(' ').map(x => x.replace('_', ' ')) }));
const ICONE = { actu: '<path d="M13.8 1.5 4.2 13.6h6.2L8.900 22.500 19.800 9.400h-6.700z"/>', episode: '<path d="M6 3.5v17L20 12z"/>', chiffre: '<path d="M3 21V11h4.6v10zM9.7 21V3h4.6v18zM16.4 21v-7H21v7z"/>', savoir: '<path d="M12 2a7.2 7.2 0 0 0-4 13.2V18h8v-2.8A7.2 7.2 0 0 0 12 2zM8.4 19.6h7.2V22H8.4z"/>', objet: '<path fill-rule="evenodd" d="M10 1.8h4l.6 3 2.3 1.3 2.9-1 2 3.5-2.3 2v2.700l2.3 2-2 3.500-2.900-1-2.3 1.3-.6 3h-4l-.6-3-2.3-1.3-2.900 1-2-3.500 2.3-2v-2.700l-2.3-2 2-3.500 2.900 1 2.3-1.3zM12 8.3a3.700 3.700 0 1 0 0 7.400 3.700 3.700 0 0 0 0-7.400z"/>' };
// dossier, nom, nom court (menu du téléphone), ce que c'est
const FORMATS = { actu: ['actus', 'Actualité', 'Actu', "Ce que la France cherche aujourd'hui"], episode: ['podcast', 'Le podcast', 'Podcast', "Une question, une enquête"], chiffre: ['chiffres', 'Datactu', 'Datactu', 'Le chiffre du jour'], savoir: ['savoirs', 'Un savoir par jour', 'Savoir', 'Le savoir du jour'], objet: ['objets', 'Explained', 'Explained', "L'objet du jour"] };
const ico = t => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONE[t]}</svg>`;
const themeDe = s => THEMES.find(t => t.sujets.includes(s)) || THEMES[2];

/* ── Tous les contenus ── */
const lire = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');
const F = { window: {}, console: { warn() {} } }; createContext(F); for (const f of ['data.js', 'podcast.js', 'podcast-infos.js']) runInContext(lire(f), F);
const window = F.window, info = n => (window.EP_INFO || {})[n] || {};
const VIDES = new Set('a au aux ce ces d de des du en et l la le les leur ne on ou par pas pour qu que qui s sans se son sa ses sur un une plus chaque dans presque tout c est meme quand mais il y'.split(' '));
const slug = t => { const c = t.split(/ : | ?\? |, | sans /)[0]; if (c.split(' ').length > 4) t = c; const m = t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').split('-'), o = []; for (const w of m) { if ([...o, w].join('-').length > 62) break; o.push(w); } while (o.length > 3 && VIDES.has(o.at(-1))) o.pop(); return o.join('-'); };
const f = (type, id, date, sujet, titre, chapo, d) => ({ type, id, date, sujet, titre, chapo, d, theme: themeDe(sujet), page: `${FORMATS[type][0]}/${d.slug || slug(type === 'objet' ? d.nom : titre)}.html` });
const TOUT = [
  ...JSON.parse(lire('actus.json')).actus.filter(a => a.date <= AUJ).map(a => f('actu', 'actu-' + a.slug, a.date, a.sujet, a.titre, a.chapo, a)),
  ...window.EPISODES.filter(e => e.status === 'en ligne' && e.date <= AUJ).map(e => f('episode', 'episode-' + e.n, e.date, e.theme, e.title, e.hook, e)),
  ...window.DAYS.filter(d => d.date <= AUJ).map(d => f('chiffre', 'chiffre-' + d.date, d.date, d.theme, d.title, d.lede, d)),
  ...JSON.parse(lire('savoirs.json')).savoirs.filter(s => s.date <= AUJ).map(s => f('savoir', 'savoir-' + s.n, s.date, s.domaine, s.titre, s.chapo, s)),
  ...FICHES.filter(o => !(o.date > AUJ)).map(o => f('objet', 'objet-' + o.id, o.date || '', 'Objet', o.question, o.court, o)),
].sort((a, b) => b.date.localeCompare(a.date));
for (const x of TOUT) if (TOUT.some(y => y !== x && y.page === x.page)) x.page = x.page.replace('.html', '-' + (x.date || x.id) + '.html');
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
  if (x.type === 'actu') return `<span class="img ac"><img src="${P}img/actu/${d.slug}.webp" alt="" width="1280" height="720" loading="lazy"></span>`;
  if (x.type === 'episode') return `<span class="img ep" style="--x:${[58, 44, 50, 52][d.n % 4]}%;--y:${[-22, -8, -30, 6][d.n % 4]}%"><span class="disque"></span><span class="num">${d.n}</span><span class="onde">${onde(d.n)}</span><svg class="play" viewBox="0 0 10 10" aria-hidden="true"><path d="M1.6.6v8.8L9.2 5z"/></svg></span>`;
  if (x.type === 'chiffre') return `<span class="img ch dx" style="${dx(d)}"><span class="n" data-l="${Math.min(3, Math.floor(d.ig.big.length / 5))}">${esc(d.ig.big)}</span><span class="fiche">${petit(d)}</span></span>`;
  if (x.type === 'savoir') { const v = d.chiffre.valeur; return `<span class="img sa sv" style="${sv(d)}"><span class="n" data-l="${long(v)}">${esc(v)}</span><span class="leg">${esc(d.chiffre.legende)}</span></span>`; }
  return `<span class="img ob"><img src="${P}img/${esc(d.id)}.webp" alt="" width="1800" height="1200" loading="lazy"></span>`;
}
const meta = x => x.type === 'episode' ? `${x.d.dur}, ${(info(x.d.n).sources || []).length} sources` : x.type === 'objet' ? 'À manipuler en 3D' : quand(x.date);
const rub = x => `<span class="rub"><span class="puce f-${x.type}">${ico(x.type)}</span>${x.type === 'episode' ? 'Podcast' : FORMATS[x.type][1]}${x.type === 'objet' ? '' : `<i>${x.theme.nom}</i>`}</span>`;
/* Une seule forme d'article, quatre tailles */
const art = (x, t = 'm', o = {}) => `<article class="a ${t}"><a href="${url(x)}">${o.sans ? '' : image(x)}<span class="txt">${rub(x)}<h3>${tit(x.titre)}</h3>${o.chapo ? `<p>${esc(x.chapo)}</p>` : ''}<small>${meta(x)}</small></span></a></article>`;
const sect = (id, nom, sous, corps, lien, txt) => `<section class="sec" aria-labelledby="s-${id}"><header><h2 id="s-${id}">${id === 'suite' ? nom : `<a href="${lien}">${nom}</a>`}</h2>${sous === null ? '' : `<p>${esc(sous)}</p>`}<a href="${lien}">${txt}</a></header>${corps}</section>`;
const plats = () => (window.SHOW?.links || []).slice(0, -1).map(l => `<a href="${sur(l[1])}">${esc(l[0])}</a>`).join('');

const auHasard = (t = 'Au hasard') => `<button class="hasard"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M3 3h18v18H3zM7.800 6a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600zM16.200 14.400a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600zM12 10.200a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600z"/></svg>${t}</button>`;

/* ── La une : les actus et les quatre formats du jour, puis ce qu'on a pu rater ── */
const ecart = d => Math.round((Date.parse(AUJ) - Date.parse(d)) / 864e5);
function panneau(x) {
  const d = x.d, t = x.type, neuf = t === 'episode' ? ecart(x.date) < 3 : x.date === AUJ, v = t === 'chiffre' ? d.ig.big : t === 'savoir' ? d.chiffre.valeur : '';
  const vis = t === 'episode' ? `<span class="platine"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1.6.6v8.8L9.2 5z"/></svg></span><span class="onde">${onde(d.n)}</span>` : t === 'objet' ? `<img src="${P}img/${esc(d.id)}.webp" alt="${esc(d.nom)}, vue en coupe" width="1800" height="1200">` : `<span class="n" data-l="${v.length > 13 ? 3 : v.length > 8 ? 2 : v.length > 5 ? 1 : 0}">${esc(v)}</span>${t === 'chiffre' ? `<span class="fiche">${petit(d)}</span>` : ''}`;
  const etat = t === 'episode' ? (neuf ? 'Nouvel épisode' : 'Dernier épisode') : !x.date ? '' : neuf ? `<span data-neuf="${x.date}">Nouveau</span>` : quand(x.date);
  return `<article class="pan f-${t}${t === 'chiffre' ? ' dx clair" style="' + dx(d) : t === 'savoir' ? ' sv" style="' + sv(d) : ''}"><a class="tout" href="${url(x)}" aria-label="${esc(x.titre)}"></a><header>${ico(t)}<h2><a href="${uFormat(t)}">${FORMATS[t][1]}</a></h2>${etat ? `<span class="etat">${etat}</span>` : ''}<p>${FORMATS[t][3]}</p></header><div class="vis">${vis}</div><h3>${tit(x.titre)}</h3><p>${esc(t === 'savoir' ? d.chiffre.legende.replace(/^./, c => c.toUpperCase()) : t === 'objet' ? d.nom + ', pièce par pièce' : x.chapo)}</p>${t === 'episode' ? `<div class="act"><a class="b noir" href="${sur(d.url)}">Écouter, ${esc(d.dur)}</a><span>${(info(d.n).sources || []).length} sources</span></div>` : `<span class="go">${t === 'objet' ? 'Manipuler en 3D' : t === 'savoir' ? 'Lire le savoir' : "Lire l'explication"}</span>`}</article>`;
}
const minutes = d => Math.max(1, Math.round(JSON.stringify([d.chapo, d.essentiel, d.corps, d.faq]).split(/\s+/).length / 220));
function bandeActus() {
  const L = de('actu'), J = L.filter(x => x.date === L[0].date).slice(0, 3); if (!J.length) return '';
  return `<section class="fils f-actu" aria-labelledby="s-actu"><header><h2 id="s-actu"><a href="${uFormat('actu')}">${ico('actu')}Actualité</a></h2><p>${J[0].date === AUJ ? `<span data-neuf="${AUJ}">Aujourd'hui</span>` : quand(J[0].date)}</p><a href="${uFormat('actu')}">Toutes les actus</a></header><ul>${J.map(x => `<li><a href="${url(x)}"><img src="${P}img/actu/${x.d.slug}.webp" alt="" width="1280" height="720"><span><b>${tit(x.titre)}</b><small>${x.theme.nom}, ${minutes(x.d)} min de lecture</small></span></a></li>`).join('')}</ul></section>`;
}
function accueil() {
  const [ep, ...eps] = de('episode'), O = de('objet'), o = O[0], une = [ep, de('chiffre')[0], de('savoir')[0], o].filter(Boolean);
  const jours = [...new Set(TOUT.filter(x => x.date && x.date < AUJ && !une.includes(x)).map(x => x.date))].slice(0, 5);
  return `<header class="jourj"><h1 data-bati="${AUJ}">Aujourd'hui</h1>${auHasard("Lire n'importe quoi")}</header>${bandeActus()}<div class="pans">${une.map(panneau).join('')}</div>
  ${sect('avant', 'À rattraper', 'Les derniers chiffres, savoirs, objets et épisodes.', `<div class="jours">${jours.map(j => `<div class="j"><h3><span data-h="${j}">${jour(j, { weekday: 'long' }).replace(/^./, c => c.toUpperCase())}</span><small>${jour(j)}</small></h3>${['chiffre', 'savoir', 'objet', 'episode'].flatMap(t => TOUT.filter(x => x.date === j && x.type === t && !une.includes(x))).map(x => art(x, 's')).join('')}</div>`).join('')}</div>`, P + 'recherche.html', 'Tout voir')}
  <section class="pod" aria-labelledby="s-pod"><div class="large"><header><h2 id="s-pod"><a href="${uFormat('episode')}">${ico('episode')}Le podcast</a></h2><p>${esc(window.SHOW?.pitch)}</p></header><div class="grille q3">${eps.slice(0, 3).map(x => art(x, 'm', { chapo: 1 })).join('')}</div><p class="plats"><span>S'abonner</span>${plats()}</p></div></section>
  ${sect('objets', 'Explained', "Les objets du quotidien, décortiqués pour comprendre ce qu'ils ont dans le ventre.", `<div class="grille q4">${O.filter(x => x !== o).slice(0, 4).map(x => art(x)).join('')}</div>`, uFormat('objet'), 'Tous les objets')}
  ${sect('themes', 'Choisir un sujet', null, `<ul class="themes">${THEMES.map(t => `<li><a href="${uTheme(t)}">${t.nom}<small>${TOUT.filter(x => x.theme === t).length}</small></a></li>`).join('')}</ul>`, P + 'recherche.html', 'Rechercher')}`;
}

/* ── Une rubrique, ou une recherche ── */
const plat = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function rubrique(nom, sous, L) {
  const [a, ...R] = L; if (!a) return `<header class="titre"><h1>${esc(nom)}</h1><p>Rien pour l'instant.</p></header>`;
  return `<header class="titre"><h1>${esc(nom)}</h1><p>${esc(sous)}</p></header><div class="duo prem">${art(a, 'l', { chapo: 1 })}<div class="cote">${R.slice(0, 3).map(x => art(x, 's', { chapo: 1 })).join('')}</div></div>${R.length > 3 ? `<div class="grille q4 suite">${R.slice(3).map(x => art(x)).join('')}</div>` : ''}`;
}
const compte = n => n + (n > 1 ? ' articles' : ' article');
function recherche() {
  return `<header class="titre"><h1>Rechercher</h1><label class="champ" for="q"><span>Un mot, un sujet, un pays</span><input id="q" type="search" placeholder="Netflix, cerveau, logement…"></label></header><p id="q-n" class="nq" aria-live="polite">${compte(TOUT.length)}, du plus récent au plus ancien</p><div class="grille q4" id="q-r">${TOUT.map(x => art(x).replace('<article ', `<article data-q="${esc(plat([x.titre, x.chapo, x.sujet, x.theme.nom, FORMATS[x.type][1], FORMATS[x.type][3], x.d.nom, x.d.court, x.d.summary].filter(Boolean).join(' ')))}" `)).join('')}</div>`;
}

/* ── Un article ── */
const heure = s => [s / 3600, s / 60 % 60, s % 60].map(v => String(Math.floor(v)).padStart(2, '0')).filter((v, i) => i || v !== '00').join(':');
const paras = L => L.map(p => typeof p === 'object' ? `<h2>${tit(p.h)}</h2>` : p.startsWith('## ') ? `<h2>${esc(p.slice(3))}</h2>` : `<p>${esc(p).replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0')}</p>`).join('');
const srcs = L => L.length ? `<section class="src"><h2>${L.length} source${L.length > 1 ? 's' : ''}</h2><ul>${L.map(([t, u, d]) => `<li>${u ? `<a href="${sur(u)}">${esc(t)}</a>` : esc(t)}${d ? `<span>${esc(d)}</span>` : ''}</li>`).join('')}</ul></section>` : '';
/* Un article d'actualité : liens dans le texte, tableaux, listes */
const riche = s => esc(s).replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, (_, t, u) => `<a href="${u}">${t}</a>`).replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0');
const ancre = s => 'p-' + plat(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
const bloc = b => typeof b === 'string' ? (b.startsWith('## ') ? `<h2 id="${ancre(b.slice(3))}">${esc(b.slice(3))}</h2>` : `<p>${riche(b)}</p>`)
  : b.table ? `<figure class="tab"><table>${b.legende ? `<caption>${esc(b.legende)}</caption>` : ''}<thead><tr>${b.table[0].map(c => `<th scope="col">${riche(c)}</th>`).join('')}</tr></thead><tbody>${b.table.slice(1).map(l => `<tr>${l.map((c, i) => i ? `<td>${riche(c)}</td>` : `<th scope="row">${riche(c)}</th>`).join('')}</tr>`).join('')}</tbody></table></figure>`
  : b.liste ? `<${b.ordre ? 'ol' : 'ul'} class="pts">${b.liste.map(l => `<li>${riche(l)}</li>`).join('')}</${b.ordre ? 'ol' : 'ul'}>` : '';
function corps(x) {
  const d = x.d;
  if (x.type === 'actu') {
    const H = d.corps.filter(b => typeof b === 'string' && b.startsWith('## ')).map(b => b.slice(3));
    return `<section class="ess" aria-labelledby="ess"><h2 id="ess">L'essentiel</h2><ul>${d.essentiel.map(e => `<li>${riche(e)}</li>`).join('')}</ul></section><details class="plan"><summary>Dans cet article</summary><ol>${H.map(h => `<li><button data-va="${ancre(h)}">${esc(h)}</button></li>`).join('')}</ol></details>${d.corps.map(b => (d.infographie && b === '## ' + d.infographie.avant ? `<figure class="info"><img src="${P}img/actu/${d.slug}-info.webp" alt="${esc(d.infographie.alt)}" width="1200" height="675" loading="lazy"></figure>` : '') + bloc(b)).join('')}<section class="faq"><h2>Les questions qu'on se pose</h2>${d.faq.map(([q, r]) => `<h3>${esc(q)}</h3><p>${riche(r)}</p>`).join('')}</section><p class="note">${d.tendance.volume ? `Pourquoi ce sujet ? Parce que « ${esc(d.tendance.recherche)} » faisait partie des recherches en hausse sur Google en France : ${esc(d.tendance.volume)}, relevé du ${esc(d.tendance.releve)}.` : 'Pourquoi ce sujet ? Google Trends France n\'était pas consultable au moment de l\'écriture : il a été choisi dans l\'actualité du jour, pour ce qu\'il change dans la vie des gens.'} Article écrit avec une IA à partir des sources ci-dessous.</p>` + srcs(d.sources);
  }
  if (x.type === 'chiffre') return paras(d.prose || []) + `<p class="note">${esc(d.caveat || '')}</p>` + srcs((d.sources || []).map(s => [s.t, s.u, s.d])) + `<p class="note" style="margin-top:22px">Ce chiffre vient de <a href="${LIENS.chiffre}">Datactu</a>.</p>`;
  if (x.type === 'savoir') {
    const t = { court: "L'essentiel", detaille: 'Le détail', analyse: "L'analyse" }, K = Object.keys(t), min = k => Math.max(1, Math.round([].concat(d[k]).join(' ').split(/\s+/).length / 200)) + ' min', H = k => [].concat(d[k]).filter(p => p.startsWith('## '));
    return `<div class="som">${K.map((k, i) => `<div data-som="${k}"${i ? ' hidden' : ''}>${H(k).length ? `<p>Dans ce texte</p><ol>${H(k).map((p, n) => `<li><button data-sec="${n}">${esc(p.slice(3))}</button></li>`).join('')}</ol>` : ''}</div>`).join('')}</div><div class="corps"><div class="niv" role="group" aria-label="Niveau de lecture">${K.map((k, i) => `<button data-n="${k}" aria-pressed="${!i}">${t[k]} <small>${min(k)}</small></button>`).join('')}</div>` + K.map((k, i) => `<div class="texte" id="n-${k}"${i ? ' hidden' : ''}>${paras([].concat(d[k]))}</div>`).join('') + srcs((d.sources || []).map(s => [s.titre, s.url, s.media])) + '</div>';
  }
  if (x.type === 'episode') { const I = info(d.n), C = I.chapters || []; return `<p class="act"><a class="b" href="${sur(d.url)}">Écouter l'épisode</a></p><p>${esc(d.summary)}</p>${C.length ? `<h2>Au programme</h2><ol class="chap">${C.map(c => `<li><time>${heure(c[0])}</time><span>${esc(c[1])}</span></li>`).join('')}</ol>` : ''}<h2>Où l'écouter</h2><p class="plats">${plats()}</p>` + srcs((I.sources || []).map(s => [s.t, s.u, [s.a, s.e, s.d && String(s.d).slice(0, 4)].filter(Boolean).join(', ')])); }
  return '';
}
/* Le chiffre, présenté comme sur Datactu : couleur du jour, titre affiche, fiche avec le graphique interactif */
const sain = v => typeof v === 'string' ? v.replace(/</g, '‹').replace(/>/g, '›') : Array.isArray(v) ? v.map(sain) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, y]) => [k, k === 'u' && typeof y === 'string' ? sur(y) : sain(y)])) : v;
function champ(x, seul) {
  const d = x.d, f = FORMATS.chiffre, T = seul ? 'h1' : 'h2';
  return `<section class="dx champ-dx bord" style="${dx(d)}"><div class="large"><p class="fil">${seul ? `<a href="${uFormat('chiffre')}"><span class="puce">${ico('chiffre')}</span>${f[1]}</a>` : `<span class="puce">${ico('chiffre')}</span><b>${f[1]}</b> ${f[3]}`}<a href="${uTheme(x.theme)}">${x.theme.nom}</a><span class="quand">${seul ? 'Publié le ' + jour(x.date, { day: 'numeric', month: 'long', year: 'numeric' }) : quand(x.date)}</span></p>
<div class="hero-grid"><div class="intro"><p><span class="chip">${esc(d.src[0])}</span></p><${T} class="h1">${seul ? tit(x.titre) : `<a href="${url(x)}">${tit(x.titre)}</a>`}</${T}><p class="lede">${esc(d.lede)}</p><div class="readout" id="readout">${(d.ig.ro || []).map(r => `<div class="ro"><span class="v">${esc(r[0])}</span><span class="l">${esc(r[1])}</span></div>`).join('')}</div><p class="ro-year" id="roYear"></p>${seul ? '' : `<p><a class="suivre" href="${url(x)}">Lire l'explication</a></p>`}</div>
<div class="sheet"><div class="sheet-top"><div class="seg" id="seg" role="group" aria-label="Vue du graphique"></div><div class="legend" id="legend"></div></div><div class="chart" id="chart" tabindex="0"></div><div class="tip" id="tip" role="status"></div><div class="hint"><span id="hint"></span><button class="linkbtn" id="tblBtn" aria-expanded="false">Voir les données</button></div><div class="table-wrap" id="tbl"></div></div></div></div><i id="graphique" hidden></i></section><script type="application/json" id="jour">${JSON.stringify(sain({ kind: d.kind, title: d.title, ig: { ro: d.ig.ro }, data: d.data })).replace(/</g, '\\u003c')}</script>`;
}
const carte = x => `<a class="card" href="${url(x)}" style="${dx(x.d)}"><span class="cb"><span class="cd">${quand(x.date)}, ${esc(x.d.theme.toLowerCase())}</span><span class="ct">${tit(x.titre)}</span></span>${petit(x.d)}<span class="cs">${esc(x.d.src[0])}, ${esc(x.d.card)}</span></a>`;
const filChiffres = L => `<h1 class="cache">Datactu, le chiffre du jour</h1>${champ(L[0])}<section class="dx fil-dx bord"><div class="large"><div class="tete"><h2>Déjà parus</h2><p>Un chiffre par jour, toujours tiré d'une source officielle</p></div><div class="arch-grid">${L.slice(1).map(carte).join('')}</div></div></section>`;

/* Le savoir, imprimé dans la couleur de son sujet, avec son chiffre en guise d'image */
function bandeau(x, seul) {
  const d = x.d, f = FORMATS.savoir, T = seul ? 'h1' : 'h2', v = d.chiffre.valeur;
  return `<section class="sv bandeau bord" style="${sv(d)}"><div class="large"><p class="fil">${seul ? `<a href="${uFormat('savoir')}"><span class="puce">${ico('savoir')}</span>${f[1]}</a>` : `<span class="puce">${ico('savoir')}</span><b>${f[1]}</b> ${f[3]}`}<a href="${uTheme(x.theme)}">${x.theme.nom}</a><span class="quand">${seul ? 'Publié le ' + jour(x.date, { day: 'numeric', month: 'long', year: 'numeric' }) : quand(x.date)}</span></p>
<div class="affiche"><div><p class="numero"><b>N°&nbsp;${d.n}</b><span>${esc(d.domaine)}</span></p><${T} class="h1">${seul ? tit(x.titre) : `<a href="${url(x)}">${tit(x.titre)}</a>`}</${T}><p class="chapo">${esc(x.chapo)}</p>${seul ? '' : `<p><a class="suivre" href="${url(x)}">Lire le savoir</a></p>`}</div><div class="chif"><span>Le chiffre</span><b class="n" data-l="${long(v)}">${esc(v)}</b><p>${esc(d.chiffre.legende)}</p></div></div></div></section>`;
}
const filSavoirs = L => `<h1 class="cache">Un savoir par jour</h1>${bandeau(L[0])}<section class="sv parus"><h2>Les numéros parus</h2><ul>${L.slice(1).map(x => `<li class="sv" style="${sv(x.d)}"><a href="${url(x)}"><span class="disque">${x.d.n}</span><span><b>${tit(x.titre)}</b><small>${esc(x.d.domaine)}</small></span>${quand(x.date)}</a></li>`).join('')}</ul></section>`;

/* L'objet, sur la planche d'Explained : modèle 3D à manipuler, étapes, pièces */
const PLANCHE = lire('planche.html');
function planche(x) {
  const d = x.d, i = FICHES.indexOf(d), s = FICHES[(i + 1) % FICHES.length], xs = TOUT.find(y => y.d === s);
  return `<div class="ex planche bord" id="ex" data-objet="${d.id}" style="--obj:${d.couleur}">${PLANCHE}<article class="lecture"><p class="fil"><a href="${uFormat('objet')}"><span class="puce">${ico('objet')}</span>${FORMATS.objet[1]}</a></p><h1 id="titre">${tit(d.nom)}</h1><p id="question">${tit(d.question)}</p><p id="court">${esc(d.court)}</p>
<h2>Étape par étape</h2><ol id="etapes">${d.etapes.map((e, k) => `<li><button id="etape-${k}" data-i="${k}"><b>${esc(e.titre)}</b><span>${esc(e.txt)}</span></button></li>`).join('')}</ol><div id="texte">${d.texte.map(([a, b]) => `<section><h3>${esc(a)}</h3><p>${esc(b)}</p></section>`).join('')}</div>
<h2>Les pièces</h2><ul id="pieces">${Object.entries(d.pieces).map(([id, p]) => `<li><button id="piece-${id}" data-p="${id}" aria-pressed="false"><b>${esc(p[0])}</b><span>${esc(p[1])}</span></button></li>`).join('')}</ul><h2>Sources</h2><ul id="sources">${d.sources.map(([n, u]) => `<li><a href="${sur(u)}">${esc(n)}</a></li>`).join('')}</ul><p class="note">Modèles simplifiés pour montrer le mécanisme : couleurs et proportions sont adaptées.</p>
<a id="suite" href="${url(xs)}" style="--c:${s.couleur}"><small>Objet suivant</small><b>${tit(s.nom)}</b><span>${tit(s.question)}</span></a></article></div>`;
}
function article(x) {
  const loin = y => Math.abs(Date.parse(y.date || '2026-12-22') - Date.parse(x.date || '2026-12-22')) + (y.date > x.date ? 1 : 0), pres = L => L.filter(y => y !== x).sort((a, b) => loin(a) - loin(b));
  const meme = pres(TOUT.filter(y => y.theme === x.theme && y.type !== x.type)).slice(0, 2), suite = [...meme, ...pres(TOUT.filter(y => y.type === x.type))].slice(0, 4), f = FORMATS[x.type];
  const aussi = sect('suite', 'À lire aussi', '', `<div class="grille q4">${suite.map(y => art(y)).join('')}</div>`, uFormat(x.type), { actu: 'Toutes les actus', episode: 'Tous les épisodes', chiffre: 'Tous les chiffres', savoir: 'Tous les savoirs', objet: 'Tous les objets' }[x.type]).replace('</header>', auHasard() + '</header>');
  if (x.type === 'chiffre') return champ(x, 1) + `<section class="dx lire-dx bord" style="${dx(x.d)}"><div class="large deux"><h2>Ce que dit ce chiffre</h2><div class="corps">${corps(x)}</div></div></section>` + aussi;
  if (x.type === 'savoir') return bandeau(x, 1) + `<section class="sv lire-sv" style="${sv(x.d)}">${corps(x)}</section>` + aussi;
  if (x.type === 'objet') return planche(x) + aussi;
  if (x.type === 'actu') { const d = x.d; return `<article class="page"><header class="art"><p class="fil"><a href="${uFormat('actu')}"><span class="puce f-actu">${ico('actu')}</span>${f[1]}</a><a href="${uTheme(x.theme)}">${x.theme.nom}</a></p><h1>${tit(x.titre)}</h1><p class="chapo">${esc(x.chapo)}</p><p class="date">Par la rédaction de N'importe quoi. Publié le <time datetime="${stamp(d.date, d.heure)}">${jour(d.date, { day: 'numeric', month: 'long', year: 'numeric' })} à ${d.heure.replace(':', '\u00a0h\u00a0')}</time>${d.maj ? `, mis à jour le <time datetime="${stamp(...d.maj.split(' '))}">${jour(d.maj.split(' ')[0])} à ${d.maj.split(' ')[1].replace(':', '\u00a0h\u00a0')}</time>` : ''}. ${minutes(d)} min de lecture.</p></header><figure class="grand"><img class="couv" src="${P}img/actu/${d.slug}.webp" alt="${esc(d.photo.alt)}" width="1280" height="720"><figcaption>${esc(d.photo.legende)} Photo : <a href="${sur(d.photo.page)}">${esc(d.photo.auteur)}, ${esc(d.photo.licence)}</a></figcaption></figure><div class="corps actu" id="corps">${corps(x)}</div></article>${aussi}`; }
  return `<div class="page"><header class="art"><p class="fil"><a href="${uFormat(x.type)}"><span class="puce f-${x.type}">${ico(x.type)}</span>${f[1]}</a><a href="${uTheme(x.theme)}">${x.theme.nom}</a></p><h1>${tit(x.titre)}</h1><p class="chapo">${esc(x.chapo)}</p><p class="date">${x.date && x.type !== 'objet' ? (x.type === 'episode' ? `Épisode ${x.d.n}, ` : '') + (x.type === 'episode' ? 'publié le ' : 'Publié le ') + jour(x.date, { day: 'numeric', month: 'long', year: 'numeric' }) + (x.type === 'episode' ? ', ' + x.d.dur : '') : 'Explained, planche ' + (FICHES.indexOf(x.d) + 1) + ' sur ' + FICHES.length}</p></header><figure class="grand">${image(x)}</figure><div class="corps" id="corps">${corps(x)}</div></div>${aussi}`;
}

/* ── L'heure de Paris, avec son décalage, pour les moteurs ── */
const stamp = (d, h = '08:00') => { const t = new Date(`${d}T${h}:00Z`), z = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Paris', timeZoneName: 'longOffset' }).formatToParts(t).find(p => p.type === 'timeZoneName').value.replace('GMT', '') || '+00:00'; return `${d}T${h}:00${z}`; };


/* Mentions légales : reprises de datactu.fr, même éditeur, même hébergeur */
const lien = (t, u) => `[${t}](${u})`;
const mentions = () => `<div class="page"><header class="art"><h1>Mentions légales</h1><p class="date">Mises à jour le 24 décembre 2026.</p></header><div class="corps">${['## Éditeur', "N'importe quoi est un site personnel, édité à titre non professionnel. Il rassemble des articles d'actualité, le podcast N'importe quoi, Datactu, Un savoir par jour et Explained. Il ne vend rien et n'affiche pas de publicité.", "Comme le permet la loi n° 2004-575 du 21 juin 2004 pour la confiance dans l'économie numérique (LCEN), l'éditeur a choisi de rester anonyme. Ses informations d'identification ont été communiquées à l'hébergeur ci-dessous.", 'CONTACT', '## Hébergeur', "GitHub, Inc. (service GitHub Pages), 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis. Téléphone : +1 877 448 4820. " + lien('pages.github.com', 'https://pages.github.com') + '.', '## Articles et intelligence artificielle', "Les articles d'actualité sont recherchés et rédigés avec une intelligence artificielle, Claude, d'Anthropic. Leurs sources sont citées et liées en bas de page.", "Une erreur, un droit de réponse ? Écrivez à l'adresse de contact en indiquant l'article. La correction est datée et affichée.", '## Photos et images', "Les photos de Une viennent de banques d'images libres (Unsplash, Pixabay, Wikimedia Commons). L'auteur et la licence sont indiqués sous chaque photo, qui peut avoir été recadrée. Une photo d'illustration est signalée comme telle. Les infographies, les graphiques et les modèles 3D sont faits pour le site.", "Les marques citées appartiennent à leurs propriétaires. Elles apparaissent pour informer, sans partenariat.", '## Réutiliser les contenus', "Les textes, graphiques, modèles et épisodes sont la propriété de leur auteur. Une courte citation avec un lien est la bienvenue. Pour une reprise plus longue, écrivez à l'adresse de contact.", '## Données personnelles', "Le site ne demande aucun compte, n'utilise aucun cookie publicitaire ni de mesure d'audience, et ne collecte aucune donnée personnelle. Le seul réglage gardé en mémoire, sur votre appareil, est le mode jour ou nuit.", "Comme tout serveur web, celui de l'hébergeur reçoit l'adresse IP des visiteurs pour afficher les pages. Les polices viennent de Google Fonts et le moteur 3D de jsDelivr : ces services reçoivent aussi cette adresse. Les liens vers les réseaux sociaux et les plateformes d'écoute mènent à des sites qui ont leurs propres règles.", lien('Confidentialité chez GitHub', 'https://docs.github.com/fr/site-policy/privacy-policies/github-general-privacy-statement') + ', ' + lien('chez Google Fonts', 'https://developers.google.com/fonts/faq/privacy') + ', ' + lien('chez jsDelivr', 'https://www.jsdelivr.com/terms/privacy-policy-jsdelivr-net') + '.', '## Responsabilité', "Les informations sont vérifiées auprès de plusieurs sources, mais une erreur reste possible. Les articles de santé, de droit ou d'argent informent : ils ne remplacent pas l'avis d'un professionnel."].map(bloc).join('').replace('<p>CONTACT</p>', '<p>Contact : <a href="mailto:contact@datactu.fr">contact@datactu.fr</a></p>')}</div></div>`;

/* ── L'habillage commun ── */
const court = (t, n) => { t = String(t).replace(/\s+/g, ' ').trim(); return t.length <= n ? t : t.slice(0, t.lastIndexOf(' ', n - 1)).replace(/[,;:.]$/, '') + '…'; };
function habiller({ titre, desc, vue, actif = '', x, chemin }) {
  const t = titre ? esc(titre) + " | N'importe quoi" : "N'importe quoi", d = esc(court(desc, 155));
  const im = x?.type === 'actu' ? [`${BASE || '..'}/img/actu/${x.d.slug}.webp`] : [], ici = BASE && BASE + '/' + chemin.replace(/index\.html$/, '');
  const ld = x?.type === 'objet' ? '' : x?.type === 'actu' ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'NewsArticle', headline: x.titre, description: x.d.desc, datePublished: stamp(x.date, x.d.heure), dateModified: x.d.maj ? stamp(...x.d.maj.split(' ')) : stamp(x.date, x.d.heure), inLanguage: 'fr', articleSection: x.theme.nom, keywords: x.d.tendance.recherche, isAccessibleForFree: true, image: im, author: { '@type': 'Organization', name: "La rédaction de N'importe quoi" }, publisher: { '@type': 'Organization', name: "N'importe quoi", ...(BASE && { url: BASE + '/', logo: { '@type': 'ImageObject', url: BASE + '/icones/icone-512.png', width: 512, height: 512 } }) }, ...(ici && { mainEntityOfPage: ici }), citation: x.d.sources.map(s => s[1]) }).replace(/</g, '\\u003c')}</script>\n` : x && x.date ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': x.type === 'episode' ? 'PodcastEpisode' : 'Article', [x.type === 'episode' ? 'name' : 'headline']: x.titre, datePublished: x.date, description: x.chapo, inLanguage: 'fr', ...(x.type === 'episode' ? { url: x.d.url, partOfSeries: { '@type': 'PodcastSeries', name: "N'importe quoi" } } : { articleSection: x.theme.nom, publisher: { '@type': 'Organization', name: "N'importe quoi" } }) }).replace(/</g, '\\u003c')}</script>\n` : '';
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t}</title>
${P || titre ? '' : `<meta name="claude:search" content="N'importe quoi, un média en ligne : à la une, trois articles d'actualité par jour tirés de Google Trends, le dernier épisode du podcast d'enquête, puis Datactu (le chiffre du jour), Un savoir par jour et Explained (des objets à manipuler en 3D). Rubriques par thème (économie, politique, société, santé, sciences, nature, histoire, culture), une page par article avec ses sources, recherche. Illustrations tirées des données, titres condensés, un orange vif, mode jour, nuit ou système.">\n`}<meta name="description" content="${d}">
<meta property="og:title" content="${titre ? esc(titre) : "N'importe quoi"}"><meta property="og:description" content="${d}"><meta property="og:type" content="${x ? 'article' : 'website'}"><meta property="og:site_name" content="N'importe quoi">
<link rel="icon" href="${P}icones/icone-48.png" sizes="48x48" type="image/png"><link rel="icon" href="${P}icones/icone.svg" sizes="any" type="image/svg+xml"><link rel="apple-touch-icon" href="${P}icones/icone-180.png"><link rel="manifest" href="${P}icones/site.webmanifest">
<meta name="robots" content="max-image-preview:large">
${ici ? `<link rel="canonical" href="${ici}"><meta property="og:url" content="${ici}"><link rel="alternate" type="application/rss+xml" title="N'importe quoi, l'actualité" href="${BASE}/flux.xml">\n` : ''}${im.length ? `<meta property="og:image" content="${im[0]}"><meta property="og:image:width" content="1280"><meta property="og:image:height" content="720"><meta property="og:image:alt" content="${esc(x.d.photo.alt)}"><meta name="twitter:card" content="summary_large_image"><meta property="article:published_time" content="${stamp(x.date, x.d.heure)}">\n` : ''}${ld}<script>try{var m=localStorage.getItem('nq-theme');if(m)document.documentElement.dataset.mode=m}catch(e){}</script>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=League+Gothic&family=Big+Shoulders+Display:wght@800&family=Gloock&family=Golos+Text:wght@400..700${x?.type === 'savoir' ? '&family=Literata:opsz,wght@7..72,400..700' : ''}${x?.type === 'objet' ? '&family=National+Park:wght@400..700' : ''}&display=swap" rel="stylesheet">
<link href="${P}style.css" rel="stylesheet">
</head>
<body data-racine="${P}"${actif === 'chiffre' && !x ? ' class="nu"' : ''}>
<header class="large mat"><p id="date"></p><a class="logo" href="${P}index.html">N'importe quoi</a><div class="droite"><div id="theme" role="group" aria-label="Thème"><button data-m="light">Jour</button><button data-m="dark">Nuit</button><button data-m="">Système</button></div></div></header>
<div class="nav"><div class="large"><nav id="nav" aria-label="Formats"><a href="${P}index.html"${actif === 'une' ? ' aria-current="page"' : ''}>Aujourd'hui</a>${Object.entries(FORMATS).map(([t, f]) => `<a class="f-${t}" href="${uFormat(t)}"${actif === t ? ' aria-current="page"' : ''}>${ico(t)}<span class="long">${f[1]}</span><span class="bref">${f[2]}</span></a>`).join('')}</nav>${actif === 'une' ? '' : auHasard()}<a class="loupe" href="${P}recherche.html" aria-label="Rechercher"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="7"/><path d="M16 16l5.5 5.5"/></svg></a></div></div>
<main id="vue">${vue()}</main>
<footer><div class="large"><div><p class="grosse">On parle de tout. Jamais sans sources.</p></div><div><b>Formats</b><ul><li><a href="${uFormat('actu')}">Actualité</a></li><li><a href="${uFormat('episode')}">Le podcast</a></li><li><a href="${uFormat('chiffre')}">Datactu</a></li><li><a href="${uFormat('savoir')}">Un savoir par jour</a></li><li><a href="${uFormat('objet')}">Explained</a></li><li><a href="${P}mentions-legales.html">Mentions légales</a></li></ul></div><div><b>Écouter</b><ul><li><a href="https://open.spotify.com/show/3IyTiTmLybOb2QWcEpgfv9">Spotify</a></li><li><a href="https://podcasts.apple.com/fr/podcast/n-importe-quoi/id6846535528">Apple Podcasts</a></li><li><a href="https://smartlink.ausha.co/n-importe-quoi">Toutes les plateformes</a></li></ul></div><div><b>Suivre</b><ul><li><a href="https://www.instagram.com/dataactu/">Instagram</a></li><li><a href="https://www.tiktok.com/@datactu">TikTok</a></li><li><a href="https://www.youtube.com/@npquoipodcast">YouTube</a></li></ul></div></div></footer>
<script src="${P}pages.js"></script><script src="${P}site.js"></script>${actif === 'chiffre' ? `<script src="${P}graphique.js"></script>` : ''}${x?.type === 'objet' ? `
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"}}</script><script type="module" src="${P}objet3d/app.js"></script>` : ''}
</body>
</html>
`;
}

/* ── Écriture ── */
const S = new URL('./site/', import.meta.url); rmSync(S, { recursive: true, force: true });
for (const d of ['', 'img', 'atelier', 'themes', ...Object.values(FORMATS).map(f => f[0])]) mkdirSync(new URL(d + '/', S), { recursive: true });
const ecrire = (chemin, o) => { P = chemin.includes('/') ? '../' : ''; writeFileSync(new URL(chemin, S), habiller({ ...o, chemin })); };
ecrire('index.html', { desc: "Trois actus, un chiffre et un savoir par jour, un podcast d'enquête et des objets expliqués. On parle de tout, jamais sans sources.", vue: accueil, actif: 'une' });
ecrire('recherche.html', { titre: 'Rechercher', desc: "Tous les épisodes, chiffres, savoirs et objets de N'importe quoi.", vue: recherche });
ecrire('mentions-legales.html', { titre: 'Mentions légales', desc: "Éditeur, hébergeur, contact, crédits photo et données personnelles du site N'importe quoi.", vue: mentions });
for (const x of TOUT) ecrire(x.page, { titre: x.d.seo || x.titre, desc: x.d.desc || x.chapo, vue: () => article(x), actif: x.type, x });
for (const [t, f] of Object.entries(FORMATS)) { const L = de(t), p = t === 'episode'; ecrire(f[0] + '.html', { titre: p ? f[1] : f[1] + ', ' + f[3][0].toLowerCase() + f[3].slice(1), desc: { actu: "Trois articles d'actualité par jour sur ce que la France cherche sur Google : les faits, les chiffres, ce qu'on ne sait pas encore, et toutes les sources.", episode: window.SHOW.pitch, chiffre: 'Chaque jour, un chiffre tiré de données publiques, expliqué et sourcé.', savoir: 'Chaque jour, un savoir de culture générale tiré de travaux de recherche.', objet: 'Des objets du quotidien décortiqués en 3D, pièce par pièce, pour comprendre comment ils marchent.' }[t], actif: t, vue: () => t === 'chiffre' ? filChiffres(L) : t === 'savoir' ? filSavoirs(L) : rubrique(f[1], p ? window.SHOW.pitch : { actu: "Les trois sujets que la France cherche le plus ce matin, expliqués et sourcés.", savoir: 'Chaque jour, un savoir de culture générale tiré de travaux de recherche.', objet: "Les objets du quotidien, décortiqués pour comprendre ce qu'ils ont dans le ventre." }[t], L) + (p ? `<p class="plats seuls"><span>S'abonner</span>${plats()}</p>` : '') }); }
for (const t of THEMES) { const L = TOUT.filter(x => x.theme === t); ecrire(`themes/${t.id}.html`, { titre: t.nom, desc: `${t.nom} : épisodes, chiffres et savoirs, tous sourcés.`, vue: () => rubrique(t.nom, compte(L.length), L) }); }
writeFileSync(new URL('pages.js', S), 'window.PAGES=' + JSON.stringify(TOUT.map(x => x.page)) + ';\n');
for (const f of ['style.css', 'site.js', 'graphique.js', 'geo.js', 'data.js', 'podcast.js', 'podcast-infos.js', 'savoirs.json', 'actus.json']) if (existsSync(new URL('./' + f, import.meta.url))) cpSync(new URL('./' + f, import.meta.url), new URL(f, S));
if (existsSync(new URL('./icones/', import.meta.url))) cpSync(new URL('./icones/', import.meta.url), new URL('icones/', S), { recursive: true });
if (existsSync(new URL('./img/', import.meta.url))) cpSync(new URL('./img/', import.meta.url), new URL('img/', S), { recursive: true });
console.log(TOUT.length + ' articles,', TOUT.length + 2 + Object.keys(FORMATS).length + THEMES.length + 1, 'pages');
if (existsSync(new URL('./objet3d/', import.meta.url))) { cpSync(new URL('./objet3d/', import.meta.url), new URL('objet3d/', S), { recursive: true }); }
mkdirSync(new URL('objet3d/', S), { recursive: true }); cpSync(new URL('./textes.js', import.meta.url), new URL('objet3d/textes.js', S));

/* ── Pour les moteurs, dès que le site a une adresse publique ── */
if (BASE) {
  const x8 = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), A = de('actu'), rec = A.filter(x => Date.now() - Date.parse(stamp(x.date, x.d.heure)) < 2 * 864e5), ec = (f, t) => writeFileSync(new URL(f, S), t);
  ec('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${BASE}/sitemap.xml\nSitemap: ${BASE}/sitemap-actus.xml\n`);
  ec('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['', 'mentions-legales.html', ...Object.values(FORMATS).map(f => f[0] + '.html'), ...THEMES.map(t => `themes/${t.id}.html`)].map(p => `<url><loc>${BASE}/${p}</loc></url>`).join('')}${TOUT.map(x => `<url><loc>${BASE}/${x.page}</loc>${x.date ? `<lastmod>${x.d.maj ? x.d.maj.split(' ')[0] : x.date}</lastmod>` : ''}</url>`).join('')}</urlset>\n`);
  ec('sitemap-actus.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">${rec.map(x => `<url><loc>${BASE}/${x.page}</loc><news:news><news:publication><news:name>N'importe quoi</news:name><news:language>fr</news:language></news:publication><news:publication_date>${stamp(x.date, x.d.heure)}</news:publication_date><news:title>${x8(x.titre)}</news:title></news:news></url>`).join('')}</urlset>\n`);
  ec('flux.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>N'importe quoi, l'actualité</title><link>${BASE}/actus.html</link><description>Trois articles par jour, sourcés.</description><language>fr</language>${A.slice(0, 30).map(x => `<item><title>${x8(x.titre)}</title><link>${BASE}/${x.page}</link><guid>${BASE}/${x.page}</guid><pubDate>${new Date(stamp(x.date, x.d.heure)).toUTCString()}</pubDate><description>${x8(x.d.desc)}</description></item>`).join('')}</channel></rss>\n`);
}

/* ── L'atelier : tout ce qu'il faut pour refaire le site ailleurs, et l'empreinte de chaque fichier pour ne renvoyer que ce qui a changé ── */
const ici = f => new URL('./' + f, import.meta.url), sources = ['construire.mjs', 'mini.mjs', 'textes.js', 'planche.html', 'style.css', 'site.js', 'couvertures.py', 'vignette.py', 'verifier.py', 'MODE-D-EMPLOI.md', 'titre.ttf'];
writeFileSync(new URL('atelier/atelier.json', S), JSON.stringify(Object.fromEntries(sources.map(f => [f, readFileSync(ici(f)).toString('base64')]))));
const sha = u => createHash('sha256').update(readFileSync(u)).digest('hex'), parcours = d => readdirSync(new URL(d, S), { withFileTypes: true }).flatMap(e => e.isDirectory() ? parcours(d + e.name + '/') : [d + e.name]);
const EMP = 'atelier/empreintes.json', avant = existsSync(ici('empreintes.json')) ? JSON.parse(readFileSync(ici('empreintes.json'))) : {}, main = Object.fromEntries(parcours('./').map(f => f.slice(2)).filter(f => f !== EMP).sort().map(f => [f, sha(new URL(f, S))]));
writeFileSync(new URL(EMP, S), JSON.stringify({ ...avant, ...main })); // un fichier absent ici (3D, cartes) reste tel quel en ligne
const change = [...Object.keys(main).filter(f => main[f] !== avant[f]), EMP]; writeFileSync(ici('a-publier.json'), JSON.stringify(change.map(f => ({ as: f, path: fileURLToPath(new URL(f, S)) }))));
console.log(change.length + ' fichiers à envoyer (liste dans a-publier.json)');
