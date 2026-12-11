# Vinea theorie instructeursopleiding — v0.2 (in opbouw)

Live: https://vinea-materiaal.github.io/Vinea-theorie/

Statische site voor GitHub Pages. Interactieve onderdelen komen uit de Zeilnerd-engine
(`js/core.js`, `js/model.js`, `js/vX-Y.js`), ongewijzigd overgenomen.

## Opbouw
| Laag | Map | Voor |
|---|---|---|
| Voorbereiding | `voorbereiding/` | pi's, vóór de opleiding: BPR, natuurkundige basis, materiaal |
| Theorieprogramma | `programma/` | aero hydro basis, aero hydro toepassing per sectie, algemene kennis (volgt de CWO B-eisen) |

Uitgewerkt: **Aero hydro basis** (`programma/`, 7 hoofdstukken: krachten, wind, zeil, tegen-de-wind, stabiliteit,
sturen, trim; zie hieronder), en
**Vaarregels (BPR)** in de voorbereiding (`voorbereiding/bpr/`, 7 hoofdstukken + overzicht), de
**Natuurkundige basis** (`voorbereiding/basis/`, 4 hoofdstukken + overzicht) en **Materiaal**
(`voorbereiding/materiaal/`, 6 hoofdstukken + overzicht).

## Vaarregels (BPR)
Volgt hoofdstuk 6 van *Het Zeilboek* (nummering regels 1–9 en engtes A–G), in eigen woorden, afgestemd op de
BPR-toetsen 2027. Bij elke regel een link naar het BPR-artikel (versie 17 juni 2026). Alle tekeningen zijn zelf
getekend in SVG: `js/bpr-teken.js` (borden, tonnen, dagtekens, lichten, bruggen, schepen; vult elementen met
`data-teken="soort:waarde"`). De interactieve onderdelen staan in `js/bpr.js` (wie wijkt, twee zeilboten,
lichten 's nachts, geluidsseinen, brug en sluis, dagtocht), de opmaak in `css/bpr.css`.
Foto's uit het boek staan niet in de repo en komen er ook niet in (auteursrecht).
Draaiboek voor trainers komt als losse PDF, niet op de site.

## Natuurkundige basis
`voorbereiding/basis/`: overzicht + 4 hoofdstukken (kracht als pijl · draaien: moment en koppel · waarom je boot
niet omvalt · schijnbare wind), bewust licht gehouden voor pi's zonder natuurkunde (± 2 uur). Ontbinden,
vorm-/gewichtsstabiliteit, begin-/eindstabiliteit, lift/weerstand en lateraalpunt horen bij aero hydro basis in het
programma. Eigen SVG-tekeningen en de zelftest (4 van 5 goed = klaar) in `js/basis.js` (`data-basis="naam"`),
opmaak in `css/basis.css`. Interactief uit Zeilnerd, ongewijzigd: `v1-1.js` (vectorspeeltuin), `v1-2.js`
(momentenbank), `v6-1.js` (hellend en oprichtend koppel, met `css/h6.css`), `v2-1.js` (schijnbare wind).
Video's (eigen animaties) als YouTube-embed (youtube-nocookie).
Bron: theorie-handout instructeursopleiding (deel 2) en de werkwijze in het Claude-project.

## Materiaal
`voorbereiding/materiaal/`: overzicht + 6 hoofdstukken (rompen · tuigage · lijnen · ankers · onderhoud · onderdelen van
jouw boot), ± 1,5 uur, extra in de voorbereiding. Voor zwaardboot, kielboot en catamaran; surf krijgt alleen een
melding dat de surfversie volgt. Tekst in eigen woorden, inhoudelijk getoetst tegen *CWO IV Bootkennis* (met
verbeteringen). Eigen SVG-tekeningen en twee interactieve onderdelen in `js/materiaal.js` (`data-mat="naam"`):
`#ankerlab` (waterdiepte en lengte ankerlijn → hoek met de bodem → grijpt of krabt; Danforth/klapdreg, wind) en
`#onderdelen` (Vago, Polyvalk of Topaz 16 met genummerde onderdelen: verkennen, "welk onderdeel?", "waar zit het?").
Opmaak in `css/materiaal.css`; de zelftest komt uit `js/basis.js` (laad die ook).

## Aero hydro basis
`programma/krachten.html`, `wind.html`, `zeil.html`, `tegen-de-wind.html`, `stabiliteit.html`, `sturen.html`,
`trim.html`: gelijk voor zwaardboot, kielboot en catamaran, zonder dagindeling (het rooster bovenaan het programma is
een globaal idee). Sjabloon zoals Sturen. Eigen SVG-tekeningen in `js/ah.js` (`data-ah="naam"`: punten, ontbinden,
windendriehoek, liftprofiel, weerstand, tegendewind, stabiliteit, bolling), opmaak uit `css/basis.css` + `css/ah.css`.
Interactief uit Zeilnerd, ongewijzigd: v1-1, v1-2, v2-1, v2-2, v3-1 (hulp), v3-2, v3-3, v3-4 (`css/h3.css`), v4-1,
v5-1, v6-1, v6-2 (`css/h6.css`), v9-1, v9-3 (met `zeilvorm.js`, `zeilvorm-best.js`, `v9-view.js`, `css/h9.css`).
Aero hydro toepassing per sectie komt in `programma/zwaardboot/`, `kielboot/`, `catamaran/`.

## Aero hydro toepassing: vier thema's (nieuw, vervangt de indeling per sectie)
`programma/toepassing/`: overzicht `index.html` met de wegwijzer, en per thema één pagina voor alle boten.
Klaar: **1 Gewicht en balans** (`gewicht-en-balans.html`), **2 Sturen en onderwaterschip**
(`sturen-en-onderwaterschip.html`), **3 Schijnbare wind in de praktijk** (`schijnbare-wind.html`) en **4 Zeilvorm en
twist** (`zeilvorm-en-twist.html`). De oude Z/K/C-pagina's staan er nog tot ze met doorverwijzingen worden opgeruimd.
Twist is geen los deel: het hoort bij zeilvorm (elke trimlijn verandert twist én bolling) en staat in thema 4.

Themasjabloon (kopieer een bestaande themapagina): wegwijzer (`<div data-wegwijzer="nr">`) · Wat moet je kennen? ·
Het principe kort (links naar de basis) · situaties met bootknop · onderdelen die bij één boot horen met
`<span class="typisch">Typisch kielboot</span>` · Teken het zelf met **transfer** ("doe nu hetzelfde voor ...") ·
Snelle check over alle boten door elkaar.

- **Bootknop** `js/bootknop.js` (na `core.js`, vóór de `v*.js`): elk element met `data-boten` krijgt de knoppen
  Zwaardboot · Kielboot · Catamaran (start op de boot van de sectie). `[data-boot="vago|polyvalk|topaz"]` daarbinnen
  is alleen zichtbaar bij die boot; `.viz`-onderdelen daarbinnen worden met de gekozen boot opnieuw opgebouwd.
  `[data-bootknop-hier]` zet de knoppen op die plek. `data-kopie-van="v7-2"` op een `.viz` met eigen id bouwt
  hetzelfde onderdeel nog een keer.
- **Wegwijzer** `js/wegwijzer.js`: kernpunten per sectie per thema. Bij een nieuwe examenversie alleen `KERN` aanpassen;
  zet `klaar: true` bij een thema zodra de pagina er is.
- `js/v7-2.js`: met een bootknop verdwijnt de schakelaar *Catamaran*; `data-voorachter="nee"` toont alleen helling,
  `"vinkje"` een vinkje dat de schuif *Bemanning* toevoegt. Zonder die attributen werkt het als vroeger.
- `js/trapeze.js`: tekening opnieuw (romp met kim, zeil, Zp/Lp, bemanning met benen, lijf en arm aan de draad,
  stuurman lichtgrijs erachter); rekenwerk ongewijzigd.
- `js/afkruisen.js`: volgt de bootknop (zonder bootknop, op de oude C3: Topaz). `data-modus="oploeven"` maakt er de
  vlaag aan de wind van: de zeiler houdt de hoek van de schijnbare wind gelijk (oploeven in de vlaag, afvallen erna),
  met hoogtewinst t.o.v. een boot die zijn koers houdt. Thema 3 gebruikt hem twee keer (`#afkruisen` en de kopie
  `#oploeven-film`). Vertraging van de bootsnelheid per boot (de Valk het traagst).
- `js/gennaker.js` (`#hijsen`): gennaker (Vago, Topaz) of spinnaker (Polyvalk) hijsen op ruime wind (110°, 10 kn,
  geen vlagen). Snelheid zonder extra zeil uit `AHM.equilibrium`, de versnelling door het extra zeil is een schatting
  per boot (`INFO.F`). Keuze *Schoten aantrekken* of *Afvallen*; windendriehoek, hoek t.o.v. voor het hijsen en een
  drukmeter (schijnbare wind in het kwadraat).
- `js/v9-lijnen.js` (`#lijnen`): klein trimbord voor de Vago met alleen grootschoot, neerhouder en onderlijkstrekker,
  wind zacht/matig/hard, knoppen voor de stand bij zeer zachte en zeer harde wind, en gestippeld het zeil met de laatst
  bewogen lijn los. `AHZ.boat` (zeilvorm.js) is nu een getter, zodat `v9-2` (trimbord) de bootknop volgt.
- Golven en rompsnelheid (`v8-1`) staat in thema 3 als *Verdieping*, met een HTML-commentaar: mogelijk schrappen.
- `js/ah.js`: `zwaardkoersen` opnieuw getekend (aan de wind, halve wind, voor de wind, met ontbinding en
  zijaanzicht van het zwaard); nieuw `roerachteruit` (vooruit en achteruit met dezelfde helmstok).

## Aero hydro toepassing zwaardboot (oud, verdwijnt na thema 3 en 4)
`programma/zwaardboot/`: Z1 `gewicht.html` (sturen met helling, rechtop blijven, trapeze), Z2
`zwaard-en-trim.html` (zwaard per koers, neerhouder en onderlijkstrekker), Z3 `snelheid.html` (planeren, gennaker
hijsen, voor de wind kruisen, spinnaker). Bij andere secties een melding met knop "Kies zwaardboot". Nieuw
interactief: `js/trapeze.js` (`#trapezelab`: draadlengte → lichaamshoek, arm, oprichtend vs. hellend moment;
vereenvoudigingen in de code en op de pagina). Uit Zeilnerd, ongewijzigd: v7-2, v6-1, v4-1, v9-2, v8-1, v8-2, v2-1,
v11-1 (met `wedstrijd.js`, `css/h10.css`). Tekeningen in `js/ah.js`: zwaardkoersen, gennaker.

## Aero hydro toepassing kielboot
`programma/kielboot/`: K1 `gewicht.html` (sturen met helling en met gewicht voor/achter, combinatie, de kiel op het water), K2 `roer.html` (roerkracht ontbinden, effect van de roeruitslag, aangehangen vs. doorgestoken via
de arm), K3 `zeilen.html` (na de overstag geleidelijk aantrekken, spinnaker of gennaker), K4 `weerstand-en-vlaag.html`
(nat oppervlak en waterlijn, vlaag aan de wind: verwijst naar de basis). Geen nieuw interactief onderdeel. Uit Zeilnerd,
ongewijzigd: v7-2, v4-2 (nieuw in de repo), v8-2. Tekeningen in `js/ah.js`: kielstabiel, roerkracht, roerarm, overstag,
spigen, natoppervlak.

## Aero hydro toepassing catamaran
`programma/catamaran/`: C1 `gewicht.html` (sturen met helling via de weerstand van de zware romp, gewicht voor/achter,
combineren, omslaan en duiken (pitchpolen), drift zonder zwaard), C2 `mast-en-twist.html` (mast naar achteren:
zeilpunt t.o.v. draaipunt, zeillatten, twist zonder neerhouder), C3 `snelheid.html` (harder dan de wind, vlaag bij het
afkruisen, minste weerstand). Nieuw interactief: `js/afkruisen.js` (`#afkruisen`, kopie van Zeilnerd 2.2 met eigen naam:
Topaz 16 op een ruime koers door een vlaag, zeiler vaart de beste VMG-koers voor de gevoelde wind; vereenvoudigingen in de
code en op de pagina).
Uit Zeilnerd, ongewijzigd: v7-2, v9-2. Tekeningen in `js/ah.js`: cathelling, catomslaan, pitchpolen, catdrift, mastrake,
latten, cattwist, harderdanwind, vliegen.

## Geparkeerd
- **VMG** hoort bij wedstrijdzeiltheorie (nog niet gebouwd). Klaar voor gebruik: `js/v11-1.js`, `js/wedstrijd.js`, `css/h10.css`
  (samen met `js/zeilvorm.js`). De oude pagina-tekst staat in git: sectie `#v11-1` in `33-zwaardboot-3-snelheid.html`, commit 450a8ad.
- **Zeilbalans** staat niet meer op de site (train je in de praktijk). `js/zeilbalans.js` wordt nergens geladen en blijft
  alleen staan om delen te hergebruiken bij de thema's.

## Rooster
Bovenaan `programma/index.html`: een regel per dag, elk onderdeel een eigen blok van gelijke grootte (`js/rooster.js`,
CSS in `css/vinea.css`). Stabiliteit per boot (omslaan, kiel, cat) staat in de basis: `stabiliteit.html#perboot`.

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
