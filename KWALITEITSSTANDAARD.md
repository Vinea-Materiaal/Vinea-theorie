# Samenwerken aan de Vinea-theoriesite

**De cursist moet op het water kunnen uitleggen wat er gebeurt, waarom dat gebeurt en wat je als instructeur doet.** Gebruik dat als toets voor elke wijziging. Deze afspraken gelden voor Claude Code, Codex en menselijke redacteuren. De [README](README.md) beschrijft hoe de site is gebouwd.

## Eén opdracht per keer

1. **Baken af.** Noteer het onderwerp, de secties, wat de cursist straks kan en wat gelijk blijft. Controleer op de huidige versie of het probleem nog bestaat. Bekijk `git status --short` en behoud wijzigingen van anderen.
2. **Kies een voorbeeld.** Lees de bijbehorende bron hieronder en probeer de oefening zelf. Gebruik de bestaande Surf-lessen als referentie. Behoud hun opbouw, modellen en opdrachten. Pas ze alleen aan voor de afgesproken feedback of een aangetoonde fout binnen de opdracht.
3. **Verdeel het werk.** Eén maker voert de wijziging uit. De ander doorloopt de les als beginnend instructeur en meldt waar hij vastloopt, met een reproduceerbaar voorbeeld. Claude en Codex kunnen beide rollen vervullen.
4. **Voorkom dubbel werk.** Spreek bij parallel werk af wie welke bron bewerkt. Laat één maker gedeelde bestanden en de uiteindelijke bouw verzorgen. Neem bij overdracht de laatste wijzigingen uit GitHub mee en controleer de verschillen voordat je verdergaat.
5. **Lever gericht op.** Gebruik het overdrachtsblok onderaan. Een bespreking, controle of voorstel geeft op zichzelf geen opdracht om te publiceren. Een wijziging op `main` kan GitHub Pages direct bijwerken.

## Zes voorbeelden uit Surf

Klik op de les om te zien wat de cursist doet. De bron ernaast laat zien hoe het is gemaakt.

