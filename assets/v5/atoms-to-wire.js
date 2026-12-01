(() => {
  'use strict';

  const selector = '[data-v5="atoms-to-wire"]';
  const columns = 17;
  const rows = 8;
  const count = columns * rows;
  const tau = 2 * Math.PI;
  const dt = 1 / 120;
  const start = 1.65;
  const solid = 2.95;
  const draw = 3.35;
  const strand = 4.65;
  const wind = 5.05;
  const coil = 6.3;
  const unwind = 7.05;
  const rest = 8.5;
  const period = 11;
  const names = ['atoms', 'material', 'wire', 'coil'];
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, t) => {
    const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
  const index = (c, r) => c * rows + (c % 2 ? rows - 1 - r : r);

  // One ordering winds through the columns of the starting lattice. Every point
  // keeps its identity as the grid flattens, threads, winds and unfolds again.
  const lattice = new Float32Array(count * 2);
  const material = new Float32Array(count * 2);
  const wire = new Float32Array(count * 2);
  const helix = new Float32Array(count * 2);
  const depth = new Float32Array(count);
  const species = new Uint8Array(count);
  for (let c = 0; c < columns; c++) {
    const u = 2 * c / (columns - 1) - 1;
    for (let r = 0; r < rows; r++) {
      const v = 2 * r / (rows - 1) - 1;
      const i = index(c, r);
      const s = i / (count - 1);
      const phi = 5.35 * tau * s + .55;
      const axis = 1.5 * (s - .5);
      // A weak oblique projection with a small depth-dependent perspective.
      const projection = 1 + .13 * Math.cos(phi);
      lattice[2 * i] = .79 * u + .11 * v;
      lattice[2 * i + 1] = .46 * v - .13 * u;
      material[2 * i] = .87 * u + .03 * v;
      material[2 * i + 1] = .19 * Math.sin(3.6 * u) + .31 * v * (1 - .43 * u);
      wire[2 * i] = (s - .5) * 1.76 + .105 * Math.sin(9.3 * s + .7);
      wire[2 * i + 1] = .27 * Math.sin(6.75 * s - 1.05) + .11 * Math.sin(13.5 * s - .45);
      helix[2 * i] = axis + .137 * Math.cos(phi) * projection;
      helix[2 * i + 1] = .35 * Math.sin(phi) * projection - .29 * axis + .075 * Math.cos(phi);
      depth[i] = Math.cos(phi);
      species[i] = r % 2 ? (c % 2 ? 2 : 0) : (c % 2 ? 0 : 1);
    }
  }

  function mount(root) {
    const fallback = root.querySelector(':scope > img');
    if (!fallback) return;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Animated crystal lattice responding to a probe, then forming a wire and a helical coil');
    const view = getComputedStyle(root);
    const palette = (name) => view.getPropertyValue(`--${name}`).trim()
      || view.getPropertyValue(`--aw-${name}`).trim();
    const ice = palette('ice');
    const copper = palette('copper');
    const paper = '#e4ecec';
    const frost = '#d9f3ff';
    const media = matchMedia('(prefers-reduced-motion: reduce)');

    const probe = document.createElement('button');
    probe.type = 'button';
    probe.className = 'aw-probe';
    probe.setAttribute('aria-label', 'Wind the lattice into a coil');
    const chrome = document.createElement('template');
    chrome.innerHTML = `
      <div class="aw-mast"><span><b>FIG 01</b> Atoms to wire</span><span class="aw-edition">Field study</span></div>
      <div class="aw-scale" aria-hidden="true"></div>
      <div class="aw-strip">
        <ol class="aw-phases" aria-label="Phases">${names.map((name, i) => `<li><b aria-hidden="true">0${i + 1}</b>${name}</li>`).join('')}</ol>
        <div class="aw-note">
          <span class="aw-mouse">Move to probe · Click to wind</span>
          <span class="aw-touch">Drag to probe · Tap to wind</span>
          <span class="aw-still">Lattice to coil</span>
          <span>Physics illustration</span>
        </div>
      </div>`;
    const phases = chrome.content.querySelectorAll('.aw-phases li');
    root.append(chrome.content, canvas, probe);

    const offset = new Float32Array(count * 2);
    const velocity = new Float32Array(count * 2);
    const px = new Float32Array(count);
    const py = new Float32Array(count);
    const pointer = { x: 0, y: 0, live: false, pulse: 0 };
    let dragId = null;
    let moved = false;
    let downX = 0;
    let downY = 0;
    let phase = -1;
    let width = 0;
    let height = 0;
    let sx = 1;
    let sy = 1;
    let cx = 0;
    let cy = 0;
    let unit = 1;
    let copperLine;
    let iceLine;
    let bondLine;
    let visible = false;
    let reduced = media.matches;
    let frame = 0;
    let then = 0;
    let carry = 0;
    let time = 0;
    let age = 0;
    let replay = false;

    function setPhase(next) {
      if (next === phase) return;
      if (phase >= 0) phases[phase].removeAttribute('aria-current');
      phase = next;
      if (phase >= 0) phases[phase].setAttribute('aria-current', 'step');
    }

    function resize() {
      if (reduced) return;
      const box = canvas.getBoundingClientRect();
      width = box.width;
      height = box.height;
      if (!width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      cx = width / 2;
      cy = height / 2 + height * .025;
      sx = width * .49;
      sy = height * (height > width * .72 ? .67 : .74);
      unit = Math.max(.8, Math.min(2, Math.min(width, height * 1.85) / 385));
      const gradient = (...stops) => {
        const ramp = ctx.createLinearGradient(width * .05, 0, width * .95, height * .32);
        for (const [position, color] of stops) ramp.addColorStop(position, color);
        return ramp;
      };
      copperLine = gradient([0, copper], [.27, '#e8b28c'], [.5, copper], [.75, '#eac6a3'], [1, copper]);
      iceLine = gradient([0, ice], [.34, frost], [.54, ice], [.80, frost], [1, ice]);
      bondLine = gradient([0, '#78969f'], [.40, ice], [.63, '#a9bdc1'], [1, '#6c868d']);
      render();
      sync();
    }

    function step() {
      const touch = pointer.pulse + (pointer.live ? .85 : 0);
      pointer.pulse *= .93;
      // Nearest-neighbor springs and a weaker tether to each equilibrium site.
      // Force reads the old positions for all sites before any are advanced.
      for (let c = 0; c < columns; c++) {
        for (let r = 0; r < rows; r++) {
          const k = 2 * index(c, r);
          const x = offset[k];
          const y = offset[k + 1];
          let fx = -38 * x;
          let fy = -38 * y;
          if (c) {
            const j = 2 * index(c - 1, r);
            fx += 310 * (offset[j] - x);
            fy += 310 * (offset[j + 1] - y);
          }
          if (c + 1 < columns) {
            const j = 2 * index(c + 1, r);
            fx += 310 * (offset[j] - x);
            fy += 310 * (offset[j + 1] - y);
          }
          if (r) {
            const j = 2 * index(c, r - 1);
            fx += 240 * (offset[j] - x);
            fy += 240 * (offset[j + 1] - y);
          }
          if (r + 1 < rows) {
            const j = 2 * index(c, r + 1);
            fx += 240 * (offset[j] - x);
            fy += 240 * (offset[j + 1] - y);
          }
          if (touch > .01) {
            const dx = lattice[k] + x - pointer.x;
            const dy = lattice[k + 1] + y - pointer.y;
            const q = 1 + 26 * dx * dx + 21 * dy * dy;
            const force = 235 * touch / (q * q * q);
            fx += force * dx;
            fy += force * (dy - .085);
          }
          velocity[k] = .958 * velocity[k] + fx * dt;
          velocity[k + 1] = .958 * velocity[k + 1] + fy * dt;
        }
      }
      for (let k = 0; k < offset.length; k++) offset[k] += velocity[k] * dt;
    }

    function line(stroke, alpha, size) {
      ctx.strokeStyle = stroke;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = size * unit;
      ctx.stroke();
    }

    function edge(a, b) {
      ctx.moveTo(px[a], py[a]);
      ctx.lineTo(px[b], py[b]);
    }

    function dot(x, y, r) {
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, tau);
    }

    function trace(from, to) {
      ctx.beginPath();
      ctx.moveTo(px[from], py[from]);
      for (let i = from + 1; i <= to; i++) ctx.lineTo(px[i], py[i]);
    }

    function guides(packed, threaded, wound) {
      ctx.beginPath();
      const y = cy + sy * .55;
      const left = cx - sx * .86;
      const right = cx + sx * .86;
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
      for (let i = 0; i <= 24; i++) {
        const x = mix(left, right, i / 24);
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + (i % 4 === 0 ? 6 : 3) * unit);
      }
      line(ice, .23, .6);
      if (wound > .005) {
        ctx.beginPath();
        for (let i = 0; i < 37; i++) {
          const x = mix(left, right, i / 37);
          const v = cy - (x - cx) / sx * sy * .29;
          ctx.moveTo(x, v);
          ctx.lineTo(x + 3 * unit, v - unit);
        }
        line(ice, wound * .39, .75);
      }
      const cell = (1 - packed) * (1 - threaded) * (1 - wound);
      if (cell > .01) {
        const a = index(7, 3);
        const b = index(9, 3);
        const c = index(9, 5);
        const d = index(7, 5);
        ctx.beginPath();
        ctx.moveTo(px[a], py[a]);
        ctx.lineTo(px[b], py[b]);
        ctx.lineTo(px[c], py[c]);
        ctx.lineTo(px[d], py[d]);
        ctx.closePath();
        ctx.fillStyle = ice;
        ctx.globalAlpha = .055 * cell;
        ctx.fill();
        line(ice, .46 * cell, .65);
        ctx.beginPath();
        ctx.moveTo(px[a], py[a]);
        ctx.lineTo(px[a] - 12 * unit, py[a] - 14 * unit);
        ctx.lineTo(px[a] - 31 * unit, py[a] - 14 * unit);
        line(ice, .33 * cell, .65);
      }
    }

    function drawLattice(weight, packed) {
      if (weight < .01) return;
      ctx.beginPath();
      for (let c = 1; c < columns; c++) {
        for (let r = 0; r < rows; r++) edge(index(c - 1, r), index(c, r));
      }
      line(bondLine, .54 * weight, .73);
      ctx.beginPath();
      for (let c = 0; c < columns; c++) {
        for (let r = 1; r < rows; r++) edge(index(c, r - 1), index(c, r));
      }
      line(bondLine, .42 * weight * (1 - .55 * packed), .68);
      for (let kind = 0; kind < 3; kind++) {
        ctx.beginPath();
        const radius = (kind === 0 ? 1.32 : kind === 1 ? 2.25 : 2.65) * unit;
        for (let i = 0; i < count; i++) {
          if (kind !== species[i]) continue;
          dot(px[i], py[i], radius);
        }
        const warmth = kind === 1 ? packed : 0;
        ctx.fillStyle = kind === 0 ? paper : ice;
        ctx.globalAlpha = weight * (kind === 2 ? .98 : .70) * (1 - warmth);
        ctx.fill();
        if (warmth > .01) {
          ctx.fillStyle = copper;
          ctx.globalAlpha = weight * .86 * warmth;
          ctx.fill();
        }
      }
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const x = offset[i * 2];
        const y = offset[i * 2 + 1];
        const energy = x * x + y * y;
        if (energy > .001) dot(px[i], py[i], unit * Math.min(5.8, 2.4 + 190 * energy));
      }
      ctx.fillStyle = ice;
      ctx.globalAlpha = .36 * weight;
      ctx.fill();
    }

    function drawProbe(weight) {
      const strength = weight * (pointer.live ? 1 : Math.min(1, pointer.pulse));
      if (strength < .01) return;
      const x = cx + sx * pointer.x;
      const y = cy + sy * pointer.y;
      ctx.beginPath();
      dot(x, y, 8 * unit);
      line(ice, .58 * strength, .65);
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const dx = i === 0 ? 1 : i === 2 ? -1 : 0;
        const dy = i === 1 ? 1 : i === 3 ? -1 : 0;
        ctx.moveTo(x + dx * 6 * unit, y + dy * 6 * unit);
        ctx.lineTo(x + dx * 11 * unit, y + dy * 11 * unit);
      }
      line(ice, .75 * strength, .7);
    }

    function drawWire(strength, wound) {
      if (strength < .01) return;
      trace(0, count - 1);
      const metal = 1 - wound;
      if (metal > .01) {
        line(copper, .10 * strength * metal, 12);
        line(copper, .24 * strength * metal, 4.6);
        line(copperLine, .91 * strength * metal, 1.67);
      }
      if (wound > .01) {
        line(ice, .045 * strength * wound, 14);
        line(ice, .12 * strength * wound, 6);
        line(ice, .48 * strength * wound, 1.35);
        ctx.beginPath();
        for (let i = 1; i < count; i++) {
          if (depth[i] + depth[i - 1] > .1) edge(i - 1, i);
        }
        line(iceLine, .81 * strength * wound, 1.62);
        const pulse = Math.floor((age * 42) % (count + 27)) - 13;
        const from = Math.max(0, pulse - 10);
        const to = Math.min(count - 1, pulse + 8);
        if (to > from) {
          trace(from, to);
          line(ice, .19 * wound, 8);
          line(frost, .91 * wound, 2.05);
        }
      }
      ctx.beginPath();
      for (let i = 0; i < count; i += 3) dot(px[i], py[i], .83 * unit);
      dot(px[0], py[0], 2.45 * unit);
      dot(px[count - 1], py[count - 1], 2.45 * unit);
      ctx.fillStyle = frost;
      ctx.globalAlpha = strength * mix(.63, .78, wound);
      ctx.fill();
    }

    function render() {
      if (!width || !height) return;
      const stage = time <= unwind ? time : mix(coil, start, smooth(unwind, rest, time));
      const packed = smooth(start, solid, stage);
      const threaded = smooth(draw, strand, stage);
      const wound = smooth(wind, coil, stage);
      const coherence = 1 - threaded;
      const thermal = .86 * unit * coherence * (1 - packed * .65);
      setPhase(stage < 2.25 ? 0 : stage < 4.0 ? 1 : stage < 5.65 ? 2 : 3);
      for (let i = 0; i < count; i++) {
        const k = 2 * i;
        const dx = mix(mix(lattice[k], material[k], packed), wire[k], threaded);
        const dy = mix(mix(lattice[k + 1], material[k + 1], packed), wire[k + 1], threaded);
        const angle = i * 2.3999 + age * (2.3 + i % 4 * .43);
        px[i] = cx + sx * (mix(dx, helix[k], wound) + offset[k] * coherence) + thermal * Math.sin(angle);
        py[i] = cy + sy * (mix(dy, helix[k + 1], wound) + offset[k + 1] * coherence) + thermal * Math.cos(angle * .71);
      }
      ctx.clearRect(0, 0, width, height);
      guides(packed, threaded, wound);
      drawLattice(coherence, packed);
      drawProbe(coherence * (1 - packed));
      drawWire(threaded, wound);
      ctx.globalAlpha = 1;
    }

    function animate(now) {
      frame = 0;
      const elapsed = then ? Math.min(.044, (now - then) / 1000) : 0;
      then = now;
      age += elapsed;
      time += elapsed;
      if (replay && time >= rest) {
        time = start;
        replay = false;
      } else if (time >= period) {
        time -= period;
      }
      carry += elapsed;
      while (carry >= dt) {
        step();
        carry -= dt;
      }
      render();
      sync();
    }

    function sync() {
      const playing = visible && !document.hidden && !reduced && width && height;
      if (playing && !frame) frame = requestAnimationFrame(animate);
      if (!playing && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
        then = 0;
      }
    }

    function mode() {
      reduced = media.matches;
      root.classList.toggle('aw-reduced', reduced);
      canvas.hidden = reduced;
      probe.hidden = reduced;
      fallback.hidden = !reduced;
      if (reduced) {
        pointer.live = false;
        setPhase(-1);
      } else resize();
      sync();
    }

    function track(event) {
      const rect = probe.getBoundingClientRect();
      pointer.x = (event.clientX - rect.left - cx) / sx;
      pointer.y = (event.clientY - rect.top - cy) / sy;
      pointer.live = true;
    }

    probe.addEventListener('pointerdown', (event) => {
      if (!event.isPrimary || event.button !== 0) return;
      dragId = event.pointerId;
      downX = event.clientX;
      downY = event.clientY;
      moved = false;
      track(event);
      pointer.pulse = 2.05;
    });
    probe.addEventListener('pointermove', (event) => {
      if (!event.isPrimary || (event.pointerType !== 'mouse' && dragId !== event.pointerId)) return;
      if (dragId === event.pointerId && Math.hypot(event.clientX - downX, event.clientY - downY) >= 8) moved = true;
      track(event);
    });
    probe.addEventListener('pointerup', (event) => {
      if (dragId !== event.pointerId) return;
      if (event.pointerType !== 'mouse') pointer.live = false;
      dragId = null;
    });
    probe.addEventListener('pointercancel', (event) => {
      if (dragId === event.pointerId) dragId = null;
      pointer.live = false;
    });
    probe.addEventListener('pointerleave', () => {
      pointer.live = false;
      dragId = null;
    });
    probe.addEventListener('click', (event) => {
      if (event.detail && moved) return;
      if (time <= start || time >= rest) time = start;
      else if (time >= unwind) replay = true;
    });

    mode();
    new ResizeObserver(resize).observe(root);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(root);
    media.addEventListener('change', mode);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pointer.live = false;
      sync();
    });
  }

  const startAll = () => document.querySelectorAll(selector).forEach(mount);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startAll, { once: true });
  else startAll();
})();
