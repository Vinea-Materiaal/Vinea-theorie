"""Bouwt de pagina's van de Vinea-theoriesite uit _bouw/paginas/*.html.

Elke bronpagina begint met een kop van regels `sleutel: waarde`, dan een regel `---`, dan de
inhoud (alles tussen <body> en de scripts). Sleutels:
  pad      uitvoerpad, bijv. programma/sturen.html
  titel    paginatitel
  laag     voorbereiding | programma | lesgeven | trainers | (leeg voor home)
  css      extra css-bestanden, komma-gescheiden (optioneel)
  js       extra js-bestanden na core/model, komma-gescheiden (optioneel)
  engine   ja  → laad core.js en model.js (Zeilnerd)
  doen     één zin voor de overzichten: wat doe je in deze les? Begint met een werkwoord
  zoek     extra zoekwoorden voor begrippen.html (optioneel)
  omschrijving  één of twee zinnen voor zoekmachines en gedeelde links (optioneel; anders de vraag bovenaan)

Gebruik:  python3 _bouw/bouw.py   (vanuit de map van de site)
"""
import hashlib
import json
import re
from html import escape as html_escape, unescape
from pathlib import Path

from lestijd import meet

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "_bouw" / "paginas"
SITE = "https://vinea-materiaal.github.io/Vinea-theorie/"

LAGEN = [
    ("voorbereiding", "Voorbereiding", "voorbereiding/index.html"),
    ("programma", "Theorieprogramma", "programma/index.html"),
]
SECTIES = [("zwaardboot", "Zwaardboot"), ("kielboot", "Kielboot"), ("catamaran", "Catamaran"), ("surf", "Surf")]

HEAD = """<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{titel} · Vinea theorie</title>
<meta name="description" content="{omschrijving}">
<meta property="og:title" content="{titel} · Vinea theorie">
<meta property="og:description" content="{omschrijving}">
<meta property="og:type" content="website">
<meta property="og:locale" content="nl_NL">
<meta property="og:url" content="{site}{pad}">
<meta property="og:image" content="{site}img/deel.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{p}img/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&family=Nunito+Sans:wght@400;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{p}css/zeilnerd.css">
<link rel="stylesheet" href="{p}css/vinea.css">
{css}<script src="{p}js/sectie.js"{wissel}></script>
</head>
<body>
<header class="topbar">
  <a class="brand" href="{p}index.html"><img src="{p}img/vinea-logo.svg" alt="Vinea"><small>Theorie instructeursopleiding</small></a>
  <label class="sectie-top"><span>Sectie</span>
    <select data-sectie-select>
{opties}
    </select>
  </label>
  <a class="zoeklink" href="{p}begrippen.html#zoeken"{zoekhier}><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12.8 12.8L18 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg><span>Zoeken</span></a>
  <nav class="chapters-nav" aria-label="Onderdelen van de site">
    <ul class="lagen">
{lagen}
    </ul>
  </nav>
</header>
"""

FOOT = """
<footer><img src="{p}img/vinea-logo.svg" alt="" height="14" style="vertical-align:-2px;margin-right:6px">Vinea Watersport · Theorie instructeursopleiding · interactieve onderdelen op basis van Zeilnerd</footer>
{js}</body>
</html>
"""


# Old pages of the toepassing per sectie (Z1–Z3, K1–K4, C1–C3), replaced by the four themes. Links that were
# shared or bookmarked keep working: old path → (default target, {old anchor: new target}).
# A target is "theme page#anchor" inside programma/toepassing/.
T1, T2, T3, T4 = ("gewicht-en-balans.html", "sturen-en-onderwaterschip.html",
                  "schijnbare-wind.html", "zeilvorm-en-twist.html")


def _zelfde(thema, *ankers):
    return {a: f"{thema}#{a}" for a in ankers}