| Les | Wat kun je overnemen? | Bron in de repository |
| --- | --- | --- |
| [Krachten op je plank](https://vinea-materiaal.github.io/Vinea-theorie/programma/surf/krachten.html?sectie=surf#surf-kracht) | Eén variabele veranderen, voorspellen welke pijl groeit en daarna zonder hulplijnen tekenen. | [71-surf-krachten.html](_bouw/paginas/71-surf-krachten.html) |
| [Planeren](https://vinea-materiaal.github.io/Vinea-theorie/programma/surf/planeren.html?sectie=surf#gewicht) | Vanuit een merkbaar effect op de plank direct naar de toepassing bij de mastvoet en terug naar de verklaring. | [75-surf-planeren.html](_bouw/paginas/75-surf-planeren.html) |
| [Vin en spin-out](https://vinea-materiaal.github.io/Vinea-theorie/programma/surf/toepassing/vin-en-spin-out.html?sectie=surf#spin-out) | Het verband leggen tussen wat je voelt, de oorzaak en de handeling waarmee je grip herstelt. | [84-surf-vin-en-spin-out.html](_bouw/paginas/84-surf-vin-en-spin-out.html) |
| [Disciplines](https://vinea-materiaal.github.io/Vinea-theorie/voorbereiding/materiaal/surf/4-disciplines.html?sectie=surf#sets) | Twee sets vergelijken, een keuze maken en benoemen aan welk kenmerk je die herkent. | [14-surf-4.html](_bouw/paginas/14-surf-4.html) |
| [Onderhoud](https://vinea-materiaal.github.io/Vinea-theorie/voorbereiding/materiaal/surf/6-onderhoud.html?sectie=surf#oefenen) | De cursist advies geven over een concrete situatie en uitleggen welke schade dat voorkomt. | [14-surf-6.html](_bouw/paginas/14-surf-6.html) |
| [Onderdelen van jouw surfset](https://vinea-materiaal.github.io/Vinea-theorie/voorbereiding/materiaal/surf/7-onderdelen.html?sectie=surf#onderdelen) | Een onderdeel verkennen, herkennen en zelf aanwijzen. Vraag ook waarvoor het dient. | [14-surf-7.html](_bouw/paginas/14-surf-7.html) |

## Voorbeeldles voor de boten: Wind

Voor aero hydro van zwaardboot, kielboot en catamaran is [Wind](_bouw/paginas/22-ah-2-wind.html) de voorbeeldles. De volgorde is die van de presentatie *CWO B - Aero Hydro 2027*, zodat site en presentatie bij elkaar horen.

1. **Kopvraag**: één situatie op het water, in `<p class="vraag">`.
2. **Op het water** (`#kennen`): drie zinnen die je op het water hoort of ziet (`<ul class="herkenbaar">`), en in een paar zinnen wat je na dit hoofdstuk kunt. *Wat moet je kennen?* staat dichtgeklapt in `<details class="weten">`.
3. **Per model**: eerst een voorspelvraag (`data-vraag="voorspel"`), dan `<div class="probeer">` met hoogstens drie genummerde stappen **boven** het model, dan het model, dan `<details class="uitleg">` zonder `open`.
4. **Bij je cursist** (`#cursist`): *Wat zie je?*, *Wat zeg je?* en *Zo oefen je het*. Daarna *Leg het uit*: een vraag van een cursist, met *Zat dit erin?* dichtgeklapt.
5. **Teken het zelf** (`#tekenen`): opdracht met een dichtgeklapt stappenplan. Geen antwoord en geen voorbeeldtekening.
6. **Snelle check** (`#check`): vijf tot zeven stellingen en twee casussen (`data-vraag="casus"`).

Verander nooit het pad van een pagina of een bestaand `id`: de QR-codes in de presentatie wijzen ernaar. Nieuwe `id`'s toevoegen mag.

## Wat maakt een les goed?

- **Schrijf voor een beginnend instructeur.** Spreek de cursist aan met ‘je’. Begin met een herkenbare vraag. Gebruik korte zinnen en verklaar een vakterm waar de cursist hem nodig heeft. Markeer herhaling uit de voorbereiding met ‘Even opfrissen’ en verwijs naar de precieze uitleg.
- **Laat de cursist eerst zelf nadenken.** Vraag om een voorspelling, keuze, schets of handeling. Geef daarna een verklaring, ook bij een fout antwoord. Verander één omstandigheid en vraag of de keuze nog steeds klopt.
- **Kies de oefenvorm per vak.** Bij aero/hydro helpt een schets met een uitklapbaar stappenplan. Bij Materiaal past een keuze met onderbouwing. Bij EHBO past het herkennen van een veranderd signaal. Houd urgente informatie direct zichtbaar. Behoud nuttige open vragen en bestaande oefenvormen.
- **Maak controleren eenvoudig.** Geef bij een opdracht een concrete aanwijzing en een link naar het juiste model of de juiste paragraaf. Zorg dat je de opdracht weer kunt vinden. Houd oude ankers zoals `#tekenen` intact. Nummer elke paragraaf één keer en plaats een bijbehorende oefening onder een ongenummerde tussenkop.
- **Gebruik de bestaande vormgeving.** Sluit aan bij typografie, kleuren, SVG-tekeningen en bediening van de gekozen voorbeeldles. Geef een model een duidelijke vraag, leesbare labels en eenheden. Speel de getallen uit de uitleg na. Elke genoemde waarde moet instelbaar zijn. Geef ook tekstuele feedback en maak de bediening bereikbaar met het toetsenbord.
- **Geef vlakken een vaste betekenis.** Blauw: weten en leerdoelen. Paars: jij bent aan de beurt (voorspellen, opdracht, uitleggen) en wat Vinea belangrijk vindt. Groen: op het water en bij je cursist. Oranje: let op, of een misverstand. Rood: gevaar, meteen doen. Vergelijk je twee dingen, geef dan beide vlakken dezelfde kleur.
- **Klap stof voor een andere boot in.** Zet `data-kern="catamaran"` (of twee secties, met een spatie ertussen) op de `<section>`. Wie op die boot vaart, ziet alles; voor de anderen staat het dicht en opent het met één tik of via een link.
- **Maak de eigen sectie herkenbaar.** Gebruik de Vago voor zwaardboot, de Polyvalk voor kielboot, de Topaz 16 voor catamaran en de surfset voor Surf. Benoem bij een gedeeld model welk vaartuig je ziet en wat er op het eigen vaartuig anders is.

### Beelden: de lat ligt hoog

Tobias wil dat de tekeningen echt goed zijn, niet alleen "het principe klopt". Gebruik de nieuwste tekeningen bij [EHBO](_bouw/paginas/70-algemeen-ehbo.html), de [buitenboordmotor](_bouw/paginas/70-algemeen-buitenboordmotor.html) en [jachtetiquette](_bouw/paginas/70-algemeen-jachtetiquette.html) als minimumniveau.

- **Eén perspectief per tekening.** Bovenaanzicht of zijaanzicht, nooit door elkaar in één beeld.
- **Herkenbare vaste figuren.** Gebruik voor boten in bovenaanzicht de lesboot en de rib uit [`_bouw/tekenhulp.py`](_bouw/tekenhulp.py). Geen blokjes, pijlen of vijfhoeken als boot. Mensen hebben een hoofd en een lijf.
- **Laat het verschijnsel zelf zien.** Een hekgolf is een V-vormig golfpatroon, een schommelende boot staat scheef met stootstreepjes. Een label alleen is niet genoeg.
- **Alles wat de tekst noemt, staat in de tekening.** Noemt de tekst tassen, lijnen of stootwillen, dan teken je ze.
- **Fout en goed naast elkaar** in dezelfde scène, zodat alleen het verschil opvalt.
- **Leesbaar.** Geen tekst over lijnen of figuren, en leiderlijnen kruisen niets belangrijks. Rood alleen voor fout of gevaar, groen voor goed, oranje voor touw.
- **Leesbaar op een telefoon.** Reken met een tekening van 328 px breed: tekstmaat × 328 ÷ breedte van de viewBox moet minstens 11 zijn. Eén paneel is dus hoogstens 400 breed met tekst van 14. Staan er twee of meer panelen naast elkaar, zet de tekening dan in de lijst bovenin [`js/panelen.js`](js/panelen.js): op een telefoon komen ze onder elkaar.
- **Eén bootvorm.** Gebruik in `js/ah.js` en `js/basis.js` voor een boot van bovenaf `bootBoven` (romp, zeilen, mast en zwaard) of `rompBoven` (alleen de romp). Die hebben dezelfde vorm als de boot in de interactieve onderdelen. `zitter` tekent een zittend persoon.
- **Controleer vergroot.** Maak van elke tekening een schermafbeelding op ware grootte en vergroot, en verbeter tot er niets meer overlapt, afgesneden is of de verkeerde kant op wijst. Pas dan opleveren.
- Dit geldt ook voor tekeningen in presentaties en handouts die bij de site horen.

### Voorbeeld van een overdraagbare oefening

Bij [Lijnen](_bouw/paginas/13-materiaal-3-lijnen.html) kun je vragen “Je ligt aan een drukke steiger. Welke lijn kies je om af te meren en waarom?” Laat de cursist eerst kiezen en uitleggen hoe de lijn een ruk opvangt. Vraag daarna “Zou je dezelfde lijn als schoot gebruiken?” Laat de feedback ingaan op rek en zeiltrim. Accepteer de verschillende materialen die de les onderbouwt. Verwijs voor de knoop naar [Schiemannen](_bouw/paginas/70-algemeen-schiemannen.html).

## Afspraken voor de volgende wijzigingen

Dit zijn uitgangspunten voor een passende opdracht. Ze geven aan wat Vinea wil bereiken. Sommige bestaande pagina’s en oudere notities in de README wijken er nog van af.

- Gebruik **CWO B** als kwalificatienaam en toon de sectie apart. Laat oorspronkelijke titels van bronnen intact. Bij krachtpijlen tellen naam, richting en aangrijpingspunt. Op schaal tekenen is geen algemene eis.
- Materiaal hoort volwaardig bij de voorbereiding en blijft ook bereikbaar via Algemene kennis. Houd één versie van de les. De terugweg gaat via het eigen materiaaloverzicht naar de ingang die de cursist koos. Behoud ook Lijnen via Schiemannen.
- De indeling van de Surf-hoofdstukken blijft staan. De beslissing over de wegwijzer staat nog open. Vul tijden, selectiecriteria en examenduur alleen in met bevestigde gegevens voor die groep.
- Controleer bij EHBO de actuele adviezen van het Rode Kruis, in het bijzonder het onderscheid tussen [zonnesteek](https://www.rodekruis.nl/ehbo/ehbo-tips/zonnesteek/) en [hitteberoerte](https://www.rodekruis.nl/ehbo/ehbo-tips/hitteberoerte/). Houd BPR, wedstrijdregels voor boten en afwijkingen voor windsurfen uit elkaar. Leg twijfel over veiligheid, regelgeving, manoeuvres en lokale procedures met bron en datum voor aan de vakopleider. Werk ondertussen aan onafhankelijke onderdelen.
- Gebruik opleidingsmateriaal als bron. Schrijf eigen uitleg en opgaven. Houd interne bijlagen, examenvragen, antwoordsleutels en privélinks buiten deze openbare repository.

**Werkvolgorde bij verdere uitwerking** — Begin met navigatie, programmateksten en de terugweg bij Materiaal. Behandel urgente inhoudelijke bevindingen direct met de opleider. Werk vervolgens aan Wedstrijdzeilen en EHBO, Materiaal voor de drie bootsecties, de overige algemene vakken, aero/hydro voor boten en ten slotte de voorbereiding en de gezamenlijke eindcontrole. Kies bij elke opdracht één aantoonbare verbetering.

## Bouwen en controleren

**Alleen documentatie gewijzigd?** Controleer de verwijzingen en het verschil met de vorige versie. De site hoeft hiervoor niet opnieuw te worden gebouwd.

**Een les of de techniek gewijzigd?** Bewerk de bron in [`_bouw/paginas/`](_bouw/paginas/). De waarde van `pad` bovenaan geeft de gebouwde pagina aan. Bewerk de [gedeelde ankerles](_bouw/ankerles.html) op één plek. Navigatie, `wisselpad` en oude adressen staan in [`_bouw/bouw.py`](_bouw/bouw.py). Behoud de laadvolgorde van [`js/sectie.js`](js/sectie.js) vóór `core.js`.

Voer vanuit de hoofdmap met Python 3.12 de volgende stappen uit. Bouw ook na CSS- of JavaScript-wijzigingen, want de bouwer verwerkt bestandsversies in de pagina’s.

```sh
python3 _bouw/bouw.py
git diff --check
git status --short
python3 -m http.server 8000 --bind 127.0.0.1
```

- Draai na elke wijziging `python3 _bouw/controle.py` (± 1 minuut). Rode regels moeten 0 zijn, oranje regels mogen niet hoger worden. Bekijk daarna zelf de schermfoto's van de gewijzigde pagina: `python3 _bouw/controle.py --foto programma/trim.html --sectie kielboot`, op 390 en op 1280 px breed.
- Een examentekst hoort nooit in deze map. Vergelijken kan met een bestand erbuiten: `python3 _bouw/controle.py --examen ~/prive/examen.txt`.
- Tabellen: past een tabel op 390 px niet, zet dan `kaarten` in de class van de `<table>`. Elke rij wordt op een telefoon een kaart ([`js/tabellen.js`](js/tabellen.js)).
- Films met fasen krijgen de knoppen Vorige stap en Volgende stap met `AH.stappen` (zie `js/core.js`) en starten niet vanzelf.
- Controleer gewijzigde scripts met `node --check` gevolgd door het bestandspad. Open de pagina op de lokale server. Test 320, 375 en 1280 pixels breed. Controleer toetsenbordfocus, leesbaarheid, horizontale overloop en de browserconsole.
- Test bij gedeelde wijzigingen alle vier de secties. Open een rechtstreekse link met `?sectie=` en een anker, wissel van sectie, herlaad en volg de terugweg. Test bij wijzigingen aan navigatie ook zonder lokale opslag.
- Probeer een goede en een foute keuze, lees de feedback en begin opnieuw. Bij de vijf stellingen met [`js/zelftest.js`](js/zelftest.js) geeft vier goed afronding en drie goed een herkansing. Gebruik de bestaande scorelogica. Controleer open vragen en praktijkopdrachten op hun eigen leerdoel.
- Controleer de uiteindelijke verschillen. Lever de aangepaste bronnen en bijbehorende gebouwde pagina’s samen op. Vermeld concreet welke controles je hebt uitgevoerd en welke nog ontbreken.

## Overdracht tussen Claude en Codex

Kopieer dit blok in de volgende opdracht of in de beschrijving bij de wijziging. Neem alleen informatie op die daar gedeeld mag worden.

```text
Opdracht en rol (maken of beoordelen)
Startversie of commit, les, secties en betrokken bestanden
Na afloop kan de cursist …
Te behouden onderdelen en voorbeeldles
Wijzigingen en reden
Zo controleer je het (adres, handelingen, verwacht en werkelijk resultaat)
Geteste schermbreedtes en secties, nog niet geteste situaties
Open vakvraag, bron en wie die kan beantwoorden
Volgende stap en publicatiestatus
```
