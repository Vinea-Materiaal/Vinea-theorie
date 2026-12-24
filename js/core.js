/*
 * Shared toolkit for every visualization: vectors, SVG drawing, controls, the animation
 * loop and the one boat that appears everywhere (top, rear and side view).
 *
 * Conventions
 *  - SVG coordinates: x to the right, y down.
 *  - Angles in degrees. A "bearing" is 0 = up on screen, clockwise positive.
 *  - Boat dimensions in metres. Top view: bow up (y negative), starboard to the right.
 *    Side view: bow to the right, waterline at y = 0, up is negative y.
 *    Rear view (looking forward from behind): starboard to the right.
 */
(() => {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const RAD = Math.PI / 180;

  /* ---------- Colors (keep in sync with css/style.css) ---------- */

  const C = {
    werkelijk: '#f08a24',
    vaart: '#2e9e4f',
    schijn: '#2f80ed',
    kracht: '#d62828',
    krachtLicht: '#ef8a8a',
    drijf: '#1554a8',
    moment: '#7b3fbf',
    fg: '#1d2747',
    muted: '#5b6785',
    water: '#bfe3f5',
    waterDeep: '#8cc8e6',
    sky: '#eef8fd',
    hull: '#ffffff',
    hullLine: '#1d2747',
    sail: '#fdfdf8',
    zw: '#1d2747',
    d: '#1554a8',
    zp: '#d62828',
    lp: '#0f7d7d',
    title: '#e8702a',
    accent: '#6a3fb5',
  };

  /* ---------- Vector math (arrays [x, y]) ---------- */

  const V = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1]],
    mul: (a, k) => [a[0] * k, a[1] * k],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1],
    cross: (a, b) => a[0] * b[1] - a[1] * b[0],
    len: (a) => Math.hypot(a[0], a[1]),
    norm: (a) => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; },
    perp: (a) => [-a[1], a[0]],
    // Rotate clockwise on screen (y down) by deg.
    rot: (a, deg) => {
      const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD);
      return [a[0] * c - a[1] * s, a[0] * s + a[1] * c];
    },
    // Unit vector for a bearing (0 = up, clockwise).
    dir: (deg) => [Math.sin(deg * RAD), -Math.cos(deg * RAD)],
    // Bearing of a vector (0 = up, clockwise), 0..360.
    bearing: (a) => (Math.atan2(a[0], -a[1]) / RAD + 360) % 360,
    lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
  };

  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  // Signed smallest difference a - b in degrees, -180..180.
  const angDiff = (a, b) => ((a - b + 540) % 360) - 180;
  const fmt = (x, d = 0) => (Math.abs(x) < 0.5 * Math.pow(10, -d) ? 0 : x).toFixed(d).replace('.', ',');

  /* ---------- SVG helpers ---------- */

  function el(tag, attrs = {}, parent = null) {
    const e = document.createElementNS(NS, tag);
    attr(e, attrs);
    if (parent) parent.appendChild(e);
    return e;
  }

  function attr(e, attrs) {
    for (const k in attrs) {
      const v = attrs[k];
      if (v === null || v === undefined || v === false) e.removeAttribute(k);
      else if (k === 'text') e.textContent = v;
      else e.setAttribute(k, v);
    }
    return e;
  }

  const pts = (list) => list.map((p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(' ');
  const pathD = (list, close = false) =>
    list.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join('') + (close ? 'Z' : '');

  // Creates an SVG in a stage. viewBox = [x, y, w, h].
  function svg(stage, { viewBox = [0, 0, 600, 400], label = '', bg = null } = {}) {
    const s = el('svg', { viewBox: viewBox.join(' '), role: 'img', 'aria-label': label }, stage);
    if (bg) el('rect', { x: viewBox[0], y: viewBox[1], width: viewBox[2], height: viewBox[3], fill: bg }, s);
    return s;
  }

  function text(parent, x, y, str, { cls = 'lbl', fill = C.fg, anchor = 'middle', baseline = 'middle', size = null } = {}) {
    const t = el('text', { x, y, class: cls, fill, 'text-anchor': anchor, 'dominant-baseline': baseline }, parent);
    if (size) t.style.fontSize = size + 'px';
    t.textContent = str;
    return t;
  }

  /*
   * Arrow with its own head, so any color works without markers.
   * arrow(parent, { color, width, label, dash, side }).set(from, to)
   * The label sits beside the middle of the arrow; side = 1 or -1 picks the side.
   */
  function arrow(parent, { color = C.kracht, width = 4, label = '', dash = null, head = null, side = 1, labelAt = 0.5, labelGap = 14, opacity = 1 } = {}) {
    const g = el('g', { opacity }, parent);
    const line = el('line', { stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-dasharray': dash }, g);
    const tip = el('polygon', { fill: color }, g);
    const txt = label ? text(g, 0, 0, label, { fill: color }) : null;
    const hs = head || Math.max(9, width * 3);
    const api = {
      el: g,
      from: [0, 0],
      to: [0, 0],
      set(from, to) {
        api.from = from;
        api.to = to;
        const d = V.sub(to, from);
        const L = V.len(d);
        if (L < 1.5) { g.style.display = 'none'; return api; }
        g.style.display = '';
        const u = V.mul(d, 1 / L);
        const n = V.perp(u);
        const h = Math.min(hs, L * 0.6);
        const base = V.sub(to, V.mul(u, h));
        attr(line, { x1: from[0], y1: from[1], x2: base[0] + u[0] * 0.5, y2: base[1] + u[1] * 0.5 });
        attr(tip, { points: pts([to, V.add(base, V.mul(n, h * 0.45)), V.sub(base, V.mul(n, h * 0.45))]) });
        if (txt) {
          const m = V.lerp(from, to, labelAt);
          const off = V.mul(n, -labelGap * side);
          // Anchor the text on the side away from the arrow, so long labels never cross it.
          const anchor = off[0] > labelGap * 0.35 ? 'start' : off[0] < -labelGap * 0.35 ? 'end' : 'middle';
          attr(txt, { x: m[0] + off[0], y: m[1] + off[1], 'text-anchor': anchor });
        }
        return api;
      },
      label(s) { if (txt) txt.textContent = s; return api; },
      // Moves the label: t along the arrow (0 tail, 1 tip), sd = 1 or -1 for the side.
      place(t, sd = side, gap = labelGap) { labelAt = t; side = sd; labelGap = gap; return api.set(api.from, api.to); },
      show(on = true) { g.style.display = on ? '' : 'none'; return api; },
      color(c) { attr(line, { stroke: c }); attr(tip, { fill: c }); if (txt) attr(txt, { fill: c }); return api; },
    };
    return api;
  }

  /*
   * Labelled point marker. kind: 'zw' (zwaartepunt symbol), 'dot'.
   * point(parent, { label: 'Zw', color }).set([x, y])
   */
  function point(parent, { label = '', color = C.fg, kind = 'dot', r = 7, dx = 12, dy = -10 } = {}) {
    const g = el('g', {}, parent);
    if (kind === 'zw') {
      el('circle', { r, fill: '#fff', stroke: color, 'stroke-width': 2 }, g);
      el('path', { d: `M0 0V${-r}A${r} ${r} 0 0 1 ${r} 0Z M0 0V${r}A${r} ${r} 0 0 1 ${-r} 0Z`, fill: color }, g);
    } else {
      el('circle', { r, fill: color, stroke: '#fff', 'stroke-width': 2 }, g);
    }
    const t = label ? text(g, dx, dy, label, { cls: 'pt-label', fill: color, anchor: 'start' }) : null;
    return {
      el: g,
      set(p) { attr(g, { transform: `translate(${p[0].toFixed(2)} ${p[1].toFixed(2)})` }); return this; },
      label(s) { if (t) t.textContent = s; return this; },
      labelPos(x, y, anchor = 'start') { if (t) attr(t, { x, y, 'text-anchor': anchor }); return this; },
      show(on = true) { g.style.display = on ? '' : 'none'; return this; },
    };
  }

  // Curved arrow for moments: centre, radius, start and end bearing (deg).
  function arc(parent, { color = C.moment, width = 3, label = '' } = {}) {
    const g = el('g', {}, parent);
    const p = el('path', { fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round' }, g);
    const tip = el('polygon', { fill: color }, g);
    const t = label ? text(g, 0, 0, label, { fill: color }) : null;
    return {
      el: g,
      set(c, r, a0, a1) {
        if (Math.abs(a1 - a0) < 2) { g.style.display = 'none'; return this; }
        g.style.display = '';
        const sgn = Math.sign(a1 - a0);
        const tipLen = Math.min(12, Math.abs(a1 - a0) * RAD * r * 0.6);
        const aEnd = a1 - sgn * (tipLen / r) / RAD;
        const P = (a) => V.add(c, V.mul(V.dir(a), r));
        const large = Math.abs(aEnd - a0) > 180 ? 1 : 0;
        const s = P(a0), e = P(aEnd);
        attr(p, { d: `M${s[0]} ${s[1]}A${r} ${r} 0 ${large} ${sgn > 0 ? 1 : 0} ${e[0]} ${e[1]}` });
        const end = P(a1);
        const u = V.norm(V.sub(end, e));
        const n = V.perp(u);
        attr(tip, { points: pts([V.add(end, V.mul(u, 2)), V.add(e, V.mul(n, 6)), V.sub(e, V.mul(n, 6))]) });
        if (t) { const m = V.add(c, V.mul(V.dir((a0 + a1) / 2), r + 16)); attr(t, { x: m[0], y: m[1] }); }
        return this;
      },
      show(on = true) { g.style.display = on ? '' : 'none'; return this; },
    };
  }

  // Converts a pointer event to SVG coordinates of svgEl (or of a group inside it).
  function toSvg(svgEl, evt, target = null) {
    const p = svgEl.createSVGPoint();
    p.x = evt.clientX;
    p.y = evt.clientY;
    const m = (target || svgEl).getScreenCTM().inverse();
    const q = p.matrixTransform(m);
    return [q.x, q.y];
  }

  // Makes a handle draggable. onMove([x, y], evt) gets SVG coordinates (of `space` if given).
  function drag(handle, svgEl, onMove, { space = null, onStart = null, onEnd = null } = {}) {
    handle.style.cursor = 'grab';
    handle.style.touchAction = 'none';   // the page still scrolls when you swipe elsewhere on the drawing
    handle.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      handle.setPointerCapture(e.pointerId);
      handle.style.cursor = 'grabbing';
      if (onStart) onStart(toSvg(svgEl, e, space), e);
      const move = (ev) => onMove(toSvg(svgEl, ev, space), ev);
      const up = () => {
        handle.style.cursor = 'grab';
        handle.removeEventListener('pointermove', move);
        handle.removeEventListener('pointerup', up);
        handle.removeEventListener('pointercancel', up);
        if (onEnd) onEnd();
      };
      handle.addEventListener('pointermove', move);
      handle.addEventListener('pointerup', up);
      handle.addEventListener('pointercancel', up);
    });
  }

  /* ---------- Small chart in SVG ---------- */

  /*
   * chart(parent, { x, y, w, h, xr: [min, max], yr: [min, max], xlabel, ylabel, xticks, yticks })
   * Returns { line(color, opts) -> {set(points)}, dot(color) -> {set(x, y)}, X(v), Y(v) }.
   */
  function chart(parent, o) {
    const g = el('g', { transform: `translate(${o.x} ${o.y})` }, parent);
    const X = (v) => ((v - o.xr[0]) / (o.xr[1] - o.xr[0])) * o.w;
    const Y = (v) => o.h - ((v - o.yr[0]) / (o.yr[1] - o.yr[0])) * o.h;
    el('rect', { width: o.w, height: o.h, fill: '#fff', stroke: C.muted, 'stroke-opacity': 0.3, rx: 4 }, g);
    for (const t of o.xticks || []) {
      el('line', { x1: X(t), x2: X(t), y1: 0, y2: o.h, stroke: C.muted, 'stroke-opacity': 0.15 }, g);
      text(g, X(t), o.h + 12, String(t).replace('.', ','), { cls: 'lbl small', fill: C.muted });
    }
    for (const t of o.yticks || []) {
      el('line', { x1: 0, x2: o.w, y1: Y(t), y2: Y(t), stroke: C.muted, 'stroke-opacity': 0.15 }, g);
      text(g, -6, Y(t), String(t).replace('.', ','), { cls: 'lbl small', fill: C.muted, anchor: 'end' });
    }
    if (o.yr[0] < 0 && o.yr[1] > 0) el('line', { x1: 0, x2: o.w, y1: Y(0), y2: Y(0), stroke: C.muted, 'stroke-opacity': 0.6 }, g);
    if (o.xlabel) text(g, o.w / 2, o.h + 28, o.xlabel, { cls: 'lbl small', fill: C.muted });
    if (o.ylabel) text(g, 0, -10, o.ylabel, { cls: 'lbl small', fill: C.muted, anchor: 'start' });
    const plot = el('g', {}, g);
    return {
      el: g, X, Y,
      line(color, { width = 3, dash = null } = {}) {
        const p = el('path', { fill: 'none', stroke: color, 'stroke-width': width, 'stroke-dasharray': dash, 'stroke-linejoin': 'round' }, plot);
        return { el: p, set(list) { attr(p, { d: list.length ? pathD(list.map((q) => [X(q[0]), Y(q[1])])) : '' }); return this; } };
      },
      dot(color, r = 6) {
        const c = el('circle', { r, fill: color, stroke: '#fff', 'stroke-width': 2 }, plot);
        return { el: c, set(x, y) { attr(c, { cx: X(x), cy: Y(y) }); return this; }, show(on = true) { c.style.display = on ? '' : 'none'; return this; } };
      },
    };
  }

  /* ---------- Controls ---------- */

  function htmlEl(tag, props = {}, parent = null) {
    const e = document.createElement(tag);
    for (const k in props) {
      if (k === 'text') e.textContent = props[k];
      else if (k === 'html') e.innerHTML = props[k];
      else if (k === 'class') e.className = props[k];
      else e.setAttribute(k, props[k]);
    }
    if (parent) parent.appendChild(e);
    return e;
  }

  // Range slider. fmt(value) gives the text in the output.
  function slider(parent, { label, min = 0, max = 100, step = 1, value = 0, fmt: f = (v) => String(v), onInput = null }) {
    const wrap = htmlEl('label', { class: 'ctl' }, parent);
    const top = htmlEl('span', { class: 'top' }, wrap);
    htmlEl('span', { text: label }, top);
    const out = htmlEl('output', {}, top);
    const input = htmlEl('input', { type: 'range', min, max, step, value }, wrap);
    const fns = onInput ? [onInput] : [];
    const show = () => { out.textContent = f(+input.value); };
    input.addEventListener('input', () => { show(); fns.forEach((fn) => fn(+input.value)); });
    show();
    return {
      el: wrap, input,
      get value() { return +input.value; },
      set value(v) { input.value = v; show(); },
      on(fn) { fns.push(fn); return this; },
      setLabel(s) { top.firstChild.textContent = s; },
      disable(on = true) { input.disabled = on; wrap.style.opacity = on ? 0.5 : 1; },
    };
  }

  // Segmented choice. options: [{ value, label }].
  function choice(parent, { label = '', options, value, onInput = null }) {
    const wrap = htmlEl('div', { class: 'ctl' }, parent);
    if (label) htmlEl('span', { text: label }, wrap);
    const seg = htmlEl('div', { class: 'seg', role: 'group' }, wrap);
    const fns = onInput ? [onInput] : [];
    let current = value;
    const buttons = options.map((o) => {
      const b = htmlEl('button', { type: 'button', text: o.label, 'aria-pressed': String(o.value === value) }, seg);
      b.addEventListener('click', () => { api.value = o.value; fns.forEach((fn) => fn(o.value)); });
      return [o.value, b];
    });
    const api = {
      el: wrap,
      get value() { return current; },
      set value(v) { current = v; buttons.forEach(([val, b]) => b.setAttribute('aria-pressed', String(val === v))); },
      on(fn) { fns.push(fn); return this; },
    };
    return api;
  }

  function toggle(parent, { label, value = false, onInput = null }) {
    const wrap = htmlEl('label', { class: 'check' }, parent);
    const input = htmlEl('input', { type: 'checkbox' }, wrap);
    input.checked = value;
    htmlEl('span', { text: label }, wrap);
    const fns = onInput ? [onInput] : [];
    input.addEventListener('change', () => fns.forEach((fn) => fn(input.checked)));
    return {
      el: wrap, input,
      get value() { return input.checked; },
      set value(v) { input.checked = v; },
      on(fn) { fns.push(fn); return this; },
    };
  }

  function button(parent, { label, onClick, secondary = false }) {
    const b = htmlEl('button', { type: 'button', class: secondary ? 'btn secondary' : 'btn', text: label }, parent);
    if (onClick) b.addEventListener('click', onClick);
    return b;
  }

  /*
   * Stap voor stap door een film met fasen: "Volgende stap" speelt tot het eind van de fase en staat dan stil.
   * const st = stappen(rij, { fasen: () => sim.phases, T, tijd: () => t, seek, speel: () => setPlaying(true) });
   * In de tijdlus na het ophogen van t: `if (st.klaar(t)) { t = st.eind; setPlaying(false); }`.
   */
  function stappen(parent, { fasen, T, tijd, seek, speel }) {
    const eindVan = (k) => { const f = fasen(); return k + 1 < f.length ? f[k + 1][0] - 0.05 : T; };
    const gedaan = () => { let n = 0; while (n < fasen().length && eindVan(n) <= tijd() + 0.02) n++; return n; };
    const st = {
      eind: null,
      los() { st.eind = null; },
      klaar(t) { return st.eind !== null && t >= st.eind; },
      vorige() { const n = gedaan(); st.eind = null; seek(n < 2 ? 0 : eindVan(n - 2)); },
      volgende() {
        let n = gedaan();
        if (n >= fasen().length) { seek(0); n = 0; }
        const e = eindVan(n);
        if (reduceMotion) { st.eind = null; seek(e); return; }
        speel(); st.eind = e;
      },
    };
    button(parent, { label: '‹ Vorige stap', onClick: st.vorige, secondary: true });
    button(parent, { label: 'Volgende stap ›', onClick: st.volgende });
    return st;
  }

  // Tekst op wit of lichtblauw heeft een donkerder tint nodig dan een pijl in een tekening (contrast 4,5 : 1).
  const TEKSTKLEUR = { '#2e9e4f': '#1f7a3d', '#f08a24': '#a85200', '#2f80ed': '#1a5fc2', '#7f9bdc': '#4a68b8', '#d6336c': '#b3265a' };
  const tekstkleur = (k) => TEKSTKLEUR[String(k).toLowerCase()] || k;

  // A box with "name: value" lines. readouts(parent).add('Snelheid') -> { set(text, color) }
  function readouts(parent) {
    const box = htmlEl('div', { class: 'readouts' }, parent);
    return {
      el: box,
      add(name, color = null) {
        const row = htmlEl('div', { class: 'readout' }, box);
        const n = htmlEl('span', { text: name }, row);
        if (color) n.style.color = tekstkleur(color);
        const b = htmlEl('b', {}, row);
        return { set(s) { b.textContent = s; }, row };
      },
    };
  }

  function verdict(parent) {
    const p = htmlEl('p', { class: 'verdict', 'aria-live': 'polite' }, parent);
    p.style.margin = '0';
    return {
      el: p,
      set(s, kind = '') { p.textContent = s; p.className = 'verdict' + (kind ? ' ' + kind : ''); },
    };
  }

  // Legend below or beside a drawing: items [[color, text], ...]
  function legend(parent, items) {
    const ul = htmlEl('ul', { class: 'legend' }, parent);
    for (const [color, s] of items) {
      const li = htmlEl('li', {}, ul);
      htmlEl('i', {}, li).style.background = color;
      htmlEl('span', { text: s }, li);
    }
    return ul;
  }

  /* ---------- Animation loop ---------- */

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /*
   * Runs fn(dt, t) every frame while `root` is on screen. dt in seconds (max 0.05).
   * Returns { start(), stop(), running }.
   */
  function loop(root, fn) {
    let visible = false, wanted = true, raf = 0, last = 0, t = 0;
    const tick = (now) => {
      raf = 0;
      if (!visible || !wanted) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      t += dt;
      fn(dt, t);
      raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!raf && visible && wanted) { last = 0; raf = requestAnimationFrame(tick); } };
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      kick();
    }).observe(root);
    return {
      start() { wanted = true; kick(); },
      stop() { wanted = false; },
      get running() { return wanted; },
    };
  }

  /* ---------- Registering visualizations ---------- */

  /*
   * AH.viz('v2-1', (ctx) => { ... }) with ctx = { root, stage, controls, body }.
   * The HTML section must have id v2-1 and contain .stage and .controls.
   */
  function viz(id, build) {
    const run = () => {
      const root = document.getElementById(id);
      if (!root) return;
      try {
        build({ root, stage: root.querySelector('.stage'), controls: root.querySelector('.controls'), body: root.querySelector('.viz-body') });
      } catch (err) {
        console.error(id, err);
        root.querySelector('.stage').textContent = 'Deze visualisatie kon niet laden.';
      }
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
    else run();
  }

  /*
   * The drawing stays in view while you scroll through the controls, so you see what a
   * slider does. Phones: at the top of the screen, above the controls, only when the drawing
   * takes at most about half the screen; otherwise there would be no room left for the
   * controls. Wide screens: next to the controls, when the drawing fits on the screen.
   */
  const narrow = matchMedia('(max-width: 860px)');
  function stickStages() {
    document.querySelectorAll('.viz-body').forEach((b) => {
      const st = b.querySelector('.stage');
      if (!st) return;
      b.classList.remove('stick');
      const h = st.getBoundingClientRect().height;
      if (narrow.matches ? h <= innerHeight * 0.62 : !b.classList.contains('wide') && h <= innerHeight - 32) b.classList.add('stick');
    });
  }
  let stickTimer = 0;
  const stickSoon = () => { clearTimeout(stickTimer); stickTimer = setTimeout(stickStages, 150); };
  window.addEventListener('load', stickStages);

  /*
   * A stage with two drawings above each other is too tall for a phone. panels(stage,
   * [[el, 'name'], ...]) adds a switch that only shows on narrow screens: one drawing at a
   * time, so it fits and can stay at the top. On wide screens all drawings stay visible.
   */
  function panels(stage, list) {
    const wrap = htmlEl('div', { class: 'panel-switch' }, stage);
    stage.insertBefore(wrap, stage.firstChild);
    const show = (v) => list.forEach(([el], i) => el.classList.toggle('panel-off', i !== v));
    choice(wrap, { value: 0, options: list.map(([, label], i) => ({ value: i, label })) }).on((v) => { show(v); stickStages(); });
    show(0);
  }
  window.addEventListener('resize', stickSoon);

  /* ---------- The boat ---------- */

  // One boat for the whole site: a 4.6 m two-person zwaardboot (dinghy). Metres.
  const BOAT = {
    length: 4.6,
    beam: 1.8,
    mastY: -0.9,       // top view, from the middle (bow at -2.3)
    boom: 2.4,         // boom length
    zwaardY: -0.15,    // centre of the zwaard, top view
    rudderY: 2.3,      // rudder pivot at the transom
    mastHeight: 6.4,   // above the waterline
    boomHeight: 1.1,
    freeboard: 0.45,
    draft: 0.2,        // hull without zwaard
    zwaardDepth: 1.0,  // below the hull
    rudderDepth: 0.75,
    jibTackY: -2.05,
    jibClewY: -0.25,
  };

  // Hull outline in the top view (bow up), metres.
  function hullTop() {
    const L = BOAT.length / 2, B = BOAT.beam / 2;
    const side = [];
    for (let i = 0; i <= 30; i++) {
      const t = i / 30;                                   // 0 bow, 1 stern
      const y = -L + t * 2 * L;
      const w = t < 0.62 ? B * Math.pow(1 - Math.pow(1 - t / 0.62, 2), 0.85) : B * (1 - 0.2 * Math.pow((t - 0.62) / 0.38, 1.5));
      side.push([w, y]);
    }
    const left = side.slice().reverse().map(([x, y]) => [-x, y]);
    return side.concat(left);
  }

  // Sail curve in the top view from the mast along the boom; bulge > 0 bows to the right of the boom direction.
  function sailCurve(p0, angleDeg, len, bulge) {
    const u = V.dir(180 - angleDeg);           // boom points aft, rotated by angleDeg (positive = to starboard)
    const n = V.perp(u);
    const out = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const b = 4 * t * (1 - t) * bulge;
      out.push(V.add(V.add(p0, V.mul(u, len * t)), V.mul(n, b)));
    }
    return out;
  }

  /*
   * Top view of the boat. s = pixels per metre.
   * const b = boatTop(g, { s: 40 }); b.pose([x, y], heading); b.set({ sail, bulge, jib, rudder, zwaard });
   *  - sail: boom angle in degrees, positive = boom out to starboard (right).
   *  - bulge: sail depth in metres (>= 0). The sail bows to leeward: to the side the boom is on,
   *    or to `lee` (+1 starboard, -1 port) when given (needed when the boom is on the centreline).
   *  - jib: jib angle, same sign convention. null hides the jib.
   *  - rudder: degrees, positive = blade to starboard.
   *  - zwaard: true/false (down or up), only shown as a slot.
   */
  /*
   * Top view of a boat, bow up. type: 'vago' (the boat of the site), 'polyvalk' or 'topaz'.
   * All three keep the mast where it is, so the sails and the labels stay in place:
   *   vago      the dinghy as it is (drawn at the 4.6 m of AH.BOAT).
   *   polyvalk  a longer, wider hull (6.65 × 2.0 m) with a foredeck; the rudder at its transom.
   *   topaz     a cat: two narrow hulls 2.25 m apart (4.72 m long), a trampoline between
   *             them, a rudder on each hull and no zwaard (the Topaz 16 has none).
   */
  function boatTop(parent, { s = 40, jib = true, crew = 0, type = 'vago' } = {}) {
    const g = el('g', {}, parent);
    const inner = el('g', {}, g);
    const rudderG = el('g', {}, inner);
    const rudderBlade = el('line', { stroke: C.hullLine, 'stroke-width': 4, 'stroke-linecap': 'round' }, rudderG);
    const tiller = el('line', { stroke: '#8a5a2b', 'stroke-width': 3, 'stroke-linecap': 'round' }, rudderG);
    const hull = el('path', { d: pathD(hullTop().map((p) => V.mul(p, s)), true), fill: C.hull, stroke: C.hullLine, 'stroke-width': 2 }, inner);
    const slot = el('rect', { x: -0.04 * s, y: (BOAT.zwaardY - 0.35) * s, width: 0.08 * s, height: 0.7 * s, fill: C.muted, rx: 2 }, inner);
    const crewG = el('g', {}, inner);
    const crewDots = [];
    for (let i = 0; i < crew; i++) crewDots.push(el('circle', { r: 0.2 * s, fill: '#f2c29b', stroke: C.hullLine, 'stroke-width': 1.5 }, crewG));
    const jibPath = el('path', { fill: 'none', stroke: C.hullLine, 'stroke-width': 2.5, 'stroke-linecap': 'round' }, inner);
    const sailPath = el('path', { fill: 'none', stroke: C.hullLine, 'stroke-width': 3, 'stroke-linecap': 'round' }, inner);
    const boomLine = el('line', { stroke: C.muted, 'stroke-width': 1.5, 'stroke-dasharray': '3 3' }, inner);
    const mast = el('circle', { cx: 0, cy: BOAT.mastY * s, r: 0.09 * s + 1.5, fill: C.hullLine }, inner);
    if (!jib) jibPath.style.display = 'none';
    const state = { sail: 0, bulge: 0, lee: null, jib: 0, rudder: 0, zwaard: true };
    const api = {
      el: g, inner, s,
      pose(p, heading = 0) { attr(g, { transform: `translate(${p[0].toFixed(2)} ${p[1].toFixed(2)}) rotate(${heading.toFixed(2)})` }); return api; },
      set(o) {
        Object.assign(state, o);
        const m = [0, BOAT.mastY * s];
        const leeSide = state.lee || Math.sign(state.sail) || 1;
        const bow = -leeSide * Math.abs(state.bulge);   // sailCurve bows to port for positive values
        const curve = sailCurve(m, state.sail, BOAT.boom * s, bow * s);
        attr(sailPath, { d: 'M' + curve.map((p) => p.join(' ')).join('L') });
        const end = V.add(m, V.mul(V.dir(180 - state.sail), BOAT.boom * s));
        attr(boomLine, { x1: m[0], y1: m[1], x2: end[0], y2: end[1] });
        if (jib && state.jib !== null) {
          jibPath.style.display = '';
          const t = [0, BOAT.jibTackY * s];
          const jl = (BOAT.jibClewY - BOAT.jibTackY) * s;
          const jc = sailCurve(t, state.jib, jl, bow * 0.7 * s);
          attr(jibPath, { d: 'M' + jc.map((p) => p.join(' ')).join('L') });
        } else jibPath.style.display = 'none';
        const r0 = [0, BOAT.rudderY * s];
        const rb = V.add(r0, V.mul(V.dir(180 - state.rudder), 0.45 * s));
        const rt = V.add(r0, V.mul(V.dir(-state.rudder), 0.9 * s));
        attr(rudderBlade, { x1: r0[0], y1: r0[1], x2: rb[0], y2: rb[1] });
        attr(tiller, { x1: r0[0], y1: r0[1], x2: rt[0], y2: rt[1] });
        slot.setAttribute('fill', state.zwaard ? C.hullLine : '#c9d3df');
        return api;
      },
      // Crew positions in metres (top view, boat frame).
      crew(list) { list.forEach((p, i) => crewDots[i] && attr(crewDots[i], { cx: p[0] * s, cy: p[1] * s })); return api; },
      // Converts a point in boat metres to coordinates of `parent` given the current pose.
      toParent(pm, pos, heading) { return V.add(pos, V.rot(V.mul(pm, s), heading)); },
      hullEl: hull, type,
      // Bow and stern (y in metres, top view) and the half beam.
      length: BOAT.length, bow: -BOAT.length / 2, stern: BOAT.length / 2, halfBeam: BOAT.beam / 2,
    };
    api.set({});
    if (type !== 'vago') boatTopType(api, rudderG, slot, s);
    return api;
  }

  function boatTopType(api, rudder, slot, s) {
    const inner = api.inner, hull = api.hullEl;
    const hullPath = (w, len, y0 = 0, x0 = 0) => {
      const p = [];
      for (let i = 0; i <= 24; i++) p.push([x0 + w(i / 24), y0 - len / 2 + (i / 24) * len]);
      const back = p.slice().reverse().map(([x, y]) => [2 * x0 - x, y]);
      return pathD(p.concat(back).map((q) => V.mul(q, s)), true);
    };
    const line = { fill: C.hull, stroke: C.hullLine, 'stroke-width': 2 };
    if (api.type === 'polyvalk') {
      const L = 6.65, B = 1.0;
      const w = (t) => (t < 0.55 ? B * Math.pow(1 - Math.pow(1 - t / 0.55, 2), 0.8) : B * (1 - 0.18 * Math.pow((t - 0.55) / 0.45, 1.5)));
      hull.setAttribute('d', hullPath(w, L));
      // Foredeck up to the mast, and the rudder at the transom. The kiel is fixed: no slot.
      const deck = el('path', { d: hullPath((t) => w(t * 0.33) * 0.82, L * 0.33, -L / 2 + L * 0.33 / 2 + 0.25), fill: '#e8edf4', stroke: C.hullLine, 'stroke-width': 1 });
      inner.insertBefore(deck, slot);
      slot.style.display = 'none';
      rudder.setAttribute('transform', `translate(0 ${(L / 2 - BOAT.rudderY) * s})`);
      Object.assign(api, { length: L, bow: -L / 2, stern: L / 2, halfBeam: B });
    } else if (api.type === 'topaz') {
      const L = 4.72, X = 1.0, HW = 0.2;
      const w = (t) => HW * (t < 0.5 ? Math.sqrt(t / 0.5) : 1 - 0.15 * (t - 0.5));
      hull.style.display = 'none';
      slot.style.display = 'none';
      rudder.style.display = 'none';
      const parts = [
        el('rect', { x: -X * s, y: -0.6 * s, width: 2 * X * s, height: 2.6 * s, fill: '#cfd8e3', stroke: C.hullLine, 'stroke-width': 1, 'stroke-dasharray': '2 2' }),
        el('line', { x1: -X * s, x2: X * s, y1: -0.6 * s, y2: -0.6 * s, stroke: C.hullLine, 'stroke-width': 2.5 }),
        el('line', { x1: -X * s, x2: X * s, y1: 2 * s, y2: 2 * s, stroke: C.hullLine, 'stroke-width': 2.5 }),
        el('line', { x1: -X * s, x2: 0, y1: -L / 2 * s, y2: -2.05 * s, stroke: C.hullLine, 'stroke-width': 1 }),
        el('line', { x1: X * s, x2: 0, y1: -L / 2 * s, y2: -2.05 * s, stroke: C.hullLine, 'stroke-width': 1 }),
      ];
      for (const sd of [-1, 1]) {
        parts.push(el('line', { x1: sd * X * s, x2: sd * X * s, y1: L / 2 * s, y2: (L / 2 + 0.4) * s, stroke: C.hullLine, 'stroke-width': 3, 'stroke-linecap': 'round' }));
        parts.push(el('path', { d: hullPath(w, L, 0, sd * X), ...line }));
      }
      for (const e of parts) inner.insertBefore(e, hull);
      Object.assign(api, { length: L, bow: -L / 2, stern: L / 2, halfBeam: X + HW, hullX: X });
    }
  }

  /*
   * Side view: bow to the right, waterline at y = 0. s = pixels per metre.
   * const b = boatSide(g, { s: 30 }); b.set({ zwaard: 1, trim: 0, twist: 0 });
   * zwaard: 0 (up) .. 1 (fully down). trim: degrees, positive = bow down.
   */
  function boatSide(parent, { s = 30, jib = true, sails = true } = {}) {
    const g = el('g', {}, parent);
    const L = BOAT.length / 2, F = BOAT.freeboard, D = BOAT.draft;
    const hull = [
      [-L, -F + 0.05], [L, -F - 0.08], [L - 0.15, -0.1], [L - 0.6, D * 0.7], [L - 1.6, D], [-L + 0.6, D * 0.9], [-L, D * 0.1],
    ];
    const zw = el('path', { fill: C.hullLine }, g);
    const rudder = el('path', { d: pathD([[-L - 0.02, -F + 0.15], [-L - 0.3, -F + 0.15], [-L - 0.35, BOAT.rudderDepth], [-L - 0.05, BOAT.rudderDepth - 0.05]].map((p) => V.mul(p, s)), true), fill: C.hullLine }, g);
    el('path', { d: pathD(hull.map((p) => V.mul(p, s)), true), fill: C.hull, stroke: C.hullLine, 'stroke-width': 2 }, g);
    const mx = -BOAT.mastY; // bow is +x here
    const sailG = el('g', {}, g);
    el('line', { x1: mx * s, y1: -F * s, x2: mx * s, y2: -BOAT.mastHeight * s, stroke: C.hullLine, 'stroke-width': 3 }, sailG);
    const main = el('path', { fill: C.sail, stroke: C.hullLine, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, sailG);
    const boom = el('line', { stroke: C.hullLine, 'stroke-width': 3, 'stroke-linecap': 'round' }, sailG);
    const jibEl = jib ? el('path', { fill: C.sail, stroke: C.hullLine, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, sailG) : null;
    if (!sails) sailG.style.display = 'none';
    const api = {
      el: g, s,
      set({ zwaard = 1, mainScale = 1, jibScale = 1 } = {}) {
        const zx = -BOAT.zwaardY, depth = D + BOAT.zwaardDepth * zwaard;
        attr(zw, { d: pathD([[zx - 0.25, 0], [zx + 0.25, 0], [zx + 0.15, depth], [zx - 0.3, depth - 0.05]].map((p) => V.mul(p, s)), true) });
        zw.style.display = zwaard > 0.02 ? '' : 'none';
        const tack = [mx, -BOAT.boomHeight], head = [mx, -BOAT.mastHeight], clew = [mx - BOAT.boom * mainScale, -BOAT.boomHeight];
        const roach = V.add(V.lerp(head, clew, 0.5), [-0.25 * mainScale, -0.1]);
        attr(main, { d: `M${tack[0] * s} ${tack[1] * s}L${head[0] * s} ${head[1] * s}Q${roach[0] * s} ${roach[1] * s} ${clew[0] * s} ${clew[1] * s}Z` });
        attr(boom, { x1: tack[0] * s, y1: tack[1] * s, x2: clew[0] * s, y2: clew[1] * s });
        if (jibEl) {
          const jt = [-BOAT.jibTackY, -F - 0.05], jh = [mx + 0.05, -4.6 * jibScale - F * (1 - jibScale)], jc = [jt[0] - (jt[0] - (-BOAT.jibClewY)) * jibScale, -0.9];
          attr(jibEl, { d: pathD([jt, jh, jc].map((p) => V.mul(p, s)), true) });
        }
        return api;
      },
      rudderEl: rudder,
      sailEl: sailG,
    };
    api.set({});
    return api;
  }

  // Cross-section of the hull (rear view), metres; y down = below waterline is positive.
  function hullSection() {
    const B = BOAT.beam / 2, F = BOAT.freeboard, D = BOAT.draft;
    const out = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;                    // 0 = starboard deck edge, 1 = keel line
      const a = t * Math.PI / 2;
      out.push([B * Math.cos(a) * (1 - 0.05 * t), -F + (F + D) * Math.pow(Math.sin(a), 1.6)]);
    }
    const left = out.slice(0, -1).reverse().map(([x, y]) => [-x, y]);
    return out.concat(left);
  }

  /*
   * Rear view (looking forward). Origin at the waterline in the middle. s = pixels per metre.
   * const b = boatRear(g, { s: 26 }); b.set({ heel: 20, zwaard: 1 });  heel > 0 = mast to the right.
   * The group rotates around the waterline centre; use b.toParent([x, y]) for points in boat metres.
   */
  // Other boats: sections (hull polygons in metres; a cat has two), keel (a dark polygon for
  // a fixed kiel, no zwaard then) and deck (y of the mast foot, and of the trampoline of a cat).
  function boatRear(parent, { s = 26, sails = true, sections = null, keel = null, deck = null } = {}) {
    const g = el('g', {}, parent);
    const inner = el('g', {}, g);
    const zw = el('rect', { x: -0.05 * s, y: BOAT.draft * s, width: 0.1 * s, height: BOAT.zwaardDepth * s, fill: C.hullLine, rx: 2 }, inner);
    if (keel) el('path', { d: pathD(keel.map((p) => V.mul(p, s)), true), fill: C.hullLine }, inner);
    for (const sec of sections || [hullSection()]) el('path', { d: pathD(sec.map((p) => V.mul(p, s)), true), fill: C.hull, stroke: C.hullLine, 'stroke-width': 2 }, inner);
    const foot = deck === null ? -BOAT.freeboard : deck;
    if (sections && sections.length > 1) {
      // Trampoline between the hulls of a cat.
      const xs = sections.map((sec) => sec.reduce((a, q) => a + q[0], 0) / sec.length);
      el('line', { x1: Math.min(...xs) * s, x2: Math.max(...xs) * s, y1: foot * s, y2: foot * s, stroke: C.hullLine, 'stroke-width': 3 }, inner);
    }
    const mastG = el('g', {}, inner);
    el('line', { x1: 0, y1: foot * s, x2: 0, y2: -BOAT.mastHeight * s, stroke: C.hullLine, 'stroke-width': 3 }, mastG);
    const sail = el('path', { fill: 'none', stroke: C.hullLine, 'stroke-width': 2.5 }, mastG);
    if (!sails) mastG.style.display = 'none';
    const state = { heel: 0, zwaard: 1, sailOut: 0.6, pos: [0, 0] };
    const api = {
      el: g, inner, s,
      set(o) {
        Object.assign(state, o);
        attr(inner, { transform: `translate(${state.pos[0]} ${state.pos[1]}) rotate(${state.heel})` });
        attr(zw, { height: Math.max(0.01, BOAT.zwaardDepth * state.zwaard * s) });
        zw.style.display = state.zwaard > 0.02 && !keel && !(sections && sections.length > 1) ? '' : 'none';
        const bx = state.sailOut * s, by = -BOAT.boomHeight * s, hy = -BOAT.mastHeight * s;
        attr(sail, { d: `M0 ${hy}Q${bx * 0.9} ${(hy + by) / 2} ${bx} ${by}` });
        return api;
      },
      toParent(pm) { return V.add(state.pos, V.rot(V.mul(pm, s), state.heel)); },
    };
    api.set({});
    return api;
  }

  /* ---------- Water and wind decoration ---------- */

  /*
   * Moving marks that show how air and water move in a drawing. Two kinds, the same on every page:
   *  - air:   small arrows in the color of the wind they show (windStreaks)
   *  - water: short white dashes (waterMarks)
   * Both: update(dt, velocity) with the velocity in drawing units per second.
   * flowKey() puts a tiny key in a corner of the drawing so nobody has to guess.
   */
  function windStreaks(parent, { box, n = 40, color = C.werkelijk, len = 16 } = {}) {
    const g = el('g', { opacity: 0.5, stroke: color, 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' }, parent);
    const items = [];
    for (let i = 0; i < n; i++) {
      items.push({ x: box[0] + Math.random() * box[2], y: box[1] + Math.random() * box[3], e: el('path', {}, g) });
    }
    return {
      el: g,
      color(c) { attr(g, { stroke: c }); },
      update(dt, w) {
        const sp = V.len(w);
        const u = sp > 0.01 ? V.mul(w, 1 / sp) : [0, 0];
        const n2 = V.perp(u);
        g.style.display = sp > 0.01 ? '' : 'none';
        for (const it of items) {
          it.x += w[0] * dt; it.y += w[1] * dt;
          if (it.x < box[0]) it.x += box[2]; if (it.x > box[0] + box[2]) it.x -= box[2];
          if (it.y < box[1]) it.y += box[3]; if (it.y > box[1] + box[3]) it.y -= box[3];
          const tip = [it.x, it.y], tail = V.sub(tip, V.mul(u, len));
          const h1 = V.add(V.sub(tip, V.mul(u, 5)), V.mul(n2, 3.5)), h2 = V.sub(V.sub(tip, V.mul(u, 5)), V.mul(n2, 3.5));
          attr(it.e, { d: `M${tail[0].toFixed(1)} ${tail[1].toFixed(1)}L${tip[0].toFixed(1)} ${tip[1].toFixed(1)}M${h1[0].toFixed(1)} ${h1[1].toFixed(1)}L${tip[0].toFixed(1)} ${tip[1].toFixed(1)}L${h2[0].toFixed(1)} ${h2[1].toFixed(1)}` });
        }
      },
    };
  }

  function waterMarks(parent, { box, n = 40, color = '#ffffff', len = 10 } = {}) {
    const g = el('g', { opacity: 0.8, stroke: color, 'stroke-width': 2, 'stroke-linecap': 'round' }, parent);
    const items = [];
    for (let i = 0; i < n; i++) {
      items.push({ x: box[0] + Math.random() * box[2], y: box[1] + Math.random() * box[3], e: el('line', {}, g) });
    }
    let u = [0, 1];
    const place = () => items.forEach((it) => attr(it.e, { x1: it.x.toFixed(1), y1: it.y.toFixed(1), x2: (it.x - u[0] * len).toFixed(1), y2: (it.y - u[1] * len).toFixed(1) }));
    place();
    return {
      el: g,
      update(dt, v) {
        const sp = V.len(v);
        if (sp > 0.01) u = V.mul(v, 1 / sp);
        for (const it of items) {
          it.x += v[0] * dt; it.y += v[1] * dt;
          if (it.x < box[0]) it.x += box[2]; if (it.x > box[0] + box[2]) it.x -= box[2];
          if (it.y < box[1]) it.y += box[3]; if (it.y > box[1] + box[3]) it.y -= box[3];
        }
        place();
      },
    };
  }

  // Tiny key in the drawing: flowKey(svg, x, y, { air: color or null, airLabel, water: true/false }).
  function flowKey(parent, x, y, { air = null, airLabel = 'lucht', water = true } = {}) {
    const g = el('g', { transform: `translate(${x} ${y})` }, parent);
    let row = 0;
    const bgEl = el('rect', { x: -6, y: -12, rx: 6, fill: '#fff', opacity: 0.75 }, g);
    if (air) {
      el('path', { d: 'M0 0H18M13 -3.5L18 0L13 3.5', stroke: air, 'stroke-width': 1.8, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
      text(g, 24, 0, airLabel, { cls: 'lbl small', fill: C.fg, anchor: 'start' });
      row++;
    }
    if (water) {
      const yy = row * 20;
      el('rect', { x: -2, y: yy - 8, width: 24, height: 16, rx: 3, fill: C.waterDeep }, g);
      el('line', { x1: 6, y1: yy, x2: 16, y2: yy, stroke: '#fff', 'stroke-width': 2, 'stroke-linecap': 'round' }, g);
      text(g, 28, yy, 'water', { cls: 'lbl small', fill: C.fg, anchor: 'start' });
      row++;
    }
    attr(bgEl, { width: 96, height: row * 20 + 4 });
    return g;
  }

  /*
   * Twee indelingen voor een tekening: fn(smal) draait nu en telkens als de tekening smaller of breder
   * wordt dan 560 px (een telefoon). De class 'smal' op de stage kun je in de css gebruiken.
   */
  function indeling(stage, fn) {
    let nu = null;
    const kijk = () => {
      const smal = !!(stage.clientWidth && stage.clientWidth < 560);
      if (smal === nu) return;
      nu = smal;
      stage.classList.toggle('smal', smal);
      fn(smal);
    };
    kijk();
    new ResizeObserver(kijk).observe(stage);
  }

  /*
   * Zet teksten uit elkaar: elke tekst schuift zo weinig mogelijk op tot hij binnen de tekening staat en
   * niet over een eerdere tekst of een vast vlak valt. teksten = <text>-elementen, belangrijkste eerst;
   * box = [x, y, breedte, hoogte]; vast = vlakken [x, y, breedte, hoogte] die vrij moeten blijven.
   */
  function uiteen(teksten, box, vast = []) {
    const bezet = vast.slice(), M = 5;
    const raakt = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
    for (const t of teksten) {
      if (!t || !t.textContent || t.style.display === 'none' || t.parentNode.style.display === 'none') continue;
      const b = t.getBBox();
      if (!b.width) continue;
      const vak = [b.x, b.y + b.height * 0.16, b.width, b.height * 0.68];
      const op = b.height * 0.8;
      let beste = null, afstand = Infinity;
      for (let i = -4; i <= 4; i++) {
        for (let j = -4; j <= 4; j++) {
          const x = clamp(vak[0] + j * b.width * 0.3, box[0] + M, box[0] + box[2] - M - vak[2]);
          const y = clamp(vak[1] + i * op, box[1] + M, box[1] + box[3] - M - vak[3]);
          const d = Math.hypot(x - vak[0], y - vak[1]);
          if (d < afstand && !bezet.some((q) => raakt([x, y, vak[2], vak[3]], q))) { beste = [x, y]; afstand = d; }
        }
      }
      if (!beste) continue;
      attr(t, { x: +t.getAttribute('x') + beste[0] - vak[0], y: +t.getAttribute('y') + beste[1] - vak[1] });
      bezet.push([beste[0], beste[1], vak[2], vak[3]]);
    }
  }

  /* ---------- The boat of the site ---------- */

  /*
   * The three boats of the opleiding. Pages with a boat choice compute with the boat that is
   * chosen here: ?boot=polyvalk in the address, otherwise the boat chosen last time (kept in
   * the browser), otherwise the Laser Vago. The numbers per boat are in AHM.BOATS (model.js).
   */
  const BOAT_NAMES = {
    vago: { name: 'Laser Vago', short: 'Vago' },
    polyvalk: { name: 'Polyvalk', short: 'Polyvalk' },
    topaz: { name: 'Topaz 16', short: 'Topaz' },
  };
  const boatKey = (() => {
    const q = typeof location !== 'undefined' && location.search ? new URLSearchParams(location.search).get('boot') : null;
    if (BOAT_NAMES[q]) {
      try { localStorage.setItem('ah-boot', q); } catch (e) { /* no storage */ }
      return q;
    }
    try { const s = localStorage.getItem('ah-boot'); if (BOAT_NAMES[s]) return s; } catch (e) { /* no storage */ }
    return window.SECTIE?.boot || 'vago';
  })();

  // The boat picker in the page head (nav.boat-pick): mark the chosen boat, and show only the
  // text for it (elements with data-voor="vago polyvalk ..."). .boot-naam gets its name.
  function boatPicker() {
    document.querySelectorAll('.boat-pick a[data-boot]').forEach((a) => {
      if (a.dataset.boot === boatKey) a.setAttribute('aria-current', 'true');
    });
    document.querySelectorAll('[data-voor]').forEach((e) => {
      if (!e.dataset.voor.split(' ').includes(boatKey)) e.style.display = 'none';
    });
    document.querySelectorAll('.boot-naam').forEach((e) => { e.textContent = BOAT_NAMES[boatKey].name; });
    // The boat in the top bar: choosing one reloads the page with ?boot=, keeping the place (#).
    document.querySelectorAll('select[data-boot-select]').forEach((s) => {
      s.value = boatKey;
      s.addEventListener('change', () => {
        const u = new URL(location.href);
        u.searchParams.set('boot', s.value);
        location.href = u.href;
      });
    });
  }

  // On phones the chapters in the top bar fold into a menu.
  function chapterMenu() {
    const bar = document.querySelector('.topbar');
    const knop = bar && bar.querySelector('.menu-knop');
    if (!knop) return;
    knop.addEventListener('click', () => {
      const open = bar.classList.toggle('open');
      knop.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  if (typeof document !== 'undefined') {
    const init = () => { boatPicker(); chapterMenu(); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }

  /*
   * Some lessons are about one kind of boat (a zwaard, a transom). There the page keeps a
   * boat that fits, whatever is chosen: boatFor(['vago', 'polyvalk']) gives the chosen boat
   * if it is in the list, otherwise the first one. boatNote(root, key, why) puts a short line
   * under the question when that boat is not the chosen one.
   */
  const boatFor = (keys) => (keys.includes(boatKey) ? boatKey : keys[0]);
  function boatNote(root, key, why) {
    if (key === boatKey || !root) return;
    const q = root.querySelector('.vraag');
    const p = htmlEl('p', { class: 'boot-noot', text: `Hier de ${BOAT_NAMES[key].name}: ${why}` });
    if (q) q.after(p); else root.prepend(p);
  }

  window.AH = {
    boatKey, BOAT_NAMES, boatFor, boatNote,
    C, V, RAD, clamp, lerp, angDiff, fmt,
    el, attr, pts, pathD, svg, text, arrow, point, arc, toSvg, drag, chart,
    htmlEl, slider, choice, toggle, button, stappen, readouts, tekstkleur, verdict, legend,
    reduceMotion, loop, viz, stickStages, panels,
    BOAT, hullTop, hullSection, sailCurve, boatTop, boatSide, boatRear, windStreaks, waterMarks, flowKey, indeling, uiteen,
  };
})();