DOORVERWIJZINGEN = {
    "zwaardboot/gewicht": (T1, {**_zelfde(T1, "kennen", "helling", "v7-2", "v6-1", "trapeze", "trapezelab", "tekenen", "check"),
                                "stabiel": f"{T1}#koppel"}),
    "zwaardboot/zwaard-en-trim": (f"{T2}#zwaard", {**_zelfde(T2, "kennen", "zwaard", "tekenen", "check"),
                                                   "trim": f"{T4}#neerhouder", "v9-2": f"{T4}#trimbord"}),
    "zwaardboot/snelheid": (f"{T3}#planeren", {**_zelfde(T3, "kennen", "planeren", "v8-1", "kruisen", "tekenen", "check"),
                                               "hijsen": f"{T3}#gennaker", "v8-2": f"{T1}#waterlijn"}),
    "kielboot/gewicht": (T1, {**_zelfde(T1, "kennen", "helling", "v7-2", "voorachter", "tekenen", "check"),
                              "kiel": f"{T1}#koppel"}),
    "kielboot/roer": (f"{T2}#roer", {**_zelfde(T2, "kennen", "v4-2", "tekenen", "check"),
                                     "ontbinden": f"{T2}#roer", "plek": f"{T2}#roerplek"}),
    "kielboot/zeilen": (f"{T3}#aantrekken", {**_zelfde(T3, "kennen", "tekenen", "check"),
                                             "overstag": f"{T3}#aantrekken", "spi": f"{T3}#gennaker"}),
    "kielboot/weerstand-en-vlaag": (f"{T1}#waterlijn", {**_zelfde(T1, "kennen", "tekenen", "check"),
                                                        "nat": f"{T1}#waterlijn", "v8-2": f"{T1}#waterlijn",
                                                        "vlaag": f"{T3}#oploeven"}),
    "catamaran/gewicht": (T1, {**_zelfde(T1, "kennen", "helling", "v7-2", "voorachter", "tekenen", "check"),
                               "omslaan": f"{T1}#duiken", "drift": f"{T2}#drift"}),
    "catamaran/mast-en-twist": (f"{T4}#mast", {**_zelfde(T4, "kennen", "mast", "latten", "twist", "tekenen", "check"),
                                               "v9-2": f"{T4}#trimbord"}),
    "catamaran/snelheid": (f"{T3}#harder", {**_zelfde(T3, "kennen", "harder", "afkruisen", "weerstand", "tekenen", "check"),
                                            "vlaag": f"{T3}#vlaag-afkruisen"}),
}

DOOR = """<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Verplaatst · Vinea theorie</title>
<noscript><meta http-equiv="refresh" content="0; url={basis}{doel}"></noscript>
<script>
(() => {{
  const ankers = {ankers};
  const hash = location.hash.slice(1);
  const doel = (Object.prototype.hasOwnProperty.call(ankers, hash) ? ankers[hash] : "{doel}").split("#");
  location.replace("{basis}" + doel[0] + location.search + (doel[1] ? "#" + doel[1] : ""));
}})();
</script>
</head>
<body>
<p>Deze pagina is verplaatst naar <a href="{basis}{doel}">{naam}</a>.</p>
</body>
</html>
"""


def doorverwijzing(oud: str) -> Path:
    doel, ankers = DOORVERWIJZINGEN[oud]
    uit = ROOT / "programma" / f"{oud}.html"
    uit.parent.mkdir(parents=True, exist_ok=True)
    uit.write_text(DOOR.format(basis="../toepassing/", doel=doel, ankers=json.dumps(ankers), naam="Aero hydro toepassing"), encoding="utf-8")
    return uit


# Pages that were removed and now point to another place (path -> (target relative to the page, name)).
VERHUISD = {
    "programma/algemeen/index.html": ("../index.html#algemeen", "Theorieprogramma · Algemene kennis"),
}


def verhuisd(pad: str) -> Path:
    doel, naam = VERHUISD[pad]
    uit = ROOT / pad
    uit.parent.mkdir(parents=True, exist_ok=True)
    uit.write_text(DOOR.format(basis="", doel=doel, ankers="{}", naam=naam), encoding="utf-8")
    return uit


