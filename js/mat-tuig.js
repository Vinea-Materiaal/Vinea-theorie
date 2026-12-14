// Surf · Materiaal 3. De projectie van het zeildrukpunt op de giek en het midden van de koorden.
(() => {
  'use strict';
  const lab = document.querySelector('#koordlab');
  if (!lab) return;

  const knoppen = lab.querySelectorAll('[data-druk]');
  const plek = lab.querySelector('#koordplek');
  const druk = lab.querySelector('#trekpunt');
  const koord = lab.querySelector('#koord');
  const oordeel = lab.querySelector('#armdruk');
  const x = cm => 44 + 2.25 * cm;

  function teken() {
    const punt = Number(lab.querySelector('[aria-pressed="true"]').dataset.druk);
    const midden = plek.valueAsNumber;
    const verschil = punt - midden;
    druk.setAttribute('transform', 'translate(' + x(punt) + ' 0)');
    koord.setAttribute('transform', 'translate(' + x(midden) + ' 0)');
    lab.querySelector('#afstand').value = midden + ' cm';
    lab.querySelector('#voorhand').setAttribute('color', verschil < 0 ? '#b3261e' : '#1d2747');
    lab.querySelector('#achterhand').setAttribute('color', verschil > 0 ? '#b3261e' : '#1d2747');
    oordeel.className = 'anker-oordeel ' + (verschil ? 'matig' : 'goed');
    if (verschil === 0) {
      oordeel.textContent = 'In balans. De trapeze vangt de trekkracht op en je kunt beide handen ontspannen.';
    } else if (verschil > 0) {
      oordeel.textContent = 'Je achterste hand moet bijtrekken. Schuif de koorden naar achteren, van de mast af.';
    } else {
      oordeel.textContent = 'Je voorste hand moet bijtrekken. Schuif de koorden naar voren, naar de mast toe.';
    }
  }

  knoppen.forEach(knop => knop.addEventListener('click', () => {
    knoppen.forEach(k => k.setAttribute('aria-pressed', String(k === knop)));
    teken();
  }));
  plek.addEventListener('input', teken);
  teken();
})();
