(() => {
  'use strict';

  // Scroll-driven type for the v8 home page. Without JS or with reduced motion
  // every element keeps its finished, readable state from home.css.
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const root = document.documentElement;
  const hero = document.querySelector('[data-v7="hero"]');
  const backdropHost = document.querySelector('.v8-backdrop');
  const sections = [...document.querySelectorAll('.career-main > [data-formation]')];
  const giants = [...document.querySelectorAll('.v8-giant[data-v8-fit]')];
  const numerals = [...document.querySelectorAll('.v8-numeral')];
  const descent = document.querySelector('[data-v8-descent]');
  const temp = descent?.querySelector('[data-v8-temp]');
  const unit = descent?.querySelector('[data-v8-unit]');
  const stages = descent ? [...descent.querySelectorAll('.v8-stages li')] : [];
  const wall = document.querySelector('[data-v8-wall]');
  const rows = wall ? [...wall.querySelectorAll('.v8-wall-row')] : [];
  const statements = [];
  let backdrop = null, formation = '', live = false, frame = 0;

  const clamp = v => (v < 0 ? 0 : v > 1 ? 1 : v);

  for (const node of document.querySelectorAll('[data-v8-words]')) {
    const words = node.textContent.trim().split(/\s+/);
    node.textContent = '';
    const spans = words.map((word, i) => {
      const span = document.createElement('span');
      span.className = 'v8-w';
      span.textContent = word;
      node.append(span, i < words.length - 1 ? ' ' : '');
      return span;
    });
    statements.push({ node, spans });
  }

  // Keyed on container width only: refitting changes the heading's height, and
  // reacting to that would loop through ResizeObserver forever.
  const fitted = new WeakMap();
  function fit(force = false) {
    for (const h of giants) {
      const room = h.parentElement.clientWidth;
      if (!room || (!force && fitted.get(h) === room)) continue;
      const line = h.querySelector('.v8-giant-line');
      line.style.display = 'inline-block';
      const width = line.getBoundingClientRect().width;
      line.style.display = '';
      if (!width) continue;
      fitted.set(h, room);
      const size = parseFloat(getComputedStyle(h).fontSize);
      h.style.setProperty('--v8-fit', `${(size * room / width).toFixed(1)}px`);
    }
  }

  function setLive() {
    live = motion.matches && 'IntersectionObserver' in window;
    root.classList.toggle('v8-live', live);
    if (!live) {
      for (const { spans } of statements) for (const s of spans) s.style.removeProperty('--o');
      for (const node of [...giants, ...numerals]) node.style.removeProperty(node.classList.contains('v8-giant') ? '--p' : '--v8-s');
      for (const row of rows) row.style.removeProperty('--x');
      if (temp) { temp.textContent = '10'; unit.textContent = 'mK'; }
      for (const li of stages) li.classList.remove('is-on');
    }
  }

  function formatTemp(kelvin) {
    if (kelvin >= 10) return [String(Math.round(kelvin)), 'K'];
    if (kelvin >= 1) return [kelvin.toFixed(1), 'K'];
    return [String(Math.max(10, Math.round(kelvin * 1000))), 'mK'];
  }

  function update() {
    frame = 0;
    const h = root.clientHeight;

    if (backdrop) {
      let next = '';
      const heroGone = !hero || hero.getBoundingClientRect().bottom < h * .55;
      if (heroGone) {
        for (const section of sections) {
          const r = section.getBoundingClientRect();
          if (r.top <= h * .5 && r.bottom > h * .5) { next = section.dataset.formation; break; }
        }
      }
      backdropHost.classList.toggle('is-on', Boolean(next));
      if (next && next !== formation) { formation = next; backdrop.setFormation(next); }
    }

    if (!live) return;

    for (const { node, spans } of statements) {
      const r = node.getBoundingClientRect();
      if (r.bottom < 0 || r.top > h) continue;
      const lit = clamp((h * .95 - r.top) / Math.max(h * .5, r.height * .8)) * (spans.length + 2);
      spans.forEach((span, i) => span.style.setProperty('--o', (.16 + .84 * clamp(lit - i)).toFixed(3)));
    }

    for (const g of giants) {
      const r = g.getBoundingClientRect();
      if (r.bottom < 0 || r.top > h) continue;
      g.style.setProperty('--p', clamp((h * .92 - r.top) / (h * .5)).toFixed(4));
    }
    for (const n of numerals) {
      const r = n.getBoundingClientRect();
      if (r.bottom < 0 || r.top > h) continue;
      n.style.setProperty('--v8-s', (.78 + .22 * clamp((h - r.top) / (h * .7))).toFixed(4));
    }

    if (descent) {
      const r = descent.getBoundingClientRect();
      if (r.bottom > 0 && r.top < h) {
        const q = clamp((clamp(-r.top / Math.max(1, r.height - h)) - .06) / .82);
        const kelvin = 300 * (0.01 / 300) ** q;
        const [value, u] = formatTemp(kelvin);
        if (temp.textContent !== value) temp.textContent = value;
        if (unit.textContent !== u) unit.textContent = u;
        let on = 0;
        stages.forEach((li, i) => { if (Number(li.dataset.k) >= kelvin * .999) on = i; });
        stages.forEach((li, i) => li.classList.toggle('is-on', i === on));
      }
    }

    if (wall && !wall.classList.contains('is-focus')) {
      const r = wall.getBoundingClientRect();
      if (r.bottom > 0 && r.top < h) {
        const p = clamp((h - r.top) / (r.height + h));
        const room = wall.clientWidth;
        rows.forEach((row, i) => {
          const max = Math.max(0, row.scrollWidth - room);
          const x = i % 2 ? -(1 - p) * max : -p * max;
          row.style.setProperty('--x', `${x.toFixed(1)}px`);
        });
      }
    }
  }

  function queue() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  if (wall) {
    wall.addEventListener('focusin', () => { wall.classList.add('is-focus'); });
    wall.addEventListener('focusout', event => {
      if (!wall.contains(event.relatedTarget)) { wall.classList.remove('is-focus'); queue(); }
    });
  }

  if (backdropHost && window.V8Field) {
    backdrop = window.V8Field.mount(backdropHost, { formation: 'grid', alpha: .2, accent: 'off' });
  }

  setLive();
  fit();
  document.fonts?.ready.then(() => { fit(true); queue(); });
  let resizeFrame = 0;
  const refit = () => {
    if (resizeFrame) return;
    resizeFrame = requestAnimationFrame(() => { resizeFrame = 0; fit(); queue(); });
  };
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(refit);
    for (const g of giants) ro.observe(g.parentElement);
  } else {
    addEventListener('resize', refit);
  }
  motion.addEventListener('change', () => { setLive(); queue(); });
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  addEventListener('pageshow', queue);
  queue();
})();