# Onderwerpen in de volgorde van de programmapagina voor {lesmenu} en {algemeen-pager:slug}.
ALGEMEEN = [
    ("materialen", "Materiaal", "../../voorbereiding/materiaal/index.html?via=algemeen"),
    ("buitenboordmotor", "Buitenboordmotor", "buitenboordmotor.html"),
    ("schiemannen", "Schiemannen", "schiemannen.html"),
    ("grote-schepen", "Grote schepen", "grote-schepen.html"),
    ("ehbo", "EHBO", "ehbo.html"),
    ("wedstrijdzeilen", "Wedstrijdzeilen", "wedstrijdzeilen.html"),
    ("wedstrijdtactiek", "Wedstrijdtactiek", "wedstrijdtactiek.html"),
    ("meteorologie", "Meteorologie", "meteorologie.html"),
    ("jachtetiquette", "Jachtetiquette en milieu", "jachtetiquette-en-milieu.html"),
]


def algemeen(html: str) -> str:
    def pager(m):
        hier = m.group(1)
        mét = [a for a in ALGEMEEN if a[2]]
        i = [a[0] for a in mét].index(hier)
        vorige = f'<a href="{mét[i-1][2]}">← {mét[i-1][1]}</a>' if i > 0 else '<a href="../index.html#algemeen">← Theorieprogramma</a>'
        volgende = f'<a href="{mét[i+1][2]}">{mét[i+1][1]} →</a>' if i + 1 < len(mét) else '<a href="../index.html#algemeen">Theorieprogramma →</a>'
        return f'<nav class="pager">{vorige}{volgende}</nav>'

    return re.sub(r"\{algemeen-pager:([a-z-]+)\}", pager, html)


# Eén lijst voor de hoofdstukken op de programmapagina, de hoofdstukbalk en vorige/volgende.
SURF_BASIS = [
    ("krachten", "Krachten op je plank"),
    ("wind", "Wind"),
    ("zeil", "Hoe een zeil werkt"),
    ("vin-en-zwaard", "Vin en zwaard"),
    ("planeren", "Planeren"),
    ("zeilsturing", "Zeilsturing"),
    ("trim", "Trim"),
]
SURF_THEMAS = [
    ("boardsturing", "Boardsturing"),
    ("sturen", "Sturen rond de boei"),
    ("in-plane", "In planee komen en blijven"),
    ("vin-en-spin-out", "Vin en spin-out"),
]


def surf(html: str, pad: str) -> str:
    def lijst(paginas, prefix, map_):
        return "\n".join(
            f'      <li><span><a href="{prefix}{slug}.html">{i} {naam}</a> {{les:{map_}/{slug}.html}}</span></li>'
            for i, (slug, naam) in enumerate(paginas, 1)
        )

    if "{surf-basis}" in html:
        html = html.replace("{surf-basis}", lijst(SURF_BASIS, "surf/", "programma/surf"))
    if "{surf-themas}" in html:
        html = html.replace("{surf-themas}", lijst(SURF_THEMAS, "surf/toepassing/" if pad == "programma/index.html" else "", "programma/surf/toepassing"))
    if "{surf-pager}" not in html:
        return html

    thema = "/toepassing/" in pad
    paginas = SURF_THEMAS if thema else SURF_BASIS
    hier = [slug for slug, _ in paginas].index(Path(pad).stem)

    def link(i, terug):
        if i < 0:
            href, naam = ("index.html", "Aero hydro toepassing") if thema else ("../index.html#basis", "Theorieprogramma")
        elif i == len(paginas):
            href, naam = ("../../index.html#algemeen", "Algemene kennis") if thema else ("toepassing/index.html", "Aero hydro toepassing")
        else:
            slug, titel = paginas[i]
            href, naam = slug + ".html", ("Thema " if thema else "") + f"{i+1}. {titel}"
        tekst = "← " + naam if terug else naam + " →"
        return f'<a href="{href}">{tekst}</a>'

    pager = f'<nav class="pager">{link(hier-1, True)}{link(hier+1, False)}</nav>'
    return html.replace("{surf-pager}", pager)


