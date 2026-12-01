(() => {
  // Values are representative; pressure and definitions matter at some stops.
  const sun = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html';
  const nist = 'https://www.nist.gov/pml/owm/si-units-temperature';
  const cern = 'https://home.cern/science/engineering/cryogenics-low-temperatures-high-performance/';
  const landmarks = [
    { k: 15.71e6, name: 'Sun core', fact: 'Deep inside the Sun, hydrogen fuses into helium.', source: sun, detail: 'https://science.nasa.gov/sun/facts/' },
    { k: 2e6, name: 'Solar corona', fact: 'The Sun’s outer atmosphere can reach about 2 million kelvin, far hotter than its visible surface.', source: 'https://science.nasa.gov/sun/facts/' },
    { k: 5772, name: 'Sun surface', fact: 'This is the effective temperature of the visible surface, or photosphere.', source: sun },
    { k: 1443, name: 'Kīlauea lava', fact: 'Lava erupts from Kīlauea at about 1,170 °C.', source: 'https://www.usgs.gov/faqs/how-hot-a-hawaiian-volcano' },
    { k: 737, name: 'Surface of Venus', fact: 'The air at ground level on Venus averages about 464 °C.', source: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/venusfact.html' },
    { k: 373.15, name: 'Boiling water', fact: 'At standard atmospheric pressure, water boils at about 100 °C.', source: nist },
    { k: 293.15, name: 'Room temperature', fact: 'Here, room temperature means 20 °C, or a comfortable indoor day.', source: nist },
    { k: 194.65, name: 'Dry ice', fact: 'Solid carbon dioxide goes straight from solid to gas at atmospheric pressure.', source: 'https://hsrm.umn.edu/dry-ice' },
    { k: 93, name: 'YBCO', fact: 'This ceramic can become superconducting at a higher temperature than nitrogen boils.', source: 'https://www.aps.org/apsnews/2003/07/prl-top-ten-2' },
    { k: 77.4, name: 'Liquid nitrogen', fact: 'Nitrogen boils at about 77 K at atmospheric pressure.', source: 'https://ehs.lbl.gov/resource/esh-manual-pub-3000/ch29/#h.3rdcrjn' },
    { k: 4.2, name: 'Liquid helium', fact: 'Helium boils at about 4.2 K at atmospheric pressure.', source: cern },
    { k: 2.725, name: 'Cosmic microwave background', fact: 'The faint microwave glow across the sky is leftover light from the early universe.', source: 'https://science.nasa.gov/mission/cobe/science/' },
    { k: 1.9, name: 'Large Hadron Collider', fact: 'The magnets that steer particle beams at CERN run colder than the cosmic background.', source: cern },
    { k: 1, name: 'Boomerang Nebula', fact: 'Gas flowing away from its star expands fast enough to cool below the cosmic background.', source: 'https://public.nrao.edu/news/alma-reveals-coldest-place-in-the-universe/' },
    // The site brief authorizes the 10 mK biographical detail. The links document the equipment and temperature scale.
    { k: .01, name: 'Dilution refrigerator', fact: 'At Rigetti, Davis worked on cryogenic systems and qubit cabling down to about 10 mK.', source: 'https://bluefors.com/products/dilution-refrigerator-measurement-systems/ultra-compact-ld', detail: 'https://www.rigetti.com/what-we-build' },
    { k: 500e-12, name: 'MIT atom trap', fact: 'MIT confined sodium gas with magnetic fields to reach about 500 picokelvin.', source: 'https://news.mit.edu/2003/cooling-0917' },
    { k: 38e-12, name: 'Bremen drop tower', fact: 'A falling atomic cloud expanded so slowly it had an effective temperature of 38 picokelvin.', source: 'https://up2date.uni-bremen.de/en/article/explain-this-professor-the-coldest-place-in-the-universe' },
    { k: 9.7e-12, name: 'Tiangong cold atom lab', fact: 'In orbit, a rubidium cloud’s slow expansion corresponded to an effective temperature of 9.7 picokelvin.', source: 'https://english.cas.cn/newsroom/cas-in-media/202611/t20261106_1213502.shtml', detail: 'https://doi.org/10.1126/science.aea5324' },
  ];
  const room = landmarks.find(({ name }) => name === 'Room temperature').k;
  const background = landmarks.find(({ name }) => name === 'Cosmic microwave background').k;
  const comparisonSwitch = Math.sqrt(room * background);
  const rigetti = landmarks.find(({ name }) => name === 'Dilution refrigerator');
  const high = Math.log10(landmarks[0].k);
  const last = landmarks.at(-1);
  const fullSpan = high - Math.log10(last.k);
  const minSpan = .22;
  const stops = landmarks.map(({ k }) => high - Math.log10(k));
  const rigettiStop = stops[landmarks.indexOf(rigetti)];
  const kelvin = new Intl.NumberFormat('en', { maximumSignificantDigits: 3 });
  const ratios = new Intl.NumberFormat('en', { notation: 'compact', compactDisplay: 'long', maximumSignificantDigits: 2 });
  const superscript = (n) => String(n).replace(/[-0-9]/g, (c) => c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]);
  const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
  const formatKelvin = (k) => {
    if (k < .0001 || k >= 1e6) {
      const [mantissa, exponent] = Number(k.toPrecision(3)).toExponential().split('e');
      return `${mantissa} × 10${superscript(Number(exponent))} K`;
    }
    return `${k === background ? '2.725' : kelvin.format(k)} K`;
  };

  function compare(k) {
    const useRoom = k >= comparisonSwitch;
    const reference = useRoom ? room : background;
    const label = useRoom ? 'room temperature' : 'the microwave background of deep space';
    const ratio = k / reference;
    if (Math.abs(ratio - 1) < .01) return `About the same as ${label}.`;
    if (ratio > 1) return `About ${ratios.format(ratio)} times as warm as ${label}.`;
    return `${useRoom ? 'Room temperature' : 'The microwave background'} is about ${ratios.format(1 / ratio)} times this temperature on the scale.`;
  }

  function closestIndex(cursor) {
    let best = 0;
    while (best < stops.length - 1 && cursor > (stops[best] + stops[best + 1]) * .5) best++;
    return best;
  }

  function mount(root, id) {
    const hintId = `cold-scale-hint-${id}`;
    root.innerHTML = `
      <figure class="cs-panel" aria-label="Cold scale">
        <div class="cs-readout">
          <div>
            <p class="cs-kicker">Cursor temperature</p>
            <span class="cs-value"></span>
            <p class="cs-comparison"></p>
          </div>
          <div class="cs-factstage">
            <p class="cs-kicker">Nearest landmark</p>
            <div aria-live="polite" aria-atomic="true">
              <h3 class="cs-landmark"></h3>
              <p class="cs-fact"></p>
            </div>
            <a class="cs-source" target="_blank" rel="noreferrer">Source <span aria-hidden="true">&nbsp;↗</span></a>
          </div>
        </div>
        <div class="cs-chart">
          <div class="cs-poles" aria-hidden="true"><span>Warmer</span><span class="cs-step"></span><span>Colder</span></div>
          <div class="cs-slider" tabindex="0" role="slider" aria-label="Temperature along the cold scale" aria-describedby="${hintId}" aria-valuemin="0" aria-valuemax="100">
            <svg role="img" aria-label="Logarithmic temperature ruler, hotter on the left and colder on the right" viewBox="0 0 400 94" preserveAspectRatio="none">
              <g class="cs-scale"></g>
              <circle class="cs-nearest" cx="0" cy="46" r="8"/>
              <path class="cs-needle" d="M-5 11H5L.6 17V62H-.6V17Z"/>
            </svg>
          </div>
        </div>
        <div class="cs-actions">
          <div class="cs-buttons" role="group" aria-label="Step between landmarks">
            <button class="cs-warmer" type="button"><span aria-hidden="true">← </span>Warmer</button>
            <button class="cs-colder" type="button">Colder<span aria-hidden="true"> →</span></button>
          </div>
          <div class="cs-buttons" role="group" aria-label="Zoom the ruler">
            <button class="cs-zoom-in" type="button" aria-label="Zoom in">+ Zoom</button>
            <button class="cs-zoom-out" type="button" aria-label="Zoom out">− Zoom</button>
            <button class="cs-all" type="button">Full scale</button>
          </div>
          <button class="cs-rigetti" type="button">Rigetti · 10 mK</button>
        </div>
        <figcaption><span>Illustration · Temperature on a logarithmic scale.</span><span id="${hintId}">Drag, scroll over the ruler, or use arrow keys. Zoom with + and −.</span></figcaption>
      </figure>`;

    const get = (suffix) => root.querySelector(`.cs-${suffix}`);
    const slider = get('slider');
    const svg = slider.firstElementChild;
    const scale = get('scale');
    const needle = get('needle');
    const ring = get('nearest');
    const value = get('value');
    const comparison = get('comparison');
    const title = get('landmark');
    const fact = get('fact');
    const source = get('source');
    const step = get('step');
    const warmer = get('warmer');
    const colder = get('colder');
    const zoomIn = get('zoom-in');
    const zoomOut = get('zoom-out');
    const all = get('all');
    const inset = 17;
    let width = slider.clientWidth || 400;
    let cursor = rigettiStop;
    let left = 0;
    let span = fullSpan;
    let scaleDirty = true;
    let previous = -1;
    let visible = true;
    let frame = 0;
    let pointer = null;
    const xAt = (stop) => inset + (stop - left) * (width - 2 * inset) / span;
    const inView = (stop) => stop >= left - 1e-9 && stop <= left + span + 1e-9;

    function drawScale() {
      let major = '';
      let minor = '';
      let labels = '';
      const interval = Math.max(1, Math.ceil(span * 74 / (width - 2 * inset)));
      const low = Math.floor(high - left - span);
      const top = Math.ceil(high - left);
      for (let exponent = low; exponent <= top; exponent++) {
        for (let multiple = 1; multiple <= 9; multiple++) {
          const stop = high - exponent - Math.log10(multiple);
          if (!inView(stop)) continue;
          const x = xAt(stop).toFixed(2);
          if (multiple === 1) {
            major += `M${x} 31V61`;
            if (exponent % interval === 0 && x >= 36 && x <= width - 36) {
              const label = exponent === 0 ? '1 K' : `10${superscript(exponent)} K`;
              labels += `<text class="cs-tick-label" x="${x}" y="81" text-anchor="middle">${label}</text>`;
            }
          } else if (width / span > 57 || multiple === 2 || multiple === 5) {
            minor += `M${x} 41V53`;
          }
        }
      }
      const dots = stops.map((stop, index) => {
        if (!inView(stop)) return '';
        const x = xAt(stop).toFixed(2);
        return landmarks[index] === rigetti
          ? `<path class="cs-dot-rigetti" transform="translate(${x} 46)" d="M0-5L5 0 0 5-5 0Z"/>`
          : `<circle class="cs-dot" cx="${x}" cy="46" r="2.65"/>`;
      }).join('');
      svg.setAttribute('viewBox', `0 0 ${width} 94`);
      scale.innerHTML = `<path class="cs-ruler" d="M${inset} 46H${width - inset}${minor}"/><path class="cs-tick-major" d="${major}"/>${labels}${dots}`;
      step.textContent = span === fullSpan ? 'Full range' : `${kelvin.format(span)} ${span === 1 ? 'decade' : 'decades'} wide`;
      zoomIn.setAttribute('aria-disabled', String(span === minSpan));
      zoomOut.setAttribute('aria-disabled', String(span === fullSpan));
      all.setAttribute('aria-disabled', String(span === fullSpan));
      scaleDirty = false;
    }

    function draw() {
      frame = 0;
      if (scaleDirty) drawScale();
      const index = closestIndex(cursor);
      const landmark = landmarks[index];
      const k = cursor === stops[index] ? landmark.k : 10 ** (high - cursor);
      const label = formatKelvin(k);
      needle.setAttribute('transform', `translate(${xAt(cursor)} 0)`);
      ring.setAttribute('visibility', inView(stops[index]) ? 'visible' : 'hidden');
      ring.setAttribute('cx', xAt(stops[index]));
      value.textContent = label;
      comparison.textContent = compare(k);
      slider.setAttribute('aria-valuenow', (cursor / fullSpan * 100).toFixed(2));
      slider.setAttribute('aria-valuetext', `${label}; nearest landmark: ${landmark.name}`);
      warmer.setAttribute('aria-disabled', String(cursor === 0));
      colder.setAttribute('aria-disabled', String(cursor === fullSpan));
      if (index === previous) return;
      previous = index;
      title.textContent = landmark.name;
      fact.textContent = landmark.fact;
      source.href = landmark.source;
      source.setAttribute('aria-label', `Source for ${landmark.name} (opens in a new tab)`);
    }

    function schedule() {
      if (visible && !document.hidden && !frame) frame = requestAnimationFrame(draw);
    }

    function pause() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    }

    function setCursor(next, follow = true) {
      cursor = clamp(next, 0, fullSpan);
      if (follow) {
        const edge = span * .08;
        const minimum = left + edge;
        const maximum = left + span - edge;
        if (cursor < minimum || cursor > maximum) {
          const view = clamp(cursor - (cursor < minimum ? edge : span - edge), 0, fullSpan - span);
          if (view !== left) {
            left = view;
            scaleDirty = true;
          }
        }
      }
      schedule();
    }

    function stepLandmark(direction) {
      if (direction > 0) setCursor(stops.find((stop) => stop > cursor + 1e-9) ?? fullSpan);
      else setCursor(stops.findLast((stop) => stop < cursor - 1e-9) ?? 0);
    }

    function zoomTo(nextSpan) {
      const next = clamp(nextSpan, minSpan, fullSpan);
      if (next === span) return;
      const fraction = (cursor - left) / span;
      span = next;
      left = clamp(cursor - span * fraction, 0, fullSpan - span);
      scaleDirty = true;
      schedule();
    }

    warmer.addEventListener('click', () => stepLandmark(-1));
    colder.addEventListener('click', () => stepLandmark(1));
    zoomIn.addEventListener('click', () => zoomTo(span / 2.5));
    zoomOut.addEventListener('click', () => zoomTo(span * 2.5));
    all.addEventListener('click', () => zoomTo(fullSpan));
    get('rigetti').addEventListener('click', () => setCursor(rigettiStop));

    slider.addEventListener('keydown', (event) => {
      switch (event.key) {
        case 'ArrowLeft': case 'ArrowDown': stepLandmark(-1); break;
        case 'ArrowRight': case 'ArrowUp': stepLandmark(1); break;
        case 'Home': setCursor(0); break;
        case 'End': setCursor(fullSpan); break;
        case '+': case '=': zoomTo(span / 2.5); break;
        case '-': zoomTo(span * 2.5); break;
        default: return;
      }
      event.preventDefault();
    });

    function scrub(clientX, snap) {
      const unitsPerPixel = span / Math.max(1, pointer.bounds.width - 2 * inset);
      const position = left + clamp((clientX - pointer.bounds.left - inset) * unitsPerPixel, 0, span);
      const nearest = stops[closestIndex(position)];
      setCursor(snap && inView(nearest) && Math.abs(nearest - position) <= unitsPerPixel * 4 ? nearest : position, false);
    }

    slider.addEventListener('pointerdown', (event) => {
      if (pointer || event.button !== 0 || !event.isPrimary) return;
      const direct = event.pointerType !== 'touch';
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, bounds: slider.getBoundingClientRect(), moving: direct };
      slider.setPointerCapture(pointer.id);
      if (direct) {
        slider.focus({ preventScroll: true });
        scrub(event.clientX, true);
      }
    });
    slider.addEventListener('pointermove', (event) => {
      if (pointer?.id !== event.pointerId) return;
      if (!pointer.moving) {
        const dx = Math.abs(event.clientX - pointer.x);
        const dy = Math.abs(event.clientY - pointer.y);
        if (dx < 6 || dx <= dy) return;
        pointer.moving = true;
      }
      scrub(event.clientX, false);
    });
    slider.addEventListener('pointerup', (event) => {
      if (pointer?.id !== event.pointerId) return;
      if (pointer.moving || Math.abs(event.clientY - pointer.y) < 6) scrub(event.clientX, true);
      pointer = null;
    });
    const release = (event) => { if (pointer?.id === event.pointerId) pointer = null; };
    slider.addEventListener('pointercancel', release);
    slider.addEventListener('lostpointercapture', release);
    const touchOnly = matchMedia('(hover: none) and (pointer: coarse)');
    slider.addEventListener('wheel', (event) => {
      if (touchOnly.matches || event.ctrlKey || !event.cancelable || !(slider.matches(':hover') || root.contains(document.activeElement))) return;
      const amount = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      const pixels = amount * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? width : 1);
      const next = clamp(cursor + clamp(pixels / width, -.8, .8) * span * .36, 0, fullSpan);
      if (next === cursor) return;
      event.preventDefault();
      setCursor(next);
    }, { passive: false });

    new ResizeObserver(([entry]) => {
      const resized = entry.contentRect.width;
      if (resized === width || !resized) return;
      width = resized;
      scaleDirty = true;
      schedule();
    }).observe(slider);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) schedule();
      else pause();
    }).observe(root);
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else schedule(); });
    // The ruler draws on input only. No idle animation, including in reduced motion.
    draw();
  }

  function init() { document.querySelectorAll('[data-v6="cold-scale"]').forEach(mount); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
