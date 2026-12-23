#!/usr/bin/env python3
"""
Controle van de theoriesite: draait elke pagina in een echte browser op telefoonbreedte (390 px).

    python3 _bouw/controle.py                                 alles (± 3 minuten)
    python3 _bouw/controle.py programma/trim.html ...         alleen deze pagina's
    python3 _bouw/controle.py --foto programma/trim.html      schermfoto's om zelf te bekijken
        --sectie kielboot   --breedte 1280                    andere sectie of schermbreedte (ook zonder --foto: --breedte 320)
    python3 _bouw/controle.py --examen ~/prive/examen.txt     staat er examentekst op de site?
                                                              (één vraag per regel; dat bestand NOOIT in deze map)
    python3 _bouw/controle.py --bewaar stand.json             telling bewaren
    python3 _bouw/controle.py --vergelijk stand.json          verschil met een bewaarde telling

Rode regels moeten 0 zijn. Oranje regels mogen niet hoger worden dan ze waren.
Nodig: python-pakket playwright met chromium. De lettertypen en axe-core haalt het script zelf via npm op.
"""
import argparse, collections, functools, html, http.server, json, pathlib, re, subprocess, sys, threading, unicodedata

ROOT = pathlib.Path(__file__).resolve().parent.parent
BRON = ROOT / "_bouw" / "paginas"
WERK = pathlib.Path("/tmp/controle")
SECTIES = ("zwaardboot", "kielboot", "catamaran", "surf")
MIN_TEKST = 10.5   # px, tekst in een tekening op een telefoon (streef naar 12)

# Woorden die niet in de lestekst horen: (patroon, uitleg, bestanden die mogen)
TAAL = [
    (r"\bverklikkers?\b", "gebruik tell-tale(s)", ()),
    (r"\bhoofdinstructeur|\bHI\b", "in tekst voor cursisten: zeilcoach", ()),
    (r"\(\d+ punten\)", "oefenvragen zonder punten", ()),
    (r"[Hh]et examen vraagt|[Oo]p het examen noem je", "geen examenvraag of antwoord verklappen", ()),
    (r"nog na te meten|\bgeschat\b|\bconcept\b", "geen statuslabels", ()),
]


def paginas():
    uit = []
    for b in sorted(BRON.glob("*.html")):
        kop = b.read_text(encoding="utf-8").split("\n---\n", 1)[0]
        meta = dict((k.strip(), v.strip()) for k, v in (r.split(":", 1) for r in kop.strip().splitlines()))
        uit.append((meta["pad"], b))
    return uit


def server():
    class Stil(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Stil, directory=str(ROOT)))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{s.server_port}/"


def gereedschap():
    WERK.mkdir(exist_ok=True)
    nm = WERK / "node_modules"
    if not (nm / "axe-core").exists() or not (nm / "@fontsource/poppins").exists():
        subprocess.run(["npm", "install", "--silent", "--prefix", str(WERK), "axe-core", "@fontsource/poppins", "@fontsource/nunito-sans"], check=True)
    return nm


def browser_context(b, nm, breedte):
    gezin = (("Poppins", "poppins", (400, 600, 700)), ("Nunito Sans", "nunito-sans", (400, 700, 800)))
    css = "".join("@font-face{font-family:'%s';font-weight:%d;src:url(https://fonts.gstatic.com/%s/%d.woff2)}" % (f, w, p, w) for f, p, ws in gezin for w in ws)

    def letters(route):
        u = route.request.url
        kop = {"Access-Control-Allow-Origin": "*"}
        if "googleapis" in u:
            return route.fulfill(status=200, content_type="text/css", body=css, headers=kop)
        m = re.search(r"gstatic\.com/([a-z-]+)/(\d+)\.woff2", u)
        f = m and nm / "@fontsource" / m[1] / "files" / f"{m[1]}-latin-{m[2]}-normal.woff2"
        return route.fulfill(status=200, content_type="font/woff2", body=f.read_bytes(), headers=kop) if f and f.exists() else route.abort()

    tel = breedte < 700
    c = b.new_context(viewport={"width": breedte, "height": 844 if tel else 900}, device_scale_factor=2 if tel else 1, is_mobile=tel, has_touch=tel, locale="nl-NL")
    c.route(re.compile(r"https://fonts\.(googleapis|gstatic)\.com/.*"), letters)
    c.route(re.compile(r"https://[^/]*(youtube|ytimg|google|doubleclick)[^/]*/.*"), lambda r: r.abort())
    return c


