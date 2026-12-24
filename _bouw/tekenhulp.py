# Tekenhulp voor eigen SVG-tekeningen (bovenaanzicht). Vaste figuren: boot() = lesboot, rib() = motorboot,
# kelvin() = hekgolf (V-patroon), steiger(), bolder(). Gebruikt voor de tekeningen van jachtetiquette (15-12-2026).
# Gebruik: python3 _bouw/tekenhulp.py schrijft niets; importeer de functies en plak de SVG in de bronpagina.
import math
INK='#3d4a5e'; WATER='#d2ebef'; LAND='#cfe3b0'; HOUT='#b58b5a'; TOUW='#e07a12'
def boot(x,y,rot=0,kleur='#6c2888',zeil=True,s=1.0,tilt=0):
    g=f'<g transform="translate({x} {y}) rotate({rot+tilt}) scale({s})">'
    g+=f'<path d="M0 -26 C 9 -17, 10 -2, 9 18 L 7 25 L -7 25 L -9 18 C -10 -2, -9 -17, 0 -26 Z" fill="#fff" stroke="{kleur}" stroke-width="2.6"/>'
    g+='<rect x="-5.5" y="-4" width="11" height="25" rx="3" fill="#eef2f6"/>'
    g+=f'<path d="M0 25 V31" stroke="{INK}" stroke-width="2.4" stroke-linecap="round"/><path d="M0 22 V12" stroke="#8a6a3d" stroke-width="1.6" stroke-linecap="round"/>'
    if zeil:
        g+=f'<path d="M0 -12 Q 11 3 6 17 Z" fill="#f8fafc" stroke="#9aa8b8" stroke-width="1"/><path d="M0 -12 L6 17" stroke="{INK}" stroke-width="2" stroke-linecap="round"/>'
    else:
        g+=f'<path d="M0 -12 V17" stroke="#cfd6df" stroke-width="5" stroke-linecap="round"/><path d="M0 -12 V17" stroke="{INK}" stroke-width="2" stroke-linecap="round"/>'
    g+=f'<circle cx="0" cy="-12" r="2.4" fill="{INK}"/></g>'
    return g
def rib(x,y,rot=0,s=1.0):
    g=f'<g transform="translate({x} {y}) rotate({rot}) scale({s})">'
    g+='<path d="M0 -28 C 9 -26, 12 -16, 12 -6 V18 Q 12 24 6 24 H-6 Q -12 24 -12 18 V-6 C -12 -16, -9 -26, 0 -28 Z" fill="#7c8798" stroke="#3d4a5e" stroke-width="2"/>'
    g+='<path d="M0 -20 C 5 -19, 7 -12, 7 -5 V17 H-7 V-5 C -7 -12, -5 -19, 0 -20 Z" fill="#cdd4dd"/>'
    g+='<rect x="-4" y="-4" width="8" height="7" rx="1.5" fill="#3d4a5e"/><circle cx="0" cy="9" r="3.4" fill="#00848e"/>'
    g+='<rect x="-4" y="24" width="8" height="8" rx="2" fill="#26314a"/></g>'
    return g
def kelvin(sx,sy,ang,lengte,n=9,schaal=1.0,kleur='#4aa9c4'):
    # hekgolf: twee armen onder +-19.5 graden achter de boot, met golfjes (chevrons)
    out=''
    for side in (1,-1):
        a=math.radians(ang+180+side*19.5)
        for k in range(1,n+1):
            t=lengte*k/n
            px,py=sx+t*math.cos(a),sy+t*math.sin(a)
            # golfje loodrecht-ish op de arm, naar buiten gebogen
            w=(6+10*k/n)*schaal
            b=a+side*math.radians(55)
            x1,y1=px-w*math.cos(b),py-w*math.sin(b); x2,y2=px+w*math.cos(b),py+w*math.sin(b)
            cx,cy=px+side*4*math.cos(a+math.pi/2),py+side*4*math.sin(a+math.pi/2)
            op=max(0.35,1-k/(n*1.3))
            out+=f'<path d="M{x1:.1f} {y1:.1f} Q {cx:.1f} {cy:.1f} {x2:.1f} {y2:.1f}" fill="none" stroke="{kleur}" stroke-width="{2.4*schaal:.1f}" stroke-linecap="round" opacity="{op:.2f}"/>'
    return out
def steiger(x,y,w,h=20):
    g=f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{HOUT}"/>'
    g+=''.join(f'<path d="M{x+i} {y} V{y+h}" stroke="#9c7546" stroke-width="1"/>' for i in range(8,w,12))
    return g
