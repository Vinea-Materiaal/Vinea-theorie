/* Surf, toepassing 2. Het teken van het moment bepaalt de bocht.
 * De baan is een schets, geen voorspelling van de draaicirkel. */
(() => {
  'use strict';
  const { C, el, arrow, text } = AH;
  const knoppen = document.querySelectorAll('#bocht [data-plank]');
  const beeld = AH.svg(document.getElementById('stuurbeeld'), {
    viewBox: [0, 0, 460, 315], bg: C.sky, label: 'Afvallen met de wind van links, van bovenaf',
  });
  function voorbeeld(plank) {
    for (const k of knoppen) k.setAttribute('aria-pressed', String(k.dataset.plank === plank));
    for (const u of document.querySelectorAll('[data-uitleg]')) u.hidden = u.dataset.uitleg !== plank;
    const planee = plank === 'planee', zwaard = plank === 'zwaard';
    beeld.replaceChildren();
    Surf.plank(beeld, 211, 159, 241, 72);
    arrow(beeld, { color: C.werkelijk, width: 5 }).set([22, 56], [120, 56]);
    text(beeld, 67, 33, 'wind', { fill: C.werkelijk, size: 18 });
    const dp = planee ? 219 : 169, zp = planee ? 181 : 109;
    AH.arc(beeld, { width: 5 }).set([211, 141], 119, -9, 47);
    AH.point(beeld, { color: C.moment, label: 'Dp', dx: -40, dy: 3 }).set([211, dp]);
    arrow(beeld, { width: 5 }).set([211, zp], [413, zp]);
    AH.point(beeld, { color: C.kracht, label: 'Zp', dx: -40, dy: 0 }).set([211, zp]);
    beeld.querySelectorAll('.pt-label').forEach((t) => { t.style.fontSize = '17px'; });
    text(beeld, 343, zp - 18, 'dwarskracht', { fill: C.kracht, size: 17 });
    if (zwaard) {
      arrow(beeld, { color: C.lp, width: 5 }).set([251, dp], [251, 279]);
      text(beeld, 264, 242, 'weerstand zwaard', { fill: C.lp, size: 17, anchor: 'start' });
      el('path', { d: 'M211 169H251', stroke: C.moment, 'stroke-width': 3 }, beeld);
      text(beeld, 232, 153, 'arm', { fill: C.moment, size: 17 });
    } else if (planee) {
      arrow(beeld, { color: C.lp, width: 5 }).set([240, 114], [399, 114]);
      text(beeld, 336, 96, 'waterkracht', { fill: C.lp, size: 17 });
      el('path', { d: 'M240 114H211V219', stroke: C.moment, 'stroke-dasharray': '5 5', 'stroke-width': 2, fill: 'none' }, beeld);
    } else {
      text(beeld, 328, 217, 'plank vlak', { size: 18, fill: C.lp });
    }
    text(beeld, 22, 296, 'loef', { anchor: 'start', fill: C.muted, size: 18 });
    text(beeld, 436, 296, 'lij', { anchor: 'end', fill: C.muted, size: 18 });
  }
  for (const k of knoppen) k.addEventListener('click', () => voorbeeld(k.dataset.plank));
  voorbeeld('zwaard');

  AH.viz('ronden', ({ stage, controls, root }) => {
    const s = AH.svg(stage, { viewBox: [0, 0, 480, 414], bg: C.sky, label: 'Vaar vanaf de start door het groene poortje naast de oranje boei' });
    // Positief is naar rechts. Wind van links geeft een dwarskracht naar rechts.
    const situaties = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
    let index = 0, t = 0;
    const opdracht = AH.htmlEl('b', { 'aria-live': 'polite' }, controls);
    const kies = (label, keuzes) => AH.choice(controls, { label, options: keuzes.map(([value, label]) => ({ value, label })), value: 0, onInput: start });
    const soort = kies('Plank', [[0, 'Met zwaard'], [1, 'In planee']]);
    const zeil = kies('Tuig', [[-1, 'Achterover'], [0, 'In balans'], [1, 'Voorover']]);
    const voet = kies('Druk op de plank', [[-1, 'Loefrail'], [0, 'Vlak'], [1, 'Lijrail']]);
    const rij = AH.htmlEl('div', { class: 'btns' }, controls);
    const vaar = AH.button(rij, { label: 'Vaar', onClick: () => {
      start();
      if (AH.reduceMotion) toon(1);
      else {
        vaar.disabled = true;
        film.start();
      }
    } });
    AH.button(rij, { label: 'Volgende situatie', secondary: true, onClick: () => {
      index = (index + 1) % situaties.length;
      zeil.value = voet.value = 0;
      start();
    } });
    const oordeel = AH.verdict(controls);
    const kaart = el('g', {}, s);
    const spoor = el('path', { fill: 'none', stroke: C.accent, 'stroke-width': 4, 'stroke-dasharray': '6 6' }, s);
    const plank = el('g', {}, s);
    const film = AH.loop(root, dt => {
      t = Math.min(1, t + dt / 2.2);
      toon(t);
    });
    const richt = d => d > 0 ? 'rechts' : 'links';

    function start() {
      film.stop();
      t = 0;
      vaar.disabled = false;
      oordeel.set('Voorspel de draairichting en klik op Vaar.');
      const [wind, doel] = situaties[index];
      opdracht.textContent = 'Vaar ' + richt(doel) + ' langs de boei. De wind komt van ' + richt(-wind) + '.';
      kaart.replaceChildren();
      arrow(kaart, { color: C.werkelijk, width: 5 }).set([240 - wind * 71, 37], [240 + wind * 71, 37]);
      text(kaart, 240, 17, 'wind', { fill: C.werkelijk, size: 17 });
      const eind = 240 + 171 * doel;
      el('path', { d: `M240 101 H${eind}`, stroke: C.vaart, 'stroke-width': 5, 'stroke-dasharray': '8 6' }, kaart);
      for (const [x, kleur] of [[240, C.werkelijk], [eind, C.vaart]]) {
        el('circle', { cx: x, cy: 101, r: 13, fill: kleur, stroke: C.fg, 'stroke-width': 2 }, kaart);
        el('circle', { cx: x - 4, cy: 96, r: 3.5, fill: '#fff' }, kaart);
      }
      text(kaart, 240 + 85 * doel, 79, 'poortje', { size: 17, fill: C.vaart, cls: 'lbl poort' });
      text(kaart, 19, 385, wind > 0 ? 'loef' : 'lij', { anchor: 'start', size: 17, fill: C.muted });
      text(kaart, 461, 385, wind > 0 ? 'lij' : 'loef', { anchor: 'end', size: 17, fill: C.muted });
      plank.replaceChildren();
      Surf.plank(plank, 0, 0, 105, 34);
      const y = -10 - zeil.value * 18 + soort.value * 13;
      el('path', { d: `M0 ${y-22} Q${wind*30} ${y-13} ${wind*39} ${y+31}Z`, fill: C.sail, stroke: C.fg, 'stroke-width': 2 }, plank);
      el('circle', { cx: wind*15, cy: y, r: 5, fill: C.kracht }, plank);
      if (voet.value) el('circle', { cx: voet.value*wind*14, cy: 15, r: 6, fill: C.lp, stroke: '#fff', 'stroke-width': 2 }, plank);
      toon(0);
    }

    function toon(fractie) {
      kaart.querySelector('.poort').style.display = fractie > .6 ? 'none' : '';
      const [wind, doel] = situaties[index];
      const stuur = wind * (zeil.value + (soort.value ? 1 : -1) * voet.value);
      const kant = Math.sign(stuur);
      // Bij een recht spoor stopt de oefening vóór de boei.
      const lengte = kant ? 260 : 175;
      const bocht = kant * (Math.abs(stuur) === 2 ? 130 : 83);
      const x = 240 + bocht * fractie * fractie, y = 356 - lengte * fractie;
      const hoek = Math.atan2(2 * bocht * fractie, lengte) / AH.RAD;
      plank.setAttribute('transform', `translate(${x} ${y}) rotate(${hoek})`);
      spoor.setAttribute('d', `M240 356 Q240 ${(356+y)/2} ${x} ${y}`);
      if (fractie < 1) return;
      film.stop();
      vaar.disabled = false;
      if (!kant) {
        oordeel.set(zeil.value
          ? 'Je zeil en je voeten werken elkaar tegen. Probeer het nog eens met de plank vlak.'
          : 'Je vaart recht op de boei af. Verplaats het drukpunt of druk een rail in.', 'bad');
        return;
      }
      const effect = zeil.value && voet.value ? 'Zeil en voeten helpen elkaar.' : zeil.value
        ? 'Je stuurt met het zeil.' : soort.value ? 'Je draait naar de ingedrukte rail toe.' : 'Het zwaard remt aan de andere kant dan de ingedrukte rail.';
      oordeel.set(kant === doel ? 'Door het poortje! ' + effect + ' Breng de plank nu weer in balans.'
        : 'Je draait naar ' + richt(kant) + '. ' + effect + ' Probeer de andere kant.', kant === doel ? 'good' : 'bad');
    }
    start();
  });
})();
