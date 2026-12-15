import math, random, sys
sys.path.insert(0, __import__('os').path.dirname(__file__))
from tekenhulp import boot, rib, kelvin, steiger, INK, WATER, LAND

def pijl_def(id,kleur): return f'<marker id="{id}" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" refX="6" refY="6" orient="auto"><path d="M0 0 L12 6 L0 12 Z" fill="{kleur}"/></marker>'

def vlaag():
    W,H=480,260; random.seed(7)
    s=f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="Bovenaanzicht van het water met een groep lesboten. Links komt een vlaag aan: een donkere, gerimpelde plek op het water die met de wind meetrekt naar de groep.">'
    s+=f'<defs>{pijl_def("vl-p","#27516a")}{pijl_def("vl-o","#e07a12")}<radialGradient id="vl-g" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#5f8ea6" stop-opacity="0.85"/><stop offset="0.7" stop-color="#7aa7bd" stop-opacity="0.6"/><stop offset="1" stop-color="#9cc7d6" stop-opacity="0"/></radialGradient></defs>'
    s+=f'<rect width="{W}" height="{H}" fill="#cfe8ee"/>'
    # licht rimpelend water
    for _ in range(40):
        x,y=random.uniform(10,470),random.uniform(10,250)
        s+=f'<path d="M{x:.0f} {y:.0f} q4 -3 8 0" stroke="#b2d7e1" stroke-width="1.4" fill="none"/>'
    # vlaag
    s+='<ellipse cx="128" cy="140" rx="100" ry="62" fill="url(#vl-g)"/>'
    for _ in range(70):
        a=random.uniform(0,6.28); r=random.uniform(0,1)**0.6
        x,y=128+92*r*math.cos(a),140+56*r*math.sin(a)
        s+=f'<path d="M{x:.0f} {y:.0f} q3 -3 6 0 q3 3 6 0" stroke="#3f6f87" stroke-width="1.5" fill="none" opacity="0.8"/>'
    s+='<path d="M238 140 H300" stroke="#e07a12" stroke-width="3" stroke-dasharray="7 5" marker-end="url(#vl-o)"/>'
    s+='<text x="128" y="226" font-size="13" font-weight="800" fill="#27516a" text-anchor="middle">vlaag: donker en gerimpeld</text>'
    s+='<text x="270" y="128" font-size="11.5" fill="#c46400" text-anchor="middle">trekt mee</text>'
    # wind
    s+='<g stroke="#27516a" stroke-width="3" marker-end="url(#vl-p)"><path d="M14 24 H70"/><path d="M14 44 H70"/></g><text x="80" y="38" font-size="12.5" font-weight="800" fill="#27516a">wind</text>'
    # groep
    for (x,y,c) in [(350,96,'#6c2888'),(392,130,'#00848e'),(352,168,'#00848e'),(420,182,'#6c2888'),(436,104,'#6c2888')]:
        s+=boot(x,y,60,c,zeil=True,s=0.9)
    s+=rib(320,214,80,s=0.8)
    s+='<text x="392" y="248" font-size="12" text-anchor="middle" fill="#1d2747">waarschuw je groep op tijd</text>'
    return s+'</svg>'

def donder():
    W,H=480,220
    s=f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="Een buienwolk met bliksem links, een instructeur in een rib rechts. Tussen de flits en de donder tel je negen seconden. Negen gedeeld door drie is drie kilometer.">'
    s+=f'<rect width="{W}" height="{H}" rx="12" fill="#e4eef4"/>'
    s+='<rect x="0" y="160" width="480" height="60" fill="#cfe8ee"/>'
    # wolk
    s+='<path d="M30 92 q-6 -28 22 -34 q6 -30 42 -24 q18 -22 48 -6 q30 -6 34 22 q26 4 22 30 q0 14 -18 14 H48 q-22 0 -18 -2 z" fill="#5d6b82"/>'
    s+='<path d="M96 96 L82 128 H96 L84 158 L114 118 H100 L112 96 Z" fill="#f5c518" stroke="#c99a00" stroke-width="1.5"/>'
    s+='<text x="96" y="192" font-size="13" font-weight="800" text-anchor="middle" fill="#1d2747">flits</text>'
    # geluidsgolven
    s+=''.join(f'<path d="M{214+i*22} 70 q12 40 0 80" stroke="#8a9bb0" stroke-width="2.5" fill="none" opacity="{0.9-i*0.08:.2f}"/>' for i in range(9))
    s+='<g font-size="12" fill="#1d2747" text-anchor="middle">'+''.join(f'<text x="{224+i*22}" y="62">{i+1}</text>' for i in range(9))+'</g>'
    s+='<text x="312" y="34" font-size="13" font-weight="800" text-anchor="middle" fill="#1d2747">tel de seconden tot de donder</text>'
    # rib met persoon
    s+=rib(420,170,90,s=1.0)
    s+='<path d="M430 120 q8 4 0 10 M436 114 q14 10 0 22" stroke="#8a9bb0" stroke-width="2" fill="none"/>'
    s+='<text x="420" y="104" font-size="13" font-weight="800" text-anchor="middle" fill="#1d2747">donder</text>'
    s+='<rect x="186" y="176" width="200" height="34" rx="10" fill="#fff" stroke="#c8202f" stroke-width="2"/>'
    s+='<text x="286" y="198" font-size="14" font-weight="800" text-anchor="middle" fill="#c8202f">9 s ÷ 3 ≈ 3 km</text>'
    return s+'</svg>'

