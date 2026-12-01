(() => {
  const selector = '[data-v5="cooldown"]';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stages = [
    { k: 300, y: 30, temperature: '300 K', name: 'Room temperature' },
    { k: 50, y: 88, temperature: '50 K', name: 'Shield plate' },
    { k: 4, y: 146, temperature: '4 K', name: 'Liquid helium territory' },
    { k: 0.8, y: 204, temperature: '≈800 mK', name: 'Still' },
    { k: 0.1, y: 262, temperature: '≈100 mK', name: 'Cold plate' },
    { k: 0.01, y: 320, temperature: '≈10 mK', name: 'Mixing chamber' },
  ];
  const logRoom = Math.log(stages[0].k);
  const logRange = Math.log(stages.at(-1).k) - logRoom;
  const stops = stages.map(({ k }) => (Math.log(k) - logRoom) / logRange);
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const lanes = [130, 165, 200];
  const chipY = 379;
  const depth = 420;

  // Straight runs through the thermal anchors, with one jog between plates.
  const route = [[0, 0], [50, 0], [64, 8], [110, 8], [124, 0], [168, 0],
    [182, -8], [226, -8], [240, 0], [288, 0], [302, 8], [339, 8], [352, 0]];
  const wireAt = (y) => {
    let i = 1;
    while (i < route.length - 1 && route[i][0] < y) i++;
    const [a, ax] = route[i - 1];
    const [b, bx] = route[i];
    return ax + (bx - ax) * (y - a) / (b - a);
  };
  const particles = stages.flatMap(({ y }, band) => Array.from(
    { length: 7 - band }, (_, i) => ({
      x: lanes[(i + band) % lanes.length], top: band ? stages[band - 1].y + 5 : 3,
      bottom: y - 5, phase: i / (7 - band) + band * 0.13, band,
    }),
  ));

  const labels = stages.map(({ temperature, name, y }, i) => `
    <li class="cd-stage" style="--cd-y:${100 * y / depth}%">
      <span class="cd-index" aria-hidden="true">0${i + 1}</span>
      <span><strong>${temperature}</strong><span class="cd-name">${name}</span></span>
    </li>`).join('');
  const plates = stages.map(({ y }, i) => {
    const x = 28 + i * 9;
    const width = 330 - 2 * x;
    return `<g class="cd-plate">
      <path class="cd-plate-line" d="M${330 - x} ${y}H330"/>
      <rect class="cd-plate-edge" x="${x}" y="${y - 4}" width="${width}" height="8" rx="2"/>
      <path class="cd-plate-seam" d="M${x + 8} ${y}h${width - 16}"/>
      <circle cx="${x + 11}" cy="${y}" r="2"/><circle cx="${319 - x}" cy="${y}" r="2"/>
    </g>`;
  }).join('');
  const coaxes = lanes.map((x, i) => `<path class="cd-coax cd-coax-${i}" d="${route.map(([y, dx], j) => `${j ? 'L' : 'M'}${x + dx} ${y}`).join(' ')}"/>`).join('');
  const anchors = stages.map(({ y }) => lanes.map((x) => `<rect x="${x + wireAt(y) - 4}" y="${y - 5}" width="8" height="10" rx="1.5"/>`).join('')).join('');
  const dots = particles.map(({ band }, i) => `<circle class="cd-particle" r="${i % 4 === 0 && band < 2 ? 2.3 : 1.55}"/>`).join('');
  const diagram = `
    <svg class="cd-diagram" viewBox="0 0 330 420" preserveAspectRatio="none" aria-hidden="true">
      <path class="cd-datum" d="M12 8v396m306-396v396M8 8h8m-8 396h8m298-396h8m-8 396h8M12 30h12m-12 58h12m-12 58h12m-12 58h12m-12 58h12m-12 58h12m-12 59h12"/>
      <path class="cd-shell" d="M38 30v330q0 29 29 29h15m166 0h15q29 0 29-29V30M49 30v319q0 29 27 29h6m166 0h6q27 0 27-29V30M58 88v234q0 22 24 22m166 0q24 0 24-22V88M71 146v156m188-156v156"/>
      <path class="cd-shell-seam" d="M44 37v318m242-318v318M64 95v229m202-229v229M77 152v145m176-145v145"/>
      <path class="cd-feed" d="M115 11h100M119 2h22v11h-22zm35 0h22v11h-22zm35 0h22v11h-22z"/>
      ${plates}
      ${coaxes}
      <g class="cd-anchors">${anchors}</g>
      <path class="cd-heat-arrow" d="M103 66V43m-4 5 4-5 4 5m110 77v-22m-4 5 4-5 4 5"/>
      <g class="cd-probe"><path d="M16 0h307"/><path d="m8-4 7 4-7 4z"/></g>
      ${dots}
      <g class="cd-chip">
        <rect class="cd-chip-halo" x="84" y="346" width="162" height="66" rx="8"/>
        <rect class="cd-chip-board" x="94" y="353" width="142" height="52" rx="5"/>
        <path class="cd-chip-traces" d="M130 347v12l18 14h8m9-26v17m35-17v12l-18 14h-8m-45 11h13l13 13m45-13h-13l-13 13m-45-22h14m57 0h-14"/>
        <rect class="cd-chip-die" x="151" y="365" width="28" height="28" rx="2"/>
        <path class="cd-chip-traces" d="M156 373h18m-18 6h18m-18 6h18m-15-15v18m6-18v18m6-18v18"/>
        <path class="cd-chip-traces" d="M236 379h94"/>
        <g class="cd-screws"><circle cx="106" cy="364" r="2.5"/><circle cx="224" cy="364" r="2.5"/><circle cx="106" cy="394" r="2.5"/><circle cx="224" cy="394" r="2.5"/></g>
      </g>
    </svg>`;

  const frameMarkup = `
    <header class="cd-head">
      <div class="cd-title">Thermal descent <span aria-hidden="true">/</span> <span>Log scale</span></div>
      <div class="cd-number" aria-hidden="true">Stage <span>01</span> / 06</div>
      <div class="cd-readout" aria-hidden="true"><span class="cd-value">300</span> <span class="cd-unit">K</span></div>
      <div class="cd-range" aria-hidden="true">300 K to 10 mK</div>
      <div class="cd-instruction" aria-hidden="true"><span>↓</span> Scroll to cool</div>
      <div class="cd-meter" aria-hidden="true"></div>
    </header>
    <div class="cd-body">
      ${diagram}
      <ol class="cd-labels" aria-label="Nominal dilution refrigerator stages">
        ${labels}
        <li class="cd-stage cd-qubits" style="--cd-y:${100 * chipY / depth}%"><span class="cd-index" aria-hidden="true">IC</span><span><strong>qubits</strong><span class="cd-name">Colder than deep space</span></span></li>
      </ol>
    </div>
    <div class="cd-foot"><span>Cutaway <span aria-hidden="true">·</span> nominal temperatures</span><span class="cd-key"><span aria-hidden="true">↑</span> Heat removal (illustration)</span></div>`;

  function mount(root) {
    const fallback = root.querySelector(':scope > img');
    const frame = document.createElement('div');
    frame.className = 'cd-frame';
    frame.innerHTML = frameMarkup;
    const stageNumber = frame.querySelector('.cd-number span');
    const value = frame.querySelector('.cd-value');
    const unit = frame.querySelector('.cd-unit');
    const plateNodes = frame.querySelectorAll('.cd-plate');
    const labelNodes = frame.querySelectorAll('.cd-stage:not(.cd-qubits)');
    const probe = frame.querySelector('.cd-probe');
    const dotNodes = frame.querySelectorAll('.cd-particle');
    let active = -1, painted = -1, progress = 0, target = 0;
    let queued = 0, last = 0, visible = false, dirty = true, geometry = null;

    function paint(p) {
      const k = Math.exp(logRoom + p * logRange);
      const milli = k < 0.9995;
      const scaled = milli ? k * 1000 : k;
      const formatted = !milli && scaled < 9.95 ? scaled.toFixed(1) : String(Math.round(scaled));
      if (value.textContent !== formatted) value.textContent = formatted;
      const symbol = milli ? 'mK' : 'K';
      if (unit.textContent !== symbol) unit.textContent = symbol;
      frame.style.setProperty('--cd-cold', `${100 * p}%`);
      frame.style.setProperty('--cd-progress', p);
      frame.classList.toggle('cd-landed', formatted === '10' && milli);

      let next = 1;
      while (next < stops.length - 1 && p > stops[next]) next++;
      const prev = next - 1;
      const blend = clamp((p - stops[prev]) / (stops[next] - stops[prev]));
      const y = stages[prev].y + blend * (stages[next].y - stages[prev].y);
      probe.setAttribute('transform', `translate(0 ${y})`);
      const stage = blend < 0.5 ? prev : next;
      if (stage !== active) {
        if (active !== -1) {
          plateNodes[active].classList.remove('cd-active');
          labelNodes[active].classList.remove('cd-active');
        }
        plateNodes[stage].classList.add('cd-active');
        labelNodes[stage].classList.add('cd-active');
        stageNumber.textContent = `0${stage + 1}`;
        active = stage;
      }
      painted = p;
    }

    function queue() {
      if (!queued && visible && !reduced.matches && !document.hidden) queued = requestAnimationFrame(tick);
    }

    function tick(now) {
      queued = 0;
      if (!visible || reduced.matches || document.hidden) return;
      if (dirty) {
        const box = root.getBoundingClientRect();
        if (!geometry) {
          const style = getComputedStyle(frame);
          // A short viewport uses natural scrolling so the pinned panel never crops its content.
          geometry = style.position === 'sticky'
            ? { start: Number.parseFloat(style.top), travel: box.height - frame.getBoundingClientRect().height }
            : { start: innerHeight * 0.7, travel: box.height + innerHeight * 0.4 };
        }
        target = clamp((geometry.start - box.top) / Math.max(1, geometry.travel));
        if (!last) progress = target;
        dirty = false;
      }
      const step = last ? Math.min(now - last, 50) : 16;
      last = now;
      progress += (target - progress) * (1 - Math.exp(-step / 75));
      if (Math.abs(target - progress) < 0.0005) progress = target;
      if (progress !== painted) paint(progress);

      for (let i = 0; i < particles.length; i++) {
        const { x, top: from, bottom, phase, band } = particles[i];
        const t = (now * (0.00058 - band * 0.000055) + phase) % 1;
        const y = bottom - t * (bottom - from);
        const alpha = Math.min(1, t * 9, (1 - t) * 9) * (0.85 - 0.09 * band) * (1 - 0.8 * progress);
        dotNodes[i].setAttribute('cx', x + wireAt(y));
        dotNodes[i].setAttribute('cy', y);
        dotNodes[i].style.opacity = alpha;
      }
      queue();
    }

    function stop() {
      cancelAnimationFrame(queued);
      queued = 0;
      last = 0;
    }

    function remeasure() {
      dirty = true;
      geometry = null;
      queue();
    }

    function motionChanged() {
      stop();
      frame.classList.toggle('cd-static', reduced.matches);
      remeasure();
    }

    paint(0);
    motionChanged();
    root.append(frame);
    if (fallback) fallback.hidden = true;
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) remeasure();
      else stop();
    }).observe(frame);
    new ResizeObserver(remeasure).observe(root);
    addEventListener('resize', remeasure, { passive: true });
    addEventListener('scroll', () => { dirty = true; queue(); }, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else remeasure();
    });
    reduced.addEventListener('change', motionChanged);
  }

  function init() { document.querySelectorAll(selector).forEach(mount); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
