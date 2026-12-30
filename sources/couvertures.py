# Prépare les images des articles d'actualité : la photo de Une (photos/<slug>.jpg -> img/actu/<slug>.webp, 1280 x 720)
# et l'infographie rose (champ « infographie » d'actus.json -> img/actu/<slug>-info.webp). Seuls les articles dont la photo est dans photos/ sont traités.
# type "etiquette" : gros, haut, bas  |  "points" : total, partie, haut, bas  |  "barres" : haut, lignes [[nom, avant, après]] en %  |  "mot" : gros (nombre ou mot court), haut, bas
# Usage : python3 couvertures.py [slug]   (avec un slug : refait ses deux images)
import json, os, sys
from PIL import Image, ImageDraw, ImageFont
I = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(I, 'img', 'actu'); os.makedirs(D, exist_ok=True)
ROSE, ENCRE, FONCE, BLANC = '#ff9ecb', '#121110', '#ee6fab', '#fff4f9'
W, H, M = 1200, 675, 64
F = lambda t: ImageFont.truetype(os.path.join(I, 'titre.ttf'), int(t))
def tient(s, l, t):  # la plus grande taille qui tient dans la largeur
    while F(t).getlength(s) > l: t -= 2
    return F(t)
def ecrit(g, x, y, s, l, t, c=ENCRE, a='ls'): g.text((x, y), s, font=tient(s, l, t), fill=c, anchor=a)
def etiquette(g, d):
    ecrit(g, M, 128, d['haut'], W - 2 * M, 84)
    g.rectangle((M, 172, W - M, 500), fill=BLANC, outline=ENCRE, width=7)
    f = tient(d['gros'], W - 2 * M - 80, 300); g.text((W / 2, 336), d['gros'], font=f, fill=ENCRE, anchor='mm')
    l = f.getlength(d['gros']); g.rectangle((W / 2 - l / 2 - 16, 330, W / 2 + l / 2 + 16, 346), fill='#d6247f')
    ecrit(g, M, 610, d['bas'], W - 2 * M, 96)
def points(g, d):
    ecrit(g, M, 150, d['haut'], W - 2 * M, 128); ecrit(g, M, 236, d['bas'], W - 2 * M, 72)
    n, p = d['total'], d['partie']; h, w = 340, W - 2 * M
    c = 1
    while (int(w // (c + .1)) * int(h // (c + .1))) >= n: c += .1
    k = int(w // c); e = max(1, c * .28)
    for i in range(n):
        x, y = M + (i % k) * c, 278 + (i // k) * c
        if i >= p: g.rectangle((x, y, x + c - e, y + c - e), fill=FONCE)
    for i in range(p): x, y = M + (i % k) * c, 278 + (i // k) * c; g.rectangle((x, y, x + c - e, y + c - e), fill=ENCRE)
def barres(g, d):
    ecrit(g, M, 124, d['haut'], W - 2 * M, 84); L = d['lignes'][:5]; h = 480 / len(L); L0 = 400; w = W - M - L0 - 110
    for i, (n, a, b) in enumerate(L):
        y = 160 + i * h; e = h * .64; ecrit(g, M, y + e / 2, n, L0 - M - 24, 58, a='lm')
        g.rectangle((L0, y, L0 + w * a / 100, y + e), fill=FONCE); g.rectangle((L0, y, L0 + w * b / 100, y + e), fill=ENCRE)
        ecrit(g, L0 + w * max(a, b) / 100 + 16, y + e / 2, f'{b} %', 110, 62, a='lm')
def mot(g, d):
    ecrit(g, M, 128, d['haut'], W - 2 * M, 84); f = tient(d['gros'], W - 2 * M, 430); g.text((M, 352), d['gros'], font=f, fill=ENCRE, anchor='lm'); ecrit(g, M, 610, d['bas'], W - 2 * M, 84)
from PIL import ImageOps
def garder(im, f):  # Pour la Une : 1280 x 720, assez grand pour Google Actualités et Discover
    im = ImageOps.fit(ImageOps.exif_transpose(im).convert('RGB'), (1280, 720), Image.LANCZOS); im.save(f, quality=84); print(f)
    petite(im, f)
def petite(im, f): im.resize((480, 270), Image.LANCZOS).save(f[:-5] + '-p.webp', quality=78)  # la même en petit, pour les listes et le téléphone
for a in json.load(open(os.path.join(I, 'actus.json'), encoding='utf-8'))['actus']:
    if len(sys.argv) > 1 and sys.argv[1] != a['slug']: continue
    une, info = os.path.join(D, a['slug'] + '.webp'), os.path.join(D, a['slug'] + '-info.webp'); force = len(sys.argv) > 1
    src = next((x for e in ('jpg', 'jpeg', 'png', 'webp') if os.path.exists(x := os.path.join(I, 'photos', a['slug'] + '.' + e))), None)
    if src and (force or not os.path.exists(une)): garder(Image.open(src), une)
    if os.path.exists(une) and not os.path.exists(une[:-5] + '-p.webp'): petite(Image.open(une).convert('RGB'), une)
    if a.get('infographie') and src and (force or not os.path.exists(info)):
        im = Image.new('RGB', (W, H), ROSE); globals()[a['infographie']['type']](ImageDraw.Draw(im), a['infographie']); im.save(info, quality=90); print(info)
# Les guides de la Toolbox : photos/<slug>.jpg -> img/guide/<slug>.webp
DG = os.path.join(I, 'img', 'guide'); os.makedirs(DG, exist_ok=True)
for a in json.load(open(os.path.join(I, 'guides.json'), encoding='utf-8'))['guides'] if os.path.exists(os.path.join(I, 'guides.json')) else []:
    if len(sys.argv) > 1 and sys.argv[1] != a['slug']: continue
    une = os.path.join(DG, a['slug'] + '.webp'); src = next((x for e in ('jpg', 'jpeg', 'png', 'webp') if os.path.exists(x := os.path.join(I, 'photos', a['slug'] + '.' + e))), None)
    if src and (len(sys.argv) > 1 or not os.path.exists(une)): garder(Image.open(src), une)