# Net als bij de boten komt Materiaal terug in zowel de voorbereiding als het programma.
SURF_MATERIAAL = [
    ("1-boards", "Boards"),
    ("2-vinnen", "Vinnen en voetbanden"),
    ("3-tuig", "Tuig en trapeze"),
    ("4-disciplines", "Disciplines"),
    ("5-ankers", "Ankers"),
    ("6-onderhoud", "Onderhoud"),
    ("7-onderdelen", "Jouw surfset"),
]


def materiaal_uitgang(href: str, terug: bool) -> str:
    kant = "vorige" if terug else "volgende"
    tekst = "← Voorbereiding" if terug else "Voorbereiding →"
    return f'<a data-uitgang="{kant}" href="{href}#materiaal">{tekst}</a>'


def surfmateriaal(html: str, pad: str) -> str:
    if "{ankerles}" in html:
        html = html.replace("{ankerles}", (SRC.parent / "ankerles.html").read_text(encoding="utf-8").strip("\n"))
    if "{surfmat-lijst}" in html:
        regels = [
            f'      <li><span><a href="materiaal/surf/{slug}.html">{naam}</a> {{les:voorbereiding/materiaal/surf/{slug}.html}}</span></li>'
            for slug, naam in SURF_MATERIAAL
        ]
        html = html.replace("{surfmat-lijst}", "\n".join(regels))
    if "{surfmat-pager}" not in html:
        return html

    paginas = [("index", "Overzicht")] + SURF_MATERIAAL
    hier = [s for s, _ in paginas].index(Path(pad).stem)

    def link(i, terug):
        if 0 <= i < len(paginas):
            slug, naam = paginas[i]
            if i:
                naam = f"{i}. {naam}"
        else:
            return materiaal_uitgang("../../index.html", terug)
        tekst = "← " + naam if terug else naam + " →"
        return f'<a href="{slug}.html">{tekst}</a>'

    pager = f'<nav class="pager">{link(hier-1, True)}{link(hier+1, False)}</nav>'
    return html.replace("{surfmat-pager}", pager)


# De volgorde in het hoofdstukmenu bepaalt ook de positie boven de lestitel.
# Een overzicht telt niet als les. De algemene onderwerpen hebben geen nummer in hun naam.
LESSEN = {
    "voorbereiding/bpr": [
        ("1-begrippen.html", "Begrippen"), ("2-zeemanschap.html", "Zeemanschap en de schipper"),
        ("3-vaarregels.html", "Vaarregels"), ("4-lichten-dagtekens.html", "Lichten en dagtekens"),
        ("5-geluidsseinen.html", "Geluidsseinen"), ("6-borden-bruggen-sluizen.html", "Borden, bruggen en sluizen"),
        ("7-betonning.html", "Betonning"),
    ],
    "voorbereiding/basis": [
        ("1-kracht.html", "Kracht als pijl"), ("2-draaien.html", "Draaien"),
        ("3-omvallen.html", "Waarom je boot niet omvalt"), ("4-schijnbare-wind.html", "Schijnbare wind"),
    ],
    "voorbereiding/materiaal": [
        ("1-rompen.html", "Rompen"), ("2-tuigage.html", "Tuigage"), ("3-lijnen.html", "Lijnen"),
        ("4-ankers.html", "Ankers"), ("5-onderhoud.html", "Onderhoud"), ("6-jouw-boot.html", "Jouw boot"),
    ],
    "voorbereiding/materiaal/surf": [(slug + ".html", naam) for slug, naam in SURF_MATERIAAL],
    "programma": [
        ("krachten.html", "Krachten op je boot"), ("wind.html", "Wind"), ("zeil.html", "Hoe een zeil werkt"),
        ("tegen-de-wind.html", "Tegen de wind in"), ("stabiliteit.html", "Stabiliteit"),
        ("sturen.html", "Sturen"), ("trim.html", "Trim"),
    ],
    "programma/surf": [(slug + ".html", naam) for slug, naam in SURF_BASIS],
    "programma/toepassing": [
        (T1, "Gewicht en balans"), (T2, "Sturen en onderwaterschip"),
        (T3, "Schijnbare wind in de praktijk"), (T4, "Zeilvorm en twist"),
    ],
    "programma/surf/toepassing": [(slug + ".html", naam) for slug, naam in SURF_THEMAS],
    "programma/algemeen": [(href, naam) for _, naam, href in ALGEMEEN if href],
}