METEN = r"""(min) => {
  const zicht = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden'; };
  const naam = (e) => { const h = e.closest('[data-ah],[data-basis],[data-mat]'); if (h) return h.dataset.ah || h.dataset.basis || h.dataset.mat; const i = e.closest('[id]'); return i ? i.id : '?'; };
  const klein = {};
  document.querySelectorAll('svg text').forEach((t) => {
    if (!zicht(t) || !t.textContent.trim()) return;
    const m = t.getScreenCTM(); if (!m) return;
    const px = parseFloat(getComputedStyle(t).fontSize) * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
    if (px < min - 0.05) { const n = naam(t); if (!(n in klein) || px < klein[n][0]) klein[n] = [Math.round(px * 10) / 10, t.textContent.trim().slice(0, 30)]; }
  });
  const breuk = [];
  document.querySelectorAll('main td, main th, main .lbl:not(text)').forEach((c) => {
    if (!zicht(c) || c.closest('.koprij, thead') && getComputedStyle(c.closest('.koprij, thead')).position === 'absolute') return;
    const w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) for (const m of n.data.matchAll(/[\p{L}\d]{3,}/gu)) {
      const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
      const regels = new Set([...r.getClientRects()].map((q) => Math.round(q.top))).size;
      if (regels > 2 && m[0].length < 16 || regels > 1 && m[0].length < 5) breuk.push(m[0]);
    }
  });
  const schuift = [...document.querySelectorAll('main table')].filter((t) => zicht(t) && t.scrollWidth > (t.closest('.tabel-scroll,.tabel-wrap') || t.parentElement).clientWidth + 1).length;
  const stelling = [...document.querySelectorAll('.stelling')].map((s) => s.dataset.waar);
  const om = !document.querySelector('script[src*="zelftest.js"]') && stelling.length >= 4 && stelling.every((w, i) => !i || w !== stelling[i - 1]);
  return { klein, breuk, schuift, om, breed: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    hoog: Math.round(document.documentElement.scrollHeight / innerHeight * 10) / 10,
    ids: [...new Set([...document.querySelectorAll('[id]')].map((e) => e.id).filter((v, i, a) => a.indexOf(v) !== i))] };
}"""


