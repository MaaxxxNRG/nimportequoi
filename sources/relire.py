# Relecture des titres et audit SEO du site fabriqué. Usage : python3 relire.py            (pages du dernier jour + audit de tout le site)
#                                                          python3 relire.py --tout     (tous les titres du site)
# BLOQUE = à corriger avant l'envoi. RELIRE = titre sans verbe repéré ou tournure douteuse : à lire à voix haute, puis à compléter s'il manque un mot.
import glob, html, json, os, re, sys
I = os.path.dirname(os.path.abspath(__file__)); S = os.path.join(I, 'site'); lis = lambda f: open(os.path.join(I, f), encoding='utf-8').read()
net = lambda x: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', x))).strip()
MOTS = set("est sont était étaient sera seront serait seraient fut a ont avait avaient aura auront aurait auraient peut peuvent pourrait pourraient pourra pourront doit doivent devrait va vont fait font dit disent veut veulent voulait voulaient faut faudra vient viennent tient reste restent existe existent passe passent marche marchent monte montent baisse baissent recule reculent remonte coûte coûtent pèse vaut perd perdent prend prennent pris donne donnent montre montrent change changent chute surprend résiste devance dénonce divise dépend dépendent décide gèrent gère ouvre remplace remplacent mesure répond rappelle rappellent commence commencent démarre bondit bondissent dure durent dureront rapporte rapporteraient suit suivraient grandit glisse sèche rassit s'éloigne s'arrête s'appellent s'entraident reconnaissent préfèrent détruisent libère sucre soulage craquent craque dort dormaient pleurer pleure ralentit résume paraît semble virent vire disparu disparaissent disparaît conteste contestent annule cherche cherchent cherché trompe intrigue explique expliquent prouve prouvent servent sert ignore permet prévoit prolongerait lèvera comptent compte exporte dépasse dépassé augmente augmenté quittent achète naît travaille recevrait atteint atteignent chauffe redescend sait reconnaît retrouve raconte tourne trahit retombe suppose annoncent s'annonce s'annoncent s'opposent s'inquiète connaissent quitteraient paieraient coûterait coûteraient restent mange mangez parle comprend gagne écarter révoquer commencent gardent lit suffit entend entendent viennent nagent nage vit commande apprennent communiquent sauvé filmé attendent poussent contredisent circulera comptait lève tenir casse rendent associent inquiète naissent paie partent mortes prise".split())
FIN = re.compile(r"(?:^|[\s'’])(?:de|du|des|le|la|les|un|une|et|ou|à|au|aux|en|pour|par|avec|sans|sur|dans|que|qui|ne|se|son|sa|ses|d|l)$", re.I)
def verbe(t):
    m = re.findall(r"[a-zàâäçéèêëîïôöùûüœ']+", t.lower().replace('’', "'")); m += [x.split("'")[-1] for x in m]
    return any(x in MOTS or re.search(r'(?:aient|erait|erons|eront|irait|ez)$', x) for x in m)
def tournure(t):
    P = []
    if re.search(r"\bpas\b", t) and not re.search(r"\b(?:ne|ni)\b|\bn['’]", t) and not re.search(r"(?:,|et|mais|même|ou) pas |pas à pas|^pas |mais pas", t, re.I): P.append('« pas » sans « ne »')
    if re.search(r"^(?:Pourquoi|Comment|Quand) (?:impossible|possible|si|autant|plus|moins|pas)\b", t): P.append('question sans verbe')
    if re.search(r"[,:] ?[+−-] ?\d", t): P.append('« , +N » : écrire la phrase (« a augmenté de N »)')
    if FIN.search(re.sub(r'[\s.?!:»]+$', '', t)): P.append('finit sur un mot-outil')
    if re.search(r'(\b\w{2,}\b) \1\b', t, re.I) and not re.search(r'nous nous|vous vous', t): P.append('mot répété')
    if '…' in t: P.append('titre coupé')
    if t.count('«') != t.count('»'): P.append('guillemets non fermés')
    if re.match(r'^(?:Il|Elle|Ils|Elles|Ça|Le mettre|La mettre)\b.*\?$|^\w+ (?:sait|lève|fait)-t?-?(?:il|elle)\b', t): P.append('de quoi parle-t-on ? nommer le sujet')
    return P