def lesnavigatie(html: str, pad: str) -> str:
    """Houd wisselen van les en springen binnen de les uit elkaar, ook zonder scripts."""
    if "{lesmenu}" not in html:
        return html
    mapnaam, bestand = pad.rsplit("/", 1)
    lessen = LESSEN[mapnaam]
    soort, meervoud = "hoofdstuk", "hoofdstukken"
    if mapnaam.endswith("/toepassing"):
        soort, meervoud = "thema", "thema’s"
    elif mapnaam == "programma/algemeen":
        soort, meervoud = "onderwerp", "onderwerpen"

    def link(href, naam):
        hier = ' aria-current="page"' if href == bestand else ""
        return f'<a href="{href}"{hier}>{naam}</a>'

    links = []
    if pad.startswith("voorbereiding/"):
        links.append(link("index.html", "Overzicht"))
    for i, (href, naam) in enumerate(lessen, 1):
        nummer = "" if soort == "onderwerp" else f'<span class="nr">{i}</span> '
        links.append(link(href, nummer + naam))

    positie = "Overzicht"
    if bestand != "index.html":
        nummer = [href for href, _ in lessen].index(bestand) + 1
        positie = f"{soort.capitalize()} {nummer} van {len(lessen)}"
    menu = ('<details class="lesmenu" name="lesnavigatie">\n'
            f'    <summary><span class="positie">{positie}</span> Alle {meervoud}</summary>\n'
            f'    <nav class="bpr-nav" aria-label="Alle {meervoud}">{" ".join(links)}</nav>\n'
            '  </details>')
    html = html.replace("{lesmenu}", menu)
    # De bron bepaalt de korte namen en de volgorde van de lokale links.
    return re.sub(r'(<nav class="onderdelen".*?</nav>)',
                  rf'<details class="inhoudsopgave" name="lesnavigatie"><summary>In dit {soort}</summary>\n  \1\n  </details>',
                  html, flags=re.S)


def wisselpad(pad: str, p: str) -> str:
    """Bij wisselen tussen boot en surf naar dezelfde les of de bijbehorende wegwijzer."""
    if pad.startswith("voorbereiding/materiaal/"):
        # Lijnen is ook vanuit Schiemannen voor alle secties bereikbaar.
        paar = {"index": "index", "1-rompen": "1-boards", "2-tuigage": "3-tuig",
                "4-ankers": "5-ankers", "5-onderhoud": "6-onderhoud", "6-jouw-boot": "7-onderdelen"}
        les = Path(pad).stem
        if "/surf/" in pad:
            doel = {v: k for k, v in paar.items()}.get(les, "index")
            return f' data-naar-boot="../{doel}.html"'
        if les in paar:
            return f' data-naar-surf="surf/{paar[les]}.html"'
        return ""
    if not pad.startswith("programma/"):
        return ""
    les = pad.removeprefix("programma/")
    naar_boot = les.startswith("surf/")
    les = les.removeprefix("surf/")
    if les.startswith("toepassing/"):
        doel = "toepassing/index.html"
    elif "/" not in les and les != "index.html":
        paar = {"tegen-de-wind.html": "vin-en-zwaard.html", "sturen.html": "zeilsturing.html"}
        if naar_boot:
            paar = {v: k for k, v in paar.items()}
        doel = paar.get(les, les)
        if les in ("stabiliteit.html", "planeren.html"):
            return f' data-naar-{"boot" if naar_boot else "surf"}="{p}programma/index.html#basis"'
    else:
        return ""
    if naar_boot:
        return f' data-naar-boot="{p}programma/{doel}"'
    return f' data-naar-surf="{p}programma/surf/{doel}"'


