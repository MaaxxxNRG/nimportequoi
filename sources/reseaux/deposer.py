# Contrôle les légendes et prépare le dépôt du jour dans l'artefact « Réseaux sociaux ».
# Usage : python3 deposer.py legendes.txt DOSSIER_DU_JOUR jours.json DEPOT      (jours.json = celui de l'artefact, tel quel)
# legendes.txt : sections [DATACTU INSTAGRAM] [DATACTU TIKTOK] [SAVOIR INSTAGRAM] [SAVOIR TIKTOK] [EXPLAINED INSTAGRAM] [EXPLAINED TIKTOK] [REVUE INSTAGRAM] [REVUE TIKTOK], celles du passage seulement : les autres posts déjà déposés ce jour-là restent. Un paragraphe = UNE seule ligne, une ligne vide entre deux.
# Écrit DEPOT/jours.json, DEPOT/ig/<date>/*.jpg, DEPOT/a-publier.json (files de publish_files) et DEPOT/a-retirer.json (remove : les jours de plus de 30 jours).
import datetime, glob, json, os, re, shutil, sys
brut = open(sys.argv[1], encoding='utf-8').read().replace('\r\n', '\n').replace('\r', '\n'); D = os.path.abspath(sys.argv[2]); J = os.path.basename(D); jour = datetime.date.fromisoformat(J); KO = []
S = {k: v for k, v in re.findall(r'^\[([A-Z ]+)\]\n(.*?)(?=^\[[A-Z ]+\]\n|\Z)', brut, re.S | re.M)}
def net(t):  # ni espace en fin de ligne, ni saut de ligne en trop, ni caractère invisible
    t = re.sub('[\u200b\u200c\u200d\u2060\ufeff\u00ad]', '', t).replace('\u2028', '\n').replace('\u00a0', ' ').replace('\u202f', ' ')
    return re.sub(r'\n{3,}', '\n\n', '\n'.join(l.strip() for l in t.split('\n'))).strip()
S = {k: net(v) for k, v in S.items()}
# mini et maxi de signes, longueur de l'accroche
R = {'DATACTU INSTAGRAM': (1500, 2200, 125), 'DATACTU TIKTOK': (1200, 2000, 80), 'SAVOIR INSTAGRAM': (1200, 2200, 125), 'SAVOIR TIKTOK': (1000, 2000, 80), 'EXPLAINED INSTAGRAM': (1200, 2200, 125), 'EXPLAINED TIKTOK': (1000, 2000, 80), 'REVUE INSTAGRAM': (1200, 2200, 125), 'REVUE TIKTOK': (1000, 2000, 80)}
BANNIS = ['métropol', 'metropol', 'datactu.fr', '#fyp', '#viral', '#pourtoi', '#explore', '#reels', 'incroyable', 'tu ne vas pas y croire', 'saviez-vous', 'tague un ami', 'abonne-toi pour plus', '—', '\\#', '**']
for k, t in S.items():
    if k not in R: KO.append(f'section inconnue : [{k}]'); continue
    mini, maxi, acc = R[k]; L = t.split('\n'); H = re.findall(r'(?<!\w)#(\w+)', t); n = len(t.encode('utf-16-le')) // 2; dire = lambda m: KO.append(f'{k} : {m}')
    if not mini <= n <= maxi: dire(f'{n} signes ({mini} à {maxi})')
    if len(L[0]) > acc: dire(f'accroche de {len(L[0])} signes ({acc} au plus)')
    if len(L) > 1 and L[1]: dire("pas de ligne vide après l'accroche")
    if not 3 <= len(H) <= 5: dire(f'{len(H)} hashtags (3 à 5)')
    for i, l in enumerate(L[:-1]):  # une ligne suivie d'une autre sans ligne vide doit être une phrase finie
        if l and L[i + 1] and (not re.search(r'[.?!…:»)]$|nimporte-quoi\.fr$', l) or re.match(r'[a-zà-ÿ]', L[i + 1])): dire(f'phrase coupée par un saut de ligne : « …{l[-40:]} / {L[i + 1][:40]}… »')
    for m in BANNIS:
        if m in t.lower(): dire(f'à enlever : « {m} »')