def bolder(x,y): return f'<circle cx="{x}" cy="{y}" r="3.2" fill="#3d4a5e"/>'

# ---------- 1 golfslag ----------
def golfslag():
    W,P,B=400,156,30   # breedte, hoogte van een paneel, witte strook met tekst eronder
    H=2*(P+B)+8
    s=f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="Bovenaanzicht van een steiger met vijf afgemeerde lesboten, twee keer. Boven vaart een rib hard voorbij: achter de rib waaiert een V-vormige hekgolf uit die bij de steiger aankomt; de boten daar schommelen en stoten tegen de steiger. Onder vaart de rib langzaam: de golf is klein en dooft uit voor hij de steiger bereikt.">'
    o2=P+B+8
    s+=f'<defs><clipPath id="gs-k1"><rect width="{W}" height="{P}"/></clipPath><clipPath id="gs-k2"><rect y="{o2}" width="{W}" height="{P}"/></clipPath></defs>'
    for p,(oy,snel) in enumerate([(0,True),(o2,False)]):
        s+=f'<g clip-path="url(#gs-k{p+1})">'
        s+=f'<rect x="0" y="{oy}" width="{W}" height="{P}" fill="{WATER}"/>'
        rx,ry=350,oy+122
        if snel:
            s+=kelvin(rx-30,ry,0,310,n=11,schaal=1.0)
            s+=f'<path d="M{rx-34} {ry} H{rx-90}" stroke="#ffffff" stroke-width="6" opacity="0.45" stroke-linecap="round"/>'
        else:
            s+=kelvin(rx-30,ry,0,46,n=4,schaal=0.6)
        s+=steiger(0,oy,W,18)
        for i,bx in enumerate([50,120,190,260,330]):
            hit = snel and bx<=130
            s+=bolder(bx-7,oy+14)+bolder(bx+7,oy+14)
            s+=f'<path d="M{bx-7} {oy+14} L{bx-5} {oy+20} M{bx+7} {oy+14} L{bx+5} {oy+20}" stroke="{TOUW}" stroke-width="1.6"/>'
            s+=boot(bx,oy+48,180,['#6c2888','#00848e'][i%2],zeil=False,s=0.92,tilt=(12 if i%2 else -12) if hit else 0)
            if hit:
                s+=f'<g stroke="#c8202f" stroke-width="2.6" stroke-linecap="round"><path d="M{bx-16} {oy+24} l-6 -4 M{bx+16} {oy+24} l6 -4 M{bx-18} {oy+32} l-7 0"/></g>'
        s+=rib(rx,ry,90,s=0.95)+'</g>'
        k,z=('#c8202f','Te snel: de golf raakt de boten') if snel else ('#23793c','Rustig: kleine golf, niemand last')
        s+=f'<text x="200" y="{oy+P+21}" text-anchor="middle" font-size="16" font-weight="800" fill="{k}">{z}</text>'
    return s+'</svg>'

