import math, random, sys
sys.path.insert(0, __import__('os').path.dirname(__file__))
from tekenhulp import boot, rib, kelvin, steiger, INK, WATER, LAND

def pijl_def(id,kleur): return f'<marker id="{id}" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" refX="6" refY="6" orient="auto"><path d="M0 0 L12 6 L0 12 Z" fill="{kleur}"/></marker>'

WIND='#e07a12'; WINDT='#b04f00'   # werkelijke wind is op de hele site oranje; WINDT is de donkere tint voor tekst

def vlaag():
    W,H=400,280; random.seed(7)
    s=f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="Bovenaanzicht van het water met een groep lesboten. Links komt een vlaag aan: een donkere, gerimpelde plek op het water die met de wind meetrekt naar de groep.">'
    s+=f'<defs>{pijl_def("vl-p",WIND)}{pijl_def("vl-o","#27516a")}<radialGradient id="vl-g" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#5f8ea6" stop-opacity="0.85"/><stop offset="0.7" stop-color="#7aa7bd" stop-opacity="0.6"/><stop offset="1" stop-color="#9cc7d6" stop-opacity="0"/></radialGradient></defs>'
    s+=f'<rect width="{W}" height="{H}" fill="#cfe8ee"/>'
    # licht rimpelend water, niet onder de tekst
    for _ in range(46):
        x,y=random.uniform(10,380),random.uniform(10,270)
        if (x<150 and y<60) or (x<210 and y>205) or (180<x<270 and 100<y<160): continue
        s+=f'<path d="M{x:.0f} {y:.0f} q4 -3 8 0" stroke="#b2d7e1" stroke-width="1.4" fill="none"/>'
    s+='<ellipse cx="100" cy="142" rx="94" ry="62" fill="url(#vl-g)"/>'
    for _ in range(70):
        a=random.uniform(0,6.28); r=random.uniform(0,1)**0.6
        x,y=94+84*r*math.cos(a),142+55*r*math.sin(a)
        s+=f'<path d="M{x:.0f} {y:.0f} q3 -3 6 0 q3 3 6 0" stroke="#3f6f87" stroke-width="1.5" fill="none" opacity="0.8"/>'
    s+='<path d="M200 142 H250" stroke="#27516a" stroke-width="3" stroke-dasharray="7 5" marker-end="url(#vl-o)"/>'
    s+='<text x="226" y="126" font-size="15" font-weight="800" fill="#27516a" text-anchor="middle">trekt mee</text>'
    s+='<text x="100" y="230" font-size="16" font-weight="800" fill="#27516a" text-anchor="middle">vlaag: donker</text><text x="100" y="250" font-size="16" font-weight="800" fill="#27516a" text-anchor="middle">en gerimpeld</text>'
    s+=f'<g stroke="{WIND}" stroke-width="3.4" marker-end="url(#vl-p)"><path d="M14 22 H72"/><path d="M14 44 H72"/></g><text x="86" y="39" font-size="16" font-weight="800" fill="{WINDT}">wind</text>'
    # groep aan de wind en halve wind: wind van links, zeil aan lij (rechts)
    for (x,y,r,c) in [(292,66,-32,'#6c2888'),(352,92,-26,'#00848e'),(300,140,-34,'#00848e'),(362,170,-28,'#6c2888'),(312,214,-24,'#6c2888')]:
        s+=boot(x,y,r,c,zeil=True,s=1.1)
    s+=rib(238,236,60,s=0.95)
    return s+'</svg>'