for f in ('DATACTU', 'SAVOIR', 'EXPLAINED', 'REVUE'):
    a, b = S.get(f + ' INSTAGRAM'), S.get(f + ' TIKTOK')
    if bool(a) != bool(b): KO.append(f'{f} : il manque la version ' + ('TikTok' if a else 'Instagram'))
    elif a:
        P = lambda t: {l for l in t.split('\n') if len(l) > 60 and not l.startswith('Source')}
        if a.split('\n')[0] == b.split('\n')[0] or P(a) & P(b): KO.append(f'{f} : Instagram et TikTok partagent une accroche ou un paragraphe')
        if set(re.findall(r'#\w+', a)) == set(re.findall(r'#\w+', b)): KO.append(f'{f} : mêmes hashtags sur les deux réseaux')
for k, t in S.items(): print(f'{k} : {len(t)} signes, accroche {len(t.splitlines()[0])}')
INFOS = json.load(open(os.path.join(D, 'infos.json'), encoding='utf-8')); num = lambda f: int(re.search(r'(\d+)\.jpg$', f)[1]); P = []
for i, (f, nom, pre) in enumerate((('datactu', 'Datactu', 'slide'), ('savoir', 'Un savoir par jour', 'savoir'), ('explained', 'Explained', 'explained'), ('revue', 'La revue des actus', 'revue')), 1):
    im = [f'ig/{J}/{os.path.basename(x)}' for x in sorted(glob.glob(os.path.join(D, pre + '-[0-9]*.jpg')), key=num)]; ig, tt = S.get(f'{f.upper()} INSTAGRAM'), S.get(f'{f.upper()} TIKTOK')
    if not im and not ig: print(f'{nom} : absent aujourd\'hui'); continue
    if not im or not ig or f not in INFOS: KO.append(f'{nom} : il manque ' + ('les images' if not im else 'les légendes' if not ig else 'infos.json')); continue
    P.append({'id': f, 'nom': nom, 'sujet': INFOS[f]['sujet'], 'coul': INFOS[f]['coul'], 'page': 'https://nimporte-quoi.fr/' + re.sub(r'\.html$', '', INFOS[f]['page']), 'images': im, **({'story': f'ig/{J}/story.jpg'} if f == 'datactu' and os.path.exists(os.path.join(D, 'story.jpg')) else {}), 'instagram': ig, 'tiktok': tt})
if not P and not KO: KO.append('aucun post à déposer')
if KO: print('\n'.join('A CORRIGER ' + x for x in KO)); sys.exit(1)
avant = json.load(open(sys.argv[3], encoding='utf-8')) if os.path.exists(sys.argv[3]) else []; O = os.path.abspath(sys.argv[4])
if not isinstance(avant, list): sys.exit('jours.json : une liste est attendue, rien n\'est écrit')
lim = (jour - datetime.timedelta(days=30)).isoformat(); vieux = [j for j in avant if j['date'] < lim]
neufs = {p['id'] for p in P}; deja = [p for j in avant if j['date'] == J for p in j['posts'] if p['id'] not in neufs]; ORDRE = ['revue', 'datactu', 'savoir', 'explained']
TOUS = sorted(P + deja, key=lambda p: ORDRE.index(p['id']) if p['id'] in ORDRE else 9)
JS = sorted([{'date': J, 'posts': TOUS}] + [j for j in avant if j['date'] != J and j['date'] >= lim], key=lambda j: j['date'], reverse=True)
shutil.rmtree(O, ignore_errors=True); os.makedirs(os.path.join(O, 'ig', J)); json.dump(JS, open(os.path.join(O, 'jours.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1); F = ['jours.json']
fich = lambda j: [x for p in j['posts'] for x in p['images'] + ([p['story']] if p.get('story') else [])]
for x in fich({'posts': P}): shutil.copy(os.path.join(D, os.path.basename(x)), os.path.join(O, x)); F.append(x)
json.dump([{'as': x, 'path': os.path.join(O, x)} for x in F], open(os.path.join(O, 'a-publier.json'), 'w'), indent=1); json.dump([x for j in vieux for x in fich(j)], open(os.path.join(O, 'a-retirer.json'), 'w'), indent=1)
perdus = {x for j in avant if j['date'] == J for x in fich(j)} - set(fich({'posts': TOUS})); json.dump(json.load(open(os.path.join(O, 'a-retirer.json'))) + sorted(perdus), open(os.path.join(O, 'a-retirer.json'), 'w'), indent=1)
print(f'PRET : {len(F)} fichiers à envoyer, {sum(len(fich(j)) for j in vieux)} à retirer, {len(JS)} jour(s) dans l\'artefact, posts du jour : ' + ', '.join(p['nom'] for p in TOUS))
