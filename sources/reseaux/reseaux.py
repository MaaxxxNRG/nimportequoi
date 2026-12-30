# Les visuels du jour pour les réseaux. Usage : python3 reseaux.py AAAA-MM-JJ [--controle] [--seul datactu] [--atelier DOSSIER] [--sortie DOSSIER]
# Sort dans <sortie>/AAAA-MM-JJ/ : slide-1.jpg…slide-N.jpg, story.jpg, carrousel.pdf, savoir-1.jpg à savoir-4.jpg, explained-1.jpg à explained-4.jpg. --controle : seulement les slides Datactu, dans ./controle.
# Demande playwright, pillow, node, et three@0.170.0 (installé tout seul dans l'atelier) pour montrer les étapes d'Explained. Les polices sont dans ./polices (licence OFL).
import base64, html, io, json, os, re, shutil, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright
from PIL import Image
ICI = os.path.dirname(os.path.abspath(__file__)); A = sys.argv[1:]
opt = lambda n, d: A[A.index(n) + 1] if n in A else d
JOUR = A[0]; CTRL = '--controle' in A; ATELIER = os.path.abspath(opt('--atelier', os.path.join(ICI, '..')))
SORTIE = os.path.join(os.path.abspath(opt('--sortie', os.path.join(ATELIER, 'controle' if CTRL else 'ig'))), JOUR); os.makedirs(SORTIE, exist_ok=True)
if not re.fullmatch(r'\d{4}-\d\d-\d\d', JOUR): sys.exit('date attendue : AAAA-MM-JJ')
b64 = lambda f: base64.b64encode(open(f, 'rb').read()).decode()
POL = [('Big Shoulders Display', 800, 'big-shoulders-display-800'), ('Golos Text', 400, 'golos-text-400'), ('Golos Text', 500, 'golos-text-500'), ('Golos Text', 700, 'golos-text-700'), ('Gloock', 400, 'gloock-400'), ('Literata', 400, 'literata-400'), ('National Park', 400, 'national-park-400'), ('National Park', 700, 'national-park-700'), ('League Gothic', 400, 'league-gothic-400')]
FONTES = ''.join(f"@font-face{{font-family:'{n}';font-weight:{w};src:url(data:font/woff2;base64,{b64(os.path.join(ICI, 'polices', f + '.woff2'))}) format('woff2')}}" for n, w, f in POL)
# Les contenus du jour, lus comme le fait le générateur du site
LIRE = r"""
import { readFileSync as r } from 'node:fs'; import vm from 'node:vm'; import { join } from 'node:path'; import { pathToFileURL } from 'node:url';
const [D, J] = process.argv.slice(2), k = { window: {}, console: { warn() {} } }; vm.createContext(k); vm.runInContext(r(join(D, 'data.js'), 'utf8'), k);
const { FICHES } = await import(pathToFileURL(join(D, 'textes.js')));
const c = r(join(D, 'construire.mjs'), 'utf8'), l = n => c.split('\n').find(x => x.startsWith('const ' + n + ' = ')), m = { console }; vm.createContext(m);
vm.runInContext(["const plat = s => String(s).toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '');", l('TOILES'), l('sv')].join('\n') + '\nthis.sv = sv;', m);
const T = Object.fromEntries([...r(join(D, 'style.css'), 'utf8').matchAll(/--(c\d+):(#[0-9a-f]{6})/g)].map(x => [x[1], x[2]]));
vm.runInContext([l('VIDES'), l('slug')].join('\n') + '\nthis.slug = slug;', m);
let titres = {}; try { titres = JSON.parse(r(join(D, 'titres.json'), 'utf8')).chiffres || {}; } catch {}
const ch = k.window.DAYS.find(x => x.date === J), fini = t => titres[J]?.titre || t;
const s = JSON.parse(r(join(D, 'savoirs.json'), 'utf8')).savoirs.find(x => x.date === J), o = FICHES.find(x => x.date === J);
console.log(JSON.stringify({ chiffre: ch || null, infos: { datactu: ch && { sujet: fini(ch.title), coul: ch.field[0], page: `chiffres/${ch.slug || titres[J]?.slug || m.slug(ch.title)}.html` }, savoir: s && { sujet: s.titre, coul: T[m.sv(s).match(/c\d+/)[0]], page: `savoirs/${s.slug || m.slug(s.titre)}.html` }, explained: o && { sujet: o.question, coul: o.couleur, page: `objets/${m.slug(o.nom)}.html` } }, savoir: s ? { n: s.n, domaine: s.domaine, titre: s.titre, valeur: s.chiffre.valeur, legende: s.chiffre.legende, court: s.court, sources: s.sources.map(x => x.media), coul: T[m.sv(s).match(/c\d+/)[0]] } : null, objet: o ? { id: o.id, nom: o.nom, question: o.question, court: o.court, couleur: o.couleur, etapes: o.etapes.map(e => ({ t: e.t, titre: e.titre, txt: e.txt })), sources: o.sources.map(x => x[0]) } : null }));
"""
with tempfile.TemporaryDirectory() as tmp:
    f = os.path.join(tmp, 'lire.mjs'); open(f, 'w').write(LIRE); q = subprocess.run(['node', f, ATELIER, JOUR], capture_output=True, text=True)
    if q.returncode: sys.exit('lecture impossible : ' + q.stderr[-800:])
