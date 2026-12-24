"""Rekent uit hoe lang een les duurt: woorden ÷ 150 + 3 minuten per model + 6 per tekenopdracht, afgerond op 5.

Tekst die alleen bij een andere sectie hoort (data-sectie, data-kern) telt niet mee. Bij de boten is het
de middelste van zwaardboot, kielboot en catamaran.
"""
from html.parser import HTMLParser

LEEG = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}


class _Teller(HTMLParser):
    def __init__(self, sectie):
        super().__init__()
        self.sectie, self.stapel, self.woorden, self.modellen, self.teken, self.zelftest = sectie, [], 0, 0, 0, False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        klassen = (a.get("class") or "").split()
        weg = bool(self.stapel) and self.stapel[-1][1]
        weg = weg or tag in ("svg", "script", "style", "nav")
        for sleutel in ("data-sectie", "data-kern"):
            weg = weg or (a.get(sleutel) is not None and self.sectie not in a[sleutel].split())
        if not weg:
            self.modellen += "stage" in klassen
            self.teken += "teken" in klassen
            self.zelftest = self.zelftest or "stelling" in klassen
        if tag not in LEEG:
            self.stapel.append((tag, weg))

    def handle_endtag(self, tag):
        for i in range(len(self.stapel) - 1, -1, -1):
            if self.stapel[i][0] == tag:
                del self.stapel[i:]
                break

    def handle_data(self, data):
        if not (self.stapel and self.stapel[-1][1]):
            self.woorden += len(data.split())


def meet(inhoud: str, surf: bool) -> dict:
    uit = []
    for s in (("surf",) if surf else ("zwaardboot", "kielboot", "catamaran")):
        t = _Teller(s)
        t.feed(inhoud)
        minuten = t.woorden / 150 + 3 * t.modellen + 6 * t.teken
        uit.append((max(5, 5 * round(minuten / 5)), t.modellen, t.teken, t.zelftest))
    minuten, modellen, teken, zelftest = sorted(uit)[len(uit) // 2]
    return {"minuten": minuten, "modellen": modellen, "teken": teken, "zelftest": zelftest}
