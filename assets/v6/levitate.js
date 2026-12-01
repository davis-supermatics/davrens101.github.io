(() => {
  'use strict';

  // 77 K is the rounded normal boiling point of nitrogen (not the puck's Tc):
  // https://webbook.nist.gov/cgi/cbook.cgi?ID=C7727379&Mask=4#Thermo-Phase
  // A suitable type-II superconductor can pin magnetic vortices and suspend a magnet:
  // https://bulk-sucon.eng.cam.ac.uk/demo.php
  // https://instructional-resources.physics.uiowa.edu/7a7025-quantum-levitation-and-flux-pinning
  // Pinned vortices provide a restoring force; the field paths, allowed placement and
  // damping here are drawn for the illustration, not a field or force calculation:
  // https://academicweb.nd.edu/~vortex/levitation.html
  // N and S are the conventional names of the permanent magnet's poles:
  // https://openstax.org/books/university-physics-volume-2/pages/11-1-magnetism-and-its-historical-discoveries
  const CENTER = 200, PUCK = 226, MIN_Y = 52, MIN_X = 106, MAX_X = 294;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const dashed = [3, 4], solid = [];
  const restY = x => 199 + 29 * clamp((Math.abs(x - CENTER) - 69) / 13, 0, 1);
  const radii = [43, 66, 91, 119];
  const arc = Array.from({length: 33}, (_, i) => {
    const a = i * Math.PI / 32;
    const s = Math.sin(a), c = Math.cos(a);
    return [s, c, s ** .82];
  });
  let mountCount = 0;

  function mount(root) {
    const id = `levitate-${++mountCount}`;
    const panel = document.createElement('section');
    panel.className = 'lv-shell';
    panel.setAttribute('aria-labelledby', `${id}-title`);
    panel.innerHTML = `
      <header class="lv-head">
        <div><div class="lv-label">Field bench</div><h3 id="${id}-title">Flux pinning</h3></div>
        <span class="lv-specimen"><i></i> Type II puck</span>
      </header>
      <div class="lv-stage">
        <canvas role="img" aria-label="Cross-section of a magnet above a superconducting puck, with illustrative magnetic field lines."></canvas>
        <div class="lv-stage-top" aria-hidden="true"><span>Field view</span><span>✛</span></div>
        <button class="lv-magnet" type="button" aria-label="Magnet" aria-describedby="${id}-help" aria-pressed="false" aria-keyshortcuts="Space Enter ArrowUp ArrowDown ArrowLeft ArrowRight Escape">
          <span class="lv-magnet-face" aria-hidden="true"><b>N</b><b>S</b></span>
        </button>
        <div class="lv-legend" aria-hidden="true"><span>Field lines</span><span class="lv-flux-key">Pinned flux</span></div>
      </div>
      <div class="lv-controls">
        <div class="lv-control-row">
          <div><div class="lv-label">Puck temperature</div><div class="lv-temperature">Warm</div></div>
          <button class="lv-toggle" type="button">Cool to 77 K</button>
        </div>
        <div class="lv-result" aria-live="polite" aria-atomic="true">
          <strong>At rest</strong><span>Lift the magnet, then let go.</span>
        </div>
        <p class="lv-help" id="${id}-help">Drag the magnet, or focus it and press Space to grab. Use the arrows to move, then Space to release.</p>
      </div>
      <p class="lv-caption">Illustration: A cold puck can hold a magnet by pinning magnetic flux.</p>`;

    const canvas = panel.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const stage = canvas.parentElement;
    const magnet = panel.querySelector('.lv-magnet');
    const toggle = panel.querySelector('.lv-toggle');
    const temp = panel.querySelector('.lv-temperature');
    const result = panel.querySelector('.lv-result');
    const status = result.firstElementChild, detail = result.lastElementChild;

    let x = CENTER, y = restY(CENTER), pinX = x, pinY = y;
    let cold = false, pinned = false, grab = null, animation = null;
    let visible = false, dirty = true, frame = 0, previous = null;
    let width = 0, height = 0, scale = 1, left = 0, top = 0, ratio = 1;
    let paper, ink, metal, grid, copper, ice, wash;

    function size() {
      const bounds = stage.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      width = bounds.width;
      height = bounds.height;
      ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      scale = Math.min(width / 400, height / 300);
      left = (width - 400 * scale) / 2;
      top = (height - 300 * scale) / 2;
      const style = getComputedStyle(stage);
      paper = style.getPropertyValue('--lv-text').trim();
      ink = style.getPropertyValue('--lv-bench').trim();
      metal = style.getPropertyValue('--lv-metal').trim();
      grid = style.getPropertyValue('--lv-grid').trim();
      copper = style.getPropertyValue('--copper').trim() || style.getPropertyValue('--lv-copper').trim();
      ice = style.getPropertyValue('--ice').trim() || style.getPropertyValue('--lv-ice').trim();
      wash = ctx.createRadialGradient(width / 2, height * .5, 8, width / 2, height * .64, width * .52);
      wash.addColorStop(0, metal);
      wash.addColorStop(1, ink);
      requestPaint();
    }

    function backdrop() {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = grid;
      ctx.globalAlpha = .42;
      ctx.lineWidth = 1;
      ctx.beginPath();
      const pitch = 24 * scale;
      for (let px = width / 2 % pitch; px < width; px += pitch) {
        ctx.moveTo(px, 0);
        ctx.lineTo(px, height);
      }
      for (let py = (top + PUCK * scale) % pitch; py < height; py += pitch) {
        ctx.moveTo(0, py);
        ctx.lineTo(width, py);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.setTransform(scale * ratio, 0, 0, scale * ratio, left * ratio, top * ratio);
    }

    function drawField(mx, my) {
      ctx.strokeStyle = cold ? ice : copper;
      ctx.lineWidth = .85;
      for (let side = -1; side <= 1; side += 2) {
        for (let j = 0; j < radii.length; j++) {
          const r = radii[j];
          ctx.globalAlpha = .67 - j * .095;
          ctx.beginPath();
          for (let i = 0; i < arc.length; i++) {
            const [s, c, swell] = arc[i];
            let px = mx + side * (12 + r * s);
            let py = my - c * (16 + r * .59 * swell);
            if (cold) {
              // A smooth bend over the puck, not a magnetic field solver.
              const near = clamp((89 - Math.abs(px - CENTER)) / 43, 0, 1);
              const weight = near * near * clamp((py - 161) / 55, 0, 1);
              px += (px - CENTER) * .42 * weight;
              py -= Math.max(0, py - 172) * .72 * weight;
            }
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }

    function ellipse(cx, cy, rx, ry, fill, stroke) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, 2 * Math.PI);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
    }

    function drawPuck(mx, my) {
      ctx.globalAlpha = .75;
      ellipse(CENTER, 250, 115, 11, ink);
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1;
      ctx.strokeStyle = grid;
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.moveTo(91, 239);
      ctx.lineTo(112, 227);
      ctx.lineTo(288, 227);
      ctx.lineTo(309, 239);
      ctx.lineTo(309, 248);
      ctx.lineTo(91, 248);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(91, 239);
      ctx.lineTo(309, 239);
      for (let px = 101; px <= 299; px += 9) {
        ctx.moveTo(px, 242);
        ctx.lineTo(px, 245);
      }
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.strokeStyle = cold ? ice : grid;
      ctx.beginPath();
      ctx.moveTo(148, PUCK - 6);
      ctx.lineTo(148, PUCK + 5);
      ctx.bezierCurveTo(148, PUCK + 18, 252, PUCK + 18, 252, PUCK + 5);
      ctx.lineTo(252, PUCK - 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ellipse(CENTER, PUCK - 6, 52, 11, metal, cold ? ice : paper);
      ctx.globalAlpha = .28;
      ellipse(CENTER, PUCK - 6, 44, 8, null, cold ? ice : paper);
      ctx.globalAlpha = .64 - Math.min(125, Math.max(0, restY(mx) - my)) / 240;
      ellipse(mx, restY(mx) + 18, 17 + (restY(mx) - my) * .09, 3, ink);
      ctx.globalAlpha = 1;
    }

    function drawThreads(mx, my) {
      const foot = clamp(pinned ? pinX : mx, 169, 231);
      ctx.strokeStyle = ice;
      ctx.lineWidth = .9;
      for (let i = -1; i <= 1; i++) {
        const line = foot + i * 7;
        const tip = mx + i * 5;
        const start = my + 13, end = PUCK - 9;
        ctx.globalAlpha = .38 + .24 * (i === 0);
        ctx.setLineDash(dashed);
        ctx.beginPath();
        ctx.moveTo(tip, start);
        ctx.bezierCurveTo(tip, start + (end - start) * .55, line, end - 15, line, end);
        ctx.stroke();
        ctx.setLineDash(solid);
        ctx.globalAlpha = .8;
        ctx.beginPath();
        ctx.moveTo(line, end);
        ctx.lineTo(line - 2, PUCK + 10);
        ctx.stroke();
        ellipse(line - 2, PUCK + 10, 1.2, 1.2, ice);
      }
      ctx.globalAlpha = 1;
    }

    function draw(mx, my, twist) {
      if (!width) return;
      backdrop();
      drawField(mx, my);
      drawPuck(mx, my);
      if (cold) drawThreads(mx, my);
      magnet.style.left = `${left + mx * scale}px`;
      magnet.style.top = `${top + my * scale}px`;
      magnet.style.setProperty('--lv-tilt', `${twist}deg`);
    }

    function updateStatus() {
      let title, text;
      if (grab) {
        title = 'Holding magnet';
        text = grab.pointer === null ? position() : 'Let go to see what happens.';
      } else if (pinned) {
        title = 'Pinned in place';
        text = position();
      } else if (cold) {
        title = 'Ready to pin';
        text = 'Lift the magnet and let go.';
      } else if (animation) {
        title = 'Falling';
        text = 'The warm puck does not hold it.';
      } else {
        title = 'At rest';
        text = 'Lift the magnet, then let go.';
      }
      if (status.textContent !== title) status.textContent = title;
      if (detail.textContent !== text) detail.textContent = text;
    }

    function position() {
      const side = x < CENTER - 25 ? 'Left' : x > CENTER + 25 ? 'Right' : 'Center';
      const level = y < 102 ? 'high' : y < 158 ? 'mid-height' : 'low';
      return `${side}, ${level}.`;
    }

    function paint(now) {
      frame = 0;
      let mx = x, my = y, twist = 0;
      if (animation) {
        animation.elapsed += previous === null ? 0 : Math.min(40, now - previous);
        const t = Math.min(1, animation.elapsed / animation.duration);
        if (animation.fall) {
          const landing = restY(x);
          if (t < .8) y = animation.start + (landing - animation.start) * (t / .8) ** 2;
          else {
            const bounce = (t - .8) / .2;
            y = landing - Math.min(7, (landing - animation.start) / 7) * Math.sin(Math.PI * bounce) * (1 - bounce);
          }
          my = y;
        } else {
          const wobble = Math.sin(t * Math.PI * 5) * (1 - t) ** 3;
          mx += 3.6 * wobble;
          my -= 2.5 * wobble;
          twist = 6 * wobble;
        }
        if (t === 1) {
          animation = null;
          updateStatus();
        }
      }
      previous = animation ? now : null;
      dirty = false;
      draw(mx, my, twist);
      if (animation) requestPaint();
    }

    function requestPaint() {
      dirty = true;
      if (!frame && visible && !document.hidden) frame = requestAnimationFrame(paint);
    }

    function syncVisibility() {
      if (!visible || document.hidden) {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        previous = null;
      } else if (dirty || animation) requestPaint();
    }

    function settleImmediately() {
      if (animation?.fall) y = restY(x);
      animation = null;
      previous = null;
    }

    function release() {
      if (cold) {
        pinned = true;
        pinX = x;
        pinY = y;
        if (!motion.matches) animation = {fall: false, elapsed: 0, duration: 620};
      } else {
        pinned = false;
        const distance = restY(x) - y;
        if (motion.matches || distance < 1) y = restY(x);
        else animation = {fall: true, start: y, elapsed: 0, duration: 240 + Math.sqrt(distance) * 23};
      }
      previous = null;
      updateStatus();
      requestPaint();
    }

    function move(mx, my) {
      x = clamp(mx, MIN_X, MAX_X);
      y = clamp(my, MIN_Y, restY(x));
      if (grab.pointer === null) updateStatus();
      requestPaint();
    }

    function hold(pointer) {
      animation = null;
      previous = null;
      grab = {pointer, x, y, pinned};
      magnet.setAttribute('aria-pressed', 'true');
      updateStatus();
      requestPaint();
    }

    function endHold(cancelled) {
      const start = grab;
      grab = null;
      magnet.setAttribute('aria-pressed', 'false');
      if (cancelled) {
        x = start.x;
        y = start.y;
        if (cold) {
          pinned = start.pinned;
          if (pinned) { x = pinX; y = pinY; }
          updateStatus();
          requestPaint();
          return;
        }
      }
      release();
    }

    magnet.addEventListener('pointerdown', event => {
      if (event.button !== 0 || grab) return;
      event.preventDefault();
      magnet.focus({preventScroll: true});
      magnet.setPointerCapture(event.pointerId);
      hold(event.pointerId);
      grab.clientX = event.clientX;
      grab.clientY = event.clientY;
    });
    function movePointer(event) {
      move(grab.x + (event.clientX - grab.clientX) / scale, grab.y + (event.clientY - grab.clientY) / scale);
    }
    magnet.addEventListener('pointermove', event => {
      if (grab?.pointer === event.pointerId) movePointer(event);
    });
    magnet.addEventListener('pointerup', event => {
      if (grab?.pointer !== event.pointerId) return;
      movePointer(event);
      endHold(false);
    });
    magnet.addEventListener('lostpointercapture', event => {
      if (grab?.pointer === event.pointerId) endHold(true);
    });
    magnet.addEventListener('pointercancel', event => {
      if (grab?.pointer === event.pointerId) endHold(true);
    });
    magnet.addEventListener('click', event => {
      if (event.detail !== 0) return;
      if (!grab) hold(null);
      else if (grab.pointer === null) endHold(false);
    });
    magnet.addEventListener('keydown', event => {
      if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
      if (grab?.pointer !== null) return;
      const step = event.shiftKey ? 19 : 7;
      if (event.key === 'ArrowLeft') move(x - step, y);
      else if (event.key === 'ArrowRight') move(x + step, y);
      else if (event.key === 'ArrowUp') move(x, y - step);
      else if (event.key === 'ArrowDown') move(x, y + step);
      else if (event.key === 'Escape') endHold(true);
      else return;
      event.preventDefault();
    });
    magnet.addEventListener('blur', () => {
      if (grab?.pointer === null) endHold(false);
    });
    toggle.addEventListener('click', () => {
      const inAir = y < restY(x) - 1;
      animation = null;
      previous = null;
      cold = !cold;
      pinned = false;
      if (grab) grab.pinned = false;
      panel.classList.toggle('lv-cold', cold);
      toggle.textContent = cold ? 'Warm up' : 'Cool to 77 K';
      temp.textContent = cold ? '77 K' : 'Warm';
      if (!grab && inAir) release();
      else {
        updateStatus();
        requestPaint();
      }
    });

    root.append(panel);
    const fallback = root.querySelector(':scope > img');
    if (fallback) fallback.hidden = true;
    size();
    draw(x, y, 0);
    new ResizeObserver(size).observe(stage);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncVisibility();
    });
    observer.observe(root);
    document.addEventListener('visibilitychange', syncVisibility);
    motion.addEventListener('change', () => {
      if (motion.matches) settleImmediately();
      updateStatus();
      requestPaint();
    });
  }

  function init() {
    document.querySelectorAll('[data-v6="levitate"]').forEach(mount);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once: true});
  else init();
})();