X = json.loads(q.stdout); SEUL = opt('--seul', '')
if SEUL == 'datactu': X['savoir'] = X['objet'] = None; X['infos'] = {'datactu': X['infos'].get('datactu')}  # depuis le 30 décembre 2026, le savoir et Explained passent en vidéo
V = os.path.join(ICI, 'visuels.json'); V = json.load(open(V, encoding='utf-8')).get(JOUR, {}) if os.path.exists(V) else {}
for k in ('savoir', 'objet'):
    if X[k]: X[k].update(V.get(k, {}))
esc = lambda s: html.escape(re.sub(r' ([?!:;»%€])', '\u00a0\\1', str(s)).replace('« ', '«\u00a0'))
tit = lambda s: re.sub(r'[^\s<>&;]+-[^\s<>&;]+', r'<span style="white-space:nowrap">\g<0></span>', esc(s))  # pas de coupure au trait d'union
SITE = 'nimporte-quoi.fr'; BASE = f'<!DOCTYPE html><meta charset="utf-8"><style>{FONTES}*{{box-sizing:border-box;margin:0}}body{{width:1080px;height:1350px;overflow:hidden;position:relative;font-family:"Golos Text"}}h1{{font-weight:400;text-wrap:balance}}</style>'
# Le texte rétrécit jusqu'à tenir dans la place prévue
AJUSTE = """() => { const bad = []; for (const e of document.querySelectorAll('[data-max]')) { let t = parseFloat(getComputedStyle(e).fontSize); const mini = +e.dataset.min || 24; while ((e.scrollHeight > +e.dataset.max + 1 || e.scrollWidth > e.clientWidth + 1) && t > mini) { t -= 2; e.style.fontSize = t + 'px'; } if (e.scrollHeight > +e.dataset.max + 1 || e.scrollWidth > e.clientWidth + 1) bad.push(e.textContent.slice(0, 60)); } return bad; }"""
FLECHE = '<svg width="44" height="26" viewBox="0 0 44 26" fill="none" stroke="currentColor" stroke-width="4"><path d="M0 13h40M29 2l11 11-11 11"/></svg>'
GLISSE = f'<span style="display:flex;gap:18px;align-items:center">Fais glisser {FLECHE}</span>'
phrases = lambda t: re.findall(r'\S[^.?!]*(?:[.?!](?!\s|$)[^.?!]*)*[.?!]+(?:\s»)?(?=\s|$)', t) or [t]
def coupe(t):  # un paragraphe en deux moitiés, entre deux phrases
    P = phrases(t); i = min(range(1, max(2, len(P))), key=lambda i: abs(len(' '.join(P[:i])) - len(' '.join(P[i:])))); return ' '.join(P[:i]), ' '.join(P[i:])