# ---------- Overzichten: wat doe je, en hoe lang ----------
def _lessen() -> dict:
    uit = {}
    for bron in SRC.glob("*.html"):
        kop, inhoud = bron.read_text(encoding="utf-8").split("\n---\n", 1)
        meta = {k.strip(): v.strip() for k, v in (regel.split(":", 1) for regel in kop.strip().splitlines())}
        if "doen" not in meta:
            continue
        inhoud = surfmateriaal(inhoud, meta["pad"])   # de ankerles staat in een eigen bestand
        les = meet(inhoud, "/surf/" in meta["pad"])
        # Staat de tijd al op de pagina zelf, dan geldt die. Zo zeggen les en overzicht hetzelfde.
        eigen = re.search(r'class="tijd"[^>]*>± (\d+) minuten', inhoud)
        uit[meta["pad"]] = {**les, "doen": meta["doen"], "minuten": int(eigen.group(1)) if eigen else les["minuten"]}
    return uit


def overzicht(html: str) -> str:
    """Vul {les:pad} (zin, tijd, modellen en zelftest) en {tijd:pad} in."""
    if "{les:" not in html and "{tijd:" not in html:
        return html

    def regel(m):
        les = LESINFO[m.group(3)]
        n = les["modellen"]
        delen = [f'± {les["minuten"]} min'] + ([f'{n} model{"len" if n > 1 else ""}'] if n else []) + (["zelftest"] if les["zelftest"] else [])
        toets = "" if les["zelftest"] else ' data-toets="nee"'
        return f'<a{toets}{m.group(1)}</a>{m.group(2)}<span class="wat">{les["doen"]}</span><span class="duur">{" · ".join(delen)}</span>'

    html = re.sub(r"<a([^>]*>[^<]*)</a>(\s*)\{les:([^}]+)\}", regel, html)
    return re.sub(r"\{tijd:([^}]+)\}", lambda m: f'± {LESINFO[m.group(1)]["minuten"]} min', html)


# ---------- Zoeken en begrippen ----------
BEGRIPPEN = json.loads((ROOT / "_bouw" / "begrippen.json").read_text(encoding="utf-8"))   # [naam, zoekwoorden, zin, link]


