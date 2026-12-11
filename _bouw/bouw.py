"""Bouwt de pagina's van de Vinea-theoriesite uit _bouw/paginas/*.html.

Elke bronpagina begint met een kop van regels `sleutel: waarde`, dan een regel `---`, dan de
inhoud (alles tussen <body> en de scripts). Sleutels:
  pad      uitvoerpad, bijv. programma/sturen.html
  titel    paginatitel
  laag     voorbereiding | programma | lesgeven | trainers | (leeg voor home)
  css      extra css-bestanden, komma-gescheiden (optioneel)
  js       extra js-bestanden na core/model, komma-gescheiden (optioneel)
  engine   ja  → laad core.js en model.js (Zeilnerd)

Gebruik:  python3 _bouw/bouw.py   (vanuit de map van de site)
"""
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "_bouw" / "paginas"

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
<meta name="claude:search" content="Theoriesite voor de instructeursopleiding van een zeilschool: voorbereiding en theorieprogramma (aero hydro basis, toepassing in vier thema’s, algemene kennis). Bevat interactieve zeiltheorie met schuifjes, tekenopdrachten en een snelle check. Lichte stijl met teal en paars.">
<link rel="icon" href="{p}img/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&family=Nunito+Sans:wght@400;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{p}css/zeilnerd.css">
<link rel="stylesheet" href="{p}css/vinea.css">
{css}<script src="{p}js/sectie.js"></script>
</head>
<body>
<div class="demo-band">In opbouw · versie 0.2 · opzet om met de opleiders te bespreken</div>
<header class="topbar">
  <a class="brand" href="{p}index.html"><img src="{p}img/vinea-logo.svg" alt="Vinea"><small>Theorie instructeursopleiding</small></a>
  <label class="sectie-top"><span>Sectie</span>
    <select data-sectie-select>
{opties}
    </select>
  </label>
  <nav class="chapters-nav" aria-label="Onderdelen van de site">
    <ul class="lagen">
{lagen}
    </ul>
  </nav>
</header>
<div class="vlak oranje surf-band" style="max-width:1148px;margin:14px auto 0;">
  <b>Surf:</b> de surfstof volgt. De interactieve onderdelen laten voorlopig de zwaardboot zien.
</div>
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


# Topics of algemene kennis, in the order of the programme page. Pages use {algemeen-nav:slug} and
# {algemeen-pager:slug}; a topic without a page yet (href None) is shown greyed out.
ALGEMEEN = [
    ("materialen", "Materialen", "../../voorbereiding/materiaal/index.html"),
    ("buitenboordmotor", "Buitenboordmotor", "buitenboordmotor.html"),
    ("schiemannen", "Schiemannen", "schiemannen.html"),
    ("grote-schepen", "Grote schepen", "grote-schepen.html"),
    ("ehbo", "EHBO", "ehbo.html"),
    ("wedstrijdzeilen", "Wedstrijdzeilen", "wedstrijdzeilen.html"),
    ("meteorologie", "Meteorologie", None),
    ("jachtetiquette", "Jachtetiquette en milieu", "jachtetiquette-en-milieu.html"),
]


def algemeen(html: str) -> str:
    def nav(m):
        hier = m.group(1)
        delen = []
        for slug, naam, href in ALGEMEEN:
            if href is None:
                delen.append(f'<span class="nog" title="Volgt">{naam}</span>')
            else:
                cur = ' aria-current="page"' if slug == hier else ""
                delen.append(f'<a href="{href}"{cur}>{naam}</a>')
        return '<nav class="bpr-nav" aria-label="Onderwerpen algemene kennis">' + " ".join(delen) + "</nav>"

    def pager(m):
        hier = m.group(1)
        mét = [a for a in ALGEMEEN if a[2]]
        i = [a[0] for a in mét].index(hier)
        vorige = f'<a href="{mét[i-1][2]}">← {mét[i-1][1]}</a>' if i > 0 else '<a href="../index.html#algemeen">← Theorieprogramma</a>'
        volgende = f'<a href="{mét[i+1][2]}">{mét[i+1][1]} →</a>' if i + 1 < len(mét) else '<a href="../index.html#algemeen">Theorieprogramma →</a>'
        return f'<nav class="pager">{vorige}{volgende}</nav>'

    html = re.sub(r"\{algemeen-nav:([a-z-]+)\}", nav, html)
    return re.sub(r"\{algemeen-pager:([a-z-]+)\}", pager, html)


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
    js += "".join(f'<script src="{p}js/{j.strip()}"></script>\n' for j in meta.get("js", "").split(",") if j.strip())

    html = HEAD.format(titel=meta["titel"], p=p, css=css, opties=opties, lagen=lagen)
    html += algemeen(inhoud.replace("{p}", p))
    html += FOOT.format(p=p, js=js)
    html = versies(html, p)
    uit = ROOT / pad
    uit.parent.mkdir(parents=True, exist_ok=True)
    uit.write_text(html, encoding="utf-8")
    return uit


if __name__ == "__main__":
    for bron in sorted(SRC.glob("*.html")):
        print("gebouwd:", bouw(bron).relative_to(ROOT))
    for oud in DOORVERWIJZINGEN:
        print("doorverwijzing:", doorverwijzing(oud).relative_to(ROOT))
    for pad in VERHUISD:
        print("verhuisd:", verhuisd(pad).relative_to(ROOT))
