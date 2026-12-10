# Vinea theorie instructeursopleiding — demo v0.1

Statische site voor GitHub Pages. Interactieve onderdelen komen uit de Zeilnerd-engine
(`js/core.js`, `js/model.js`, `js/vX-Y.js`), ongewijzigd overgenomen.

## Opbouw
| Laag | Map | Voor |
|---|---|---|
| Voorbereiding | `voorbereiding/` | pi's, 3–4 weken vooraf |
| Theorieprogramma | `programma/` | pi's tijdens de opleiding, per examenonderdeel |
| Lesgeven | `lesgeven/` | instructeurs in de zomer (CWO 3-niveau) |
| Voor trainers | `trainers/` | draaiboek per theorieblok |

Uitgewerkt in v0.1: **Sturen** (programma, lesgeven, draaiboek). De rest is geraamte met status.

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
