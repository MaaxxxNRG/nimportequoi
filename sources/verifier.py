# Contrôle le site fabriqué avant l'envoi. Usage : python3 verifier.py [--ecrans]   (--ecrans : captures dans ./ecrans, demande playwright)
import json, os, re, sys, glob, html
I = os.path.dirname(os.path.abspath(__file__)); S = os.path.join(I, 'site'); P = []
faute = lambda *a: P.append(' '.join(map(str, a)))
connus = set(json.load(open(os.path.join(S, 'atelier', 'empreintes.json')))) | {'atelier/empreintes.json'}
pages = [os.path.relpath(f, S) for f in glob.glob(S + '/**/*.html', recursive=True)]
for p in pages:
    h = open(os.path.join(S, p), encoding='utf-8').read()
    if len(re.findall(r'<h1[ >]', h)) != 1: faute('pas un seul h1 :', p)
    if re.search(r'\bundefined\b|\[object Object\]|NaN', re.sub(r'<script.*?</script>', '', h, flags=re.S)): faute('valeur vide affichée :', p)
    for u in re.findall(r'(?:href|src)="([^"]+)"', h):
        u = html.unescape(u)
        if re.match(r'[a-z]+:|#|//', u): continue
        c = os.path.normpath(os.path.join(os.path.dirname(p), u))
        if c not in connus: faute('lien cassé :', p, '->', u)
    for j in re.findall(r'ld\+json">(.*?)</script>', h, re.S): json.loads(j)
A = json.load(open(os.path.join(I, 'actus.json'), encoding='utf-8'))['actus']; der = A[0]['date']; vus = set()
for a in A:
    s = a['slug']
    if s in vus: faute('adresse en double :', s)
    vus.add(s)
    if a['date'] != der: continue
    t = json.dumps([a['chapo'], a['essentiel'], a['corps'], a['faq']], ensure_ascii=False); n = len(re.sub(r'\(https?:[^)]*\)', '', t).split())
    if n < 900: faute(s, ': trop court,', n, 'mots (900 au moins)')
    for k, m in (('seo', 62), ('desc', 160), ('titre', 110)):
        if len(a[k]) > m: faute(s, ':', k, len(a[k]), 'signes, maximum', m)
    if len(a['sources']) < 3 or any(not x[1].startswith('https://') for x in a['sources']): faute(s, ': il faut au moins 3 sources en https')
    if len(a['faq']) < 3 or len(a['essentiel']) < 3: faute(s, ": l'essentiel et la FAQ demandent 3 entrées au moins")
    if not any(isinstance(b, str) and b.startswith("## Ce qu'on ne sait pas") for b in a['corps']): faute(s, ": il manque « Ce qu'on ne sait pas encore »")
    if any(not a.get('photo', {}).get(k) for k in ('auteur', 'licence', 'page', 'alt', 'legende')): faute(s, ': photo sans crédit complet')
    if '—' in t or '–' in t: faute(s, ': tiret long dans le texte')
    f = os.path.join(I, 'img', 'actu', s + '.webp')
    if os.path.exists(f):
        from PIL import Image
        if Image.open(f).size != (1280, 720): faute(s, ': photo pas en 1280 x 720')
    elif f'img/actu/{s}.webp' not in connus: faute(s, ': photo manquante')
if sum(a['date'] == der for a in A) != 3: faute('il faut 3 articles à la date', der)
print(len(pages), 'pages,', len(P), 'problème(s)'); print('\n'.join(P[:40]))
if '--ecrans' in sys.argv:
    import http.server, threading, functools, shutil
    from playwright.sync_api import sync_playwright
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(s, *a): pass
    sv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=S)); threading.Thread(target=sv.serve_forever, daemon=True).start(); B = f'http://127.0.0.1:{sv.server_port}/'; E = os.path.join(I, 'ecrans'); os.makedirs(E, exist_ok=True)
    with sync_playwright() as p:
        ch = next((c for c in ('/usr/bin/google-chrome', shutil.which('chromium') or '') if c and os.path.exists(c)), None); b = p.chromium.launch(executable_path=ch, args=['--no-sandbox']) if ch else p.chromium.launch()
        for n, u, w, h in [('accueil', 'index.html', 1360, 900), ('accueil-tel', 'index.html', 390, 1700)] + [(f'actu-{i}', f"actus/{a['slug']}.html", 1000, 2600) for i, a in enumerate(A[:3])]:
            g = b.new_page(viewport={'width': w, 'height': h}); g.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort()); g.goto(B + u); g.wait_for_timeout(500)
            if g.evaluate('document.documentElement.scrollWidth') > w: print('déborde en largeur :', u, w)
            g.screenshot(path=os.path.join(E, n + '.png'))
        b.close()
    print('captures dans', E)
sys.exit(bool(P))