def lecture(t):  # une première phrase courte en grand, le reste en deux paragraphes
    P = phrases(t); tete = P[0] if len(P) > 2 and len(P[0]) <= 105 else ''; reste = ' '.join(P[1:] if tete else P); Q = coupe(reste) if len(phrases(reste)) > 1 else (reste, '')
    return (f'<p class="tete">{tit(tete)}</p>' if tete else '') + ''.join(f'<p>{esc(x)}</p>' for x in Q if x)
def savoir(s):  # 4 slides : le chiffre et le titre, l'explication en deux temps, les sources
    leg = re.sub(r'\s*\([^()]*\)\s*$', '', s['legende']); A2 = s.get('texte') or coupe(s['court'])
    css = BASE + f"""<style>body{{background:{s['coul']};color:#fff8ec;padding:78px 80px;display:flex;flex-direction:column}}
.haut,.bas{{display:flex;justify-content:space-between;align-items:center;font-size:32px;font-weight:500}}.haut b{{font:400 46px Gloock}}.bas{{margin-top:auto;padding-top:40px}}
.n{{font:400 330px/1 Gloock;letter-spacing:-.025em;margin-top:64px;white-space:nowrap}}.leg{{font:400 38px/1.36 Literata;margin-top:46px;max-width:860px}}
h1{{font:400 82px/1.09 Gloock;margin-top:auto;padding-top:44px;border-top:3px solid rgb(255 248 236/.45)}}h1+.bas{{margin-top:0}}
.txt{{font:400 46px/1.38 Literata;margin-top:auto;padding-top:20px}}.txt p+p{{margin-top:.8em}}.txt .tete{{font:400 1.75em/1.1 Gloock}}h2{{font:400 150px/1 Gloock;margin-top:90px}}li{{list-style:none;padding:.68em 0;border-top:3px solid rgb(255 248 236/.45)}}ul{{padding:0;margin-top:56px;font:400 38px/1.32 Literata}}.fin{{font:400 58px/1.2 Gloock;margin-top:auto}}</style>"""
    haut = f'<div class="haut"><b>Un savoir par jour</b><span>{esc(s["domaine"])}</span></div>'; bas = lambda i, d: f'<div class="bas"><span>{i}/4</span>{d}</div>'
    return [css + haut + f'<p class="n" data-max="340" data-min="110">{esc(s["valeur"])}</p><p class="leg" data-max="215" data-min="28">{esc(leg)}</p><h1 data-max="415" data-min="50">{tit(s["titre"])}</h1>' + bas(1, GLISSE),
            css + haut + f'<div class="txt" data-max="985" data-min="34">{lecture(A2[0])}</div>' + bas(2, GLISSE), css + haut + f'<div class="txt" data-max="985" data-min="34">{lecture(A2[1])}</div>' + bas(3, GLISSE),
            css + haut + '<h2>Les sources</h2><ul data-max="560" data-min="24">' + ''.join(f'<li>{esc(x)}</li>' for x in s['sources'][:4]) + f'</ul><p class="fin">La version longue se lit sur {SITE}</p>' + bas(4, '<b>Abonne-toi pour le savoir de demain</b>')]
def cadrer(L):  # les étapes rognées toutes pareil, pour garder la même échelle d'une image à l'autre
    I = [Image.open(io.BytesIO(x)).convert('RGBA') for x in L]; B = [i.getbbox() for i in I]; c = (min(b[0] for b in B), min(b[1] for b in B), max(b[2] for b in B), max(b[3] for b in B)); R = []
    for i in I: o = io.BytesIO(); i.crop(c).save(o, 'PNG'); R.append('data:image/png;base64,' + base64.b64encode(o.getvalue()).decode())
    return R