# ---------- 2 haven ----------
def haven():
    W,H=480,216
    s=f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="Bovenaanzicht van een steiger met vier lesboten, twee keer. Links rommelig: de boten liggen kriskras en tegen elkaar, lijnen lopen door elkaar en liggen los over de steiger, tassen staan midden op de steiger. Rechts netjes: alle boten liggen in een rij met de achterkant naar de steiger, elk met twee lijnen naar de bolders, stootwillen tussen de boten, opgeschoten lijnen en een vrije steiger.">'
    s+=f'<rect width="{W}" height="{H}" fill="{WATER}"/>'
    s+=steiger(0,0,W,40)
    s+='<path d="M240 0 V216" stroke="#fff" stroke-width="4" stroke-dasharray="8 6"/>'
    # rommelig
    for bx in (30,100,160,215): s+=bolder(bx,36)
    s+=boot(46,92,-12,'#6c2888',zeil=False)
    s+=boot(98,104,28,'#00848e',zeil=False)
    s+=boot(150,92,-6,'#6c2888',zeil=False)
    s+=boot(196,124,65,'#00848e',zeil=False)
    s+=f'<g stroke="{TOUW}" stroke-width="1.7" fill="none"><path d="M42 66 Q 70 50 100 36"/><path d="M106 80 Q 70 60 30 36"/><path d="M150 66 Q 190 52 215 36"/><path d="M178 112 Q 150 60 160 36"/><path d="M60 22 q6 -6 12 0 q6 6 12 0 q6 -6 12 0"/><path d="M176 14 q5 -5 10 0 q5 5 10 0 q5 -5 10 0 q5 5 10 0"/></g>'
    s+='<rect x="118" y="8" width="20" height="14" rx="4" fill="#c8202f"/><rect x="138" y="20" width="16" height="12" rx="4" fill="#21468b"/><rect x="12" y="18" width="18" height="13" rx="4" fill="#f5b52e"/>'
    s+='<g stroke="#c8202f" stroke-width="2.6" stroke-linecap="round"><path d="M74 96 l-6 -5 M76 104 l-7 0"/></g>'
    # netjes
    xs=[278,322,366,410]
    for i,bx in enumerate(xs):
        s+=bolder(bx-8,36)+bolder(bx+8,36)
        s+=f'<path d="M{bx-8} 36 L{bx-5} 44 M{bx+8} 36 L{bx+5} 44" stroke="{TOUW}" stroke-width="1.7"/>'
        s+=boot(bx,72,180,['#6c2888','#00848e'][i%2],zeil=False)
        s+=f'<circle cx="{bx}" cy="86" r="3.2" fill="none" stroke="{TOUW}" stroke-width="1.6"/><circle cx="{bx}" cy="86" r="1.4" fill="{TOUW}"/>'
    for gx in (300,344,388):
        s+=f'<rect x="{gx-3}" y="58" width="6" height="12" rx="3" fill="#fff" stroke="#6b7685" stroke-width="1.2"/>'
    # labels
    s+='<text x="134" y="192" text-anchor="middle" font-size="18" font-weight="800" fill="#c8202f">Rommelig</text>'
    s+='<text x="370" y="192" text-anchor="middle" font-size="18" font-weight="800" fill="#23793c">Zo doen wij het</text>'
    s+='<circle cx="66" cy="186" r="13" fill="#c8202f"/><path d="M60 180 l12 12 M72 180 l-12 12" stroke="#fff" stroke-width="3"/>'
    s+='<circle cx="276" cy="186" r="13" fill="#2e9e4f"/><path d="M269 186 l5 5 l9 -10" stroke="#fff" stroke-width="3" fill="none"/>'
    return s+'</svg>'

# ---------- 3 milieu ----------
def milieu():
    W,H=400,256
    s=f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="Bovenaanzicht van een oever met een rietkraag. In het riet ligt een nest met een vogel. Een lesboot zeilt rustig en op afstand langs de rietkraag, met een kleine golf. In de boot ligt een afvalzak.">'
    s+=f'<rect width="{W}" height="{H}" fill="{WATER}"/>'
    s+=f'<path d="M0 0 H{W} V80 H0 Z" fill="{LAND}"/>'
    s+='<path d="M0 50 Q 70 60 140 57 T 270 53 Q 340 60 400 48 V88 Q 340 99 270 91 T 140 97 T 0 89 Z" fill="#b9cf8e"/>'
    import random; random.seed(4)
    for _ in range(80):
        x=random.uniform(6,394); base=54+4*math.sin(x/40)
        y=random.uniform(base,base+33)
        tuft=''.join(f'<path d="M{x:.1f} {y:.1f} l{7*math.cos(a):.1f} {7*math.sin(a):.1f}"/>' for a in [random.uniform(0,6.28) for _ in range(5)])
        s+=f'<g stroke="#8a9a3c" stroke-width="1.4" stroke-linecap="round">{tuft}</g>'
    for x in (50,125,205,250,365):
        s+=f'<ellipse cx="{x}" cy="{70+6*math.sin(x/30):.0f}" rx="2.6" ry="5" fill="#8b5a2b"/>'
    # nest met vogel (bovenaanzicht)
    s+='<g transform="translate(306 90) scale(1.25)"><ellipse rx="18" ry="12" fill="#a07a48" stroke="#7a5a30" stroke-width="2"/><ellipse rx="10" ry="6.5" fill="#3d4a5e"/><circle cx="10" cy="-4" r="4" fill="#3d4a5e"/><path d="M13 -5 l5 -1" stroke="#f08a24" stroke-width="2"/></g>'
    # boot rustig op afstand
    s+=kelvin(88,196,0,50,n=4,schaal=0.65)
    s+=boot(124,196,90,'#6c2888',zeil=True,s=1.35)
    s+='<path d="M200 186 l3 -6 q4 -3 6 2 q4 8 -3 10 q-7 1 -6 -6 z" fill="#2b2b2b" transform="translate(108 201) scale(1.2) translate(-204 -186)"/>'
    s+='<path d="M124 172 V104" stroke="#2e9e4f" stroke-width="2.4" stroke-dasharray="5 4" marker-start="url(#mi-p)" marker-end="url(#mi-p)"/>'
    s+='<text x="136" y="146" font-size="15.5" font-weight="800" fill="#23793c">afstand houden</text>'
    s+='<text x="196" y="236" font-size="15" fill="#1d2747">afvalzak aan boord</text><path d="M192 230 L 114 206" stroke="#1d2747" stroke-width="1.4"/>'
    s+='<text x="394" y="134" font-size="15" fill="#1d2747" text-anchor="end">nest in het riet</text><path d="M326 119 L 316 108" stroke="#1d2747" stroke-width="1.4"/>'
    s+='<defs><marker id="mi-p" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" refX="5" refY="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#2e9e4f"/></marker></defs>'
    return s+'</svg>'

