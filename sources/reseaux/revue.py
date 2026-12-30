# La revue des grosses actus du jour, vers 17 h. Usage : python3 revue.py revue.json [--sortie DOSSIER]
# Sort dans <sortie>/AAAA-MM-JJ/ : revue-1.jpg (couverture), une image par actu, une image de sources, et infos.json.
# revue.json : {"date": "AAAA-MM-JJ", "titre": "l'actu la plus forte, phrase complète", "actus": [{"court": "2 à 4 mots", "theme": "Météo", "titre": "…", "texte": "…", "photo": "chemin", "cadre": "50% 50%", "credit": "Photo d'illustration : Auteur, Unsplash", "gros": "367 €", "legende": "…", "sources": ["Météo-France", "Ouest-France"]}, …]}
# Sans photo, l'actu montre son chiffre (gros + legende). La première actu a les deux : sa photo fait la couverture, son chiffre ouvre l'image 2. Son titre n'est pas celui de la couverture.
import base64, datetime, html, io, json, os, re, shutil, sys
from playwright.sync_api import sync_playwright
from PIL import Image
ICI = os.path.dirname(os.path.abspath(__file__)); A = sys.argv[1:]
R = json.load(open(A[0], encoding='utf-8')); J = R['date']; L = R['actus']; BASE = os.path.dirname(os.path.abspath(A[0]))
S = os.path.join(os.path.abspath(A[A.index('--sortie') + 1] if '--sortie' in A else 'ig'), J); os.makedirs(S, exist_ok=True)
KO = []; ko = lambda c, m: KO.append(m) if c else None
ko(not 4 <= len(L) <= 7, f'{len(L)} actus (4 à 7)'); ko(len(R['titre']) > 85, f"titre de couverture : {len(R['titre'])} signes (85 au plus)")
for i, a in enumerate(L, 1):
    ko(len(a['titre']) > 85, f"actu {i} : titre de {len(a['titre'])} signes (85 au plus)"); ko(not 110 <= len(a['texte']) <= 300, f"actu {i} : texte de {len(a['texte'])} signes (110 à 300)")
    ko(len(a['court']) > 28, f"actu {i} : « court » de {len(a['court'])} signes (28 au plus)"); ko(len(set(a.get('sources', []))) < 2, f'actu {i} : deux sources au moins')
    ko(not a.get('photo') and not (a.get('gros') and a.get('legende')), f'actu {i} : ni photo, ni chiffre avec sa légende'); ko(a.get('photo') and not a.get('credit'), f'actu {i} : crédit photo manquant')
    ko(a.get('photo') and not os.path.exists(os.path.join(BASE, a['photo'])), f"actu {i} : photo introuvable, {a.get('photo')}")
ko(L and not (L[0].get('photo') and L[0].get('gros') and L[0].get('legende')), 'la première actu doit avoir une photo (pour la couverture) et un chiffre avec sa légende (pour l\'image 2)'); ko(L and L[0]['titre'] == R['titre'], 'le titre de la première actu répète celui de la couverture'); ko(re.search('m[ée]tropol', json.dumps(R, ensure_ascii=False), re.I), 'vocabulaire : « métropole » est interdit')
if KO: print('\n'.join('A CORRIGER ' + k for k in KO)); sys.exit(1)
b64 = lambda f: base64.b64encode(open(f, 'rb').read()).decode()
F = ''.join(f"@font-face{{font-family:'{n}';font-weight:{w};src:url(data:font/woff2;base64,{b64(os.path.join(ICI, 'polices', f + '.woff2'))}) format('woff2')}}" for n, w, f in [('League Gothic', 400, 'league-gothic-400'), ('Golos Text', 400, 'golos-text-400'), ('Golos Text', 500, 'golos-text-500'), ('Golos Text', 700, 'golos-text-700')])
def img(a):
    o = io.BytesIO(); Image.open(os.path.join(BASE, a['photo'])).convert('RGB').save(o, 'JPEG', quality=94); return f'''<img src="data:image/jpeg;base64,{base64.b64encode(o.getvalue()).decode()}" style="object-position:{html.escape(a.get('cadre', '50% 50%'), True)}">'''