def objet(o, vues, couv):  # 4 slides : la question, puis le mécanisme étape par étape
    E = o['etapes'][:5]
    css = BASE + f"""<style>body{{background:#fbfaf7;color:#17181c;background-image:linear-gradient(#e4e6ea 1.5px,transparent 1.5px),linear-gradient(90deg,#e4e6ea 1.5px,transparent 1.5px);background-size:45px 45px;font-family:"National Park"}}
.cadre{{position:absolute;inset:44px;border:3px solid #17181c}}.haut{{position:absolute;left:84px;right:84px;top:80px;display:flex;justify-content:space-between;align-items:baseline;font-size:32px}}.haut b{{font-size:46px}}
h1{{position:absolute;left:84px;right:84px;top:158px;font:700 92px/1.02 "National Park";letter-spacing:-.02em}}.grand{{position:absolute;left:84px;top:470px;width:912px;height:690px;object-fit:contain}}
.bas{{position:absolute;left:44px;right:44px;bottom:44px;height:96px;padding:0 40px;border:3px solid #17181c;background:#fbfaf7;display:flex;justify-content:space-between;align-items:center;font-size:32px}}
.et{{position:absolute;left:44px;right:44px;height:514px;display:grid;grid-template-columns:400px 1fr;border-top:3px solid #17181c}}.et img{{width:370px;height:462px;object-fit:contain;margin:24px 15px}}.et div{{padding:0 36px 0 20px;align-self:center;font-size:36px}}
.et i{{display:inline-block;font:700 34px/58px "National Park";width:64px;height:64px;border:3px solid #17181c;border-radius:50%;text-align:center;background:{o['couleur']}}}.et h2{{font-size:1.32em;line-height:1.08;margin:16px 0 14px}}.et p{{font-size:1em;line-height:1.28}}
.fin{{position:absolute;left:84px;right:84px;top:724px;height:440px;display:flex;flex-direction:column;justify-content:center;gap:34px}}.fin b{{font-size:78px;line-height:1.05;letter-spacing:-.02em}}.fin p{{font-size:38px;line-height:1.3}}</style><div class="cadre"></div><div class="haut"><b>Explained</b><span>{esc(o['nom'])}</span></div>"""
    bas = lambda i, d: f'<div class="bas"><span>{i}/4</span>{d}</div>'
    et = lambda k, top: f'<div class="et" style="top:{top}px"><img src="{vues[k]}"><div data-max="478" data-min="28"><i>{k + 1}</i><h2>{tit(E[k]["titre"])}</h2><p>{esc(E[k]["txt"])}</p></div></div>'
    fin = f'<div class="fin"><b>À toi de le démonter en 3D</b><p>Pièce par pièce, avec les sources, sur {SITE}</p></div>'
    der = et(4, 172) if len(E) > 4 else f'<div class="et" style="top:172px;grid-template-columns:1fr"><div style="padding:0 40px"><p data-max="480" data-min="28" style="font-size:44px">{esc(o["court"])}</p></div></div>'
    return [css + f'<h1 data-max="290" data-min="56">{tit(o["question"])}</h1><img class="grand" src="{couv}">' + bas(1, GLISSE), css + et(0, 172) + et(1, 686) + bas(2, GLISSE), css + et(2, 172) + et(3, 686) + bas(3, GLISSE),
            css + der + f'<div style="position:absolute;left:44px;right:44px;top:686px;border-top:3px solid #17181c"></div>' + fin + bas(4, f'<b>{SITE}</b>')]