def land():
    W,H=480,270; random.seed(3)
    s=f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="Twee bovenaanzichten van een meer met een oever. Links aflandige wind: vlak water bij de kant, vlagerig en met luwte vlak onder de wal; de golven groeien pas verder op het meer. Rechts aanlandige wind: de golven groeien over het meer en staan het hoogst bij de kant; boten die stil liggen drijven naar de kant, de lagerwal.">'
    s+=f'<defs>{pijl_def("la-p","#27516a")}{pijl_def("la-r","#c8202f")}</defs>'
    for p,(ox,aanl) in enumerate([(0,False),(244,True)]):
        s+=f'<defs><clipPath id="la-k{p}"><rect width="236" height="{H}" rx="12"/></clipPath></defs><g transform="translate({ox} 0)" clip-path="url(#la-k{p})">'
        s+=f'<rect width="236" height="{H}" rx="12" fill="#cfe8ee"/>'
        s+=f'<path d="M0 0 H236 V52 Q 180 62 118 56 T 0 58 Z" fill="{LAND}"/>'
        s+='<g fill="#5e9a4a">'+''.join(f'<circle cx="{x}" cy="{y}" r="9"/>' for x,y in [(30,24),(52,30),(170,22),(196,30),(214,20)])+'</g>'
        # golven: grootte groeit met afstand tot de bovenwindse kant
        for row in range(6):
            y=78+row*30
            d=(row+1)/6 if not aanl else (6-row)/6
            amp=2+6*d if not aanl else 2+6*(1-row/6)
            for col in range(6):
                x=18+col*38+(row%2)*14
                s+=f'<path d="M{x} {y} q{6} {-amp:.1f} 12 0 q6 {amp:.1f} 12 0" stroke="#5a97b0" stroke-width="{1.2+1.2*d:.1f}" fill="none" opacity="{0.45+0.5*d:.2f}"/>'
        if not aanl:
            s+='<g stroke="#27516a" stroke-width="3" marker-end="url(#la-p)"><path d="M40 8 V44"/><path d="M118 8 V44"/><path d="M196 8 V44"/></g>'
            s+='<rect x="20" y="62" width="196" height="26" rx="8" fill="#fff" opacity="0.85"/><text x="118" y="80" font-size="12" font-weight="800" text-anchor="middle" fill="#27516a">vlak, vlagerig, luwte onder de wal</text>'
            s+=boot(118,214,180,'#6c2888',zeil=True,s=0.9)
            s+='<text x="118" y="22" font-size="13" font-weight="800" text-anchor="middle" fill="#1d2747" dy="0" opacity="0">.</text>'
            s+='<text x="118" y="262" font-size="13.5" font-weight="800" text-anchor="middle" fill="#1d2747">Aflandig</text>'
        else:
            s+=f'<g stroke="#27516a" stroke-width="3" marker-end="url(#la-p)"><path d="M40 {H-14} V{H-50}"/><path d="M196 {H-14} V{H-50}"/></g>'
            s+=boot(118,120,0,'#00848e',zeil=False,s=0.9)
            s+='<path d="M118 92 V64" stroke="#c8202f" stroke-width="2.4" stroke-dasharray="5 4" marker-end="url(#la-r)"/>'
            s+='<rect x="26" y="62" width="184" height="0" />'
            s+='<rect x="6" y="100" width="92" height="36" rx="7" fill="#fff" opacity="0.85"/><text x="52" y="114" font-size="11.5" font-weight="800" fill="#c8202f" text-anchor="middle">drijft naar</text><text x="52" y="129" font-size="11.5" font-weight="800" fill="#c8202f" text-anchor="middle">de kant</text>'
            s+='<text x="118" y="262" font-size="13.5" font-weight="800" text-anchor="middle" fill="#1d2747">Aanlandig</text>'
            s+='<rect x="30" y="62" width="176" height="26" rx="8" fill="#fff" opacity="0.85"/><text x="118" y="80" font-size="12" font-weight="800" text-anchor="middle" fill="#27516a">golven staan op de kant</text>'
        s+='</g>'
    return s+'</svg>'

if __name__=='__main__':
    for n,f in [('vlaag',vlaag),('donder',donder),('land',land)]:
        open(f'/home/claude/shots/t_{n}.svg','w').write(f())