def slug(naam: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", re.sub(r"\(.*?\)", "", naam).strip().lower())


def begrippen(html: str) -> str:
    """Vul {letterbalk} en {begrippen} op begrippen.html."""
    if "{begrippen}" not in html:
        return html
    groepen = {}
    for naam, _, zin, link in sorted(BEGRIPPEN, key=lambda b: b[0].lower()):
        groepen.setdefault(naam[0].upper(), []).append(
            f'<div class="begrip" id="{slug(naam)}"><dt>{naam}</dt><dd>{html_escape(zin)} <a href="{link}">Lees meer<span class="voorlees"> over {naam.lower()}</span></a></dd></div>')
    balk = " ".join(f'<a href="#letter-{k.lower()}">{k}</a>' for k in groepen)
    lijst = "\n".join(f'    <h3 id="letter-{k.lower()}">{k}</h3>\n    <dl class="begrippen">\n      ' + "\n      ".join(v) + "\n    </dl>" for k, v in groepen.items())
    return html.replace("{letterbalk}", f'<nav class="letterbalk" aria-label="Begrippen per letter">{balk}</nav>').replace("{begrippen}", lijst)


def zonder_opmaak(html: str) -> str:
    html = re.sub(r"<(svg|script|style)\b.*?</\1>|<!--.*?-->", " ", html, flags=re.S)
    return re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", html))).replace(" .", ".").replace(" ,", ",").replace(" :", ":").strip()


def zoekindex() -> Path:
    """Maak js/zoekindex.js: van elke pagina de titel, het pad en per onderdeel de kop en de eerste 120 tekens."""
    paginas = []
    for bron in sorted(SRC.glob("*.html")):
        kop, inhoud = bron.read_text(encoding="utf-8").split("\n---\n", 1)
        meta = {k.strip(): v.strip() for k, v in (regel.split(":", 1) for regel in kop.strip().splitlines())}
        if meta["pad"] in ("index.html", "begrippen.html", "voorbereiding/index.html", "programma/index.html"):
            continue
        titel = zonder_opmaak(re.search(r"<h1>(.*?)</h1>", inhoud, re.S).group(1))
        delen, plekken = [], list(re.finditer(r'<(?:section|div data-boten|div class="viz")[ >][^>]*>?', inhoud))
        for i, m in enumerate(plekken):
            anker = re.search(r'\bid="([^"]+)"', m.group(0))
            if not anker or anker.group(1) in ("tekenen", "check"):
                continue
            # Een <div data-boten> heeft zijn kop in de eerste <section> erin.
            tot = i + (2 if m.group(0).startswith("<div data-boten") else 1)
            stuk = inhoud[m.end():plekken[tot].start() if tot < len(plekken) else len(inhoud)]
            h = re.search(r"<h[23][^>]*>(.*?)</h[23]>", stuk, re.S)
            if not h:
                continue
            naam = re.sub(r"^(Probeer het zelf\s*|★\s*|\d\s+(·\s*)?)", "", zonder_opmaak(re.sub(r'<span class="(?:typisch|lading)">.*?</span>', "", h.group(1))))
            eigen = re.search(r'\bdata-zoek="([^"]+)"', m.group(0))   # eigen naam in de zoekresultaten
            naam = eigen.group(1) if eigen else naam
            rest = stuk[h.end():]
            tekst = zonder_opmaak(" ".join(re.findall(r"<p\b[^>]*>(.*?)</p>", rest, re.S)))
            if len(tekst) > 120:
                tekst = tekst[:120].rsplit(" ", 1)[0] + "…"
            meer = " ".join(dict.fromkeys(zonder_opmaak(" ".join(re.findall(r"<(?:h3|b|summary)>(.*?)</", rest, re.S))).lower().split()))[:400]
            delen.append([anker.group(1), naam, tekst, meer])
        paginas.append([titel, meta["pad"], meta.get("zoek", ""), delen])
    lijst = [[naam, extra, zin, slug(naam)] for naam, extra, zin, _ in BEGRIPPEN]
    uit = ROOT / "js" / "zoekindex.js"
    uit.write_text("/* Gemaakt door _bouw/bouw.py, niet zelf wijzigen. */\nwindow.ZOEKINDEX = "
                   + json.dumps({"begrippen": lijst, "paginas": paginas}, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    return uit


LESINFO = _lessen()


def versies(html: str, p: str) -> str:
    """Add ?v=<hash of the file> to every local css/js link, so browsers fetch a changed file at once."""
    def vervang(m):
        attr, rel = m.group(1), m.group(2)
        bestand = ROOT / rel
        if not bestand.exists():
            return m.group(0)
        h = hashlib.md5(bestand.read_bytes()).hexdigest()[:8]
        return f'{attr}="{p}{rel}?v={h}"'
    return re.sub(r'(href|src)="' + re.escape(p) + r'((?:css|js)/[^"?]+)"', vervang, html)


def bouw(bron: Path) -> Path:
    kop, inhoud = bron.read_text(encoding="utf-8").split("\n---\n", 1)
    meta = {k.strip(): v.strip() for k, v in (regel.split(":", 1) for regel in kop.strip().splitlines())}
    pad = meta["pad"]
    diepte = pad.count("/")
    p = "../" * diepte
    laag = meta.get("laag", "")

    opties = "\n".join(f'      <option value="{k}">{n}</option>' for k, n in SECTIES)
    lagen = "\n".join(
        f'      <li><a href="{p}{href}"{" aria-current=\"page\"" if k == laag else ""}>{naam}</a></li>'
        for k, naam, href in LAGEN
    )
    css = "".join(f'<link rel="stylesheet" href="{p}css/{c.strip()}">\n' for c in meta.get("css", "").split(",") if c.strip())
    js = ""
    if meta.get("engine") == "ja":
        js += f'<script src="{p}js/core.js"></script>\n<script src="{p}js/model.js"></script>\n'
    scripts = [j.strip() for j in meta.get("js", "").split(",") if j.strip()]
    if {"ah.js", "basis.js", "materiaal.js"} & set(scripts):
        scripts.append("panelen.js")   # op een telefoon de panelen van een tekening onder elkaar
    if re.search(r'<table class="[^"]*\bkaarten\b', inhoud):
        scripts.append("tabellen.js")   # op een telefoon elke rij een kaart
    if 'class="stelling"' in inhoud:
        scripts.append("zelftest.js")   # uitslag, wisselende volgorde en voortgang op dit apparaat
    if "data-vraag=" in inhoud:
        scripts.append("vraag.js")      # voorspelvragen en casussen
    if 'class="onderdelen"' in inhoud:
        scripts.append("leesbalk.js")   # knop met de onderdelen, zodra de kop uit beeld is
    if pad.endswith("index.html"):
        scripts.append("voortgang.js")  # vinkjes achter gehaalde hoofdstukken en "Ga verder"
    js += "".join(f'<script src="{p}js/{j}"></script>\n' for j in scripts)

    # Omschrijving voor zoekmachines en gedeelde links: uit de kop, anders de vraag bovenaan de pagina.
    vraag = re.search(r'<p class="vraag">(.*?)</p>', inhoud, re.S)
    tekst = meta.get("omschrijving") or (re.sub(r"<[^>]+>", "", vraag.group(1)) if vraag else meta["titel"])
    omschrijving = html_escape(re.sub(r"\s+", " ", unescape(tekst)).strip()[:300], quote=True)
    html = HEAD.format(titel=meta["titel"], p=p, css=css, opties=opties, lagen=lagen, wissel=wisselpad(pad, p),
                       omschrijving=omschrijving, site=SITE, pad=pad,
                       zoekhier=' aria-current="page"' if pad == "begrippen.html" else "")
    inhoud = surfmateriaal(inhoud, pad)
    inhoud = surf(algemeen(inhoud.replace("{p}", p)), pad)
    # Alleen de bovenbalk is een <header>; de kop van de pagina is een gewone <div>.
    inhoud = re.sub(r'<header class="(page-head|hero)">(.*?)</header>', r'<div class="\1">\2</div>', inhoud, flags=re.S)
    # Kop en lesstof samen in <main>, zodat een schermlezer alles in de hoofdinhoud vindt.
    inhoud = inhoud.replace("<main>", '<div class="lesinhoud">', 1).replace("</main>", "</div>\n</main>", 1)
    inhoud = re.sub(r'<div class="(page-head|hero)">', r'<main>\n<div class="\1">', inhoud, count=1)
    html += lesnavigatie(overzicht(begrippen(inhoud)), pad)
    html += FOOT.format(p=p, js=js)
    html = versies(html, p)
    uit = ROOT / pad
    uit.parent.mkdir(parents=True, exist_ok=True)
    uit.write_text(html, encoding="utf-8")
    return uit


if __name__ == "__main__":
    print("zoekindex:", zoekindex().relative_to(ROOT))
    for bron in sorted(SRC.glob("*.html")):
        print("gebouwd:", bouw(bron).relative_to(ROOT))
    for oud in DOORVERWIJZINGEN:
        print("doorverwijzing:", doorverwijzing(oud).relative_to(ROOT))
    for pad in VERHUISD:
        print("verhuisd:", verhuisd(pad).relative_to(ROOT))