def rib_zij(x,y,s=1.0):
    """Rib van opzij, boeg naar rechts, met een instructeur (hoofd, lijf, benen) achter de stuurconsole. (x, y) = midden op de waterlijn."""
    g=f'<g transform="translate({x} {y}) scale({s})">'
    g+='<rect x="-53" y="-26" width="12" height="15" rx="3" fill="#26314a"/><path d="M-47 -12 V7" stroke="#26314a" stroke-width="5"/>'
    g+='<path d="M-20 -17 H-6 L-4 -34" stroke="#3d4a5e" stroke-width="6.5" stroke-linejoin="round" stroke-linecap="round" fill="none"/>'  # benen: zittend
    g+='<rect x="-32" y="-22" width="15" height="12" rx="2" fill="#3d4a5e"/>'
    g+='<path d="M-24 -26 L-22 -46" stroke="#3d4a5e" stroke-width="15" stroke-linecap="round"/><path d="M-24 -26 L-22 -46" stroke="#f08a24" stroke-width="11.5" stroke-linecap="round"/>'
    g+='<path d="M-21 -44 L-10 -36 L2 -35" stroke="#3d4a5e" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'
    g+='<circle cx="-20" cy="-61" r="7.5" fill="#f2c29b" stroke="#3d4a5e" stroke-width="1.6"/>'
    g+='<path d="M3 -12 L6 -34 H13 L17 -12 Z" fill="#3d4a5e"/>'
    g+='<path d="M-44 -13 H26 Q 44 -14 52 -24 Q 54 -8 34 2 H-40 Q -46 -4 -44 -13 Z" fill="#7c8798" stroke="#3d4a5e" stroke-width="2"/><path d="M-42 -6 H32" stroke="#cdd4dd" stroke-width="2"/>'
    return g+'</g>'

def donder():
    W,H=400,262
    s=f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="Een buienwolk met bliksem links, een instructeur in een rib rechts, van opzij gezien. Tussen de flits en de donder tel je negen seconden. Negen gedeeld door drie is drie kilometer.">'
    s+=f'<clipPath id="on-k"><rect width="{W}" height="{H}" rx="12"/></clipPath><g clip-path="url(#on-k)"><rect width="{W}" height="{H}" fill="#e4eef4"/>'
    # wolk en bliksem
    s+='<g transform="translate(-14 -10) scale(0.94)"><path d="M30 92 q-6 -28 22 -34 q6 -30 42 -24 q18 -22 48 -6 q30 -6 34 22 q26 4 22 30 q0 14 -18 14 H48 q-22 0 -18 -2 z" fill="#5d6b82"/></g>'
    s+='<path d="M76 80 L60 124 H76 L62 172 L98 114 H82 L96 80 Z" fill="#f5c518" stroke="#c99a00" stroke-width="1.5"/>'
    # geluidsgolven, één per seconde
    s+='<text x="286" y="26" font-size="16" font-weight="800" text-anchor="middle" fill="#1d2747">tel de seconden</text>'
    s+=''.join(f'<path d="M{194+i*21} 60 q11 28 0 56" stroke="#6f8198" stroke-width="2.6" fill="none" opacity="{1-i*0.07:.2f}"/>' for i in range(9))
    s+='<g font-size="15.5" font-weight="700" fill="#1d2747" text-anchor="middle">'+''.join(f'<text x="{199+i*21}" y="51">{i+1}</text>' for i in range(9))+'</g>'
    s+='<path d="M0 172 q25 -5 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 V262 H0 Z" fill="#bfe0e9"/>'
    s+=rib_zij(326,176,0.92)
    s+='<path d="M0 178 q25 -5 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 V262 H0 Z" fill="#cfe8ee"/>'
    s+='<text x="76" y="200" font-size="16" font-weight="800" text-anchor="middle" fill="#1d2747">flits</text><text x="326" y="200" font-size="16" font-weight="800" text-anchor="middle" fill="#1d2747">donder</text>'
    s+='<rect x="106" y="214" width="188" height="38" rx="10" fill="#fff" stroke="#c8202f" stroke-width="2"/>'
    s+='<text x="200" y="239" font-size="17" font-weight="800" text-anchor="middle" fill="#c8202f">9 s ÷ 3 ≈ 3 km</text>'
    return s+'</g></svg>'

