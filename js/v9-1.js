/*
 * 9.1 Zeilvorm in drie getallen. No ropes yet: three sliders change the shape of the
 * mainsail directly (diepte, diepste punt, twist), so the three words are clear before the
 * ropes come in. The right panel labels the middle section.
 */
AH.viz('v9-1', ({ stage, controls }) => {
  const boat = AHZ.boat;
  const view = AHZ.view(stage, { boat, mode: 'shape', annotate: true, pickSail: false, jibLines: false });
  const jib = boat.shape(Object.fromEntries(boat.ropes.map((r) => [r.key, r.start]))).jib;

  const depthS = AH.slider(controls, { label: 'Diepte', min: 4, max: 20, step: 1, value: 12, fmt: (v) => `${v}%` });
  const posS = AH.slider(controls, { label: 'Diepste punt', min: 30, max: 60, step: 1, value: 45, fmt: (v) => `op ${v}% van voren` });
  const twistS = AH.slider(controls, { label: 'Twist', min: 0, max: 30, step: 1, value: 10, fmt: (v) => `${v}°` });
  const verdict = AH.verdict(controls);
  AH.legend(controls, [[AHZ.LEVEL_COLOR.boven, 'boven'], [AHZ.LEVEL_COLOR.midden, 'midden'], [AHZ.LEVEL_COLOR.onder, 'onder']]);

  const SAY = {
    diepte: (v) => (v >= 14 ? 'Een diep zeil: veel kracht, maar ook veel weerstand. Goed bij licht weer.' : v <= 8 ? 'Een vlak zeil: minder kracht en minder weerstand. Goed bij harde wind.' : 'Gemiddelde diepte.'),
    punt: (v) => (v <= 38 ? 'Diepste punt voorin: een ronde voorkant (grote intreehoek). Het zeil vergeeft meer, maar je kunt minder hoog varen.' : v >= 52 ? 'Diepste punt achterin: een vlakke voorkant en een gesloten achterlijk. Hoog varen, maar de stroming laat sneller los.' : 'Diepste punt in het midden.'),
    twist: (v) => (v >= 18 ? 'Veel twist: bovenin staat het zeil ver open. Zo loos je druk.' : v <= 4 ? 'Bijna geen twist: het zeil staat op elke hoogte even dicht.' : 'Een beetje twist: bovenin staat het zeil iets verder open.'),
  };
  let last = 'diepte';

  function update() {
    const d = depthS.value / 100, p = posS.value / 100;
    // The slider gives the twist between the sections onder and boven, like everywhere else.
    const [zb, zo] = [AHZ.LEVELS[0].z, AHZ.LEVELS[2].z];
    const main = { angle0: 14, twist: twistS.value / (Math.pow(zb, 1.25) - Math.pow(zo, 1.25)), depth: () => d, pos: () => p };
    view.set({ shape: { main, jib } });
    verdict.set(SAY[last](last === 'diepte' ? depthS.value : last === 'punt' ? posS.value : twistS.value));
  }
  depthS.on(() => { last = 'diepte'; update(); });
  posS.on(() => { last = 'punt'; update(); });
  twistS.on(() => { last = 'twist'; update(); });
  update();
});