# ---------- 4 ruimte ----------
def ruimte():
    W,H=460,280
    s=f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="Bovenaanzicht van een vaart met een brug, twee keer. Links liggen de lesboten verspreid in de vaargeul en voor de doorvaart; een jacht kan niet verder. Rechts liggen de lesboten compact in een rij langs het remmingwerk aan één kant; de vaargeul is vrij en het jacht vaart door de brugopening.">'
    s+=f'<rect width="{W}" height="{H}" fill="{WATER}"/>'
    s+='<defs><clipPath id="ru-l"><rect x="0" y="0" width="228" height="280"/></clipPath><clipPath id="ru-r"><rect x="232" y="0" width="228" height="280"/></clipPath><marker id="ru-p" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" refX="5" refY="5" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#2e9e4f"/></marker></defs>'
    def paneel(ox,goed):
        p=f'<g clip-path="url(#ru-{"r" if goed else "l"})">'
        p+=f'<rect x="{ox}" y="0" width="22" height="280" fill="{LAND}"/><rect x="{ox+206}" y="0" width="22" height="280" fill="{LAND}"/>'
        # brug met twee kleppen open
        p+=f'<rect x="{ox+22}" y="40" width="66" height="20" fill="#8a748f"/><rect x="{ox+140}" y="40" width="66" height="20" fill="#8a748f"/>'
        p+=f'<rect x="{ox+88}" y="40" width="10" height="20" fill="#5e4a63"/><rect x="{ox+130}" y="40" width="10" height="20" fill="#5e4a63"/>'
        p+=f'<path d="M{ox+22} 40 H{ox+206} M{ox+22} 60 H{ox+206}" stroke="#5e4a63" stroke-width="1.5"/>'
        # remmingwerk rechts onder de brug
        p+=''.join(f'<circle cx="{ox+196}" cy="{y}" r="3" fill="#6b4f2e"/>' for y in range(80,262,14))
        p+=f'<path d="M{ox+196} 80 V256" stroke="#8b6b3d" stroke-width="3"/>'
        # vaargeul
        p+=f'<path d="M{ox+114} 70 V{250 if goed else 275}" stroke="#7fc6cf" stroke-width="2" stroke-dasharray="6 6"/>'
        if goed:
            for i,y in enumerate((100,150,200)):
                p+=boot(ox+180,y,0,'#00848e',zeil=False,s=0.85)+boot(ox+158,y,0,'#6c2888',zeil=False,s=0.85)
            # jacht door de opening
            p+=f'<g transform="translate({ox+114} 96)"><path d="M0 -34 C 12 -22, 14 -2, 12 30 L 9 38 H-9 L-12 30 C -14 -2, -12 -22, 0 -34 Z" fill="#f6f2e8" stroke="#6b7685" stroke-width="2"/><rect x="-6" y="-4" width="12" height="20" rx="3" fill="#d9d2c2"/></g>'
            p+=f'<text x="{ox+114}" y="24" font-size="17" font-weight="800" fill="#23793c" text-anchor="middle">Goed: compact</text>'
        else:
            for (x,y,r,c) in [(70,96,-20,'#6c2888'),(112,128,15,'#00848e'),(150,100,30,'#6c2888'),(84,180,40,'#00848e'),(140,196,-10,'#6c2888'),(176,150,-25,'#00848e')]:
                p+=boot(ox+x,y,r,c,zeil=False,s=0.85)
            p+=f'<g transform="translate({ox+114} 246)"><path d="M0 -34 C 12 -22, 14 -2, 12 30 L 9 38 H-9 L-12 30 C -14 -2, -12 -22, 0 -34 Z" fill="#f6f2e8" stroke="#6b7685" stroke-width="2"/><rect x="-6" y="-4" width="12" height="20" rx="3" fill="#d9d2c2"/></g>'
            p+=f'<g transform="translate({ox+148} 236)"><circle r="11.5" fill="#c8202f"/><text y="5.8" text-anchor="middle" font-size="16.5" font-weight="900" fill="#fff">!</text></g>'
            p+=f'<text x="{ox+114}" y="24" font-size="17" font-weight="800" fill="#c8202f" text-anchor="middle">Fout: verspreid</text>'
        return p+'</g>'
    s+=paneel(0,False)+paneel(232,True)
    s+='<path d="M230 0 V280" stroke="#fff" stroke-width="4"/>'
    s+='<text x="436" y="274" font-size="16" fill="#1d2747" text-anchor="end">remmingwerk</text>'
    return s+'</svg>'

