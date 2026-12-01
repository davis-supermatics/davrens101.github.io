const facts = [
  'Physicist and AI/ML engineer',
  'Cryogenics down to 10 mK at Rigetti',
  'Berkeley chemistry and physics in three years',
  'Two sole-author arXiv papers',
  '65 merged open-source pull requests',
];
const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/';
const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));

function mount(hero) {
  const stage = hero.querySelector('.v7-stage');
  const layout = hero.querySelector('.v7-layout');
  const name = hero.querySelector('.v7-name');
  const words = Array.from(name.querySelectorAll('.v7-word'));
  const fact = hero.querySelector('[data-v7-fact]');
  const canvas = hero.querySelector('.v7-field');
  const ctx = canvas.getContext('2d');
  const header = document.querySelector('.career-head');
  const motion = matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)');

  let chars = [];
  let n = 0;
  for (const word of words) {
    const text = word.textContent;
    word.textContent = '';
    for (const letter of text) {
      const span = document.createElement('span');
      span.className = 'v7-ch';
      span.textContent = letter;
      span.style.setProperty('--n', n++);
      word.append(span);
      chars.push({ span, x: 0, y: 0, f: 0 });
    }
  }
  const target = chars[3];
  for (const node of hero.querySelectorAll('.v7-top, .v7-details')) node.classList.add('v7-zoom-fade');

  let width = 0, height = 0, dpr = 1, spacing = 34, cols = 0, rows = 0;
  const spot = { x: -1e4, y: -1e4, tx: -1e4, ty: -1e4, r: 120 };
  let lastPointer = -1e9, frame = 0, running = false, start = 0, live = false;
  let factIndex = 0, factStart = 0, factFrom = facts[0];

  function fit() {
    const head = header ? header.getBoundingClientRect().height : 0;
    hero.style.setProperty('--v7-head', `${head}px`);
    name.style.transform = '';
    for (const word of words) word.style.fontSize = '100px';
    const style = getComputedStyle(layout);
    const innerWidth = layout.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const top = hero.querySelector('.v7-top').offsetHeight;
    const details = hero.querySelector('.v7-details').offsetHeight;
    const budget = layout.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) - top - details - 24;
    for (const word of words) { word.style.transform = ''; word.style.marginBottom = ''; }
    const sizes = words.map(word => 100 * innerWidth / word.getBoundingClientRect().width);
    const total = sizes.reduce((sum, size) => sum + size * .8, 0);
    const shrink = Math.min(1, budget / total);
    // Tall screens have spare height after the width fit, so stretch the letters upward into it.
    const sy = Math.min(1.6, Math.max(1, budget / total));
    words.forEach((word, index) => { word.style.fontSize = `${Math.floor(sizes[index] * shrink * 10) / 10}px`; });
    const stretches = words.map(word => {
      const sx = Math.max(1, Math.min(1.35, innerWidth / word.getBoundingClientRect().width));
      const size = parseFloat(word.style.fontSize);
      word.style.transform = sx > 1.005 || sy > 1.005 ? `scale(${sx.toFixed(4)}, ${sy.toFixed(4)})` : '';
      word.style.marginBottom = sy > 1.005 ? `${(size * .8 * (sy - 1)).toFixed(1)}px` : '';
      return sx;
    });

    // Layout offsets ignore the per-letter transforms, so the intro and cursor lift cannot skew these.
    for (const ch of chars) {
      const span = ch.span;
      const word = span.parentElement;
      const sx = stretches[words.indexOf(word)];
      ch.ox = (span.offsetLeft + span.offsetWidth / 2) * sx;
      ch.oy = word.offsetTop + (span.offsetTop - word.offsetTop + span.offsetHeight / 2) * sy;
      ch.x = name.offsetLeft + ch.ox;
      ch.y = name.offsetTop + ch.oy;
    }
    const fontSize = parseFloat(target.span.parentElement.style.fontSize);
    const targetStretch = stretches[words.indexOf(target.span.parentElement)];
    // The span box loses .045em of tracking on its right, so shift back to the glyph's optical center.
    name.style.setProperty('--v7-ox', `${target.ox + fontSize * .0225 * targetStretch}px`);
    name.style.setProperty('--v7-oy', `${target.oy + fontSize * .06 * sy}px`);

    width = stage.clientWidth;
    height = stage.clientHeight;
    dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    spacing = width < 600 ? 26 : 34;
    cols = Math.ceil(width / spacing) + 1;
    rows = Math.ceil(height / spacing) + 1;
    spot.r = Math.max(70, Math.min(150, width * .09));
    hero.style.setProperty('--v7-spot', `${spot.r * 2}px`);
    draw(performance.now());
  }

  function progress() {
    const range = hero.offsetHeight - stage.offsetHeight;
    return range > 0 ? clamp((scrollY - hero.offsetTop + (header?.offsetHeight ?? 0)) / range) : 0;
  }

  function scrambleFact(now) {
    const t = (now - factStart) / 1000;
    if (t > 3.6) {
      factFrom = facts[factIndex];
      factIndex = (factIndex + 1) % facts.length;
      factStart = now;
      return;
    }
    const next = facts[factIndex];
    if (t > .7 || factFrom === next) {
      if (fact.textContent !== next) fact.textContent = next;
      return;
    }
    const k = t / .7;
    let text = '';
    for (let i = 0; i < next.length; i++) {
      if (next[i] === ' ' || i / next.length < k) text += next[i];
      else text += glyphs[(Math.random() * glyphs.length) | 0];
    }
    fact.textContent = text;
  }

  function draw(now) {
    if (!ctx || !width) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const t = now / 1000;
    const sigma = spot.r * 2.1;
    const s2 = sigma * sigma;
    const offset = (t * 6) % spacing;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const bx = col * spacing + (row % 2) * spacing / 2 - offset * .35;
        const by = row * spacing;
        const dx = bx - spot.x, dy = by - spot.y;
        const d2 = dx * dx + dy * dy;
        const g = Math.exp(-d2 / s2);
        const angle = g * 1.15;
        const push = 1 + g * .35;
        const c = Math.cos(angle), s = Math.sin(angle);
        const x = spot.x + (dx * c - dy * s) * push;
        const y = spot.y + (dx * s + dy * c) * push;
        const size = 1.3 + g * 1.6;
        ctx.fillStyle = g > .12 ? `rgba(108, 207, 246, ${.25 + g * .65})` : 'rgba(255, 255, 255, .17)';
        ctx.fillRect(x - size / 2, y - size / 2, size, size);
      }
    }
  }

  function tick(now) {
    frame = 0;
    if (!running) return;
    const p = progress();
    hero.style.setProperty('--v7-p', p.toFixed(4));
    const scale = 1 + 44 * p * p * p;
    name.style.transform = p > 0 ? `scale(${scale.toFixed(3)})` : '';

    if (now - lastPointer > 2600) {
      const t = (now - start) / 1000;
      spot.tx = width * (.5 + .36 * Math.sin(t * .42));
      spot.ty = height * (.48 + .2 * Math.sin(t * .77 + 1.2));
    }
    spot.x += (spot.tx - spot.x) * .14;
    spot.y += (spot.ty - spot.y) * .14;
    hero.style.setProperty('--v7-sx', `${spot.x.toFixed(1)}px`);
    hero.style.setProperty('--v7-sy', `${spot.y.toFixed(1)}px`);

    const reach = spot.r * 1.5;
    for (const ch of chars) {
      const dx = ch.x - spot.x, dy = ch.y - spot.y;
      const f = Math.exp(-(dx * dx + dy * dy) / (reach * reach));
      if (Math.abs(f - ch.f) > .004) {
        ch.f = f;
        ch.span.style.setProperty('--f', f.toFixed(3));
      }
    }
    if (p < .3) draw(now);
    scrambleFact(now);
    frame = requestAnimationFrame(tick);
  }

  function visible() {
    return live && !document.hidden && scrollY < hero.offsetTop + hero.offsetHeight;
  }
  function sync() {
    const should = visible();
    if (should && !running) {
      running = true;
      frame = requestAnimationFrame(tick);
    } else if (!should && running) {
      running = false;
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  function onPointer(event) {
    if (!running) return;
    const rect = stage.getBoundingClientRect();
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;
    spot.tx = x;
    spot.ty = y;
    lastPointer = performance.now();
  }

  function enable() {
    live = true;
    fit();
    hero.classList.add('v7-live', 'v7-scrolly', 'v7-intro');
    start = performance.now();
    factStart = start;
    spot.x = spot.tx = width * .5;
    spot.y = spot.ty = height * .5;
    setTimeout(() => hero.classList.remove('v7-intro'), 2400);
    sync();
  }
  function disable() {
    live = false;
    sync();
    hero.classList.remove('v7-live', 'v7-scrolly', 'v7-intro');
    name.style.transform = '';
    hero.style.removeProperty('--v7-p');
    for (const ch of chars) ch.span.style.removeProperty('--f');
    fact.textContent = facts[0];
    spot.x = spot.y = spot.tx = spot.ty = -1e4;
    fit();
  }

  hero.addEventListener('pointermove', onPointer, { passive: true });
  hero.addEventListener('pointerdown', onPointer, { passive: true });
  window.addEventListener('scroll', sync, { passive: true });
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', () => (motion.matches ? enable() : disable()));
  let resizeFrame = 0;
  new ResizeObserver(() => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(fit);
  }).observe(stage);

  const ready = document.fonts?.ready ?? Promise.resolve();
  ready.then(() => (motion.matches ? enable() : fit()));
}

for (const hero of document.querySelectorAll('[data-v7="hero"]')) mount(hero);
