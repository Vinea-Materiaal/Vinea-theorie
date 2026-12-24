# Vinea theorie instructeursopleiding

Live: https://vinea-materiaal.github.io/Vinea-theorie/

**Samenwerken met Claude en Codex** — Gebruik de [gezamenlijke kwaliteitsstandaard](KWALITEITSSTANDAARD.md)
voor de voorbeeldlessen, taakverdeling, controles en overdracht. Deze README beschrijft de bestaande techniek en lesinhoud.

Statische site voor GitHub Pages. Interactieve onderdelen komen uit de Zeilnerd-engine
(`js/core.js`, `js/model.js`, `js/vX-Y.js`). De surfonderdelen gebruiken dezelfde tekenstijl en bediening.

## Opbouw
| Laag | Map | Voor |
|---|---|---|
| Voorbereiding | `voorbereiding/` | pi's, vóór de opleiding: BPR, natuurkundige basis, materiaal |
| Theorieprogramma | `programma/` | aero hydro basis, aero hydro toepassing (vier thema's), algemene kennis (`programma/algemeen/`, volgt de CWO B-eisen) |
| Zoeken en begrippen | `begrippen.html` | één zoekveld voor alle pagina's, en de begrippen van A tot Z |

Uitgewerkt: **Aero hydro basis** (`programma/`, 7 hoofdstukken: krachten, wind, zeil, tegen-de-wind, stabiliteit,
sturen, trim; zie hieronder), en
**Vaarregels (BPR)** in de voorbereiding (`voorbereiding/bpr/`, 7 hoofdstukken + overzicht), de
**Natuurkundige basis** (`voorbereiding/basis/`, 4 hoofdstukken + overzicht) en **Materiaal**
(`voorbereiding/materiaal/`, overzicht en 6 hoofdstukken voor boten, 7 voor surf).

## Vaarregels (BPR)
Volgt hoofdstuk 6 van *Het Zeilboek* (nummering regels 1–9 en engtes A–G), in eigen woorden, afgestemd op de
BPR-toetsen 2027. Bij elke regel een link naar het BPR-artikel (versie 17 juni 2026). Alle tekeningen zijn zelf
getekend in SVG: `js/bpr-teken.js` (borden, tonnen, dagtekens, lichten, bruggen, schepen; vult elementen met
`data-teken="soort:waarde"`). De interactieve onderdelen staan in `js/bpr.js` (wie wijkt, twee zeilboten,
lichten 's nachts, geluidsseinen, brug en sluis, dagtocht), de opmaak in `css/bpr.css`.
In hoofdstuk 3 staat de animatie van het blauwe bord (`js/blauwbord.js`, `#blauwbord`): aangepaste kopie van Zeilnerd 2.3.
Foto's uit het boek staan niet in de repo en komen er ook niet in (auteursrecht).
Draaiboek voor trainers komt als losse PDF, niet op de site.

## Natuurkundige basis
`voorbereiding/basis/`: overzicht + 4 hoofdstukken (kracht als pijl · draaien: moment en koppel · waarom je boot
niet omvalt · schijnbare wind), bewust licht gehouden voor pi's zonder natuurkunde (± 2 uur). Ontbinden,
vorm-/gewichtsstabiliteit, begin-/eindstabiliteit, lift/weerstand en lateraalpunt horen bij aero hydro basis in het
programma. Eigen SVG-tekeningen in `js/basis.js` (`data-basis="naam"`), zelftest (4 van 5 goed = klaar) in `js/zelftest.js`,
opmaak in `css/basis.css`. Interactief uit Zeilnerd: `v1-1.js` (vectorspeeltuin), `v1-2.js`
(momentenbank), `v6-1.js` (hellend en oprichtend koppel, met `css/h6.css`), `v2-1.js` (schijnbare wind).
Video's (eigen animaties) als YouTube-embed (youtube-nocookie).
Bron: theorie-handout instructeursopleiding (deel 2) en de werkwijze in het Claude-project.

## Materiaal
`voorbereiding/materiaal/`: overzicht + 6 hoofdstukken (rompen · tuigage · lijnen · ankers · onderhoud · onderdelen van
jouw boot), ± 1,5 uur. Materiaal hoort bij de voorbereiding en is ook te vinden via Algemene kennis.
Voor zwaardboot, kielboot en catamaran is *CWO IV Bootkennis* de basis. De lessen verwijzen bij de voorbeelden
naar onder meer de Laser Vago-handleiding, Ottenhome, Hobie, Samson Rope en Seldén. Controleer vlootdetails met de
opleider. De diepgang van de voorbeeld-Polyvalk en de rekpercentages zijn oefenwaarden.

- Bewerk de zes lessen in `_bouw/paginas/13-materiaal-*` en de gedeelde ankerles in `_bouw/ankerles.html`.
- `js/mat-boot.js` en `css/mat-boot.css` verzorgen de modellen voor waterverplaatsing, reven, lijnrek en slijtage, de praktijkvragen en de vergrootknoppen.
- `js/materiaal.js` en `css/materiaal.css` verzorgen de tekeningen, het ankermodel en de onderdelenoefening. Surf gebruikt deze bestanden ook. De zelftest komt uit `js/zelftest.js`.
- Controleer na de bouw bij `4-ankers.html#ankerlab` met 2 m waterdiepte en een boeghoogte van 0,5 m of de vuistregel wisselt van 12,5 m naar 17,5 m bij harde wind. Controleer in `6-jouw-boot.html#onderdelen` voor elke boot of ‘Wat heb je nodig?’ vijf vragen geeft en de feedback het juiste nummer aanwijst.

### Materiaal surf

[Materiaal voor Surf](https://vinea-materiaal.github.io/Vinea-theorie/voorbereiding/materiaal/surf/index.html)
bevat zeven hoofdstukken met per les vijf stellingen. Boards, vinnen en voetbanden, tuig en trapeze,
disciplines, ankers, onderhoud en de onderdelen van de surfset nemen samen ongeveer 1 uur en 45 minuten.
De lessen zijn uitgewerkt op basis van *Windsurfen Materialen en bouwvormen* en de Vinea-presentatie
*Windsurf materiaal, bouwvormen en toepassing*. De voorbeeldmaten en de keuzehulp voor het volume zijn richtlijnen.

- Bewerk `_bouw/paginas/14-surf-*.html` en de modellen in `js/mat-*.js`. De gezamenlijke ankerles voor boot
  en surf staat in `_bouw/ankerles.html`. Het ankermodel en de onderdelenoefening (ook voor de surfset)
  staan in `js/materiaal.js`.
- `SURF_MATERIAAL` in `_bouw/bouw.py` vult de lijst op Voorbereiding, `{lesmenu}` en `{surfmat-pager}`.
  Het overzicht staat in `14-surf-0.html`. Bij het wisselen van sectie zoekt `wisselpad` het bijbehorende
  hoofdstuk. De les Lijnen blijft ook via Schiemannen voor alle secties beschikbaar.

## Aero hydro basis
`programma/krachten.html`, `wind.html`, `zeil.html`, `tegen-de-wind.html`, `stabiliteit.html`, `sturen.html`,
`trim.html`: gelijk voor zwaardboot, kielboot en catamaran, zonder dagindeling (het rooster bovenaan het programma is
een globaal idee). Sjabloon zoals Sturen. Eigen SVG-tekeningen in `js/ah.js` (`data-ah="naam"`: punten, ontbinden,
windendriehoek, liftprofiel, weerstand, tegendewind, stabiliteit, bolling), opmaak uit `css/basis.css` + `css/ah.css`.
Interactief uit Zeilnerd: v1-1, v1-2, v2-1, v2-2, v3-1 (hulp), v3-2, v3-3, v3-4 (`css/h3.css`), v4-1,
v5-1, v6-1, v6-2 (`css/h6.css`), v9-1, v9-3 (met `zeilvorm.js`, `zeilvorm-best.js`, `v9-view.js`, `css/h9.css`).

## Aero hydro surf

Kies **Surf** of open [het programma voor surf](https://vinea-materiaal.github.io/Vinea-theorie/programma/index.html?sectie=surf#basis).
De zeven hoofdstukken in `programma/surf/` gaan over krachten, wind, het zeil, vin en zwaard, planeren,
zeilsturing en trim. De vier thema’s in `programma/surf/toepassing/` zijn boardsturing, sturen rond de boei,
in planee komen en blijven, en vin en spin-out. Ieder hoofdstuk bevat uitleg, interactieve oefeningen,
tekenopdrachten en stellingen.

- Bewerk de bronnen `_bouw/paginas/7*-surf-*.html` en `8*-surf-*.html`. De lijsten `SURF_BASIS` en
  `SURF_THEMAS` in `_bouw/bouw.py` vullen het programma, `{lesmenu}` en `{surf-pager}`. De kernpunten en
  ankers van de toepassing staan in `js/wegwijzer.js`.
- De onderdelen gebruiken de kleuren, SVG-functies, bediening en animatielus van `core.js`. De gedeelde
  tekening van bovenaf staat in `js/surf.js`. Zie ook `surf-vooruit.js`, `surf-vin.js`, `surf-plane.js`,
  `surf-sturen.js`, `surf-trim.js` en `surf-boei.js`. De oefeningen met de plank zijn schematisch.
  Het zeilmodel `v3-2.js` neemt bij surf het oppervlak in m² uit `data-zeiloppervlak` en gebruikt bij de boten
  het bestaande zeiloppervlak van de gekozen boot.

## Aero hydro toepassing: vier thema's
`programma/toepassing/`: overzicht `index.html` met de wegwijzer, en per thema één pagina voor alle boten.
Klaar: **1 Gewicht en balans** (`gewicht-en-balans.html`), **2 Sturen en onderwaterschip**
(`sturen-en-onderwaterschip.html`), **3 Schijnbare wind in de praktijk** (`schijnbare-wind.html`) en **4 Zeilvorm en
twist** (`zeilvorm-en-twist.html`).
Twist is geen los deel: het hoort bij zeilvorm (elke trimlijn verandert twist én bolling) en staat in thema 4.

Themasjabloon (kopieer een bestaande themapagina): wegwijzer (`<div data-wegwijzer="nr">`) · Op het water ·
Het principe kort (links naar de basis) · situaties met bootknop · onderdelen die bij één boot horen met
`<span class="typisch">Typisch kielboot</span>` en `data-kern="kielboot"` op de `<section>` (voor de andere boten dicht) ·
Bij je cursist · Teken het zelf met **transfer** ("doe nu hetzelfde voor ...") · Snelle check over alle boten door elkaar.
In thema 3 staan de tekenopdrachten elk in een `<details class="teken">`, omdat de pagina anders te lang wordt.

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
  met hoogtewinst t.o.v. een boot die zijn koers houdt. Thema 3 gebruikt alleen `#afkruisen`; `#oploeven-film` verwijst
  naar de film bij Wind (`wind.html#v2-2`). Vertraging van de bootsnelheid per boot (de Valk het traagst).
- `js/gennaker.js` (`#hijsen`): gennaker (Vago, Topaz) of spinnaker (Polyvalk) hijsen op ruime wind (110°, 10 kn,
  geen vlagen). Snelheid zonder extra zeil uit `AHM.equilibrium`, de versnelling door het extra zeil is een schatting
  per boot (`INFO.F`). Keuze *Schoten aantrekken* of *Afvallen*; windendriehoek, hoek t.o.v. voor het hijsen en een
  drukmeter (schijnbare wind in het kwadraat).
- `js/v9-lijnen.js` (`#lijnen`): klein trimbord voor de Vago met alleen grootschoot, neerhouder en onderlijkstrekker,
  wind zacht/matig/hard, knoppen voor de stand bij zeer zachte en zeer harde wind, en gestippeld het zeil met de laatst
  bewogen lijn los. `AHZ.boat` (zeilvorm.js) is nu een getter, zodat `v9-2` (trimbord) de bootknop volgt.
- Golven en rompsnelheid (`v8-1`) is weg (besluit Tobias, 23-12-2026). Het `id` staat nu op de alinea over de rompsnelheid bij `#planeren`.
- `js/ah.js`: `zwaardkoersen` opnieuw getekend (aan de wind, halve wind, voor de wind, met ontbinding en
  zijaanzicht van het zwaard); nieuw `roerachteruit` (vooruit en achteruit met dezelfde helmstok).

### Onderdelen uit de thema's
- `js/trapeze.js` (`#trapezelab`): draadlengte → lichaamshoek, arm, oprichtend vs. hellend moment (vereenvoudigingen in
  de code en op de pagina).
- `js/afkruisen.js`: kopie van Zeilnerd 2.2 met eigen naam; de zeiler vaart de beste VMG-koers voor de gevoelde wind.
- Uit Zeilnerd: v4-2, v7-2, v9-2. Tekeningen in `js/ah.js`.

### Oude adressen
De pagina's per sectie (`programma/zwaardboot/`, `kielboot/`, `catamaran/`; Z1–Z3, K1–K4, C1–C3) zijn vervangen door de
thema's. Op die adressen staat nu alleen een doorverwijzing, per anker naar het juiste themaonderdeel. De tabel staat
in `DOORVERWIJZINGEN` in `_bouw/bouw.py`; pas die aan als je een anker op een themapagina hernoemt. De oude teksten
staan in git (commit 98b3e41).

Niet meer op de site, wel in de repo: `js/v8-2.js` (Zeilnerd 8.2, gewicht voor of achter en nat oppervlak).

## Algemene kennis
`programma/algemeen/`: per onderwerp één pagina, gelijk voor alle secties. Geen eigen overzichtspagina: je komt er vanaf
de programmapagina (`programma/index.html#algemeen`); het oude `algemeen/index.html` stuurt daarheen door (`VERHUISD` in
`_bouw/bouw.py`). Gebruik `{lesmenu}` en `{algemeen-pager:slug}` in de bronpagina. Volgorde en links staan
in de lijst `ALGEMEEN`. Voeg een nieuw onderwerp daar toe en zet in `15-programma.html` een link met `{les:pad}` erachter.

Opbouw: algemene kennis is kennisstof en naslag. Per pagina: Waarom? · Na dit onderwerp kun je · per onderdeel een beeld en
een korte kern · Goed om te weten (uitklap) · Oefenen (oefenvragen met "toon antwoord", plus een drill waar die echt oefent).
Een misverstand is oranje en begint dicht: `<details class="vlak oranje misverstand">` met de vraag als titel. EHBO volgt de
Rode Kruis-site.

Jachtetiquette en milieu (`programma/algemeen/jachtetiquette-en-milieu.html`, `js/etiquette.js`). Drill: vlaggen op de
juiste plek (boot van achteren, 6 situaties). KNRM, zij aan zij en nautisch alfabet staan onder Goed om te weten. Extra
klassen in `css/algemeen.css`: `.duo`, `.tegels`, `.vlag-veld`.
**Herzien 15-12-2026 (feedback Tobias):** opent met *Waarom?* (dagtocht een jachthaven in, definitie: traditie en
overlast voorkomen) en *Na dit onderwerp kun je*; het losse blok *Wat is jachtetiquette?* met de groettekening is weg.
De vijf punten staan achter *Toon de vijf punten* (`details.onthul`), zodat pi's eerst zelf nadenken. Nieuw blok
*Ruimte voor anderen* (`#ruimte`: groep compact bij brug/sluis met tekening, vissers, zwemmers en (kite)surfers,
wedstrijden). Instructeursetiquette **zonder VOEL** (besluit Tobias), met de oefening *Wat doe je?*
(`data-etiquette="watdoeje"`, `WAT_SITUATIES` in `js/etiquette.js`: 10 situaties, keuze en waarom). In de haven
ook *een net schip* (stootwillen binnen) en *help bij aanleggen*. Misverstanden bij golfslag, vlaggen en milieu.
Materiaal kort, met link naar Materiaal · Onderhoud (per sectie). Oefenvragen zonder punten. Portofoon/marifoon en
foto's/sociale media bewust niet opgenomen. **Tekeningen 15-12 opnieuw** (golfslag met V-hekgolf, haven met tassen/lijnen/stootwillen, milieu volledig
bovenaanzicht, ruimte met brug, remmingwerk en jacht) met de vaste figuren uit `_bouw/tekenhulp.py`.

**Meteorologie herzien 15-12-2026 (feedback Tobias):** opent met *Waarom?* en *Na dit onderwerp kun je*, rode regel
*Onweer* (`.altijd`). Opmaakfout bij onweer hersteld (lijst stond in `div.stappen`, nu `ol.stappen`). Weg: de grafiek
*Gemiddelde wind en windstoten* (`w1-2.js` niet meer geladen) en *Verder oefenen*. Nieuw: *Vlagen en windstoten*
(tekening vlaag op het water, misverstand "4 Bft dus rustig"), *Krimpen en ruimen* met "wat betekent het voor je les"
en oefening *Krimpt of ruimt hij?* (`js/meteo-oefen.js`), *Wind en land* (aflandig/aanlandig, lagerwal, zeewind),
*Onweer* met tekening flits–donder (≈ 1 km per 3 s, KNMI) en misverstand. `w1-1.js`: rij "kracht op het zeil" weg,
boot groter. `w4-2.js`: regengebieden met regenarcering en label. Tekeningen: `_bouw/tekeningen_meteorologie.py`
(gebruikt `_bouw/tekenhulp.py`). Bewust geen oefening "gaan we het water op": dat beslist de zeilcoach.
Later op 15-12: eigen zeilboot in `w1-1.js` (achteraanzicht: romp, zwaard, mast, gevierd zeil als wig, bemanning hangt
uit met de windkracht; vervangt `AHWE.rearBoat` op deze pagina). Cumulonimbus in `weer.js` (`cloud('cumulonimbus')`) opnieuw: toren van bolle koppen
met schaduwboogjes en aambeeld; de knop *Lage bewolking ervoor* in `w3-1.js` is weg. Onder de wolkenoefening een
raster met **eigen foto's van Tobias** uit de presentatie Meteorologie 2024 (`img/wolk-cumulus.jpg`,
`wolk-cumulonimbus.jpg`, `wolk-shelfcloud-weiland.jpg`, `wolk-shelfcloud-stad.jpg`) en de foto van een bui met lage
bewolking ervoor (`img/wolken-bui-lage-bewolking.jpg`; daar onweerde het echt). Niet gebruikt: de nimbostratusfoto uit
de presentatie (watermerk Weer & Radar); een eigen nimbostratusfoto kan er later bij.

Vorm in de praktijk (voor alle volgende onderwerpen): `css/algemeen.css` met `.doelen` (Dit moet je kunnen beantwoorden),
`.ak` (beeld + kern, op mobiel onder elkaar; `svg.klein` voor smalle tekeningen), `.kern`, `.tabel` in `.tabel-wrap`,
`.stappen` (genummerde stappenkaart, ook `.paars`/`.oranje`), `details.weten` (Goed om te weten), `.oefen` met
`.vr` + `<details><summary>Toon antwoord</summary><div>…</div></details>`, `.drill` (rand om een interactieve oefening;
gebruik `.info`, niet `.status`, die is in `vinea.css` een pil).

Klaar: **Buitenboordmotor** (`buitenboordmotor.html`, 11-12-2026), gebouwd volgens deze vorm. Onze motoren (Tohatsu 6/8
pk, Honda 5/6 pk; viertakt, losse tank met pompbal, dodemanskoord; geen typenummers, besluit Tobias) met twee
Vinea-foto's (`img/motor-honda.jpg`, `img/motor-tohatsu.jpg`) en namen aan/uit; onderdelen (eigen tekening + drill
*Wijs aan*); brandstof; choke; starten (stappenkaart); warmlopen; varen en manoeuvreren; veilig varen (vóór vertrek /
tijdens / iemand in het water + tekening benaderen); **hij start niet** (stappenplan 1–11 + drill *Storingszoeker*:
negen situaties, je kiest wat je controleert en krijgt terug of je het stappenplan volgde); storing onderweg (tabel);
na de vaart en winter; 8 oefenvragen. Storingen meld je bij de zeilcoach (geen verwijzing naar vinea-materiaal.nl).
Script `js/motor.js`: `DELEN` (tekening en klikvlakken), `CHECKS` (= stappen 2–10 van het stappenplan, zelfde
volgorde), `GEVALLEN` (situaties). Bron: handleidingen Honda BF4/5/6 en Tohatsu MFS 6/8/9.8 (choke, warmlopen ± 3 min
stationair, controlegat, ontluchting, pompbal). E5/E10 en Aspen zijn eruit.
**Herzien 15-12-2026 (feedback Tobias):** opent met *Waarom?* (koude start, groep op het water) en *Na dit onderwerp kun
je*; rode regel *Altijd* (`.altijd`: dodemanskoord om, zwemmer bij de boot = motor uit). Tekening: **choke naast de
stopknop** (op alle Vinea-Honda's en -Tohatsu's) en de brandstofkoppeling hoger. Misverstanden bij choke en warmlopen.
*Varen en manoeuvreren* is korter, met de tekening **vooruit = duwen (kar), achteruit = trekken**: achteruit trekt de
schroef het hek direct mee, dus je manoeuvreert preciezer (boeg waait wel weg). De oude zin "achteruit stuurt veel
slechter" is weg. Starten en *Hij start niet* verwijzen naar elkaar. Oefenvragen zonder punten. Varen zelf oefenen
pi's in het praktijkblok van de opleiding.

Klaar: **EHBO** (`ehbo.html`, herzien 15-12-2026 naar de didactiek van de surflessen Materiaal). Rode Kruis-site is
leidend (gecontroleerd 15-12-2026). Opbouw: *Waarom?* met een herkenbare situatie en *Na dit onderwerp kun je* (links,
anker `#kennen` blijft) · *Eerst: wat doe je altijd?* (kernpunten + tekening taakverdeling met drie ribs) · *112 of de
zeilcoach?* (beslisschema) · vijf letsels in vaste vorm: links tekening + oranje vlak met een misverstand
(`.misverstand`, dichtgeklapt; bij hoofdletsel en allergie open, want daar staat wat je doet), rechts bovenaan een rode regel *Bel 112 als…* (`.bel112`, op elke plek dezelfde vorm), daarna
herkennen en stappen. **Correctie 15-12:** zonnesteek is niet hetzelfde als hitteberoerte. Zonnesteek = hitte-uitputting
(38–40 °C, zweet, nog helder); suf, verward of wankel = hitteberoerte (> 40 °C, 112). Temperatuurbalk 32–42 °C en een
tweeluik *Is hij nog helder?*. Onderkoeling: tekening van het verloop (rilt hevig → minder → niet meer en suf).
Oefening *Op het water met je groep* (`js/ehbo.js`): een kaart is een rij momenten `[situatie, wie, [goed, fout, fout],
uitleg]`; vier kaarten hebben twee momenten (kwal → allergische reactie, klap → later suf, onderkoeling → stopt met
rillen, zonnesteek → hitteberoerte) met de knop *Wat gebeurt er daarna?*. *Schrijf het zelf* S1: het telefoontje naar
112 (stappenplan). Oefenvragen zonder punten. **Aanvulling 15-12 (besluit Tobias):** ook *Ernstige allergische reactie* (noodpen alleen
eigen pen, als de cursist dat aangeeft), *Verslikking* (5 rugslagen en 5 buikstoten afwisselen; tekening) en het blok
*Wonden, brandwonden, bloedneus en blaren* (`#klein`, kaarten `.klein-kaart` met wanneer de zeilcoach erbij moet). Alleen
reanimatie en AED staan er niet op: instructeurs leren die niet, bij niet reageren/niet normaal ademen 112 en de
meldkamer volgen. Vinea houdt altijd de richtlijnen van het Rode Kruis aan (staat bij *Waarom?*). Hoofdletsel heeft een
tekening van een cursist met hoofdpijn en sterretjes. Oefening: 12 situaties, waarvan 6 met twee momenten.
Alle tekeningen eigen SVG in de pagina; CSS in `css/algemeen.css`.

Klaar: **Schiemannen** (`schiemannen.html`, 11-12-2026), zelfde vorm, indeling volgens de presentatie: de 8 knopen en
steken (achtknoop, twee halve steken de eerste slippend, platte knoop, mastworp, slipsteek, paalsteek, enkele en dubbele
schootsteek) + kikker beleggen (helemaal rond → schuin → slippende lus → aantrekken) + opschieten (rondjes, geen
achtjes), elk met foto, tekening en functie / waarvoor / waarom / let op, plus een link "stap voor stap" (Animated Knots,
Knopen 3D). Bovenaan het **overzicht situatie → knoop → waarom**. Lijnen: termen (tamp, end, staand/lopend **want**,
lijn of touw) en onderhoud uit de les; opbouw en eigenschappen → `voorbereiding/materiaal/3-lijnen.html`. Goed om te
weten: knoop of steek, platte knoop of oud-wijfsknoop. Drill *Welke knoop?* (situatie → knoop + reden, 12 kaarten;
tekening → naam, foto → naam) en 8 oefenvragen. Foto’s in `img/knopen/` met bron en licentie in de les. De twee foto’s zonder slip zijn alleen vergelijkingsmateriaal. Oefeningen in `js/knopen.js`: `KNOPEN` (tekeningen), `KAARTEN`, `NAAM`.
Tekenen: elke lijn is een rij punten `[x, y, z]` met een vloeiende kromme erdoor; waar twee stukken kruisen ligt de
hoogste z boven. Voorwerpen (blok, ring, reling, kikker) hebben ook een z. Zo pas je een knoop aan zonder over/onder
met de hand te tekenen. Opmaak `.knoopkaart`, `.knoop-lbl`, `.knoopdrill` in `css/algemeen.css`.

**Wedstrijdzeilen** (`wedstrijdzeilen.html`, 15-12-2026). Drie keuzes in `js/wedstrijdzeilen.js`
leiden naar starten, ontmoeten en ronden, en tactiek. De VMG-opgave gebruikt dezelfde polar als
`v11-1` bij matige wind. Sinds 24-12-2026 staat tactiek op een eigen pagina, `wedstrijdtactiek.html` (VMG, `v11-1` tot en
met `v11-4`). Op de oude plek staan links met de oude `id`'s, zodat QR-codes blijven werken. Beide pagina's laden
`js/wedstrijdzeilen.js`. Behoud de tien vlaggenkaarten, vijf stellingen met eigen score via
`js/zelftest.js`, acht open vragen en zes modellen. De tekenopdracht verwijst naar `v10-1`.
De opmaak van de keuzes staat in `css/wedstrijdzeilen.css`.

Gecontroleerd op 15-12-2026 tegen [World Sailing RRS 2025–2028](https://www.sailing.org/wp-content/uploads/2026/04/2025-2028-RRS-with-Changes-and-Corrections.pdf),
regels 10–14, 18, 26, 31 en 44 en Appendix B. Benoem bij kruisende boten de windzijde en zeilzijde.
In de gewone bootcasus bereikt A de zone als eerste. Varieer bij de test alleen de positie van B.
Bij windsurf-vlootwedstrijden geldt het begin van het ronden of passeren. Controleer voor een
lokaal evenement altijd de aankondiging en wedstrijdbepalingen.

Klaar: **Grote schepen** (`grote-schepen.html`): beladen of onbeladen, en de zes gevaren uit het examen (zuiging, dode
hoek, luwte, diepgang, manoeuvreerbaarheid, remweg), elk met een label "groter bij beladen/onbeladen".
Interactief uit Zeilnerd *Grote schepen*, als aangepaste kopie (Zeilnerd zelf blijft ongewijzigd):
- `js/schip.js`: het grote schip (rekenwerk ongewijzigd) met nieuwe zijaanzichten: opbouw met stuurhut op een kolom,
  luikenkap, containers met ribbels, riviercruiseschip met dekken en zonnedek. Doorsnede met `non-scaling-stroke`.
- `s1-1` beladen of onbeladen (balken = de zes gevaren; hoogtes 2× vergroot) · `s1-2` dode hoek (alleen vrachtschip,
  250 m voor de boeg, telefoon 160 m) · `s2-1` zuiging (geen keuze vaarwater meer) · `s2-2` luwte (alleen
  beladen/onbeladen; laadt ook `zeilvorm.js` en `wedstrijd.js`) · `s2-3` diepgang (zonder snelheid/inzinking) ·
  `s3-1` bochten (zonder duwbak) · `s3-2` remweg. Opmaak in `css/schepen.css` (o.a. `.lading`).
- Niet overgenomen: Zeilnerd 4.1 (oversteken).

## Geparkeerd
- **Zeilbalans** staat niet meer op de site (train je in de praktijk). `js/zeilbalans.js` wordt nergens geladen en blijft
  alleen staan om delen te hergebruiken bij de thema's.

## Navigatie en rooster
Plaats `{lesmenu}` boven de lestitel. De bouwer bepaalt de positie en de andere hoofdstukken, thema’s
of onderwerpen uit `LESSEN`. Laat de titel zelf ongenummerd. Plaats onder de lesvraag een
`<nav class="onderdelen">` met lokale ankerlinks. De bouwer maakt hiervan de uitklapbare inhoudsopgave.
Behoud de ankers als de nummering verandert. Oefeningen bij een paragraaf krijgen een ongenummerde `h3`.

Vanuit Algemene kennis krijgen links naar Materiaal `?via=algemeen`. Binnen de lessen beheert
`js/sectie.js` de terugweg via de URL en de links met `data-uitgang`. Zonder deze ingang leidt de
terugweg naar `voorbereiding/index.html#materiaal`. Test ook het wisselen tussen de twee ankerlessen.

In een les met `<nav class="onderdelen">` verschijnt rechtsonder een knop met dezelfde onderdelen zodra de kop
uit beeld is (`js/leesbalk.js`). Rechts in de bovenbalk staat *Zoeken*. De startpagina tekent de vier vaartuigen met `js/start.js`.

Op `programma/index.html#rooster` staan de voorbereiding, een voorbeeld van een vaardag en de examens.
Het BPR-examen duurt 60 minuten en het theorie-examen CWO B voor alle secties 90 minuten.
De aanklikbare avondvakken staan bij `#avonden` (`js/rooster.js` en `css/vinea.css`).

## Sectie
`js/sectie.js` (laden vóór `core.js`) kiest de sectie via `?sectie=` of de vorige keuze en zet de
Zeilnerd-boot: zwaardboot → Laser Vago, kielboot → Polyvalk, catamaran → Topaz 16. Surf heeft eigen lessen over materiaal en aero hydro.
Wie nog niets heeft gekozen, ziet de zwaardboot en krijgt boven een les over aero hydro, basis of Materiaal één keer de vraag
*Waar vaar jij op?* (`.kies-sectie`). Een directe link naar een surfles kiest Surf. Bij wisselen tussen de boot- en surflessen bepaalt
`wisselpad` in `_bouw/bouw.py` de bijbehorende les of het overzicht. Gedeelde voorbeelden buiten
aero hydro gebruiken voor surf de Vago. Als de browser geen opslag toestaat, gebruikt `core.js` de sectiekeuze op de pagina.
`data-sectie="kielboot catamaran"` toont een element alleen voor die secties; de Zeilnerd-teksten
gebruiken nog `data-voor="vago polyvalk topaz"`.

## Pagina's bouwen
De bron staat in `_bouw/paginas/*.html` (kop met `pad`, `titel`, `laag`, `css`, `js`, `engine`, `doen`, `zoek`).
Kopbalk en voettekst komen uit `_bouw/bouw.py`. De omschrijving voor zoekmachines en gedeelde links is de vraag bovenaan
de pagina, of de regel `omschrijving:` in de kop. Het beeld daarbij is `img/deel.png` (1200 × 630). Na een wijziging:

    python3 _bouw/bouw.py

**Overzichten.** Zet `{les:pad/van/de/les.html}` achter een link. De bouwer vult de zin uit `doen:` in (begint met een
werkwoord), de tijd, het aantal modellen en *zelftest*. De tijd komt uit `_bouw/lestijd.py`: woorden ÷ 150 + 3 minuten per
model + 6 per tekenopdracht, afgerond op 5. Staat er op de pagina zelf al `class="tijd"` met een tijd, dan geldt die.
Alleen de tijd nodig? Gebruik `{tijd:pad}`.

**Zoeken en begrippen.** `begrippen.html` zoekt met `js/zoeken.js` in `js/zoekindex.js`. Dat laatste bestand maakt de bouwer:
per pagina de titel, de woorden uit `zoek:` in de kop, en per onderdeel de kop en de eerste 120 tekens. Met
`data-zoek="…"` geef je een onderdeel een eigen naam in de resultaten. De begrippen staan in `_bouw/begrippen.json`:
naam, extra zoekwoorden, één zin en een link.

## Publiceren
Repository met deze map als root, Pages aan op de main-branch. `.nojekyll` staat erin.
Video's (50–180 MB) niet in de repo: als niet-openbare YouTube-video's insluiten.

**Grote schepen herzien (december 2026, Claude).** Nummers in de kopjes met spatie (`.blok h2 .nr`, ook in het
menu *In dit onderwerp*; geldt site-breed). Beladen/onbeladen overal met dezelfde twee knoppen. Bochten (`s3-1.js`):
beladen en onbeladen verschillen nu ook zonder wind; onbeladen glijdt in de bocht meer weg (extra draai
×(Tvol/T)^0,55), beladen bouwt de draai trager op; herkenbaar vrachtschip van boven (`AHS.top`, nu met luiken en
woning). Zuiging (`s2-1.js`) in twee panelen (van boven, doorsnede). Luwte (`s2-2.js`) met windpijlen in een raster die
in de luwte korter en lichter worden. Remweg (`s3-2.js`) zonder duwbak en tanker, met herkenbare voertuigen, jouw boot
op 150 m en een telefoonversie. Zijaanzicht (`AHS.side`): rode onderkant boven water bij onbeladen; doorsnede met
luikenkap. Nieuw `js/schepen-oefen.js`: *Herken het schip* en *Wat doe je?* (8 situaties). Misverstanden per gevaar.
Eigen foto's van Tobias: `img/schip-beladen.jpg`, `img/schip-onbeladen.jpg`, `img/schip-passagier-veerse-meer.jpg`.