# Le modèle 3D rendu à chaque étape, avec la même caméra que la vignette du site
PAGE3D = """<!DOCTYPE html><meta charset=utf-8><canvas id=c></canvas><script type="importmap">{"imports":{"three":"/three/build/three.module.min.js","three/addons/":"/three/examples/jsm/"}}</script><script type="module">
import * as T from 'three';import {dessinateur} from './rendu.js';import {FICHES} from './textes.js';
const q=new URLSearchParams(location.search),id=q.get('o'),f=FICHES.find(f=>f.id===id),M=(await import(`./modeles/${id}.js`)).default(),R=new T.WebGLRenderer({canvas:document.getElementById('c'),antialias:true,alpha:true,preserveDrawingBuffer:true});R.setPixelRatio(2);R.setSize(900,600,false);
const P=dessinateur(R);P.taille(900,600);const s=new T.Scene(),cam=new T.PerspectiveCamera(30,1.5,.1,100);s.add(M.root);P.encre.set('#1b1c20');
M.root.traverse(o=>{if(o.userData.capot)o.visible=false;const u=o.material?.uniforms;if(u?.uPapier){u.uPapier.value.set('#fff');u.uEncre.value.set('#1b1c20');u.uObj.value.set(f.couleur);u.uNuit.value=0}});
const a=M.incline||0,[l,h]=M.taille,L=Math.abs(h*Math.sin(a))+Math.abs(l*Math.cos(a))*.6,H=Math.abs(h*Math.cos(a))+Math.abs(l*Math.sin(a))*.6,k=Math.tan(15*Math.PI/180),r=1.12*(a?Math.max(H/2/k/1.15,L/2/(k*1.5)/1.15):Math.max(h/2/k/.95,l/2/(k*1.5)/.95)),c=new T.Vector3(...M.centre);M.root.rotation.z=a;if(a)c.applyAxisAngle(new T.Vector3(0,0,1),a);cam.position.copy(c).addScaledVector(new T.Vector3(...M.vue).normalize(),r);cam.lookAt(c);
window.vue=t=>{M.maj(t,0,0,false);P.rendre(s,cam);return document.getElementById('c').toDataURL('image/png').split(',')[1]};window.pret=1</script>"""
def etapes(p, o):
    D = next((d for d in (os.path.join(ATELIER, 'objet3d'), os.path.join(ATELIER, '..', 'objet3d')) if os.path.exists(os.path.join(d, 'modeles', o['id'] + '.js'))), None)
    if not D: raise RuntimeError('modèle introuvable : objet3d/modeles/' + o['id'] + '.js')
    three = os.path.join(ATELIER, 'node_modules', 'three')
    if not os.path.exists(three): subprocess.run(['npm', 'install', '--silent', '--no-audit', '--no-fund', '--prefix', ATELIER, 'three@0.170.0'], check=True, capture_output=True)
    a = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox']; ch = next((c for c in ('/usr/bin/google-chrome', shutil.which('chromium') or '') if c and os.path.exists(c)), None)
    n = p.chromium.launch(executable_path=ch, args=a) if ch else p.chromium.launch(args=a); g = n.new_page(); err = []; g.on('pageerror', lambda e: err.append(str(e)))
    def sert(r):
        c = r.request.url.split('?')[0].replace('http://local/', '')
        if c == '_': return r.fulfill(body=PAGE3D, content_type='text/html')
        f = os.path.join(three, c[6:]) if c.startswith('three/') else os.path.join(D, c)
        r.fulfill(path=f, content_type='text/javascript') if os.path.isfile(f) else r.fulfill(status=404, body='')
    g.route('**/*', sert); g.goto('http://local/_?o=' + o['id'])
    try: g.wait_for_function('window.pret', timeout=60000)
    except Exception: raise RuntimeError('rendu 3D impossible : ' + ' '.join(err)[:300])
    R = [base64.b64decode(g.evaluate('t => vue(t)', e['t'])) for e in o['etapes'][:5]]; n.close(); return cadrer(R)
def recadre(f):  # l'objet seul, sans le vide autour
    im = Image.open(f).convert('RGBA'); im = im.crop(im.getbbox()); b = io.BytesIO(); im.save(b, 'PNG'); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
def story(d, img):
    return f'<!DOCTYPE html><meta charset="utf-8"><style>{FONTES}</style><body style="margin:0;width:1080px;height:1920px;background:{d["field"][0]};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:56px;font-family:Golos Text"><h1 style="margin:0;font:800 120px/1 Big Shoulders Display;text-transform:uppercase;color:#1b1310">Nouveau post</h1><img src="data:image/png;base64,{b64(img)}" style="width:860px;border:6px solid #1b1310;border-radius:14px;box-shadow:18px 18px 0 #1b1310"><p style="margin:0;font-size:40px;font-weight:700;color:#1b1310">La donnée du jour est sur le compte</p></body>'