def controleer(keuze, breedte=390):
    from playwright.sync_api import sync_playwright
    nm = gereedschap()
    axe = (nm / "axe-core/axe.min.js").read_text()
    basis = server()
    uit = collections.OrderedDict((k, []) for k in ("fouten", "breed", "breuk", "contrast", "links", "taal", "klein", "schuift", "om", "lang"))
    lijst = [(p, b) for p, b in paginas() if not keuze or p in keuze]
    with sync_playwright() as pw:
        br = pw.chromium.launch()
        c = browser_context(br, nm, breedte)
        for pad, bron in lijst:
            boten = "data-sectie" in bron.read_text(encoding="utf-8") or "/materiaal/" in pad
            secties = ("surf",) if "/surf/" in pad else ("zwaardboot", "kielboot", "catamaran") if boten else ("zwaardboot",)
            for s in secties:
                pg = c.new_page(); mis = []
                pg.on("console", lambda m: mis.append(m.text) if m.type == "error" and "ERR_FAILED" not in m.text else None)
                pg.on("pageerror", lambda e: mis.append(str(e)))
                pg.on("response", lambda r: mis.append(f"{r.status} {r.url}") if r.status >= 400 else None)
                pg.goto(basis + pad + "?sectie=" + s); pg.wait_for_timeout(350)
                m = pg.evaluate(METEN, MIN_TEKST)
                wie = pad + ("" if s in ("zwaardboot", "surf") else f" ({s})")
                uit["fouten"] += [f"{wie}: {x}" for x in mis]
                if m["ids"]: uit["fouten"].append(f"{wie}: dubbel id {m['ids'][:4]}")
                if m["breed"] > 1: uit["breed"].append(f"{wie}: {m['breed']} px te breed")
                if m["breuk"]: uit["breuk"].append(f"{wie}: {len(m['breuk'])} woorden, bijv. {m['breuk'][:5]}")
                uit["klein"] += [f"{pad}: {n} {v[0]} px ({v[1]})" for n, v in m["klein"].items() if not any(x.startswith(f"{pad}: {n} ") for x in uit["klein"])]
                if m["schuift"]: uit["schuift"].append(f"{wie}: {m['schuift']} tabel(len)")
                if s == secties[0]:
                    if m["om"]: uit["om"].append(pad)
                    if m["hoog"] > 20: uit["lang"].append(f"{pad}: {m['hoog']} schermen")
                    pg.evaluate(axe)
                    uit["contrast"] += [f"{wie}: {x}" for x in pg.evaluate("axe.run(document,{runOnly:['color-contrast']}).then(r=>r.violations.flatMap(v=>v.nodes.map(n=>n.any[0].data.contrastRatio+' '+n.html.slice(0,90))))")]
                pg.close()
        br.close()
    # bronnen: links en taal
    gebouwd = {}
    def ids(f):
        if f not in gebouwd: gebouwd[f] = set(re.findall(r'\bid="([^"]+)"', f.read_text(encoding="utf-8")))
        return gebouwd[f]
    for pad, bron in lijst:
        f = ROOT / pad
        for href in re.findall(r'href="([^"]+)"', f.read_text(encoding="utf-8")):
            if re.match(r"[a-z]+:|//|data:", href): continue
            doel, _, anker = html.unescape(href).partition("#")
            d = (f.parent / doel.split("?")[0]).resolve() if doel else f
            if d.is_dir(): d = d / "index.html"
            if not d.exists(): uit["links"].append(f"{pad}: {href} bestaat niet")
            elif anker and d.suffix == ".html" and anker not in ids(d) and anker not in "".join(x.read_text(encoding="utf-8") for x in (ROOT / "js").glob("*.js")):
                uit["links"].append(f"{pad}: anker {href} bestaat niet")
        tekst = re.sub(r"<(script|style|svg)\b.*?</\1>|<!--.*?-->|<[^>]+>", " ", bron.read_text(encoding="utf-8").split("\n---\n", 1)[1], flags=re.S)
        for patroon, uitleg, mag in TAAL:
            if bron.name not in mag:
                uit["taal"] += [f"{bron.name}: “{html.unescape(tekst[max(0, x.start() - 30):x.end() + 20]).strip()}” → {uitleg}" for x in re.finditer(patroon, tekst)]
    return uit


