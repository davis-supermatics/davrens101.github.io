(() => {
  'use strict';

  // Source: gh search prs --author davrens101 --merged --limit 100 --json repository,title,url
  // Each entry is [owner/repository, [[PR number, PR title], ...]].
  const catalog = {
    science: [
      ["dkriegner/xrayutilities",[[254,"Preserve ionic scattering factors in mixed-valence crystals"],[253,"Preserve atomic scattering array shapes and support strided inputs"],[252,"Align smoothed monitor values with scan points"],[251,"Fix Gaussian and pseudo-Voigt Jacobians at zero amplitude"],[250,"Count the shared TwoGauss2d background only once"],[249,"Fix physical coordinates in truncated peak width estimates"]]],
      ["openmc-dev/openmc",[[4221,"Fix error message in EnergyFunctionFilter for cubic interpolation"],[4220,"Ensure float dtype for reference_vwu in PolarAzimuthal"],[4219,"Fix default origin handling in SphericalIndependent.from_xml_element"]]],
      ["PlasmaControl/DESC",[[2400,"Preserve caller parameter dictionaries during coil evaluation"],[2395,"Fix Curve.rotmat setter for list input and invalid shapes"]]],
      ["rdkit/rdkit",[[9792,"Fix overly broad donor SMARTS in the pharmacophore tutorial"],[9783,"Fix H-bond acceptor definitions for N atoms in BaseFeatures.fdef (#9770)"]]],
      ["fusion-energy/openmc-plasma-source",[[145,"Ignore zero-fraction fuel components when determining reactions"]]],
      ["jupytext/jupytext",[[1686,"Read pyproject configuration as UTF-8 during discovery"]]],
      ["lab-cosmo/torch-pme",[[227,"Preserve slab-correction energies and forces under cell rotation"]]],
      ["phonopy/phonopy",[[1078,"Fix atom-projected moment normalization for frequency windows"]]],
      ["plotly/plotly.js",[[8160,"Fix tick prefixes and suffixes with explicit tick values"]]],
      ["proximafusion/constellaration",[[140,"Use rotational-transform magnitude consistently in optimization runners"]]],
      ["scikit-rf/scikit-rf",[[1470,"Respect scattering-wave definitions in physical two-port conversions"]]],
      ["the-dual-space/pymoo",[[818,"fix(constraints): respect append flag in ConstraintsAsObjective.pareto_front"]]],
      ["vacanza/holidays",[[4086,"Fix fullwidth parentheses in observed estimated labels"]]],
      ["WMD-group/SMACT",[[688,"fix(screening): handle fractional stoichiometry in smact_validity"]]]
    ],
    learning: [
      ["ACEsuit/mace",[[1800,"Convert atomic references before subtracting node energies"],[1799,"Include pair repulsion in PolarMACE energy, forces and stress"],[1798,"Fix learned-interaction omission in EnergyDipolesMACE node energies"]]],
      ["emdgroup/baybe",[[959,"Fix pending experiment exclusion in discrete recommendations"],[958,"Fix BoTorch recommendations with named candidate indices"],[956,"Fix desirability posterior offsets for minimized targets"]]],
      ["GFNOrg/torchgfn",[[537,"Pad extended backward trajectories with initial states"],[536,"Fix geometric SubTB normalization at unit discount"],[535,"Fix backward probabilities and gradients for resumed trajectories"]]],
      ["mlfoundations/open_clip",[[1246,"fix(transform): don't treat scalar mean/std of 0 as unset in image_transform"],[1244,"fix(tokenizer): support single string input in mask tokenization functions"],[1243,"fix(loss): accept logit_bias in DistillClipLoss.forward"]]],
      ["CederGroupHub/chgnet",[[256,"Preserve best-validation model weights during later training"],[255,"Fix empty missing-label losses and valid-energy MAE weighting"]]],
      ["experimental-design/bofire",[[856,"Fix NChooseK residuals for mixed experiment tables and labelled rows"],[854,"Fix sigmoid objective gradients during acquisition optimization"]]],
      ["lucidrains/titans-pytorch",[[68,"Preserve neural-memory retrieval across partial chunk continuations"],[67,"Preserve storage masks across cached neural-memory chunks"]]],
      ["orbital-materials/orb-models",[[181,"Avoid NaN stress gradients for zero-volume molecular cells"],[180,"Use positive cell volume for ZBL virial stress"]]],
      ["atomistic-machine-learning/schnetpack",[[818,"Fix stress normalization for left-handed cells"]]],
      ["facebookresearch/fairchem",[[2272,"Preserve autograd graphs for UMA Hessian inference and training"]]],
      ["huggingface/sentence-transformers",[[4334,"Ensure non-negative distances and zero diagonal in cosine_distance"]]],
      ["kohya-ss/sd-scripts",[[2486,"fix(anima): infer DiT block count from checkpoint"]]],
      ["lucidrains/vector-quantize-pytorch",[[278,"Project decoded VQ codes along the feature axis for channel-first layouts"]]],
      ["MDIL-SNU/SevenNet",[[335,"Preserve learned predictions in single-modality conversion"]]],
      ["nltk/nltk",[[4022,"Avoid ZeroDivisionError on empty sets in jaccard_distance and masi_distance"]]],
      ["NVIDIA/earth2studio",[[1342,"Fix coordinate roll direction in map_coords"]]],
      ["PythonOT/POT",[[922,"[MRG] Preserve weights when sorting semidiscrete circle samples"]]]
    ],
    quantum: [
      ["qiboteam/qibo",[[2098,"Implement _dagger for iSWAP gate"],[2097,"Fix from_qasm parsing for iswap gate"],[2096,"Fix `dagger` implementation for `DEUTSCH` gate"]]],
      ["sqdlab/SQDMetal",[[94,"Correct the transmon Josephson-to-charging energy ratio"],[92,"Return physical values from lumped LC resonators"],[91,"Fix metre suffix conversion in length values"]]],
      ["amazon-braket/amazon-braket-sdk-python",[[1376,"fix: match controlled PhaseShift with CPhaseShift in noise models"]]],
      ["jcmgray/quimb",[[436,"Respect tol parameter in decomp print mode"]]],
      ["pasqal-io/Pulser",[[1174,"Evaluate XY SLM mask release independently of sampling grid"]]],
      ["Quandela/Perceval",[[801,"Preserve ket and bra order in density matrix text"]]],
      ["Quantinuum/qujax",[[140,"Handle None parameter indices before JAX array conversion"]]],
      ["qutip/qutip-qip",[[438,"Fix TOFFOLI decomposition in QubitCircuit.resolve_gates"]]],
      ["unitaryfoundation/mitiq",[[3180,"Fix empty observable expectation in executor and numpy.reshape argument"]]]
    ]
  };

  const fields = [
    ['science', 'Scientific computing & tools', 'Science & tools'],
    ['learning', 'Machine learning', 'Machine learning'],
    ['quantum', 'Quantum', 'Quantum'],
  ];

  const layouts = {
    wide: {
      science: {"label":[0.028,0.035],"box":[0.045,0.15,0.44,0.92],"points":[[0.43,0.52],[0.75,0.63],[0.58,0.22],[0.27,0.3],[0.08,0.58],[0.14,0.13],[0.65,0.45],[0.83,0.17],[0.92,0.36],[0.82,0.85],[0.58,0.93],[0.29,0.87],[0.12,0.77],[0.04,0.36]]},
      learning: {"label":[0.52,0.035],"box":[0.52,0.145,0.95,0.55],"points":[[0.44,0.47],[0.69,0.48],[0.17,0.37],[0.88,0.77],[0.32,0.12],[0.71,0.08],[0.94,0.25],[0.37,0.8],[0.58,0.89],[0.08,0.13],[0.09,0.83],[0.22,0.64],[0.53,0.19],[0.83,0.55],[1,0.53],[0.8,0.96],[0.025,0.58]]},
      quantum: {"label":[0.52,0.62],"box":[0.52,0.744,0.95,0.942],"points":[[0.42,0.57],[0.69,0.54],[0.06,0.3],[0.22,0.76],[0.84,0.93],[0.56,0.01],[0.88,0.22],[0.29,0.07],[1,0.57]]}
    },
    compact: {
      science: {"label":[0.045,0.026],"box":[0.04,0.105,0.96,0.31],"points":[[0.36,0.48],[0.65,0.46],[0.19,0.83],[0.78,0.89],[0.075,0.45],[0.22,0.04],[0.55,0.93],[0.68,0.01],[0.92,0.43],[0.88,0.08],[0.4,0.01],[0.075,0.94],[0.51,0.44],[0.33,0.92]]},
      learning: {"label":[0.045,0.369],"box":[0.04,0.452,0.96,0.666],"points":[[0.45,0.51],[0.66,0.48],[0.19,0.48],[0.84,0.92],[0.32,0.03],[0.69,0.025],[0.925,0.09],[0.34,0.97],[0.55,0.95],[0.09,0.09],[0.09,0.88],[0.225,0.91],[0.51,0.035],[0.82,0.46],[0.95,0.54],[0.7,0.98],[0.305,0.53]]},
      quantum: {"label":[0.045,0.725],"box":[0.04,0.807,0.96,0.941],"points":[[0.45,0.63],[0.67,0.62],[0.075,0.33],[0.22,0.87],[0.85,0.945],[0.54,0.02],[0.83,0.03],[0.285,0.04],[0.945,0.59]]}
    }
  };

  const tau = Math.PI * 2;
  let nextAtlas = 0;
  const countPRs = repos => repos.reduce((total, [, prs]) => total + prs.length, 0);

  function connect(stars) {
    // Trace each field with a minimum spanning tree, then close its two shortest loops.
    const remaining = [...stars];
    const tree = [remaining.shift()];
    const edges = [];
    const distance2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
    while (remaining.length) {
      let dist = Infinity, from, to;
      for (const a of tree) {
        for (let i = 0; i < remaining.length; i++) {
          const d = distance2(a, remaining[i]);
          if (d < dist) { dist = d; from = a; to = i; }
        }
      }
      const [b] = remaining.splice(to, 1);
      edges.push([from, b]);
      tree.push(b);
    }
    const alternatives = [];
    for (let i = 0; i < stars.length; i++) {
      const a = stars[i];
      for (let j = i + 1; j < stars.length; j++) {
        const b = stars[j];
        if (!edges.some(([p, q]) => (p === a && q === b) || (p === b && q === a))) {
          alternatives.push([a, b, distance2(a, b)]);
        }
      }
    }
    alternatives.sort((a, b) => a[2] - b[2]);
    return edges.concat(alternatives.slice(0, 2));
  }

  function mount(root) {
    if (root.hasAttribute('data-oss-ready')) return;
    const panel = document.createElement('div');
    panel.className = 'oss-atlas';
    panel.innerHTML = `
      <header class="oss-head">
        <div>
          <p class="oss-kicker"><span class="oss-index">05</span> Contribution atlas</p>
          <h3 class="oss-total"></h3>
        </div>
        <div class="oss-signpost" aria-hidden="true">
          <p class="oss-kicker">Upstream / field map</p>
          <p class="oss-instructions">Stars: repos · Moons: merged PRs</p>
        </div>
      </header>
      <div class="oss-map">
        <canvas role="img" aria-label="Star map of open-source contributions. Each star is one upstream repository, sized by merged pull requests. Each moon is one merged pull request. The three fields are scientific computing and tools, machine learning, and quantum."></canvas>
        <div class="oss-targets" role="group" aria-label="Explore repositories. Tab through stars, or press Enter on a star to visit its pull request links."></div>
      </div>
      <div class="oss-dock" role="region" aria-label="Repository details">
        <div class="oss-idle">
          <p class="oss-kicker">How to read the map</p>
          <svg class="oss-schematic" viewBox="0 0 92 62" aria-hidden="true">
            <circle cx="44" cy="32" r="23" fill="none" stroke="currentColor" opacity=".36" stroke-dasharray="1 3"/>
            <circle cx="44" cy="32" r="15" fill="none" stroke="currentColor" opacity=".51"/>
            <path d="M4 32h18m45 0h20M44 2v7m0 47v5M44 24v16m-8-8h16" stroke="currentColor" opacity=".7"/>
            <circle cx="44" cy="32" r="3.8" fill="currentColor"/><circle cx="34" cy="21" r="2" fill="currentColor"/><circle cx="58" cy="37" r="1.6" fill="currentColor"/>
          </svg>
          <p>One star per repository. One moon per merged pull request. Select a star to read the patches.</p>
        </div>
        <div class="oss-record" hidden>
          <p class="oss-kicker">Repository / selected</p>
          <p class="oss-dock-title"></p>
          <p class="oss-meta"></p>
          <ul class="oss-prs"></ul>
          <button class="oss-dismiss" aria-label="Close repository details" type="button">×</button>
        </div>
      </div>
      <ul class="oss-legend" aria-label="Merged pull requests by field"></ul>`;

    const q = selector => panel.querySelector(selector);
    const map = q('.oss-map'), canvas = q('canvas'), targets = q('.oss-targets');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dock = q('.oss-dock'), record = q('.oss-record'), idle = q('.oss-idle');
    const title = q('.oss-dock-title'), meta = q('.oss-meta'), list = q('.oss-prs');
    const legend = q('.oss-legend');
    dock.id = 'oss-dock-' + ++nextAtlas;
    const total = q('.oss-total');
    const repos = Object.values(catalog).flat();
    const count = countPRs(repos);
    total.innerHTML = '<b>' + count + '</b> merged pull requests <span class="oss-total-trail">across <b>' + repos.length + '</b> repositories</span>';

    let preview = null, pinned = null, current = null, dismissTimer = 0, suppressFocus = false;
    let frame = 0, time = 0, last = 0, width = 0, height = 0, compact = false, visible = false;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const groups = fields.map(([key, label, short], index) => {
      const sector = document.createElement('span');
      sector.className = 'oss-sector';
      sector.dataset.field = key;
      sector.setAttribute('aria-hidden', 'true');
      const number = document.createElement('span');
      number.textContent = '0' + (index + 1) + ' /';
      sector.append(number, short);
      map.append(sector);
      const group = { key, label, sector, stars: [], edges: [], color: '' };
      const fieldTotal = countPRs(catalog[key]);
      const item = document.createElement('li');
      const tally = document.createElement('span');
      item.dataset.field = key;
      item.title = label + ': ' + catalog[key].length + ' repositories';
      tally.textContent = fieldTotal + ' PRs';
      item.append(short, tally);
      legend.append(item);
      return group;
    });

    function present() {
      const active = pinned ?? preview;
      if (active === current) return;
      current = active;
      list.replaceChildren();
      record.hidden = !active;
      idle.hidden = !!active;
      if (active) {
        const { name, prs, group } = active;
        dock.dataset.field = group.key;
        title.textContent = name;
        meta.textContent = prs.length + (prs.length === 1 ? ' merged PR · ' : ' merged PRs · ') + group.label;
        for (const [number, text] of prs.slice(0, 3)) {
          const row = document.createElement('li');
          const link = document.createElement('a');
          const name = document.createElement('span');
          const arrow = document.createElement('span');
          link.href = 'https://github.com/' + active.name + '/pull/' + number;
          name.textContent = text;
          arrow.textContent = '↗';
          arrow.setAttribute('aria-hidden', 'true');
          link.append(name, arrow);
          row.append(link);
          list.append(row);
        }
      } else {
        delete dock.dataset.field;
      }
      if (!frame) draw();
    }

    function pin(star) {
      if (pinned) pinned.button.setAttribute('aria-pressed', 'false');
      pinned = star;
      if (pinned) pinned.button.setAttribute('aria-pressed', 'true');
    }

    function dismiss() {
      clearTimeout(dismissTimer);
      const returnTo = dock.contains(document.activeElement) ? current?.button : null;
      pin(null);
      preview = null;
      present();
      if (returnTo) {
        suppressFocus = true;
        returnTo.focus({ preventScroll: true });
        suppressFocus = false;
      }
    }

    function previewFor(star) {
      clearTimeout(dismissTimer);
      preview = star;
      present();
    }

    function leavePreview() {
      clearTimeout(dismissTimer);
      dismissTimer = setTimeout(() => {
        if (!dock.contains(document.activeElement) && !preview?.button.matches(':focus-visible')) previewFor(null);
      }, 500);
    }

    for (const group of groups) {
      for (const [name, prs] of catalog[group.key]) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'oss-star';
        button.setAttribute('aria-label', name + ', ' + prs.length + (prs.length === 1 ? ' merged pull request, ' : ' merged pull requests, ') + group.label);
        button.setAttribute('aria-controls', dock.id);
        button.setAttribute('aria-pressed', 'false');
        const phase = (name.length * 7 + prs[0][0]) % 103 * .061;
        const radius = 2.1 + Math.sqrt(prs.length) * 1.42;
        const star = { name, prs, group, button, phase, radius, orbit: radius + 5, x: 0, y: 0, px: 0, py: 0 };
        group.stars.push(star);
        targets.append(button);
        button.addEventListener('pointerenter', event => {
          if (event.pointerType !== 'touch' && !dock.contains(document.activeElement)) previewFor(star);
        });
        button.addEventListener('pointerleave', leavePreview);
        button.addEventListener('focus', () => {
          if (suppressFocus) return;
          if (pinned !== star && button.matches(':focus-visible')) pin(null);
          previewFor(star);
        });
        button.addEventListener('blur', event => { if (!dock.contains(event.relatedTarget)) leavePreview(); });
        button.addEventListener('click', event => {
          if (pinned === star && event.detail !== 0) { dismiss(); return; }
          pin(star);
          previewFor(star);
          if (event.detail === 0) list.querySelector('a')?.focus();
        });
      }
    }

    dock.addEventListener('pointerenter', () => clearTimeout(dismissTimer));
    dock.addEventListener('pointerleave', leavePreview);
    dock.addEventListener('focusout', event => { if (!dock.contains(event.relatedTarget)) leavePreview(); });
    q('.oss-dismiss').addEventListener('click', dismiss);
    panel.addEventListener('keydown', event => {
      if (event.key === 'Escape' && current) { event.preventDefault(); dismiss(); }
    });

    const backdrop = Array.from({ length: 62 }, (_, i) => [
      ((i * 157 + 23) % 683) / 683, ((i * 233 + 31) % 661) / 661, i % 5 === 0 ? 1.15 : .6,
    ]);

    function layout() {
      width = map.clientWidth;
      height = map.clientHeight;
      if (!width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      const size = getComputedStyle(panel).getPropertyValue('--oss-layout').trim();
      compact = size === 'compact';
      for (const group of groups) {
        const { box, label, points } = layouts[size][group.key];
        group.color = getComputedStyle(group.sector).color;
        group.sector.style.left = label[0] * 100 + '%';
        group.sector.style.top = label[1] * 100 + '%';
        for (let i = 0; i < group.stars.length; i++) {
          const star = group.stars[i];
          const [x, y] = points[i];
          star.x = (box[0] + (box[2] - box[0]) * x) * width;
          star.y = (box[1] + (box[3] - box[1]) * y) * height;
          star.button.style.left = star.x + 'px';
          star.button.style.top = star.y + 'px';
        }
        group.edges = connect(group.stars);
      }
      draw();
    }

    function ring(x, y, radius) {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, tau);
    }

    function draw() {
      if (!width || !height) return;
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#e7e7ed';
      ctx.globalAlpha = .16;
      for (const [x, y, r] of backdrop) ctx.fillRect(x * width, y * height, r, r);

      ctx.strokeStyle = '#757987';
      ctx.globalAlpha = .38;
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (compact) {
        for (const y of [.348, .704]) {
          ctx.moveTo(0, y * height); ctx.lineTo(width, y * height);
        }
      } else {
        ctx.moveTo(.486 * width, 0); ctx.lineTo(.486 * width, height);
        ctx.moveTo(.486 * width, .594 * height); ctx.lineTo(width, .594 * height);
      }
      ctx.setLineDash([1, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      const t = reduced.matches ? 0 : time;
      for (const group of groups) {
        ctx.strokeStyle = ctx.fillStyle = group.color;
        for (const star of group.stars) {
          const drift = star === current ? 0 : compact ? 1 : 1.8;
          star.px = star.x + drift * Math.sin(t * .44 + star.phase);
          star.py = star.y + drift * Math.cos(t * .31 + star.phase * 1.6);
        }
        for (const [a, b] of group.edges) {
          const strong = current === a || current === b;
          ctx.globalAlpha = strong ? .72 : .29;
          ctx.lineWidth = strong ? 1.25 : .8;
          ctx.beginPath();
          ctx.moveTo(a.px, a.py); ctx.lineTo(b.px, b.py);
          ctx.stroke();
        }
        for (const star of group.stars) {
          const active = star === current;
          const x = star.px, y = star.py;
          const count = star.prs.length;
          const r = star.radius;
          ctx.globalAlpha = active ? .23 : .075;
          ring(x, y, r + 4.2); ctx.fill();
          ctx.globalAlpha = active ? .82 : .28;
          ctx.lineWidth = active ? 1 : .65;
          ring(x, y, star.orbit); ctx.stroke();
          ctx.globalAlpha = 1;
          ring(x, y, r); ctx.fill();
          if (active || count >= 3) {
            ctx.globalAlpha = active ? .85 : .45;
            ctx.lineWidth = .85;
            const cross = r + 7.5;
            ctx.beginPath();
            ctx.moveTo(x - cross, y); ctx.lineTo(x + cross, y);
            ctx.moveTo(x, y - cross); ctx.lineTo(x, y + cross);
            ctx.stroke();
          }
          const turn = t * (.32 - .018 * count) * (count % 2 ? 1 : -1) + star.phase;
          ctx.globalAlpha = active ? 1 : .78;
          for (let i = 0; i < count; i++) {
            const angle = turn + i * tau / count;
            ring(x + star.orbit * Math.cos(angle), y + star.orbit * Math.sin(angle), active ? 2 : 1.42);
            ctx.fill();
          }
        }
      }
      ctx.globalAlpha = 1;
    }

    function tick(now) {
      frame = 0;
      if (last) time += Math.min(50, now - last) / 1000;
      last = now;
      draw();
      frame = requestAnimationFrame(tick);
    }

    function syncMotion() {
      if (visible && !document.hidden && !reduced.matches) {
        if (!frame) frame = requestAnimationFrame(tick);
      } else {
        cancelAnimationFrame(frame);
        last = frame = 0;
        if (visible && !document.hidden) draw();
      }
    }

    root.append(panel);
    root.setAttribute('data-oss-ready', '');
    new ResizeObserver(layout).observe(map);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncMotion();
    }).observe(map);
    document.addEventListener('visibilitychange', syncMotion);
    reduced.addEventListener('change', syncMotion);
  }

  function mountAll() { document.querySelectorAll('[data-v5="oss-constellation"]').forEach(mount); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountAll, { once: true });
  else mountAll();
})();