esc = lambda s: html.escape(re.sub(r'(?<=\d) (?=\d{3}\b|[a-zA-Z€%°])', '\u00a0', re.sub(r' ([?!:;»%€])', '\u00a0\\1', str(s))).replace('« ', '«\u00a0'))
tit = lambda s: re.sub(r'[^\s<>&;]+-[^\s<>&;]+', r'<span style="white-space:nowrap">\g<0></span>', esc(s))  # pas de coupure au trait d'union
d = datetime.date.fromisoformat(J); JS = 'lundi mardi mercredi jeudi vendredi samedi dimanche'.split()[d.weekday()]; MO = 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split()[d.month - 1]
DATE = f"{JS} {'1er' if d.day == 1 else d.day} {MO}"; N = len(L) + 2
FL = '<svg width="44" height="26" viewBox="0 0 44 26" fill="none" stroke="currentColor" stroke-width="4"><path d="M0 13h40M29 2l11 11-11 11"/></svg>'
CSS = f'''<!DOCTYPE html><meta charset="utf-8"><style>{F}*{{box-sizing:border-box;margin:0}}body{{width:1080px;height:1350px;overflow:hidden;position:relative;background:#ff9ecb;color:#121110;font:400 40px/1.36 "Golos Text"}}
h1,h2,.gros{{font-family:"League Gothic";font-weight:400;line-height:.98;text-wrap:balance}}img{{position:absolute;left:0;width:1080px;object-fit:cover}}
.bas{{position:absolute;left:72px;right:72px;bottom:54px;display:flex;justify-content:space-between;align-items:center;font-size:32px;font-weight:500}}.bas>span{{display:flex;gap:18px;align-items:center}}</style>'''
bas = lambda i, t='Fais glisser': f'<div class="bas"><span>{i}/{N}</span><span>{t} {FL if i < N else ""}</span></div>'
def couv():
    aussi = [a['court'] for a in L[1:]]; aussi = ', '.join(aussi[:-1]) + ' et ' + aussi[-1]
    return CSS + f'''{img(L[0]).replace('style="', 'style="top:0;height:640px;')}<div style="position:absolute;top:0;left:0;background:#121110;color:#ff9ecb;font:400 58px/1 'League Gothic';padding:22px 34px 20px 72px">L'actu du {DATE}</div><p style="position:absolute;top:598px;right:0;background:#ff9ecb;font-size:22px;padding:6px 16px">{esc(L[0]['credit'])}</p>
<h1 data-max="365" data-min="70" style="position:absolute;top:684px;left:72px;width:936px;font-size:150px">{tit(R['titre'])}</h1><p data-max="150" data-min="28" style="position:absolute;bottom:128px;left:72px;width:936px;font-size:37px"><b>Et aussi :</b> {esc(aussi)}.</p>''' + bas(1)
def actu(i, a):
    if a.get('photo') and i > 2: haut = img(a).replace('style="', 'style="top:0;height:560px;') + f'''<p style="position:absolute;top:576px;right:72px;font-size:22px">{esc(a['credit'])}</p>'''
    else: haut = f'''<div style="position:absolute;top:0;left:0;width:1080px;height:560px;background:#121110;color:#ff9ecb;padding:64px 72px;display:flex;flex-direction:column;justify-content:center"><p class="gros" data-max="330" data-min="120" style="font-size:310px;white-space:nowrap">{esc(a['gros'])}</p><p style="font-size:40px;margin-top:20px">{esc(a['legende'])}</p></div>'''
    return CSS + haut + f'''<p style="position:absolute;top:570px;left:72px;font-weight:700;font-size:34px">{esc(a['theme'])}</p><h2 data-max="320" data-min="64" style="position:absolute;top:640px;left:72px;width:936px;font-size:132px">{tit(a['titre'])}</h2><div style="position:absolute;bottom:134px;left:72px;width:936px"><p data-max="275" data-min="32">{esc(a['texte'])}</p></div>''' + bas(i)
def fin():
    li = ''.join(f'<li style="list-style:none;padding:.5em 0;border-top:3px solid #ff9ecb"><b>{esc(a["court"][0].upper() + a["court"][1:])}</b><br>{esc(", ".join(dict.fromkeys(a["sources"])))}</li>' for a in L)
    return CSS + f'''<style>body{{background:#121110;color:#ff9ecb}}</style><h2 style="position:absolute;top:64px;left:72px;font-size:128px">Nos sources</h2><ul data-max="720" data-min="24" style="position:absolute;top:226px;left:72px;width:936px;padding:0;font-size:34px;line-height:1.3">{li}</ul><h2 style="position:absolute;bottom:134px;left:72px;width:936px;font-size:84px">Nos articles du jour sont sur nimporte-quoi.fr</h2>''' + bas(N, '<b>Abonne-toi : la revue revient demain vers 17 h</b>')
AJ = "() => { const b = []; for (const e of document.querySelectorAll('[data-max]')) { let t = parseFloat(getComputedStyle(e).fontSize), m = +e.dataset.min; const g = () => e.scrollHeight > +e.dataset.max + 1 || e.scrollWidth > e.clientWidth + 1; while (g() && t > m) e.style.fontSize = (t -= 2) + 'px'; if (g()) b.push(e.textContent.slice(0, 60)); } return b; }"
for f in os.listdir(S):
    if re.fullmatch(r'revue-\d+\.jpg', f): os.remove(os.path.join(S, f))
AL = []
with sync_playwright() as p:
    ch = next((c for c in ('/usr/bin/google-chrome', shutil.which('chromium') or '') if c and os.path.exists(c)), None); n = p.chromium.launch(executable_path=ch, args=['--no-sandbox']) if ch else p.chromium.launch()
    g = n.new_page(viewport={'width': 1080, 'height': 1350})
    for i, h in enumerate([couv()] + [actu(i, a) for i, a in enumerate(L, 2)] + [fin()], 1):
        g.set_content(h); g.evaluate('Promise.all([...document.fonts].map(f => f.load())).then(() => 1)'); g.wait_for_timeout(150); AL += [f'image {i} : texte trop long, « {t}… »' for t in g.evaluate(AJ)]
        Image.open(io.BytesIO(g.screenshot())).convert('RGB').save(os.path.join(S, f'revue-{i}.jpg'), quality=92)
    n.close()
f = os.path.join(S, 'infos.json'); I = json.load(open(f, encoding='utf-8')) if os.path.exists(f) else {}
I['revue'] = {'sujet': R['titre'], 'coul': '#ff9ecb', 'page': 'actus'}; json.dump(I, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(N, 'images dans', S); print('\n'.join('ALERTE ' + a for a in AL)); sys.exit(bool(AL))
