(() => {
  const selector = '[data-v6="quench"]';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Current is a percentage of the tape's modeled critical current. The other
  // numbers are relative units, not measurements or ratings of a real specimen.
  const critical = 100, maximum = 150, initial = 72;
  const copperR = 0.24, quenchedR = 0.56;
  const clampCurrent = (value) => Math.max(0, Math.min(maximum, value));
  // Ohm's law and Joule heating: V = I R, P = I² R (constant R in each state).
  // https://www.physicsclassroom.com/tutorial/electric-circuits/electrical-resistance-delta-vir-relationship/power-revisited
  // The threshold and lossless DC state are idealized. A real transition and
  // recovery depend on cooling and operating conditions, not just current.
  // https://www.energy.gov/science/doe-explainssuperconductivity
  // https://technav.ieee.org/topic/critical-current-density/
  // https://home.cern/accelerator-report-excellent-2024-lhc-run-ended-abruptly/
  let instances = 0;

  function specimen(id, tape) {
    const name = tape ? 'Superconducting tape' : 'Copper wire';
    const shape = tape ? 'M48 47H374L382 56V73H56L48 64Z' : 'M48 48H382V72H48Z';
    return `
      <div class="qb-specimen ${tape ? 'qb-tape' : 'qb-copper'}">
        <div class="qb-specimen-head">
          <h3>${name}</h3>
          <span class="qb-state">${tape ? 'Superconducting' : 'Resistive'}</span>
        </div>
        <div class="qb-stage">
          <svg viewBox="0 0 430 120" role="img" aria-label="${tape ? 'Flat tape between two terminals' : 'Round wire between two terminals'}">
            <defs>
              <linearGradient id="${id}-finish" x2="0%" y2="100%">
                <stop offset="0%" class="qb-sheen"/>
                <stop offset="36%" class="qb-body"/>
                <stop offset="100%" class="qb-shadow"/>
              </linearGradient>
            </defs>
            <path class="qb-datum" d="M0 60H430M215 0V120M55 16H375M55 104H375"/>
            <path class="qb-ticks" d="M55 12v8m32-7v6m32-6v6m32-6v6m32-6v6m32-7v8m32-7v6m32-6v6m32-6v6m32-6v6m32-7v8M55 100v8m32-7v6m32-6v6m32-6v6m32-6v6m32-7v8m32-7v6m32-6v6m32-6v6m32-6v6m32-7v8"/>
            <path class="qb-glow" d="M64 60h302"/>
            <path d="${shape}" fill="url(#${id}-finish)"/>
            ${tape
              ? '<path class="qb-layer" d="M51 53H376M54 65H379M58 70H379"/>'
              : '<path class="qb-winding" d="M56 49H375M56 71H375"/>'}
            <path class="qb-flow" d="M70 59H360"/>
            <path class="qb-clamp" d="M19 38H61l8 8v28l-8 8H19l-8-8V46zM369 38h42l8 8v28l-8 8h-42l-8-8V46z"/>
            <path class="qb-clamp-edge" d="M18 47h44m-44 26h44m306-26h44m-44 26h44"/>
            <circle class="qb-bolt" cx="40" cy="60" r="7"/>
            <circle class="qb-bolt" cx="390" cy="60" r="7"/>
            <path class="qb-clamp-edge" d="M36 60h8m-4-4v8m346-4h8m-4-4v8"/>
            ${tape ? '<path class="qb-burst" d="M186 60H244M215 37V25m0 59v13m-14-55-10-12m38 12 10-12m-38 46-10 12m38-12 10 12"/>' : ''}
          </svg>
        </div>
        <div class="qb-heat" aria-hidden="true"><i></i></div>
        <dl class="qb-readouts">
          <div><dt>Current</dt><dd><span data-qb="current"></span><small>%</small></dd></div>
          <div><dt>Voltage</dt><dd><span data-qb="voltage"></span></dd></div>
          <div><dt>Heat rate</dt><dd><span data-qb="power"></span></dd></div>
          <div><dt>Temp rise</dt><dd><span data-qb="temp"></span></dd></div>
        </dl>
      </div>`;
  }

  function mount(root) {
    const id = `qb-${++instances}`;
    const fallback = root.querySelector(':scope > img');
    const frame = document.createElement('div');
    frame.className = 'qb-frame';
    frame.innerHTML = `
      <div class="qb-head"><span><i aria-hidden="true">⊕</i> Current bench</span><span class="qb-meta">Relative readings</span></div>
      <div class="qb-pair">${specimen(`${id}-c`, false)}${specimen(`${id}-t`, true)}</div>
      <div class="qb-drive">
        <div>
          <label class="qb-label" for="${id}-drive">Drive current <b class="qb-setpoint" aria-hidden="true"></b></label>
          <div class="qb-dial">
            <input id="${id}-drive" type="range" min="0" max="${maximum}" step="1" value="${initial}" aria-describedby="${id}-help">
            <div class="qb-markers" aria-hidden="true"><i></i></div>
          </div>
          <div class="qb-scale" aria-hidden="true"><span>0%</span><span>Critical current</span><span>${maximum}%</span></div>
        </div>
        <button class="qb-hold" type="button"><span aria-hidden="true">+</span> Hold to ramp</button>
      </div>
      <div class="qb-foot">
        <p>Same current, different response. Illustration, not to scale.</p>
        <span id="${id}-help" class="qb-sr">Current is a percent of the tape's modeled critical current. Other readings are relative. Push past the limit to quench the tape. Lower the current to recover.</span>
        <span class="qb-live qb-sr" aria-live="polite" aria-atomic="true"></span>
      </div>`;
    const slider = frame.querySelector('input');
    const button = frame.querySelector('button');
    const setpoint = frame.querySelector('.qb-setpoint');
    const live = frame.querySelector('.qb-live');
    const state = frame.querySelector('.qb-tape .qb-state');
    const burst = frame.querySelector('.qb-burst');
    const lanes = Array.from(frame.querySelectorAll('.qb-specimen'), (node) => ({
      current: node.querySelector('[data-qb="current"]'),
      voltage: node.querySelector('[data-qb="voltage"]'),
      power: node.querySelector('[data-qb="power"]'),
      temp: node.querySelector('[data-qb="temp"]'),
      flow: node.querySelector('.qb-flow'),
      glow: node.querySelector('.qb-glow'),
      heat: node.querySelector('.qb-heat i'),
      warmth: 0,
      target: 0,
    }));
    let current = initial, quenched = false, visible = false;
    let request = 0, last = 0, phase = 0, flash = 0, thermalAt = 0;
    let ramp = 0, announce = 0, pointer = null, heldKey = '';
    frame.style.setProperty('--qb-limit', `${critical / maximum * 100}%`);

    function showTemperature(lane) {
      const text = lane.warmth.toFixed(1);
      if (lane.temp.textContent !== text) lane.temp.textContent = text;
    }

    function report() {
      live.textContent = `${current} percent. ${state.textContent}. Copper voltage ${lanes[0].voltage.textContent}, heat rate ${lanes[0].power.textContent}. Tape voltage ${lanes[1].voltage.textContent}, heat rate ${lanes[1].power.textContent}.`;
    }

    function paintCurrent(value, initializing = false) {
      const wasQuenched = quenched;
      quenched = value > critical;
      current = value;
      const drive = current / critical;
      frame.classList.toggle('qb-quenched', quenched);
      if (quenched !== wasQuenched) {
        state.textContent = quenched ? 'Quenched' : 'Superconducting';
        flash = quenched && !reduced.matches && visible && !document.hidden ? 1 : 0;
        burst.style.opacity = flash;
      }
      slider.value = current;
      slider.setAttribute('aria-valuetext', `${current} percent of critical current`);
      slider.style.setProperty('--qb-set', `${current / maximum * 100}%`);
      setpoint.textContent = `${current}%`;
      for (let i = 0; i < lanes.length; i++) {
        const lane = lanes[i];
        const resistance = i === 0 ? copperR : quenched ? quenchedR : 0;
        const voltage = drive * resistance;
        const power = drive * voltage;
        // A unitless temperature rise above each conductor's own baseline.
        // These response times and gains are artistic choices, not predictions.
        lane.target = power * 48;
        lane.current.textContent = current;
        lane.voltage.textContent = voltage.toFixed(2);
        lane.power.textContent = power.toFixed(2);
        lane.flow.style.opacity = Math.min(0.9, drive * 0.85);
        lane.glow.style.opacity = i === 1 && !quenched ? 0.15 : Math.min(0.72, power);
        lane.heat.style.transform = `scaleX(${Math.min(1, power / (quenchedR * (maximum / critical) ** 2))})`;
        if (initializing || reduced.matches) {
          lane.warmth = lane.target;
          showTemperature(lane);
        }
      }
      if (!initializing) {
        clearTimeout(announce);
        if (quenched !== wasQuenched) report();
        else announce = setTimeout(report, 300);
      }
      queue();
    }

    function setCurrent(value) {
      const next = clampCurrent(value);
      if (next !== current) paintCurrent(next);
    }

    function queue() {
      if (!request && visible && !document.hidden && !reduced.matches &&
          (current > 0 || flash || lanes.some((lane) => lane.warmth !== lane.target))) {
        request = requestAnimationFrame(tick);
      }
    }

    function tick(now) {
      request = 0;
      const dt = last ? Math.min(40, now - last) : 16;
      last = now;
      phase = (phase + dt * current * 0.0013) % 26;
      const updateThermal = now - thermalAt >= 85;
      if (updateThermal) thermalAt = now;
      for (const lane of lanes) {
        if (current > 0) lane.flow.style.strokeDashoffset = -phase;
        if (lane.warmth !== lane.target) {
          const rate = lane.target > lane.warmth ? 120 : 425;
          lane.warmth += (lane.target - lane.warmth) * (1 - Math.exp(-dt / rate));
          if (Math.abs(lane.target - lane.warmth) < 0.04) lane.warmth = lane.target;
          if (updateThermal || lane.warmth === lane.target) showTemperature(lane);
        }
      }
      if (flash) {
        flash = Math.max(0, flash - dt / 260);
        burst.style.opacity = flash * flash;
      }
      queue();
      if (!request) last = 0;
    }

    function stopMotion() {
      cancelAnimationFrame(request);
      request = 0;
      last = 0;
      flash = 0;
      burst.style.opacity = 0;
    }

    function motionChanged() {
      if (reduced.matches) {
        stopMotion();
        for (const lane of lanes) {
          lane.flow.style.strokeDashoffset = 0;
          lane.warmth = lane.target;
          showTemperature(lane);
        }
      } else queue();
    }

    function repeatRamp() {
      ramp = 0;
      setCurrent(current + 3);
      if (current < maximum) ramp = setTimeout(repeatRamp, 55);
    }

    function startRamp() {
      button.classList.add('qb-pressing');
      setCurrent(current + 1);
      if (current < maximum) ramp = setTimeout(repeatRamp, 140);
    }

    function stopRamp() {
      clearTimeout(ramp);
      ramp = 0;
      const captured = pointer;
      pointer = null;
      heldKey = '';
      button.classList.remove('qb-pressing');
      if (captured !== null && button.hasPointerCapture(captured)) button.releasePointerCapture(captured);
    }

    slider.addEventListener('input', () => setCurrent(slider.valueAsNumber));
    button.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || pointer !== null || heldKey) return;
      pointer = event.pointerId;
      button.setPointerCapture(pointer);
      startRamp();
    });
    for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(kind, (event) => { if (event.pointerId === pointer) stopRamp(); });
    }
    button.addEventListener('keydown', (event) => {
      if (event.key !== ' ' && event.key !== 'Enter') return;
      event.preventDefault();
      if (event.repeat || pointer !== null || heldKey) return;
      heldKey = event.key;
      startRamp();
    });
    button.addEventListener('keyup', (event) => {
      if (event.key !== heldKey) return;
      event.preventDefault();
      stopRamp();
    });
    button.addEventListener('click', (event) => {
      if (event.detail === 0) setCurrent(current + 1);
    });
    button.addEventListener('blur', stopRamp);
    addEventListener('blur', stopRamp);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stopMotion();
        stopRamp();
      } else queue();
    });
    reduced.addEventListener('change', motionChanged);

    paintCurrent(initial, true);
    root.append(frame);
    if (fallback) fallback.hidden = true;
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) queue();
      else {
        stopMotion();
        stopRamp();
      }
    }).observe(root);
  }

  const init = () => document.querySelectorAll(selector).forEach(mount);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
