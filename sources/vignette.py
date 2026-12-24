# Contrôle un objet d'Explained et dessine sa vignette (1800 x 1200, fond transparent).
# Usage : python3 vignette.py <id> <moment entre 0 et 1> [dossier explained]    -> img/<id>.webp + controle-<id>.png
# Demande : pip install playwright, Google Chrome (ou chromium), et `npm install three@0.170.0` dans le dossier de ce script.
import http.server, threading, functools, base64, os, sys, shutil
from playwright.sync_api import sync_playwright
I = os.path.dirname(os.path.abspath(__file__)); o, t = sys.argv[1], sys.argv[2]; E = os.path.abspath(sys.argv[3] if len(sys.argv) > 3 else os.path.join(I, 'explained')); N = os.path.join(I, 'node_modules', 'three') + '/'
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
sv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory=E)); threading.Thread(target=sv.serve_forever, daemon=True).start(); B = f'http://127.0.0.1:{sv.server_port}/'
PAGE = '''<!DOCTYPE html><meta charset=utf-8><canvas id=c></canvas><script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"}}</script><script type="module">
import * as T from 'three';import {dessinateur} from './rendu.js';import {FICHES} from './textes.js';import * as O from './objets.js';
const q=new URLSearchParams(location.search),id=q.get('o'),f=FICHES.find(f=>f.id===id),vieux={serrure:O.serrure,cafetiere:O.moka,'chasse-eau':O.chasse,'fermeture-eclair':O.zip};
const M=(vieux[id]||(await import(`./modeles/${id}.js`)).default)(),R=new T.WebGLRenderer({canvas:document.getElementById('c'),antialias:true,alpha:true,preserveDrawingBuffer:true});R.setPixelRatio(2);R.setSize(900,600,false);
const P=dessinateur(R);P.taille(900,600);const s=new T.Scene(),cam=new T.PerspectiveCamera(30,1.5,.1,100);s.add(M.root);P.encre.set('#1b1c20');
M.root.traverse(o=>{if(o.userData.capot)o.visible=false;const u=o.material?.uniforms;if(u?.uPapier){u.uPapier.value.set('#fff');u.uEncre.value.set('#1b1c20');u.uObj.value.set(f.couleur);u.uNuit.value=0}});
M.maj(+q.get('t'),0,0,false);const a=M.incline||0,[l,h]=M.taille,L=Math.abs(h*Math.sin(a))+Math.abs(l*Math.cos(a))*.6,H=Math.abs(h*Math.cos(a))+Math.abs(l*Math.sin(a))*.6,k=Math.tan(15*Math.PI/180),r=a?Math.max(H/2/k/1.15,L/2/(k*1.5)/1.15):Math.max(h/2/k/.95,l/2/(k*1.5)/.95),c=new T.Vector3(...M.centre);M.root.rotation.z=a;if(a)c.applyAxisAngle(new T.Vector3(0,0,1),a);cam.position.copy(c).addScaledVector(new T.Vector3(...M.vue).normalize(),r);cam.lookAt(c);
P.rendre(s,cam);window.img=document.getElementById('c').toDataURL('image/webp',.9)</script>'''
def r(route):
    u = route.request.url
    if 'three@0.170.0/' in u: route.fulfill(path=N + u.split('three@0.170.0/')[1], content_type='text/javascript', headers={'access-control-allow-origin': '*'})
    elif u.startswith(B + '_vignette'): route.fulfill(body=PAGE, content_type='text/html')
    elif '127.0.0.1' in u: route.continue_()
    else: route.abort()
with sync_playwright() as p:
    a = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox']; ch = next((c for c in ('/usr/bin/google-chrome', shutil.which('chromium') or '') if c and os.path.exists(c)), None)
    b = p.chromium.launch(executable_path=ch, args=a) if ch else p.chromium.launch(args=a)
    g = b.new_page(); g.route('**/*', r); g.on('pageerror', lambda e: print('ERREUR', e)); g.goto(f'{B}_vignette?o={o}&t={t}'); g.wait_for_function('window.img', timeout=60000)
    os.makedirs(os.path.join(I, 'img'), exist_ok=True); open(os.path.join(I, 'img', o + '.webp'), 'wb').write(base64.b64decode(g.evaluate('img').split(',')[1])); g.close()
    from PIL import Image; L = []
    c = b.new_context(viewport={'width': 1200, 'height': 860}); g = c.new_page(); g.route('**/*', r); g.on('pageerror', lambda e: print('ERREUR', e)); g.goto(f'{B}index.html#{o}'); g.wait_for_function('window.__ex', timeout=60000); g.wait_for_timeout(1500)
    n = g.evaluate("document.querySelectorAll('#etapes button').length")
    def prise(x): f = f'/tmp/_{o}_{x}.png'; g.wait_for_timeout(1500); g.locator('#scene').screenshot(path=f); L.append(f)
    g.evaluate('__ex.regler(0)')
    for i in range(n): g.click(f'#etape-{i}'); prise(i)
    g.click('#recentrer'); g.click('#eclate'); prise('eclate'); g.click('#eclate'); g.click('#coupe'); prise('dehors'); g.click('#coupe'); g.click('#matiere'); prise('matiere')
    b.close()
m = [Image.open(f).convert('RGB') for f in L]; w, h = m[0].size; k = 520 / w; w, h = 520, int(h * k); im = Image.new('RGB', (w * 4, h * ((len(m) + 3) // 4)), '#fff')
for i, x in enumerate(m): im.paste(x.resize((w, h)), (i % 4 * w, i // 4 * h))
im.save(os.path.join(I, f'controle-{o}.png')); print('ok', len(m), 'vues : étapes, vue éclatée, extérieur, matières')
