(() => {
  'use strict';

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const hero = document.querySelector('.career-hero');
  const canvas = hero.querySelector('canvas[data-field]');
  const ctx = canvas.getContext('2d');
  const cursor = document.getElementById('career-cursor');
  const progress = document.getElementById('reading-progress');
  const rail = document.querySelector('.chapter-rail');
  const chapterStatus = rail.querySelector('[data-chapter-status]');
  const chapterLinks = [...rail.querySelectorAll('[data-chapter]')];
  const chapters = chapterLinks.map(link => document.getElementById(link.hash.slice(1)));
  const reveals = document.querySelectorAll('[data-reveal]');
  const counters = document.querySelectorAll('[data-count]');
  const counting = new Map();
  const introMs = 1700;
  const shades = ['#4d4d4d', '#666', '#888', '#acacac', '#d5d5d5', '#f8f8f8'];

  let bands, frame = 0, start = null;
  let layoutDirty = true, pointerDirty = false, fieldDirty = true, fieldVisible = true;
  let chapter = -1, previousProgress = -1;
  let fieldWidth = 0, fieldHeight = 0, fieldScale = 1;
  let fieldShift = 0, fieldBounds;
  let mouseX = -1, mouseY = -1, spot = null, magnet = null;

  const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
  const ease = x => 1 - (1 - x) ** 3;
  const cssPoint = (node, name, x, y) => {
    node.style.setProperty(`--${name}-x`, `${x}px`);
    node.style.setProperty(`--${name}-y`, `${y}px`);
  };

  // Sample staggered rings once. Projection, depth and pointer displacement are
  // separate, so a pointer move bends the field without reshuffling its points.
  function sampleField() {
    const samples = shades.map(() => []);
    const turn = 2 * Math.PI;
    for (let ring = 0; ring < 35; ring++) {
      const v = ring * turn / 35;
      const cv = Math.cos(v), sv = Math.sin(v);
      const count = Math.round(132 + 48 * cv);
      for (let dot = 0; dot < count; dot++) {
        const u = (dot + .48 * (ring % 2)) * turn / count;
        const radius = .66 + (.27 + .029 * Math.cos(3 * u + 2 * v)) * cv;
        const x = radius * Math.cos(u), y = radius * Math.sin(u);
        const z = .33 * sv + .105 * Math.sin(2 * u - .55);
        const depth = .72 * y + .69 * z;
        const light = clamp(.5 + .34 * Math.sin(v - .68) + .22 * depth + .055 * Math.sin(19 * u + v), 0, .999);
        samples[Math.floor(light * shades.length)].push(x, y, z);
      }
    }
    return samples.map(points => new Float32Array(points));
  }

  function queue() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function measure() {
    const viewport = document.documentElement.clientHeight;
    const range = document.documentElement.scrollHeight - viewport;
    const p = range > 0 ? clamp(window.scrollY / range, 0, 1) : 0;
    if (p !== previousProgress) {
      progress.style.setProperty('--page-progress', p);
      previousProgress = p;
    }

    let active = 0;
    const activation = viewport * .32;
    for (let i = 1; i < chapters.length; i++) {
      if (chapters[i].getBoundingClientRect().top > activation) break;
      active = i;
    }
    if (chapter !== active) {
      chapterLinks[chapter]?.removeAttribute('aria-current');
      chapter = active;
      chapterLinks[chapter].setAttribute('aria-current', 'location');
      chapterStatus.textContent = `${String(chapter + 1).padStart(2, '0')} / ${String(chapters.length).padStart(2, '0')}`;
      rail.style.setProperty('--chapter-progress', (chapter + 1) / chapters.length);
    }

    if (!fieldVisible || reduce.matches || !ctx) return;
    fieldBounds = canvas.getBoundingClientRect();
    const { width, height } = fieldBounds;
    const scale = Math.min(1.75, window.devicePixelRatio || 1);
    if (width !== fieldWidth || height !== fieldHeight || scale !== fieldScale) {
      fieldWidth = width;
      fieldHeight = height;
      fieldScale = scale;
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      fieldDirty = true;
    }
    const shift = clamp(-hero.getBoundingClientRect().top * .12, 0, 78);
    if (fieldShift !== shift) {
      fieldShift = shift;
      fieldDirty = true;
    }
  }

  function paint(t) {
    bands ??= sampleField();
    const width = fieldWidth, height = fieldHeight;
    const size = Math.min(width * .47, height * .64);
    const centerX = width * .5, centerY = height * .49 + fieldShift;
    const tilt = .95 - .26 * (1 - t);
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    const angle = -.47 + .24 * (1 - t);
    const ca = Math.cos(angle), sa = Math.sin(angle);
    const mx = mouseX - fieldBounds.left, my = mouseY - fieldBounds.top;
    const pointing = mouseX >= 0 && mx >= 0 && mx <= width && my >= 0 && my <= height;
    const reach = Math.min(132, width * .35);
    const reach2 = reach * reach;
    ctx.clearRect(0, 0, width, height);
    const dotScale = Math.max(.74, Math.min(1.35, width / 500));

    for (let band = 0; band < bands.length; band++) {
      const points = bands[band];
      ctx.fillStyle = shades[band];
      ctx.beginPath();
      const r = dotScale * (.36 + band * .088);
      for (let i = 0; i < points.length; i += 3) {
        const x = points[i], y = points[i + 1], z = points[i + 2];
        const depth = y * st + z * ct;
        const across = y * ct - z * st;
        const zoom = size * (.89 + .11 * t) / (1 - .17 * depth);
        let sx = centerX + zoom * (x * ca - across * sa);
        let sy = centerY + zoom * (x * sa + across * ca);
        if (pointing) {
          const dx = sx - mx, dy = sy - my;
          const d2 = dx * dx + dy * dy;
          if (d2 < reach2) {
            const gain = .66 * (1 - d2 / reach2) ** 2;
            sx += dx * gain - dy * gain * .54;
            sy += dy * gain + dx * gain * .54;
          }
        }
        ctx.rect(sx - r, sy - r, 2 * r, 2 * r);
      }
      ctx.fill();
    }
    canvas.classList.add('is-drawn');
  }

  function clearPointer() {
    if (mouseX < 0) return;
    mouseX = mouseY = -1;
    cursor.classList.remove('is-active', 'is-link', 'is-tile');
    spot?.classList.remove('is-spotted');
    if (magnet) cssPoint(magnet, 'mag', 0, 0);
    spot = magnet = null;
    pointerDirty = false;
    fieldDirty = true;
    queue();
  }

  function updatePointer() {
    if (mouseX < 0) return;
    const target = document.elementFromPoint(mouseX, mouseY);
    const nextSpot = target?.closest('[data-spotlight]');
    const nextMagnet = target?.closest('[data-magnetic]');
    const box = nextSpot?.getBoundingClientRect();
    const button = nextMagnet?.getBoundingClientRect();
    cssPoint(cursor, 'cursor', mouseX, mouseY);
    cursor.classList.add('is-active');
    cursor.classList.toggle('is-link', !!target?.closest('a, button'));
    cursor.classList.toggle('is-tile', !!nextSpot && nextSpot !== hero);
    if (spot !== nextSpot) spot?.classList.remove('is-spotted');
    if (magnet && magnet !== nextMagnet) cssPoint(magnet, 'mag', 0, 0);
    spot = nextSpot;
    magnet = nextMagnet;
    if (box) {
      cssPoint(spot, 'spot', mouseX - box.left, mouseY - box.top);
      spot.classList.add('is-spotted');
    }
    if (button) cssPoint(magnet, 'mag', clamp((mouseX - button.left - button.width / 2) * .12, -8, 8), clamp((mouseY - button.top - button.height / 2) * .23, -5, 5));
    if (fieldVisible) fieldDirty = true;
  }

  function tick(now) {
    frame = 0;
    if (layoutDirty) {
      layoutDirty = false;
      measure();
    }
    if (pointerDirty) {
      pointerDirty = false;
      updatePointer();
    }
    if (ctx && fieldVisible && fieldWidth && fieldHeight && !reduce.matches) {
      start ??= now;
      const elapsed = clamp((now - start) / introMs, 0, 1);
      if (fieldDirty || elapsed < 1) paint(ease(elapsed));
      fieldDirty = elapsed < 1;
      if (fieldDirty) queue();
    }
    for (const [node, state] of counting) {
      state.start ??= now;
      const fraction = clamp((now - state.start) / 760, 0, 1);
      const value = fraction === 1 ? node.dataset.count : (state.value * ease(fraction)).toFixed(state.decimals);
      if (node.textContent !== value) node.textContent = value;
      if (fraction === 1) counting.delete(node);
    }
    if (counting.size) queue();
  }

  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting || reduce.matches) continue;
      observer.unobserve(target);
      if (target.hasAttribute('data-reveal')) {
        target.classList.add('is-revealed');
      } else {
        const text = target.dataset.count;
        counting.set(target, { value: Number(text), decimals: text.split('.')[1]?.length ?? 0, start: null });
        queue();
      }
    }
  }, { threshold: .18 }) : null;

  function onLayout() {
    layoutDirty = true;
    pointerDirty = mouseX >= 0;
    queue();
  }

  function onPreferences() {
    observer?.disconnect();
    clearPointer();
    if (reduce.matches) {
      for (const node of counters) node.textContent = node.dataset.count;
      counting.clear();
      for (const node of reveals) node.classList.remove('is-revealed');
      canvas.classList.remove('is-drawn');
    } else {
      for (const node of reveals) observer?.observe(node);
      for (const node of counters) observer?.observe(node);
    }
    fieldDirty = true;
    onLayout();
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      fieldVisible = entry.isIntersecting;
      if (fieldVisible) onLayout();
    }).observe(canvas);
  }
  if ('ResizeObserver' in window) new ResizeObserver(onLayout).observe(canvas);
  window.addEventListener('scroll', onLayout, { passive: true });
  window.addEventListener('resize', onLayout, { passive: true });
  window.addEventListener('hashchange', onLayout);
  document.addEventListener('focusin', onLayout);
  document.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !fine.matches || reduce.matches) return clearPointer();
    mouseX = event.clientX;
    mouseY = event.clientY;
    pointerDirty = true;
    queue();
  }, { passive: true });
  document.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse') clearPointer();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', clearPointer);
  document.addEventListener('keydown', clearPointer);
  window.addEventListener('blur', clearPointer);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearPointer();
      cancelAnimationFrame(frame);
      frame = 0;
    } else {
      onLayout();
    }
  });
  fine.addEventListener('change', clearPointer);
  reduce.addEventListener('change', onPreferences);
  onPreferences();
})();