def examen(bestand):
    """Vergelijk elke regel (vraag) met de site, op reeksen van vijf woorden."""
    def woorden(s):
        s = unicodedata.normalize("NFD", html.unescape(s))
        return re.findall(r"[a-z0-9]+", "".join(x for x in s if unicodedata.category(x) != "Mn").lower())
    def reeksen(w): return {tuple(w[i:i + 5]) for i in range(len(w) - 4)}
    site = []
    for f in [*BRON.glob("*.html"), *(ROOT / "js").glob("*.js")]:
        t = f.read_text(encoding="utf-8")
        stukken = re.split(r"</?(?:p|li|h\d|div|section|summary|td|tr|details)\b[^>]*>", t) if f.suffix == ".html" else re.findall(r"'((?:[^'\\\n]|\\.){25,})'|`([^`]{25,})`", t)
        for q in stukken:
            q = re.sub(r"<[^>]+>", "", q if isinstance(q, str) else "".join(q))
            r = reeksen(woorden(q))
            if r: site.append((f.name, re.sub(r"\s+", " ", q).strip()[:90], r))
    n = 0
    for vraag in pathlib.Path(bestand).expanduser().read_text(encoding="utf-8").splitlines():
        r = reeksen(woorden(vraag.split("|", 1)[-1]))
        if not r: continue
        deel, naam, q = max(((len(r & s) / len(r), a, b) for a, b, s in site), default=(0, "", ""))
        if deel >= 0.6: n += 1; print(f"  {deel:4.0%}  {naam}: {q}")
    print(f"{n} examenvragen staan (bijna) letterlijk op de site (doel: 0)")


def foto(pads, sectie, breedte):
    from playwright.sync_api import sync_playwright
    nm, basis = gereedschap(), server()
    with sync_playwright() as pw:
        br = pw.chromium.launch(); c = browser_context(br, nm, breedte)
        for pad in pads:
            pg = c.new_page(); pg.goto(basis + pad + "?sectie=" + sectie); pg.wait_for_timeout(600)
            h, stap = pg.evaluate("document.documentElement.scrollHeight"), 1600
            for i, y in enumerate(range(0, h, stap)):
                f = WERK / f"{pathlib.Path(pad).stem}-{sectie}-{breedte}-{i + 1:02d}.png"
                pg.screenshot(path=str(f), full_page=True, clip={"x": 0, "y": y, "width": breedte, "height": min(stap, h - y)}); print(f)
            pg.close()
        br.close()


KOP = {"fouten": "rood   fouten in de browser", "breed": "rood   pagina schuift opzij", "breuk": "rood   woorden letter voor letter afgebroken",
       "contrast": "rood   te weinig contrast", "links": "rood   kapotte links", "taal": "rood   taalafspraken",
       "klein": f"oranje tekeningen met tekst < {MIN_TEKST} px", "schuift": "oranje tabellen die opzij schuiven",
       "om": "oranje checks met om en om waar/niet waar", "lang": "oranje pagina's langer dan 20 schermen"}

if __name__ == "__main__":
    a = argparse.ArgumentParser(); a.add_argument("paginas", nargs="*"); a.add_argument("--foto", action="store_true"); a.add_argument("--sectie", default="zwaardboot", choices=SECTIES)
    a.add_argument("--breedte", type=int, default=390); a.add_argument("--examen"); a.add_argument("--bewaar"); a.add_argument("--vergelijk"); a.add_argument("--alles", action="store_true", help="toon elke melding")
    o = a.parse_args()
    if o.examen: sys.exit(examen(o.examen))
    if o.foto: sys.exit(foto(o.paginas, o.sectie, o.breedte))
    r = controleer(set(o.paginas), o.breedte)
    oud = json.loads(pathlib.Path(o.vergelijk).read_text()) if o.vergelijk else {}
    for k, v in r.items():
        print(f"{len(v):4d}  {KOP[k]}" + (f"   (was {oud[k]})" if k in oud else ""))
        for x in v[: None if o.alles or o.paginas else 6]: print("        ", x)
        if not (o.alles or o.paginas) and len(v) > 6: print(f"         … nog {len(v) - 6} (toon alles met --alles)")
    if o.bewaar: pathlib.Path(o.bewaar).write_text(json.dumps({k: len(v) for k, v in r.items()}))
    slecht = [k for k in ("fouten", "breed", "breuk", "contrast", "links", "taal") if r[k]]
    print("\nGOED: alle rode regels zijn 0." if not slecht else "\nNOG NIET GOED: " + ", ".join(slecht))
    sys.exit(bool(slecht))
