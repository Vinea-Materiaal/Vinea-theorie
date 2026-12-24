/*
 * Zoeken in de begrippen en in alle pagina's (begrippen.html). De gegevens staan in js/zoekindex.js;
 * dat bestand maakt _bouw/bouw.py bij elke bouw. Elk woord dat je typt moet het begin van een woord zijn,
 * zonder verschil tussen hoofdletters en accenten. Hoogstens tien resultaten, de beste bovenaan.
 */
(() => {
  'use strict';
  const plat = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const woorden = (s) => plat(s).split(/[^a-z0-9]+/).filter(Boolean);
  // Hoe goed past één gezocht woord bij een tekst: heel woord 3, begin van een woord 2, anders 0.
  const past = (w, lijst) => lijst.reduce((m, x) => (x === w ? 3 : x.startsWith(w) ? Math.max(m, 2) : m), 0);

  function maak(index, sectie) {
    const items = [];
    for (const [naam, extra, zin, id] of index.begrippen) {
      items.push({ titel: naam, tekst: zin, href: '#' + id, soort: 'Begrip', velden: [[woorden(naam), 12], [woorden(extra), 8], [woorden(zin), 1]] });
    }
    for (const [titel, pad, extra, delen] of index.paginas) {
      const surf = pad.includes('/surf/'), af = surf === (sectie === 'surf') || !/^programma\/(?!algemeen)|materiaal/.test(pad) ? 1 : 0.6;
      const soort = surf ? 'Surf' : '';
      items.push({ titel, tekst: '', href: pad, soort, af, velden: [[woorden(titel), 10], [woorden(extra), 9]] });
      for (const [id, kop, tekst, meer] of delen) {
        items.push({ titel: kop, tekst, href: pad + '#' + id, soort: titel + (surf ? ' · Surf' : ''), af,
          velden: [[woorden(kop), 7], [woorden(id), 6], [woorden(meer), 2], [woorden(tekst), 1], [woorden(titel), 1]] });
      }
    }
    return (vraag) => {
      const q = woorden(vraag);
      if (!q.length) return [];
      const uit = [];
      items.forEach((it, i) => {
        let som = 0;
        for (const w of q) {
          const best = Math.max(...it.velden.map(([lijst, gewicht]) => past(w, lijst) * gewicht));
          if (!best) return;
          som += best;
        }
        // Een titel die precies het gezochte is, gaat voor.
        if (it.velden[0][0].filter((x) => x.length > 2).length === q.length) som += 4;
        uit.push([som * (it.af || 1), i, it]);
      });
      return uit.sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, 10).map((x) => x[2]);
    };
  }
  if (typeof module !== 'undefined') { module.exports = maak; return; }

  const init = () => {
    const veld = document.getElementById('zoekveld'), lijst = document.getElementById('zoekresultaten'), melding = document.getElementById('zoekmelding');
    if (!veld || !window.ZOEKINDEX) return;
    const zoek = maak(window.ZOEKINDEX, window.SECTIE && window.SECTIE.key);
    const toon = () => {
      const gevonden = zoek(veld.value);
      lijst.replaceChildren(...gevonden.map((r) => {
        const li = document.createElement('li'), a = document.createElement('a'), b = document.createElement('b');
        a.href = r.href; b.textContent = r.titel; a.append(b);
        for (const [klas, tekst] of [['soort', r.soort], ['zin', r.tekst]]) {
          if (!tekst) continue;
          const s = document.createElement('span'); s.className = klas; s.textContent = tekst; a.append(s);
        }
        li.append(a); return li;
      }));
      const q = veld.value.trim();
      melding.textContent = !q ? '' : gevonden.length ? `${gevonden.length} ${gevonden.length === 1 ? 'resultaat' : 'resultaten'}${gevonden.length === 10 ? ', de beste bovenaan' : ''}` : 'Niets gevonden. Probeer een ander of korter woord.';
      try { history.replaceState(null, '', q ? '?q=' + encodeURIComponent(q) : location.pathname); } catch (e) { /* mag niet: dan zonder */ }
    };
    veld.addEventListener('input', toon);
    veld.form.addEventListener('submit', (e) => { e.preventDefault(); const a = lijst.querySelector('a'); if (a) a.click(); });
    // Pijltjes: van het zoekveld naar de resultaten en terug.
    document.getElementById('zoeken').addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const rij = [veld, ...lijst.querySelectorAll('a')], i = rij.indexOf(document.activeElement);
      const doel = rij[i + (e.key === 'ArrowDown' ? 1 : -1)];
      if (i >= 0 && doel) { e.preventDefault(); doel.focus(); }
    });
    const q = new URLSearchParams(location.search).get('q');
    if (q) { veld.value = q; toon(); }
    if (q || location.hash === '#zoeken') setTimeout(() => veld.focus({ preventScroll: true }), 50);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