jpg = lambda a, b: Image.open(a).convert('RGB').save(b, quality=92)
ALERTE = []
with sync_playwright() as p, tempfile.TemporaryDirectory() as tmp:
    ch = next((c for c in ('/usr/bin/google-chrome', shutil.which('chromium') or '') if c and os.path.exists(c)), None)
    nav = p.chromium.launch(executable_path=ch, args=['--no-sandbox', '--allow-file-access-from-files']) if ch else p.chromium.launch(args=['--allow-file-access-from-files'])
    def page(w, h):
        g = nav.new_page(viewport={'width': w, 'height': h}); g.route(re.compile('^https?:'), lambda r: r.abort()); return g
    def poser(nom, contenu, w=1080, h=1350):
        g = page(w, h); g.set_content(contenu); g.evaluate('document.fonts.ready'); g.wait_for_timeout(300)
        for t in g.evaluate(AJUSTE): ALERTE.append(f'{nom} : texte trop long, à raccourcir dans visuels.json : « {t}… »')
        g.screenshot(path=os.path.join(tmp, nom + '.png')); g.close(); jpg(os.path.join(tmp, nom + '.png'), os.path.join(SORTIE, nom + '.jpg'))
    if X['chiffre']:
        for f in ('data.js', 'geo.js'): shutil.copy(os.path.join(ATELIER, f), tmp)
        shutil.copy(os.path.join(ICI, 'carousel.html'), tmp)
        g = page(1080, 1350); g.goto(f'file://{tmp}/carousel.html#{JOUR}'); g.add_style_tag(content=FONTES); g.evaluate('document.fonts.ready'); g.wait_for_timeout(600)
        S = g.query_selector_all('.slide')
        for i, s in enumerate(S, 1): s.screenshot(path=os.path.join(tmp, f's{i}.png')); jpg(os.path.join(tmp, f's{i}.png'), os.path.join(SORTIE, f'slide-{i}.jpg'))
        if not CTRL:
            g.add_style_tag(content='body{background:none}.slide{margin:0;break-after:page}@page{size:1080px 1350px;margin:0}')
            g.pdf(path=os.path.join(SORTIE, 'carrousel.pdf'), width='1080px', height='1350px', print_background=True, prefer_css_page_size=True)
            poser('story', story(X['chiffre'], os.path.join(tmp, 's1.png')), 1080, 1920)
        g.close(); print(len(S), 'slides Datactu')
    else: ALERTE.append('pas de chiffre Datactu à cette date dans data.js')
    if not CTRL and not SEUL:
        if X['savoir']:
            for i, h in enumerate(savoir(X['savoir']), 1): poser(f'savoir-{i}', h)
            print('4 slides savoir :', X['savoir']['titre'])
        else: ALERTE.append('pas de savoir à cette date dans savoirs.json')
        if X['objet']:
            im = next((f for f in (os.path.join(ATELIER, 'img', X['objet']['id'] + '.webp'), os.path.join(ATELIER, '..', 'img', X['objet']['id'] + '.webp')) if os.path.exists(f)), None)
            if im:
                try:
                    for i, h in enumerate(objet(X['objet'], etapes(p, X['objet']), recadre(im)), 1): poser(f'explained-{i}', h)
                    print('4 slides Explained :', X['objet']['question'])
                except Exception as e: ALERTE.append(f'Explained : {e}')
            else: ALERTE.append("l'image img/" + X['objet']['id'] + '.webp est introuvable')
        else: ALERTE.append("pas d'objet Explained à cette date dans textes.js")
    nav.close()
if not CTRL: json.dump({k: v for k, v in X['infos'].items() if v}, open(os.path.join(SORTIE, 'infos.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('Dans', SORTIE); print('\n'.join('ALERTE ' + a for a in ALERTE)); sys.exit(bool(ALERTE))
