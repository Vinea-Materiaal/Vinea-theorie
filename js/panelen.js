/*
 * Brede tekeningen met twee of meer panelen: op een telefoon staan de panelen onder elkaar.
 * De tekening zelf blijft gelijk. Elk paneel is dezelfde SVG met een uitsnede (viewBox).
 *
 * PANELEN: 'bestand:naam' → de x-waarden waarop je mag knippen. Knip alleen in een lege strook:
 * geen lijn, vlak of tekst mag door de knip lopen. Nieuwe tekening met panelen? Zet de naam erbij.
 * Smalle panelen (tot 200 breed) komen met twee naast elkaar.
 * Laden NA ah.js, basis.js en materiaal.js (bouw.py doet dat vanzelf).
 */
(() => {
  'use strict';
  const PANELEN = {
    'ah:bolling': [280], 'ah:catomslaan': [231, 459], 'ah:cattwist': [220, 432], 'ah:harderdanwind': [320], 'ah:kielstabiel': [220, 440], 'ah:kielweg': [320],
    'ah:latten': [315], 'ah:mastrake': [330], 'ah:natoppervlak': [310], 'ah:ontbinden': [230, 460], 'ah:overstag': [320],
    'ah:roerachteruit': [315], 'ah:roerarm': [310], 'ah:roerkracht': [310], 'ah:spigen': [301],
    'ah:stabiliteit': [300], 'ah:weerstand': [275], 'ah:zwaardkoersen': [238, 484],
    'basis:boot': [200, 400], 'basis:fiets': [276], 'basis:lijn': [290], 'basis:parallellogram': [348],
    'mat:drift': [240, 480], 'mat:lijnbouw': [330], 'mat:masten': [200, 392], 'mat:opschieten': [253],
    'mat:roer': [360], 'mat:spanten': [180, 360, 540], 'mat:tuigen': [144, 288, 432, 576], 'mat:voorzeilen': [180, 360, 540], 'mat:zeil': [337], 'mat:zeilrol': [310],
  };
  const naamVan = (h) => (h.dataset.ah ? 'ah:' + h.dataset.ah : h.dataset.basis ? 'basis:' + h.dataset.basis : 'mat:' + h.dataset.mat);

  function stapel(host) {
    const knip = PANELEN[naamVan(host)], svg = host.querySelector(':scope > svg');
    if (!knip || !svg || host.querySelector(':scope > .panelen')) return;
    const { width, height } = svg.viewBox.baseVal;
    const x = [0, ...knip, width];
    const smalst = Math.max(...x.slice(1).map((v, i) => v - x[i]));
    const doos = document.createElement('div');
    doos.className = 'panelen' + (smalst <= 200 ? ' twee' : '');
    for (let i = 0; i < x.length - 1; i++) {
      const deel = svg.cloneNode(true), b = x[i + 1] - x[i];
      deel.setAttribute('viewBox', `${x[i]} 0 ${b} ${height}`);
      deel.style.maxWidth = b + 'px';
      // Kopieën krijgen eigen id's, anders wijst clip-path naar de verborgen tekening.
      deel.querySelectorAll('[id]').forEach((e) => { e.id += '-p' + i; });
      deel.querySelectorAll('[clip-path]').forEach((e) => e.setAttribute('clip-path', e.getAttribute('clip-path').replace(')', '-p' + i + ')')));
      // De beschrijving hoort bij de hele tekening: één keer voorlezen is genoeg.
      if (i) { deel.setAttribute('aria-hidden', 'true'); deel.removeAttribute('role'); deel.removeAttribute('aria-label'); }
      doos.append(deel);
    }
    svg.classList.add('breed');
    svg.after(doos);
  }

  const init = () => document.querySelectorAll('[data-ah], [data-basis], [data-mat]').forEach(stapel);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
