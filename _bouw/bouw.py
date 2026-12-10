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
<meta name="claude:search" content="Theoriesite voor de instructeursopleiding van een zeilschool: voorbereiding en theorieprogramma (aero hydro basis, toepassing per sectie, algemene kennis). Bevat interactieve zeiltheorie met schuifjes, tekenopdrachten en een snelle check. Lichte stijl met teal en paars.">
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
    html += inhoud.replace("{p}", p)
    html += FOOT.format(p=p, js=js)
    html = versies(html, p)
    uit = ROOT / pad
    uit.parent.mkdir(parents=True, exist_ok=True)
    uit.write_text(html, encoding="utf-8")
    return uit


if __name__ == "__main__":
    for bron in sorted(SRC.glob("*.html")):
        print("gebouwd:", bouw(bron).relative_to(ROOT))
