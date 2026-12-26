# Dessine les images de partage (1200 x 675 : réseaux sociaux, messageries, Google Discover). Lancé par construire.mjs, qui lui passe la liste en JSON.
# Chaque élément : {f, type, titre, gros, legende, coul, img}. Sortie dans ./partage/. Demande Pillow.
import json, os, sys
from PIL import Image, ImageDraw, ImageFont
I = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(I, 'partage'); os.makedirs(D, exist_ok=True)
W, H, M = 1200, 675, 64; ENCRE, PAPIER, ORANGE = '#121110', '#f1ece7', '#ff5a1f'
F = lambda t: ImageFont.truetype(os.path.join(I, 'titre.ttf'), int(t))
def lignes(s, f, l):
    L, c = [], ''
    for m in s.replace(' ?', '\u00a0?').replace(' !', '\u00a0!').replace(' :', '\u00a0:').replace(' %', '\u00a0%').replace('« ', '«\u00a0').replace(' »', '\u00a0»').split(' '):
        if c and f.getlength(c + ' ' + m) > l: L.append(c); c = m
        else: c = (c + ' ' + m).strip()
    return L + [c]
def bloc(g, s, x, bas, l, n, t, c):  # un titre calé en bas, sur n lignes au plus
    while len(L := lignes(s, F(t), l)) > n or max(F(t).getlength(m) for m in L) > l: t -= 2
    h = t * 1.04
    for i, m in enumerate(L): g.text((x, bas - (len(L) - 1 - i) * h), m, font=F(t), fill=c, anchor='ls')
    return bas - len(L) * h
def points(g):
    for x in range(20, W, 40):
        for y in range(20, H, 40): g.ellipse((x - 2, y - 2, x + 2, y + 2), fill='#d6cfc8')
def marque(im, c):
    g = ImageDraw.Draw(im); g.text((W - M, 92), "N'IMPORTE QUOI", font=F(46), fill=c, anchor='rs')
for x in json.load(sys.stdin):
    t = x['type']; im = Image.new('RGB', (W, H), x.get('coul') or PAPIER); g = ImageDraw.Draw(im); T = x['titre']
    if t == 'site':
        points(g); q = Image.open(os.path.join(I, 'icones', 'icone-masque-512.png')).convert('RGB').crop((70, 70, 442, 442)).resize((430, 430), Image.LANCZOS); im.paste(q, (W - 430 - 50, 122))
        g.text((M, 330), "N'IMPORTE", font=F(200), fill=ENCRE, anchor='ls'); g.text((M, 510), 'QUOI', font=F(200), fill=ENCRE, anchor='ls'); g.text((M, 596), T, font=F(50), fill=ENCRE, anchor='ls')
    elif t == 'objet':
        for p in range(0, W, 40): g.line((p, 0, p, H), fill='#e2dcd5')
        for p in range(0, H, 40): g.line((0, p, W, p), fill='#e2dcd5')
        o = Image.open(os.path.join(I, 'img', x['img'])).convert('RGBA'); o = o.crop(o.getbbox()); k = min(620 / o.width, 540 / o.height); o = o.resize((int(o.width * k), int(o.height * k)), Image.LANCZOS)
        im.paste(o, (W - M + 10 - o.width - (620 - o.width) // 2, 120 + (540 - o.height) // 2), o); bloc(g, T, M, H - M, 440, 5, 104, ENCRE); marque(im, ENCRE)
    elif t == 'episode':
        points(g); g.ellipse((560, -230, 1330, 540), fill=ORANGE); f = F(330); g.text((945, 170), x['gros'], font=f, fill=ENCRE, anchor='mm'); bloc(g, T, M, H - M, W - 2 * M - 60, 3, 124, ENCRE); g.text((M, 92), "LE PODCAST N'IMPORTE QUOI", font=F(46), fill=ENCRE, anchor='ls')
    else:
        s = x.get('sur') or '#fff8ec'; v = x['gros']; k = 300
        haut = bloc(g, T, M, H - M, W - 2 * M, 3, 88, s)  # le titre d'abord, le chiffre dans la place qui reste
        while F(k).getlength(v) > W - 2 * M or 134 + (b := F(k).getbbox(v))[3] - b[1] > haut - 26: k -= 4
        g.text((M, 92), x['nom'].upper(), font=F(46), fill=s, anchor='ls'); g.text((M, 134), v, font=F(k), fill=s, anchor='lt'); marque(im, s)
    im.save(os.path.join(D, x['f']), quality=84, optimize=True)
