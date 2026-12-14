/* Surf, onderhoud. In elke situatie kies je tussen twee adviezen aan een cursist. */
(() => {
  'use strict';
  const oefening = document.getElementById('oefenen');
  if (!oefening) return;
  const situaties = [
    {
      vraag: 'Bij het optuigen blijft er een kier tussen de mastdelen. Je hoort zand knarsen.',
      opties: ['Draai de delen met wat extra kracht in elkaar.', 'Haal de delen uit elkaar en spoel de verbinding schoon.'],
      goed: 1,
      uitleg: 'Zand krast en kan de verbinding blokkeren. Controleer of de delen helemaal aansluiten voordat je de neerhaler aantrekt.',
    },
    {
      vraag: 'Je cursist vaart de laatste meters naar een ondiep strand. De vin raakt bijna de bodem.',
      opties: ['Stap af in voldoende diep water en til de plank samen op.', 'Klap het zwaard op en vaar langzaam door tot op het zand.'],
      goed: 0,
      uitleg: 'Ook met het zwaard omhoog kan de vin de bodem raken. Door de klap kan de vinbox beschadigen.',
    },
    {
      vraag: 'De groep wil de carbon masten tijdens de pauze op een stapel stenen leggen.',
      opties: ['Leg de masten op de twee hoogste stenen.', 'Kies een schone, zachte ondergrond in de schaduw.'],
      goed: 1,
      uitleg: 'Een steen geeft puntbelasting. Op een brede, zachte ondergrond verdeel je de druk en in de schaduw blijft de set koeler.',
    },
    {
      vraag: 'Na de les op zee schuift het achterstuk van de giek stroef.',
      opties: ['Spoel de buizen en de verstellers met zoet water.', 'Laat de giek eerst in de zon drogen en schuif hem dan in.'],
      goed: 0,
      uitleg: 'Zoet water spoelt zout en zand uit de verbinding. Blijft de giek klemmen, meld dit dan bij de zeilcoach.',
    },
    {
      vraag: 'Een cursist wil het droge zeil opvouwen zodat het in een korte tas past.',
      opties: ['Rol het zeil vanaf de top op en pak de passende zeilzak.', 'Vouw het zeil tussen de latten dubbel.'],
      goed: 0,
      uitleg: 'Een scherpe vouw maakt een blijvende knik in het venster. Zorg dat de latten recht in de rol liggen.',
    },
    {
      vraag: 'Na een val zie je een scheur door de buitenlaag van de neus. De volgende groep staat al klaar.',
      opties: ['Laat de volgende groep de plank alleen vlak bij de kant gebruiken.', 'Zet de plank apart, meld de schade en pak een andere plank.'],
      goed: 1,
      uitleg: 'Door de scheur kan water bij de schuimkern komen. Geef aan je zeilcoach door om welke plank en welke plek het gaat.',
    },
  ];

  const teller = oefening.querySelector('.tijd');
  const vraag = oefening.querySelector('.vraag');
  const keuzes = oefening.querySelector('.od-keuzes');
  const terug = oefening.querySelector('.od-terug');
  const verder = oefening.querySelector('.btn');
  let nr = 0, score = 0;

  function toon() {
    const situatie = situaties[nr];
    teller.textContent = 'Situatie ' + (nr + 1) + ' van ' + situaties.length;
    vraag.textContent = situatie.vraag;
    terug.replaceChildren();
    verder.hidden = true;
    keuzes.replaceChildren();
    situatie.opties.forEach((advies, index) => {
      const knop = document.createElement('button');
      knop.type = 'button';
      knop.textContent = advies;
      knop.addEventListener('click', () => {
        const goed = index === situatie.goed;
        if (goed) score++;
        for (const k of keuzes.children) k.disabled = true;
        keuzes.children[situatie.goed].classList.add('goed');
        if (!goed) knop.classList.add('fout');
        const kop = document.createElement('b');
        kop.textContent = goed ? 'Klopt. ' : 'Niet helemaal. ';
        terug.className = 'od-terug ' + (goed ? 'goed' : 'fout');
        terug.append(kop, situatie.uitleg);
        const laatste = nr === situaties.length - 1;
        if (laatste) terug.append(' Je had ' + score + ' van de ' + situaties.length + ' goed.');
        verder.textContent = laatste ? 'Opnieuw' : 'Volgende situatie';
        verder.hidden = false;
        verder.focus({ preventScroll: true });
      });
      keuzes.appendChild(knop);
    });
  }

  verder.addEventListener('click', () => {
    nr = (nr + 1) % situaties.length;
    if (nr === 0) score = 0;
    toon();
    keuzes.firstElementChild.focus({ preventScroll: true });
  });
  toon();
})();
