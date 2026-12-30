# Contrôle le site fabriqué avant l'envoi. Usage : python3 verifier.py [--ecrans]   (--ecrans : captures dans ./ecrans, demande playwright)
import json, os, re, sys, glob, html
I = os.path.dirname(os.path.abspath(__file__)); S = os.path.join(I, 'site'); P = []
faute = lambda *a: P.append(' '.join(map(str, a)))
connus = set(json.load(open(os.path.join(S, 'atelier', 'empreintes.json')))) | {'atelier/empreintes.json'}
pages = [os.path.relpath(f, S) for f in glob.glob(S + '/**/*.html', recursive=True)]
titres = {}
for p in pages:
    h = open(os.path.join(S, p), encoding='utf-8').read()
    if len(re.findall(r'<h1[ >]', h)) != 1: faute('pas un seul h1 :', p)
    if re.search(r'\bundefined\b|\[object Object\]|NaN', re.sub(r'<script.*?</script>', '', h, flags=re.S)): faute('valeur vide affichée :', p)
    tt = html.unescape(re.search(r'<title>(.*?)</title>', h, re.S)[1]); titres.setdefault(tt, []).append(p)
    if len(tt) > 66 and not p.startswith('chiffres/'): faute('titre de page trop long (62 signes au plus dans seo) :', p, len(tt))
    if p != 'recherche.html' and p != '404.html' and not re.search(r'property="og:image"', h): faute('pas d\'image de partage :', p)
    m = re.search(r'og:image" content="[^"]*/(partage/[^"]+)"', h)
    if m and m[1] not in connus: faute('image de partage absente :', p, m[1])
    if p == '404.html': continue
    for u in re.findall(r'(?:href|src)="([^"]+)"', h):
        u = html.unescape(u).split('#')[0] or '#'
        if re.match(r'[a-z]+:|#|//', u): continue
        if re.fullmatch(r'(\.\./|\./|/)*index\.html(#.*)?', u): faute('lien vers index.html au lieu de la racine :', p)
        c = os.path.normpath(os.path.join(os.path.dirname(p), u))
        if c == '.': continue  # l'accueil, à la racine du site
        if c.endswith('.html'): faute('adresse avec .html (le site écrit ses liens sans) :', p, '->', u)
        if c not in connus and c + '.html' not in connus: faute('lien cassé :', p, '->', u)
    for j in re.findall(r'ld\+json">(.*?)</script>', h, re.S): json.loads(j)
for t, L in titres.items():
    if len(L) > 1: faute('même titre de page :', t, L)
for s in json.load(open(os.path.join(I, 'savoirs.json'), encoding='utf-8'))['savoirs']:
    if not 20 <= len(s.get('seo', '')) <= 62: faute('savoir', s['n'], ': il manque seo, le titre court pour Google (20 à 62 signes, les mots que les gens tapent)')
for b in re.findall(r"\n  id: '([^']+)'(.*?)\n  question:", open(os.path.join(I, 'textes.js'), encoding='utf-8').read(), re.S):
    if 'seo:' not in b[1]: faute('objet', b[0], ': il manque seo avant question, du type « Comment marche un briquet ? Le mécanisme en 3D »')
if any('datactu.fr' in open(os.path.join(S, p), encoding='utf-8').read() for p in pages): faute('un lien mène encore à datactu.fr, qui ne sert plus que de redirection')
A = json.load(open(os.path.join(I, 'actus.json'), encoding='utf-8'))['actus']; der = A[0]['date']; vus = set()
for a in A:
    s = a['slug']
    if s in vus: faute('adresse en double :', s)
    vus.add(s)
    if a['date'] != der: continue
    t = json.dumps([a['chapo'], a['essentiel'], a['corps'], a.get('faq', [])], ensure_ascii=False); n = len(re.sub(r'\((?:https?|nq):[^)]*\)', '', t).split())
    if n < 650: faute(s, ': trop court,', n, 'mots (650 au moins)')
    ex, it = re.findall(r'\]\(https', t), re.findall(r'\]\(nq:', t); H = [b for b in a['corps'] if isinstance(b, str) and b.startswith('## ')]
    if not 1 <= len(ex) <= 2: faute(s, ': il faut un ou deux liens externes dans le texte, il y en a', len(ex))
    if len(it) > 3 or (not it and not a.get('sans_lien')): faute(s, ': un à trois liens internes [texte](nq:page.html), ou sans_lien avec la raison si rien n\'est pertinent')
    if sum(h.rstrip().endswith('?') for h in H) > 1: faute(s, ': un seul intertitre en question au plus')
    for k, m in (('seo', 62), ('desc', 160), ('titre', 110)):
        if len(a[k]) > m: faute(s, ':', k, len(a[k]), 'signes, maximum', m)
    if len(a['sources']) < 3 or any(not x[1].startswith('https://') for x in a['sources']): faute(s, ': il faut au moins 3 sources en https')
    if len(a['essentiel']) < 3: faute(s, ": l'essentiel demande 3 entrées au moins")
    if any(not a.get('photo', {}).get(k) for k in ('auteur', 'licence', 'page', 'alt', 'legende')): faute(s, ': photo sans crédit complet')
    if '—' in t or '–' in t: faute(s, ': tiret long dans le texte')
    f = os.path.join(I, 'img', 'actu', s + '.webp')
    if os.path.exists(f):
        from PIL import Image
        if Image.open(f).size != (1280, 720): faute(s, ': photo pas en 1280 x 720')
    elif f'img/actu/{s}.webp' not in connus: faute(s, ': photo manquante')