def land():
    W,H=480,300; random.seed(3)
    s=f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="Twee bovenaanzichten van een meer met een oever. Links aflandige wind: vlak water bij de kant, vlagerig en met luwte vlak onder de wal; de golven groeien pas verder op het meer. Rechts aanlandige wind: de golven groeien over het meer en staan het hoogst bij de kant; boten die stil liggen drijven naar de kant, de lagerwal.">'
    s+=f'<defs>{pijl_def("la-p",WIND)}{pijl_def("la-r","#c8202f")}</defs>'
    for p,(ox,aanl) in enumerate([(0,False),(244,True)]):
        s+=f'<defs><clipPath id="la-k{p}"><rect width="236" height="{H}" rx="12"/></clipPath></defs><g transform="translate({ox} 0)" clip-path="url(#la-k{p})">'
        s+=f'<rect width="236" height="{H}" rx="12" fill="#cfe8ee"/>'
        s+=f'<path d="M0 0 H236 V52 Q 180 62 118 56 T 0 58 Z" fill="{LAND}"/>'
        s+='<g fill="#5e9a4a">'+''.join(f'<circle cx="{x}" cy="{y}" r="9"/>' for x,y in [(16,22),(34,33),(204,33),(222,20)])+'</g>'
        # vlak vrij houden voor boot, tekst en pijlen
        vrij=[(4,232,62,98),(74,162,178,246)] if not aanl else [(4,232,62,92),(26,146,88,118),(62,162,120,170),(28,52,212,266),(184,208,212,266)]
        for row in range(7):
            y=78+row*30
            d=(row+1)/6 if not aanl else (6-row)/6
            d=min(1,max(0,d)); amp=2+6*d
            for col in range(6):
                x=12+col*38+(row%2)*14
                if y>258 or any(a-26<x<b and c-4<y<e+4 for a,b,c,e in vrij): continue
                s+=f'<path d="M{x} {y} q{6} {-amp:.1f} 12 0 q6 {amp:.1f} 12 0" stroke="#5a97b0" stroke-width="{1.2+1.4*d:.1f}" fill="none" opacity="{0.5+0.5*d:.2f}"/>'
        if not aanl:
            s+=f'<g stroke="{WIND}" stroke-width="3.6" marker-end="url(#la-p)"><path d="M66 8 V42"/><path d="M118 8 V42"/><path d="M170 8 V42"/></g>'
            s+='<text x="118" y="84" font-size="17" font-weight="800" text-anchor="middle" fill="#27516a">vlak bij de kant</text>'
            s+=boot(118,212,90,'#6c2888',zeil=True,s=1.15)
            s+='<text x="118" y="286" font-size="18" font-weight="800" text-anchor="middle" fill="#1d2747">Aflandig</text>'
        else:
            s+='<text x="118" y="36" font-size="17" font-weight="800" text-anchor="middle" fill="#1d2747">lagerwal</text>'
            s+=f'<g stroke="{WIND}" stroke-width="3.6" marker-end="url(#la-p)"><path d="M40 260 V222"/><path d="M196 260 V222"/></g>'
            s+=boot(118,146,90,'#00848e',zeil=False,s=1.15)
            s+='<path d="M118 126 V72" stroke="#c8202f" stroke-width="3" stroke-dasharray="6 5" marker-end="url(#la-r)"/>'
            s+='<text x="106" y="106" font-size="17" font-weight="800" fill="#c8202f" text-anchor="end">drijft af</text>'
            s+='<text x="118" y="286" font-size="18" font-weight="800" text-anchor="middle" fill="#1d2747">Aanlandig</text>'
        s+='</g>'
    return s+'</svg>'

if __name__=='__main__':
    for n,f in [('vlaag',vlaag),('donder',donder),('land',land)]:
        open(f'/home/claude/shots/t_{n}.svg','w').write(f())
