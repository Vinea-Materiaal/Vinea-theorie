# Vinea theorie instructeursopleiding — v0.2 (in opbouw)

Live: https://vinea-materiaal.github.io/Vinea-theorie/

Statische site voor GitHub Pages. Interactieve onderdelen komen uit de Zeilnerd-engine
(`js/core.js`, `js/model.js`, `js/vX-Y.js`), ongewijzigd overgenomen.

## Opbouw
| Laag | Map | Voor |
|---|---|---|
| Voorbereiding | `voorbereiding/` | pi's, vóór de opleiding: BPR, natuurkundige basis, materiaal |
| Theorieprogramma | `programma/` | aero hydro basis, aero hydro toepassing per sectie, algemene kennis (volgt de CWO B-eisen) |

Uitgewerkt: **Sturen** (`programma/sturen.html`) met de eigen interactieve zeilbalans (`js/zeilbalans.js`), en
**Vaarregels (BPR)** in de voorbereiding (`voorbereiding/bpr/`, 7 hoofdstukken + overzicht).

## Vaarregels (BPR)
Volgt hoofdstuk 6 van *Het Zeilboek* (nummering regels 1–9 en engtes A–G), in eigen woorden, afgestemd op de
BPR-toetsen 2027. Bij elke regel een link naar het BPR-artikel (versie 17 juni 2026). Alle tekeningen zijn zelf
getekend in SVG: `js/bpr-teken.js` (borden, tonnen, dagtekens, lichten, bruggen, schepen; vult elementen met
`data-teken="soort:waarde"`). De interactieve onderdelen staan in `js/bpr.js` (wie wijkt, twee zeilboten,
lichten 's nachts, geluidsseinen, brug en sluis, dagtocht), de opmaak in `css/bpr.css`.
Foto's uit het boek staan niet in de repo en komen er ook niet in (auteursrecht).
Draaiboek voor trainers komt als losse PDF, niet op de site.

## Sectie
`js/sectie.js` (laden vóór `core.js`) kiest de sectie via `?sectie=` of de vorige keuze en zet de
Zeilnerd-boot: zwaardboot → Laser Vago, kielboot → Polyvalk, catamaran → Topaz 16, surf → (nog) Vago.
`data-sectie="kielboot catamaran"` toont een element alleen voor die secties; de Zeilnerd-teksten
gebruiken nog `data-voor="vago polyvalk topaz"`.

## Pagina's bouwen
De bron staat in `_bouw/paginas/*.html` (kop met `pad`, `titel`, `laag`, `css`, `js`, `engine`).
Kopbalk en voettekst komen uit `_bouw/bouw.py`. Na een wijziging:

    python3 _bouw/bouw.py

## Publiceren
Repository met deze map als root, Pages aan op de main-branch. `.nojekyll` staat erin.
Video's (50–180 MB) niet in de repo: als niet-openbare YouTube-video's insluiten.
