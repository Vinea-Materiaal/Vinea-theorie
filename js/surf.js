/* Gedeelde tekening voor aero hydro surf. Zelfde coördinaten als in core.js. */
(() => {
  'use strict';
  const { el, C } = AH;

  // Van boven, neus omhoog. Mastvoet 12% van de lengte vóór het midden.
  function plank(parent, x, y, lengte, breedte, hoek = 0) {
    const g = el('g', { transform: `translate(${x} ${y}) rotate(${hoek})` }, parent);
    const dek = el('g', { transform: `scale(${breedte / 100} ${lengte / 300})` }, g);
    const lijn = { stroke: C.fg, 'stroke-width': 2, 'vector-effect': 'non-scaling-stroke' };
    el('path', {
      d: 'M0 -150 C41 -150 50 -75 50 -6 Q50 86 31 142 Q27 150 0 150 Q-27 150 -31 142 Q-50 86 -50 -6 C-50 -75 -41 -150 0 -150Z',
      fill: '#fff', ...lijn,
    }, dek);
    el('path', { d: 'M-39 -79 Q-30 -143 0 -143 Q25 -143 35 -99 L-39 -61Z', fill: C.water }, dek);
    el('path', { d: 'M-41 -52 L36 -90 L37 -81 L-42 -43Z', fill: C.lp }, dek);
    el('path', { d: 'M-41 27 Q-39 97 -26 134 Q0 143 26 134 Q39 97 41 27 Q0 50 -41 27Z', fill: C.sky }, dek);
    for (const kant of [-1, 1]) {
      const band = el('g', { transform: `scale(${kant} 1)`, fill: 'none', ...lijn, 'stroke-linecap': 'round' }, dek);
      el('path', { d: 'M16 42 Q33 42 32 64 M9 94 Q21 95 19 116', 'stroke-width': 6 }, band);
    }
    el('rect', { x: -5, y: -56, width: 10, height: 40, rx: 5, fill: C.muted }, dek);
    el('circle', { cx: 0, cy: -36, r: 7, fill: C.fg, stroke: '#fff', 'stroke-width': 2 }, dek);
    return g;
  }

  window.Surf = { plank };
})();