B, R, jour = [], [], '--tout' not in sys.argv
A = json.loads(lis('actus.json'))['actus']; der = A[0]['date']; T = json.loads(lis('titres.json')) if os.path.exists(os.path.join(I, 'titres.json')) else {}
actus = {f"actus/{a['slug']}.html": a for a in A}; D, vus = {}, []
FIXES = {"L'essentiel", 'La réponse courte', 'Questions fréquentes', 'À lire aussi', 'Sources', 'Ce que dit ce chiffre', 'Au programme', "Où l'écouter", "Ce qu'il faut retenir"}
nouveau = {os.path.relpath(f, S) for f in glob.glob(S + '/*/*.html') if f'"datePublished":"{der}' in open(f, encoding='utf-8').read()}
nouveau |= {p for p, a in actus.items() if a['date'] == der}
for f in sorted(glob.glob(S + '/**/*.html', recursive=True)):
    p = os.path.relpath(f, S); h = open(f, encoding='utf-8').read(); x = lambda r: (lambda m: net(m[1]) if m else '')(re.search(r, h, re.S))
    if p == '404.html': continue
    ti, h1, de = x(r'<title>(.*?)</title>'), x(r'<h1[^>]*>(.*?)</h1>'), html.unescape((re.search(r'name="description" content="(.*?)"', h) or ['', ''])[1])
    H2 = [t for t in map(net, re.findall(r'<h2[^>]*>(.*?)</h2>', h, re.S)) if t not in FIXES and not re.match(r'\d+ sources$|Les pièces d', t)]
    # Audit SEO, toutes les pages
    if not 60 <= len(de) <= 160: B.append(f'{p} : description de {len(de)} signes (60 à 160)')
    if de.endswith('…'): B.append(f'{p} : description coupée, écrire un champ desc en phrases entières')
    D.setdefault(de, []).append(p)
    if any('alt=' not in i for i in re.findall(r'<img [^>]*>', h)): B.append(f'{p} : image sans alt')
    n = [int(k) for k in re.findall(r'<h([1-6])[ >]', h)]
    if any(b - a > 1 for a, b in zip(n, n[1:])): B.append(f'{p} : niveau de titre sauté')
    if p != 'recherche.html' and 'rel="canonical"' not in h: B.append(f'{p} : pas d\'adresse canonique')
    if p != 'index.html' and len(set(H2)) != len(H2): B.append(f'{p} : deux intertitres identiques')
    if not re.match(r'(?:actus|savoirs|objets|chiffres|podcast|guides)/', p): continue
    grand = lambda t: {re.sub(r's$', '', w) for w in re.findall(r'[a-zà-ÿ0-9]{4,}', t.lower())}
    if p.startswith(('actus/', 'guides/')) and not grand(ti.split(' | ')[0]) & grand(h1): B.append(f'{p} : le titre Google et le titre de la page n\'ont aucun mot en commun')
    if jour and p not in nouveau: continue
    vus.append(p); print(f'\n{p}\n  Google : {ti}\n  Titre  : {h1}\n  Descr. : {de}'); print(''.join(f'  Inter  : {t}\n' for t in H2), end='')
    q = x(r'<p id="question">(.*?)</p>')
    if q: print('  Question :', q)
    for k, t in [('Google', ti.split(' | ')[0])] + ([] if p.startswith('objets/') else [('titre', h1)]) + [('intertitre', t) for t in H2] + ([('question', q)] if q else []):
        for e in tournure(t): (B if p in nouveau and e != 'mot répété' else R).append(f'{p} : {k} « {t} » : {e}')
        if k != 'Google' and not verbe(t) and not p.startswith(('podcast/', 'savoirs/') if k == 'intertitre' else 'zz'): R.append(f'{p} : {k} sans verbe repéré « {t} »')
for d, L in D.items():
    if len(L) > 1: B.append(f'même description : {L}')
c = max(re.findall(r'"?date"?:\s*"(\d{4}-\d\d-\d\d)"', lis('data.js')) or [''])
if c and c not in T.get('chiffres', {}): B.append(f'titres.json : pas de titre complet pour le chiffre du {c} (recopie title de data.js s\'il est déjà une phrase entière)')
print(f'\n{len(vus)} page(s) relue(s), audit SEO sur tout le site\nBLOQUE : {len(B)}'); print(''.join('  ' + b + '\n' for b in B), end=''); print(f'RELIRE : {len(R)}'); print(''.join('  ' + r + '\n' for r in R), end='')
sys.exit(bool(B))
