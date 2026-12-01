(() => {
  'use strict';

  const ENERGY_MAX = 100;
  const HEIGHT_MAX = 0.9;
  const TO_KELVIN = 11.6045;
  const INTERVALS = 1000;
  const STEP = ENERGY_MAX / INTERVALS;
  const bands = [
    [[17, .22, 3.4], [36, .44, 6.2], [67, .21, 8.4]],
    [[15, .04, 3], [36, .075, 5.6], [59, .075, 7]],
    [[13, .065, 2.4], [24, .16, 3.2], [34, .24, 4.2]],
    [[8, .32, 1.5], [11.5, .47, 1.9], [15.5, .26, 2.1]],
    [[42, .19, 6], [66, .43, 7], [85, .52, 5]]
  ];
  const presetNames = ['Weak coupling', 'Aluminum-like', 'Lead-like', 'High-energy phonons'];
  const weight = new Float64Array(INTERVALS + 1);
  const logWeight = new Float64Array(INTERVALS + 1);
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const copyPeaks = i => bands[i].map(([energy, height, width]) => ({energy, height, width}));

  // Taper only below 6 meV so the Gaussian tails vanish quadratically at zero.
  // Both integrands then tend to zero there, the exact left trapezoid endpoint.
  for (let i = 1; i <= INTERVALS; ++i) {
    const energy = i * STEP;
    const q = Math.min(1, energy / 6);
    weight[i] = STEP * (i === INTERVALS ? .5 : 1) * q * q * (3 - 2 * q) / energy;
    logWeight[i] = weight[i] * Math.log(energy);
  }

  function spectrum(peaks, samples, parts) {
    let coupling = 0, moment = 0, maximum = 0;
    if (samples) samples[0] = 0;
    for (let i = 1; i <= INTERVALS; ++i) {
      const energy = i * STEP;
      let sum = 0;
      for (let j = 0; j < peaks.length; ++j) {
        const {energy: center, height, width} = peaks[j];
        const offset = (energy - center) / width;
        const density = height * Math.exp(-.5 * offset * offset);
        sum += density;
        if (parts && i % 4 === 0) parts[j][i / 4] = density;
      }
      coupling += sum * weight[i];
      moment += sum * logWeight[i];
      if (samples && i % 4 === 0) {
        const q = Math.min(1, energy / 6);
        const value = sum * q * q * (3 - 2 * q);
        samples[i / 4] = value;
        maximum = Math.max(maximum, value);
      }
    }
    return {lambda: 2 * coupling, omegaLog: coupling > 0 ? Math.exp(moment / coupling) : 0, maximum};
  }

  function estimate({lambda, omegaLog}, mu) {
    const denominator = lambda - mu * (1 + .62 * lambda);
    return denominator > 0
      ? omegaLog * TO_KELVIN / 1.2 * Math.exp(-1.04 * (1 + lambda) / denominator)
      : 0;
  }

  window.__pairingToySelfTest = () => {
    const energy = 44, width = .75, height = .4;
    const area = height * width * Math.sqrt(2 * Math.PI);
    const {lambda, omegaLog} = spectrum([{energy, height, width}]);
    const expectedLambda = 2 * area / energy;
    const lambdaRelativeError = Math.abs(lambda / expectedLambda - 1);
    const omegaLogRelativeError = Math.abs(omegaLog / energy - 1);
    return {
      passed: lambdaRelativeError < .01 && omegaLogRelativeError < .01,
      gridPoints: INTERVALS + 1,
      expectedLambda, lambda, lambdaRelativeError,
      expectedOmegaLogMeV: energy, omegaLogMeV: omegaLog, omegaLogRelativeError
    };
  };

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const axisSteps = [.2, .3, .4, .5, 1, 2];
  let mountCount = 0;

  function mount(root) {
    const id = `pairing-toy-${++mountCount}`;
    const panel = document.createElement('section');
    panel.className = 'pt-panel';
    panel.setAttribute('aria-labelledby', `${id}-title`);
    panel.innerHTML = `
      <header class="pt-header">
        <div class="pt-kicker"><span>PAIRING LAB</span><span aria-hidden="true">/</span><span>01</span></div>
        <div class="pt-live"><i aria-hidden="true"></i> LIVE MODEL</div>
        <h2 id="${id}-title">Draw a phonon spectrum</h2>
        <p id="${id}-help">Drag the peaks to change energy and coupling. Arrow keys move a focused peak.</p>
      </header>
      <div class="pt-instruments">
        <div class="pt-chart">
          <div class="pt-chart-key"><strong>α²F(ω)</strong><span><i></i> Sum</span><span><i></i> Modes</span></div>
          <div class="pt-plot">
            <div class="pt-y-labels" aria-hidden="true"><span></span><span></span><span></span><span>0</span></div>
            <div class="pt-x-labels" aria-hidden="true"><span>0</span><span>25</span><span>50</span><span>75</span><span>100</span></div>
            <svg class="pt-spectrum" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Eliashberg spectral function versus phonon energy from 0 to 100 meV. The ice line is the sum of three copper phonon modes.">
              <defs><linearGradient id="${id}-fill" x2="0" y2="1"><stop/><stop offset="1" stop-opacity="0"/></linearGradient></defs>
              <path class="pt-grid" vector-effect="non-scaling-stroke" d="M0 0H100V100H0ZM0 33.333H100M0 66.667H100M25 0V100M50 0V100M75 0V100"/>
              <path class="pt-area" fill="url(#${id}-fill)"/>
              ${bands[0].map(() => '<path class="pt-mode" vector-effect="non-scaling-stroke"/>').join('')}
              <path class="pt-sum" vector-effect="non-scaling-stroke"/>
              <path class="pt-guide" vector-effect="non-scaling-stroke"/>
            </svg>
            <span class="pt-over" hidden>ABOVE SCALE</span>
            ${bands[0].map((_, i) => `<button class="pt-peak" type="button" aria-describedby="${id}-help" aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown"><span>${i + 1}</span></button>`).join('')}
          </div>
          <div class="pt-axis">Phonon energy ω <span>(meV)</span></div>
        </div>
        <div class="pt-readouts">
          <div class="pt-temperature">
            <div class="pt-caption">ESTIMATED <i>T</i><sub>c</sub></div>
            <div class="pt-temperature-number"><span></span><span> K</span></div>
          </div>
          <div class="pt-secondary">
            <div class="pt-lambda">
              <span class="pt-caption">COUPLING λ</span>
              <strong></strong>
              <div class="pt-meter" aria-hidden="true"><i></i></div>
              <div class="pt-scale" aria-hidden="true"><span>0</span><span>1</span><span>2+</span></div>
            </div>
            <div class="pt-omega">
              <span class="pt-caption">LOG AVG. ω<sub>log</sub></span>
              <strong></strong><span class="pt-kelvin"></span>
            </div>
          </div>
          <label class="pt-mu">
            <span class="pt-caption" id="${id}-mu">COULOMB REPULSION μ*</span><output aria-live="off">0.10</output>
            <input type="range" min="0.08" max="0.16" step="0.001" value="0.10" aria-labelledby="${id}-mu">
            <span class="pt-scale" aria-hidden="true"><span>0.08</span><span>0.16</span></span>
          </label>
        </div>
      </div>
      <div class="pt-presets" role="group" aria-label="Illustrative shapes">
        <span>ILLUSTRATIVE SHAPES</span>
        <div>${presetNames.map(name => `<button type="button" aria-pressed="false">${name}</button>`).join('')}</div>
      </div>
      <footer class="pt-note">
        <p>Allen-Dynes estimate, for illustration only. My papers prove bounds on Tc for stated classes of the Eliashberg model.</p>
        <div><a href="https://arxiv.org/abs/2611.20496">arXiv:2611.20496</a><a href="https://arxiv.org/abs/2611.21773">arXiv:2611.21773</a></div>
      </footer>
      <span class="pt-sr" role="status"></span>`;

    const $ = selector => panel.querySelector(selector);
    const $$ = selector => [...panel.querySelectorAll(selector)];
    const plot = $('.pt-plot');
    const sumPath = $('.pt-sum'), areaPath = $('.pt-area');
    const guidePath = $('.pt-guide');
    const modePaths = $$('.pt-mode'), handles = $$('.pt-peak'), yLabels = $$('.pt-y-labels span');
    const presets = $$('.pt-presets button');
    const tcDisplay = $('.pt-temperature-number span');
    const lambdaDisplay = $('.pt-lambda strong'), meter = $('.pt-meter i');
    const omegaDisplay = $('.pt-omega strong'), omegaK = $('.pt-kelvin');
    const slider = $('.pt-mu input'), muDisplay = $('.pt-mu output');
    const status = $('.pt-sr'), aboveScale = $('.pt-over');
    const samples = new Float64Array(INTERVALS / 4 + 1);
    const parts = modePaths.map(() => new Float64Array(samples.length));
    const xCoords = Array.from(samples, (_, i) => (i * 4 * STEP).toFixed(1));
    const tempText = value => value > 0 && value < .1 ? '<0.1' : value.toFixed(1);
    let peaks = copyPeaks(0), result, scale = .6, drag, shape = 0;
    let dirty = true, spectrumDirty = true, visible = true, frame = 0;
    let shown = 0, target = 0, from = 0, started = 0, announcement;

    function path(values, part) {
      let data = 'M0 100';
      for (let i = 1; i < values.length; ++i) {
        const energy = i * 4 * STEP;
        const q = part ? Math.min(1, energy / 6) : 1;
        const y = 100 - 100 * values[i] * q * q * (3 - 2 * q) / scale;
        data += `L${xCoords[i]} ${y.toFixed(2)}`;
      }
      return data;
    }

    function paintSpectrum() {
      result = spectrum(peaks, samples, parts);
      if (!drag) {
        const step = axisSteps.find(step => 3 * step >= 1.18 * result.maximum);
        scale = 3 * step;
      }
      for (let i = 0; i < 3; ++i) yLabels[i].textContent = (scale * (3 - i) / 3).toFixed(1);
      aboveScale.hidden = result.maximum <= scale;
      const trace = path(samples, false);
      sumPath.setAttribute('d', trace);
      areaPath.setAttribute('d', `${trace}L100 100Z`);
      peaks.forEach(({energy, height}, i) => {
        modePaths[i].setAttribute('d', path(parts[i], true));
        handles[i].style.left = `${energy}%`;
        const y = 100 * (1 - height / scale);
        handles[i].style.top = `${y}%`;
        if (drag?.peak === i) guidePath.setAttribute('d', `M0 ${y}H${energy}V100`);
        handles[i].setAttribute('aria-label', `Peak ${i + 1}: ${energy.toFixed(1)} meV, height ${height.toFixed(3)}`);
      });
      if (!drag) guidePath.removeAttribute('d');
    }

    function paintReadouts(now, animate) {
      const {lambda, omegaLog} = result;
      const mu = Number(slider.value);
      muDisplay.value = mu.toFixed(3).replace(/0$/, '');
      slider.setAttribute('aria-valuetext', muDisplay.value);
      lambdaDisplay.textContent = lambda.toFixed(2);
      meter.style.transform = `scaleX(${clamp(lambda / 2, 0, 1)})`;
      omegaDisplay.textContent = omegaLog > 0 ? `${omegaLog.toFixed(1)} meV` : 'None';
      omegaK.textContent = omegaLog > 0 ? `${(omegaLog * TO_KELVIN).toFixed(0)} K` : '';
      const value = estimate(result, mu);
      if (value !== target || !animate) {
        from = shown;
        target = value;
        started = now;
      }
      if (!animate || !target) shown = target;
    }

    function paintTemperature(now) {
      if (shown !== target) {
        const t = clamp((now - started) / 230, 0, 1);
        shown = t === 1 ? target : target + (from - target) * (1 - t) ** 3;
      }
      const text = tempText(shown);
      if (tcDisplay.textContent !== text) tcDisplay.textContent = text;
      tcDisplay.parentElement.classList.toggle('pt-cold', shown > 0);
    }

    function render(now, animate) {
      if (dirty) {
        if (spectrumDirty) paintSpectrum();
        paintReadouts(now, animate);
        spectrumDirty = dirty = false;
      }
      if (!animate) shown = target;
      paintTemperature(now);
    }

    function schedule() {
      if (frame || !visible || document.hidden) return;
      frame = requestAnimationFrame(now => {
        frame = 0;
        render(now, !motion.matches);
        if (shown !== target) schedule();
      });
    }

    function syncVisibility() {
      if (!visible || document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else if (dirty || shown !== target) {
        schedule();
      }
    }

    function update(changedSpectrum, announce = true) {
      dirty = true;
      spectrumDirty ||= changedSpectrum;
      if (motion.matches && visible && !document.hidden) render(performance.now(), false);
      else schedule();
      if (announce) {
        clearTimeout(announcement);
        announcement = setTimeout(() => {
          if (dirty) return;
          status.textContent = `Coupling lambda ${result.lambda.toFixed(2)}. Estimated T c ${tempText(target)} kelvin.`;
        }, 250);
      }
    }

    function selectShape(index) {
      if (shape === index) return;
      shape = index;
      presets.forEach((button, i) => button.setAttribute('aria-pressed', String(i + 1 === shape)));
    }

    presets.forEach((button, i) => button.addEventListener('click', () => {
      if (drag) return;
      peaks = copyPeaks(i + 1);
      selectShape(i + 1);
      update(true);
    }));
    slider.addEventListener('input', () => update(false));

    function movePeak(i, energy, height, announce) {
      energy = clamp(energy, 8, 100);
      height = clamp(height, 0, HEIGHT_MAX);
      if (peaks[i].energy === energy && peaks[i].height === height) return;
      peaks[i].energy = energy;
      peaks[i].height = height;
      selectShape(-1);
      update(true, announce);
    }

    handles.forEach((handle, i) => {
      handle.addEventListener('keydown', event => {
        if (drag) return;
        const step = event.shiftKey ? 5 : 1;
        let {energy, height} = peaks[i];
        if (event.key === 'ArrowLeft') energy -= step;
        else if (event.key === 'ArrowRight') energy += step;
        else if (event.key === 'ArrowDown') height -= .01 * step;
        else if (event.key === 'ArrowUp') height += .01 * step;
        else return;
        event.preventDefault();
        movePeak(i, energy, height, true);
      });
      handle.addEventListener('pointerdown', event => {
        if (event.button !== 0 || drag) return;
        event.preventDefault();
        handle.focus({preventScroll: true});
        handle.setPointerCapture(event.pointerId);
        const {width, height} = plot.getBoundingClientRect();
        drag = {id: event.pointerId, peak: i, x: event.clientX, y: event.clientY, width, height,
          energy: peaks[i].energy, amplitude: peaks[i].height};
        handle.classList.add('pt-grabbed');
        update(true, false);
      });
      handle.addEventListener('pointermove', event => {
        if (drag?.id !== event.pointerId) return;
        movePeak(i, drag.energy + (event.clientX - drag.x) * 100 / drag.width,
          clamp(drag.amplitude - (event.clientY - drag.y) * scale / drag.height, 0, scale), false);
      });
      handle.addEventListener('lostpointercapture', event => {
        if (drag?.id !== event.pointerId) return;
        drag = null;
        handle.classList.remove('pt-grabbed');
        update(true);
      });
    });

    render(performance.now(), false);
    root.append(panel);
    root.classList.add('pt-mounted');
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        syncVisibility();
      }).observe(root);
    }
    document.addEventListener('visibilitychange', syncVisibility);
    motion.addEventListener('change', () => {
      if (visible && !document.hidden) render(performance.now(), !motion.matches);
    });
  }

  function init() {
    document.querySelectorAll('[data-v5="pairing-toy"]:not(.pt-mounted)').forEach(mount);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once: true});
  else init();
})();