G = json.load(open(os.path.join(I, 'guides.json'), encoding='utf-8'))['guides'] if os.path.exists(os.path.join(I, 'guides.json')) else []; rech = {}
for a in G:  # la Toolbox (section 17 du mode d'emploi)
    s = 'guide ' + a['slug']; t = json.dumps([a['chapo'], a['reponse'], a['corps'], a.get('faq', [])], ensure_ascii=False); nu = re.sub(r'\((?:https?|nq):[^)]*\)', '', t); n = len(nu.split())
    if n < 1400: faute(s, ': trop court,', n, 'mots (1 400 au moins)')
    if not 35 <= len(re.sub(r'\(https?:[^)]*\)', '', a['reponse']).split()) <= 75: faute(s, ': la réponse courte fait 40 à 70 mots')
    for k, m in (('seo', 62), ('desc', 160), ('titre', 110)):
        if len(a[k]) > m: faute(s, ':', k, len(a[k]), 'signes, maximum', m)
    U = set(re.findall(r'\]\((https?://[^)\s]+)\)', t)); dom = {re.sub(r'^www\.', '', u.split('/')[2]) for u in U}
    if len(U) < 4 or len(dom) < 3 or any(not u.startswith('https://') for u in U): faute(s, ': il faut dans le texte au moins 4 liens https, vers 3 sites différents')
    if a.get('sources'): faute(s, ': pas de liste de sources, elles vont en liens dans le texte')
    if len(a.get('verif', [])) < 3 or any(len({v.split('/')[2] for v in x[1:]}) < 3 for x in a.get('verif', [])): faute(s, ': champ verif, au moins 3 faits confirmés chacun par 3 sites différents')
    if a.get('retenir') or any(isinstance(b, dict) and b.get('liste') for b in a['corps']): faute(s, ': pas de liste à puces, écrire des phrases')
    im = f'img/guide/{a["slug"]}.webp'
    if not a.get('photo') or not (os.path.exists(os.path.join(I, im)) or im in connus): faute(s, ': photo manquante')
    if len(re.findall(r'\]\(nq:', t)) < 1: faute(s, ': il faut au moins un lien interne dans le texte')
    if '—' in t or '–' in t: faute(s, ': tiret long dans le texte')
    if a['recherche'].lower() in rech: faute(s, ': vise la même recherche que', rech[a['recherche'].lower()])
    rech[a['recherche'].lower()] = a['slug']
    if a.get('verifie', '') < a['date'] and not a.get('verifie'): faute(s, ': champ verifie absent')
EN = json.load(open(os.path.join(I, 'encarts.json'), encoding='utf-8')) if os.path.exists(os.path.join(I, 'encarts.json')) else {}
for p, L in EN.items():
    if p not in connus: continue # page datée du futur
    if len(L) > 2: faute('encarts.json : deux encarts au plus :', p)
    for e in L:
        if e[0] not in connus or e[0] == p: faute('encarts.json : page visée inconnue :', p, '->', e[0])
        if not 5 <= len(e[1].split()) <= 24 or '—' in e[1]: faute('encarts.json : accroche à revoir (6 à 18 mots, une phrase, sans tiret long) :', p, '->', e[1])
        if len(e) > 2 and html.escape(e[2]).replace('&#x27;', "'")[:20] not in re.sub(r'<[^>]+>', '', open(os.path.join(S, p), encoding='utf-8').read()).replace('\u00a0', ' '): faute('encarts.json : paragraphe introuvable :', p, '->', e[2])
for p in sorted(p for p in pages if re.match(r'(actus|savoirs|objets|chiffres|podcast|guides)/', p) and f'"datePublished":"{der}' in open(os.path.join(S, p), encoding='utf-8').read()):
    if p not in EN: faute('encarts.json : pas d\'encart pour cette page du jour (section 8, ou [] si rien n\'est pertinent) :', p)
TH = json.load(open(os.path.join(I, 'themes.json'), encoding='utf-8')) if os.path.exists(os.path.join(I, 'themes.json')) else {}
for p, t in TH.items():
    if f'themes/{t}.html' not in connus: faute('themes.json : rubrique inconnue :', p, '->', t)
n = sum(a['date'] == der for a in A)
if not 1 <= n <= 9: faute('entre 1 et 9 articles par jour (3 par édition au plus), il y en a', n, 'à la date', der)
for a, b in zip(A, A[1:]):
    if (a['date'], a.get('heure') or '') < (b['date'], b.get('heure') or '') and a['date'] == der: faute(a['slug'], ': les articles les plus récents vont en tête de actus.json, avec leur heure réelle')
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
