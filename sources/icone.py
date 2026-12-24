import math,cairosvg,io
from PIL import Image
COUL=['#ff5a1f','#ff9ecb','#2a50d8','#9fe3bd','#ffd23f'];ANG=[118,60,84,44,54]
def ic(fond,encre,trou,rond=0,R=205,cx=244,cy=242,coul=COUL,pts=None,k=1):
    s=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><title>N\'importe quoi</title>'
    if fond: s+=f'<rect width="512" height="512" rx="{rond}" fill="{fond}"/>'
    if pts: s+=f'<pattern id="p" width="32" height="32" patternUnits="userSpaceOnUse"><circle cx="16" cy="16" r="2.4" fill="{pts}"/></pattern><rect width="512" height="512" rx="{rond}" fill="url(#p)"/>'
    s+=f'<g transform="rotate(-6 256 256)">';a=-126
    P=lambda d:f'{cx+R*math.cos(math.radians(d)):.1f} {cy+R*math.sin(math.radians(d)):.1f}'
    if len(coul)==1: s+=f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="{coul[0]}"/>'
    else:
        for c,n in zip(coul,ANG): s+=f'<path fill="{c}" d="M{cx} {cy}L{P(a)}A{R} {R} 0 0 1 {P(a+n+.5)}Z"/>';a+=n
    w,h=R*.36,R*1.02
    s+=f'<rect x="{cx-w/2:.1f}" y="{cy-h/2:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{w/2:.1f}" fill="{trou}"/>'
    W=R*.36;s+=f'<rect x="{R*.36:.1f}" y="{-W/2:.1f}" width="{R*.98:.1f}" height="{W:.1f}" fill="{encre}" transform="translate({cx} {cy}) rotate(47)"/>'
    return s+'</g></svg>'
V={'cinq':ic('#f1ece7','#121110','#f1ece7',96,pts='#d6cfc8'),'noir':ic('#121110','#f3efeb','#121110',96),'orange':ic('#f1ece7','#121110','#f1ece7',96,coul=['#ff5a1f'],pts='#d6cfc8')}
if __name__=='__main__':
    r=Image.new('RGB',(1500,620),'#fff');r.paste('#202124',(0,470,1500,620))
    for i,(n,s) in enumerate(V.items()):
        open(n+'.svg','w').write(s)
        for z,x,y in((380,40,40),(64,40,440),(32,130,455),(16,190,463),(64,250,520),(32,340,535),(16,400,543)):
            im=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=s.encode(),output_width=z)));r.paste(im,(x+i*490,y),im)
    r.save('i.png')
