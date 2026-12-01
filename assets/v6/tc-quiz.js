(() => {
  'use strict';

  const earlyHistory = 'https://english.ihep.cas.cn/nw/iitm/201104/t20110425_298253.html';
  const appliedHistory = 'https://fs.magnet.fsu.edu/~lee/lee-superconductor-history.htm';
  const referenceTable = 'https://openstax.org/books/university-physics-volume-2/pages/9-6-superconductors';
  const magLab = 'https://nationalmaglab.org/magnet-academy/read-science-stories/science-simplified/high-temperature-superconductors/';
  const materials = [
    {
      name: 'Mercury', formula: 'Hg', family: 'Element', tc: 4.2, year: 1911,
      hint: 'The first clue came from a frozen wire in Leiden.',
      story: 'Kamerlingh Onnes and his team observed mercury’s resistance vanish after cooling it with liquid helium.',
      sources: [earlyHistory, referenceTable]
    },
    {
      name: 'Tin', formula: 'Sn', family: 'Element', tc: 3.7, year: 1912,
      hint: 'One of the first metals found to superconduct after mercury.',
      story: 'Tin and lead let the Leiden team swap fragile glass capillaries for coils of wire.',
      sources: [earlyHistory, referenceTable]
    },
    {
      name: 'Lead', formula: 'Pb', family: 'Element', tc: 7.2, year: 1912,
      hint: 'A heavy metal from the early Leiden experiments.',
      story: 'Its superconducting transition was warmer than both mercury’s and tin’s.',
      sources: [earlyHistory, referenceTable]
    },
    {
      name: 'Niobium', formula: 'Nb', family: 'Element', tc: 9.2, year: 1930,
      hint: 'The pure metal, not one of its alloys.',
      story: 'In particle accelerators, superconducting niobium cavities help give the beam its energy.',
      sources: [appliedHistory,
        'https://pip2.fnal.gov/how-it-works/superconducting-radio-frequency-technology/']
    },
    {
      name: 'Niobium titanium', formula: 'NbTi', family: 'Alloy', tc: 10, year: 1962, milestone: 'Magnet milestone',
      hint: 'Think bendable wire for strong magnets.',
      story: 'Tc varies with the mix. This flexible alloy became a staple of MRI magnets.',
      sources: [referenceTable, appliedHistory, 'https://en.wikipedia.org/wiki/Niobium%E2%80%93titanium',
        'https://history.aip.org/ead/20150500.html']
    },
    {
      name: 'Niobium tin', formula: 'Nb₃Sn', family: 'Intermetallic', tc: 18, year: 1954,
      hint: 'Harder to work with than niobium titanium, but stronger in high fields.',
      story: 'ITER uses this compound in magnets designed to confine plasma.',
      sources: [referenceTable, 'https://www.osti.gov/biblio/1843251',
        'https://www.iter.org/node/20687/how-niobium-tin-came-out-niche']
    },
    {
      name: 'Magnesium diboride', formula: 'MgB₂', family: 'Boride', tc: 39, year: 2001,
      hint: 'A simple compound of magnesium and boron.',
      story: 'Its transition was unusually warm for a superconductor that isn’t a copper oxide.',
      sources: [magLab, 'https://www.nature.com/articles/35065039']
    },
    {
      name: 'YBCO', formula: 'YBa₂Cu₃O₇₋δ', family: 'Cuprate', tc: 93, year: 1987,
      hint: 'A ceramic containing yttrium, barium and copper oxide.',
      story: 'It was the first confirmed superconductor to work above liquid nitrogen’s boiling point.',
      sources: ['https://ethw.org/Milestones:Superconductivity_at_93_Kelvin,_1987',
        'https://physics.aps.org/articles/v19/37']
    },
    {
      name: 'Fluorine-doped LaFeAsO', formula: 'LaFeAsO:F', family: 'Iron-based', tc: 26, year: 2008,
      hint: 'Iron and arsenic share a layer in this material.',
      story: 'The team was looking for materials for transparent electronics when it found this superconductor.',
      sources: ['https://physicstoday.aip.org/features/iron-based-superconductors']
    },
    {
      name: 'Hg-1223', formula: 'HgBa₂Ca₂Cu₃O₈₊δ', family: 'Cuprate · 1993 ambient-pressure result', tc: 133, year: 1993,
      hint: 'Mercury returns, this time in a layered copper oxide.',
      story: 'The original samples reached about 133 K at ambient pressure without a pressure quench.',
      sources: ['https://physics.aps.org/articles/v19/37']
    }
  ];

  const MIN = 0.1;
  const MAX = 300;
  const STEPS = 1000;
  const ROUNDS = 5;
  const POINTS = 100;
  const LOG_SPAN = Math.log(MAX / MIN);
  const position = kelvin => STEPS * Math.log(kelvin / MIN) / LOG_SPAN;
  const number = new Intl.NumberFormat('en', {maximumSignificantDigits: 3});
  const start = Math.round(position(10));
  // Normal boiling points at atmospheric pressure, rounded to the display precision:
  // https://ehs.lbl.gov/resource/esh-manual-pub-3000/ch29
  const cryogens = [{name: 'Helium', kelvin: 4.2}, {name: 'Nitrogen', kelvin: 77}];
  const ticks = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 300];
  const tickPath = ticks.map(k => {
    const x = position(k);
    return `M${x} 30v${[MIN, 1, 10, 100, MAX].includes(k) ? 12 : 6}`;
  }).join(' ');
  const landmarkPath = cryogens.map(({kelvin}) => `M${position(kelvin)} 8V30`).join(' ');
  let mountCount = 0;

  function deal() {
    const deck = materials.slice();
    for (let i = 0; i < ROUNDS; i++) {
      const j = i + Math.floor(Math.random() * (deck.length - i));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck.slice(0, ROUNDS);
  }

  function mount(root) {
    const id = `tq-${++mountCount}`;
    const panel = document.createElement('section');
    panel.className = 'tq-panel';
    panel.setAttribute('aria-labelledby', `${id}-title`);
    panel.innerHTML = `
      <header class="tq-head">
        <div>
          <p class="tq-tag">The temperature game</p>
          <h3 id="${id}-title" class="tq-title">Guess the Tc</h3>
        </div>
        <div class="tq-progress">
          <p class="tq-round"></p>
          <div class="tq-steps" aria-hidden="true">${'<span></span>'.repeat(ROUNDS)}</div>
        </div>
        <p class="tq-caption">Estimate: When does this material start superconducting?</p>
      </header>
      <div class="tq-specimen">
        <div>
          <p class="tq-material"></p>
          <h4 id="${id}-name" class="tq-name"></h4>
          <p id="${id}-hint" class="tq-hint"></p>
        </div>
        <div class="tq-readout">
          <label for="${id}-guess" class="tq-guess-label">Your guess</label>
          <p class="tq-temperature" aria-hidden="true"><span class="tq-guess"></span> <span class="tq-unit">K</span></p>
        </div>
      </div>
      <div class="tq-scale">
        <div class="tq-landmarks" aria-hidden="true">
          ${cryogens.map(({name, kelvin}) => `<span style="--tq-x:${position(kelvin) / 10}%">${name}<b>${kelvin} K</b></span>`).join('')}
        </div>
        <div class="tq-axis">
          <div class="tq-axis-inset" aria-hidden="true">
            <svg viewBox="0 0 ${STEPS} 60" preserveAspectRatio="none" width="100%" height="60" focusable="false">
              <path class="tq-track" d="M0 30H${STEPS} ${tickPath}" />
              <path class="tq-ticks" d="${landmarkPath}" />
              <path class="tq-fill" />
            </svg>
            <span class="tq-marker" hidden></span>
          </div>
          <input class="tq-range" id="${id}-guess" type="range" min="0" max="${STEPS}" step="1"
            aria-describedby="${id}-name ${id}-hint ${id}-scale">
        </div>
        <p class="tq-labels" aria-hidden="true"><span>${MIN} K</span><span>Log scale</span><span>${MAX} K</span></p>
        <p class="tq-sr-only" id="${id}-scale">Log scale, ${MIN} to ${MAX} kelvin. Boiling points at atmospheric pressure:
          ${cryogens.map(({name, kelvin}) => `${name}, ${kelvin} kelvin`).join('; ')}.</p>
      </div>
      <div class="tq-foot">
        <div class="tq-feedback" aria-live="polite" aria-atomic="true">
          <p class="tq-guide">A guess twice as high or half as high earns 50 of 100 points.</p>
          <div class="tq-reveal" hidden>
            <p class="tq-result-line"><strong class="tq-answer"></strong><span class="tq-year"></span><b class="tq-points"></b></p>
            <p class="tq-story"></p>
          </div>
          <div class="tq-final" hidden>
            <p class="tq-result-line"><strong class="tq-total"></strong><b class="tq-rating"></b></p>
            <p>Five guesses logged. Try another set?</p>
          </div>
        </div>
        <button class="tq-action" type="button">Lock in guess</button>
      </div>`;

    const get = selector => panel.querySelector(`.tq-${selector}`);
    const roundLabel = get('round');
    const steps = panel.querySelectorAll('.tq-steps span');
    const category = get('material');
    const name = get('name');
    const hint = get('hint');
    const readout = get('guess');
    const fill = get('fill');
    const marker = get('marker');
    const slider = get('range');
    const guide = get('guide');
    const reveal = get('reveal');
    const answer = get('answer');
    const year = get('year');
    const points = get('points');
    const story = get('story');
    const final = get('final');
    const finalScore = get('total');
    const rating = get('rating');
    const button = get('action');
    let deck = deal();
    let round = 0;
    let total = 0;
    let stage = 'guess';
    let guess;

    // The SVG is just a ruler. All drawing is event-driven, with no animation loop.
    function showGuess() {
      const step = slider.valueAsNumber;
      guess = MIN * Math.exp(LOG_SPAN * step / STEPS);
      const display = number.format(guess);
      readout.textContent = display;
      slider.setAttribute('aria-valuetext', `${display} kelvin`);
      fill.setAttribute('d', `M0 30H${step}`);
    }

    function showRound() {
      const material = deck[round];
      stage = 'guess';
      roundLabel.textContent = `Round ${round + 1} of ${ROUNDS}`;
      steps.forEach((step, index) => {
        step.dataset.state = index < round ? 'done' : index === round ? 'current' : 'upcoming';
      });
      category.textContent = `${material.formula} · ${material.family}`;
      name.textContent = material.name;
      hint.textContent = material.hint;
      marker.hidden = reveal.hidden = final.hidden = true;
      guide.hidden = false;
      slider.disabled = false;
      slider.value = start;
      showGuess();
      button.textContent = 'Lock in guess';
    }

    function submitGuess() {
      const material = deck[round];
      // Equal ratios above or below the answer lose equal points.
      const distance = Math.abs(Math.log(guess / material.tc));
      const score = Math.round(POINTS * Math.exp(-distance));
      total += score;
      stage = 'reveal';
      steps[round].dataset.state = 'done';
      slider.disabled = true;
      marker.style.setProperty('--tq-x', `${position(material.tc) / 10}%`);
      marker.hidden = false;
      answer.textContent = `Tc ≈ ${material.tc} K`;
      year.textContent = `${material.milestone || 'Discovered'}: ${material.year}`;
      points.textContent = `+${score} pts`;
      story.textContent = material.story;
      guide.hidden = true;
      reveal.hidden = false;
      button.textContent = round + 1 === ROUNDS ? 'See final score' : 'Next round';
    }

    function showFinal() {
      stage = 'final';
      const maxScore = ROUNDS * POINTS;
      const fraction = total / maxScore;
      roundLabel.textContent = `${ROUNDS} rounds complete`;
      finalScore.textContent = `Score: ${total} / ${maxScore}`;
      rating.textContent = fraction >= 0.9 ? 'Human thermometer' : fraction >= 0.7 ? 'Cryostat whisperer' :
        fraction >= 0.4 ? 'Cold on the trail' : 'Still warming up';
      reveal.hidden = true;
      final.hidden = false;
      button.textContent = 'Play again';
    }

    slider.addEventListener('input', showGuess);
    button.addEventListener('click', () => {
      if (stage === 'guess') submitGuess();
      else if (stage === 'reveal' && round + 1 === ROUNDS) showFinal();
      else {
        if (stage === 'final') {
          deck = deal();
          round = total = 0;
        } else round++;
        showRound();
        slider.focus({preventScroll: true});
      }
    });
    showRound();
    root.classList.add('tq-mounted');
    root.replaceChildren(panel);
  }

  function init() {
    document.querySelectorAll('[data-v6="tc-quiz"]:not(.tq-mounted)').forEach(mount);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once: true});
  else init();
})();
