/*
 * 9.2 Trimbord: what does each rope do to the shape? The ropes of the boat of the page, the shape
 * from the zeilvormmodel (zeilvorm.js) at matige wind.
 */
AH.viz('v9-2', ({ stage, controls }) => {
  const boat = AHZ.boat;
  let table = null;
  const view = AHZ.view(stage, { boat, mode: 'shape', onSail: () => update() });
  const ropes = AHZ.ropes(controls, boat, () => update());
  const start = ropes.values();
  const btns = AH.htmlEl('div', { class: 'btns' }, controls);
  AH.button(btns, { label: 'Terug naar begin', secondary: true, onClick: () => { ropes.set(start); update(); } });
  table = AHZ.shapeTable(controls);

  function update() {
    const shape = boat.shape(ropes.values());
    view.set({ shape });
    table.set(shape[view.sail], view.sail);
  }
  update();
});