# ---------- 5 vlaggen ----------
def vlaggen():
    """Zijaanzicht vanaf stuurboord (boeg rechts), voor anker met opgedoekt grootzeil. Beide vlaggen waaien naar achteren."""
    W,H=400,300
    s=f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="Zeilboot gezien vanaf stuurboord, de boeg wijst naar rechts. De Nederlandse natievlag hangt op het achterschip aan een vlaggenstok. Onder de zaling aan stuurboord hangt een Duitse gastenvlag.">'
    s+=f'<rect y="244" width="{W}" height="56" fill="{WATER}"/>'
    # stagen, mast, zaling en want
    s+='<path d="M210 22 L352 214 M210 22 L98 218" stroke="#8a9bb0" stroke-width="1.6"/>'
    s+=f'<path d="M210 216 V18" stroke="{INK}" stroke-width="5"/>'
    s+='<path d="M210 24 L218 96 L214 216" stroke="#8a9bb0" stroke-width="1.6" fill="none"/>'
    s+=f'<path d="M208 96 H220" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>'
    # giek met opgedoekt zeil
    s+='<path d="M206 176 Q 160 164 122 176 L122 182 H206 Z" fill="#f8fafc" stroke="#9aa8b8" stroke-width="1.4"/>'
    s+='<path d="M140 171 V183 M162 169 V183 M184 171 V183" stroke="#e07a12" stroke-width="2"/>'
    s+=f'<path d="M208 184 H116" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>'
    # romp met kajuit
    s+='<path d="M196 216 L206 198 H268 L284 216 Z" fill="#fff" stroke="#8a748f" stroke-width="2"/><rect x="216" y="203" width="17" height="7" rx="3" fill="#7fb3c8"/><rect x="242" y="203" width="17" height="7" rx="3" fill="#7fb3c8"/>'
    s+='<path d="M80 216 Q 220 224 362 208 Q 346 240 318 256 H112 Q 90 246 80 216 Z" fill="#efeaf3" stroke="#6c2888" stroke-width="2.4"/>'
    s+=f'<path d="M0 246 Q 50 241 100 246 T 200 246 T 300 246 T 400 246 V264 H0 Z" fill="{WATER}"/><path d="M0 246 Q 50 241 100 246 T 200 246 T 300 246 T 400 246" stroke="#7fc6cf" stroke-width="2" fill="none"/>'
    # natievlag aan de vlaggenstok
    s+=f'<path d="M90 218 L74 148" stroke="{INK}" stroke-width="3.4" stroke-linecap="round"/>'
    s+='<g transform="translate(74 150) rotate(-13)"><rect x="-58" width="58" height="12" fill="#ae1c28"/><rect x="-58" y="12" width="58" height="12" fill="#fff"/><rect x="-58" y="24" width="58" height="12" fill="#21468b"/><rect x="-58" width="58" height="36" fill="none" stroke="#8a9bb0" stroke-width="0.8"/></g>'
    # gastenvlag aan het vlaggenlijntje onder de zaling
    s+=f'<path d="M218 98 V150" stroke="{INK}" stroke-width="1.4"/>'
    s+='<g transform="translate(218 106)"><rect x="-39" width="39" height="8" fill="#111"/><rect x="-39" y="8" width="39" height="8" fill="#dd0000"/><rect x="-39" y="16" width="39" height="8" fill="#ffce00"/></g>'
    s+='<g font-size="15" fill="#1d2747"><text x="10" y="106" font-size="16" font-weight="800">Natievlag</text><text x="10" y="125">achterschip</text>'
    s+='<text x="276" y="60" font-size="16" font-weight="800">Gastenvlag</text><text x="276" y="79">stuurboord,</text><text x="276" y="98">onder de zaling</text>'
    s+='<text x="84" y="286">achter</text><text x="318" y="286">voor</text></g>'
    s+='<path d="M271 72 L224 104" stroke="#1d2747" stroke-width="1.4"/>'
    return s+'</svg>'
