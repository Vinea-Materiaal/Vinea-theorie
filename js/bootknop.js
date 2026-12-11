/*
 * Bootknop (aero hydro toepassing): één rij knoppen Zwaardboot | Kielboot | Catamaran.
 * Laden NA core.js en VÓÓR de interactieve onderdelen (v7-2.js enz.).
 *
 * Markup: elk element met data-boten krijgt bovenaan de knoppen.
 *   data-boten=""                    alle drie de boten (of bijv. data-boten="vago topaz")
 *   [data-boot="vago|polyvalk|topaz"] binnen dat element: alleen zichtbaar bij die boot
 *   .viz-secties binnen dat element (of het element zelf) worden bij een klik opnieuw opgebouwd
 *   met de gekozen boot (AH.boatKey), zonder de pagina te herladen.
 *   [data-bootknop-hier] binnen dat element: daar komen de knoppen (anders bovenaan).
 *   data-kopie-van="v7-2" op een .viz-sectie met een eigen id: hetzelfde onderdeel nog een keer.
 * Start: de boot van je sectie (surf: zwaardboot); staat die er niet in, de eerste.
 */
(() => {
  'use strict';
  const BOTEN = [
    ['vago', 'Zwaardboot'],
    ['polyvalk', 'Kielboot'],
    ['topaz', 'Catamaran'],
  ];
  const builders = {};
  const eigen = () => (window.SECTIE && SECTIE.boot) || AH.boatKey || 'vago';

  // De boot die bij een element hoort: die van het dichtstbijzijnde element met een bootknop.
  function bootVan(el) {
    const host = el.closest('[data-boten]');
    return host ? host.dataset.gekozen || startBoot(host) : AH.boatKey;
  }
  function lijst(host) {
    const l = (host.dataset.boten || '').split(' ').filter((k) => BOTEN.some(([b]) => b === k));
    return l.length ? l : BOTEN.map(([b]) => b);
  }
  function startBoot(host) {
    const l = lijst(host);
    host.dataset.gekozen = l.includes(eigen()) ? eigen() : l[0];
    return host.dataset.gekozen;
  }

  function bouw(root, build) {
    const oud = AH.boatKey;
    AH.boatKey = bootVan(root);
    try {
      build({ root, stage: root.querySelector('.stage'), controls: root.querySelector('.controls'), body: root.querySelector('.viz-body') });
    } catch (err) {
      console.error(root.id, err);
      root.querySelector('.stage').textContent = 'Deze visualisatie kon niet laden.';
    } finally { AH.boatKey = oud; }
  }

  // Onthoud elk onderdeel; bouw het met de boot van zijn bootknop.
  const orig = AH.viz;
  AH.viz = (id, build) => {
    builders[id] = build;
    orig(id, (ctx) => {
      const oud = AH.boatKey;
      AH.boatKey = bootVan(ctx.root);
      try { build(ctx); } finally { AH.boatKey = oud; }
    });
  };

  function vizIn(host) {
    const l = [...host.querySelectorAll('.viz')];
    if (host.classList.contains('viz')) l.unshift(host);
    return l;
  }

  function toon(host) {
    const b = host.dataset.gekozen;
    host.querySelectorAll('[data-boot]').forEach((el) => {
      if (el.closest('[data-boten]') === host) el.hidden = !el.dataset.boot.split(' ').includes(b);
    });
    host.querySelectorAll('.bootknop button').forEach((k) => k.setAttribute('aria-pressed', String(k.dataset.kiesBoot === b)));
  }

  function kies(host, b) {
    if (host.dataset.gekozen === b) return;
    host.dataset.gekozen = b;
    toon(host);
    vizIn(host).forEach((v) => {
      const build = builders[v.dataset.kopieVan || v.id];
      if (!build) return;
      v.querySelector('.stage').replaceChildren();
      v.querySelector('.controls').replaceChildren();
      bouw(v, build);
    });
    if (AH.stickStages) AH.stickStages();
  }

  function knoppen(host) {
    startBoot(host);
    const rij = document.createElement('div');
    rij.className = 'bootknop';
    rij.setAttribute('role', 'group');
    rij.setAttribute('aria-label', 'Kies een boot');
    const l = lijst(host);
    BOTEN.filter(([b]) => l.includes(b)).forEach(([b, naam]) => {
      const k = document.createElement('button');
      k.type = 'button';
      k.dataset.kiesBoot = b;
      k.textContent = naam;
      if (b === eigen()) k.title = 'De boot van je sectie';
      k.addEventListener('click', () => kies(host, b));
      rij.appendChild(k);
    });
    // Op [data-bootknop-hier] als dat er is; in een .viz-sectie onder de vraag; anders bovenaan.
    const plek = host.querySelector('[data-bootknop-hier]');
    const na = host.classList.contains('viz') ? host.querySelector(':scope > .vraag') : null;
    if (plek) plek.replaceWith(rij); else if (na) na.after(rij); else host.prepend(rij);
    toon(host);
  }

  const init = () => {
    document.querySelectorAll('[data-boten]').forEach(knoppen);
  };
  // Kopieën pas bouwen als alle onderdelen geregistreerd zijn.
  const kopieen = () => {
    document.querySelectorAll('.viz[data-kopie-van]').forEach((v) => {
      const build = builders[v.dataset.kopieVan];
      if (build) bouw(v, build);
    });
    if (AH.stickStages) AH.stickStages();
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
    window.addEventListener('load', kopieen);
  } else { init(); setTimeout(kopieen, 0); }
})();
