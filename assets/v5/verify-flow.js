const gates = [
  ['Run the code', 'Execute the draft and check that its outputs match the expected results.'],
  ['Interval check', 'Use bounds to check whether the numerical result survives rounding and uncertainty.'],
  ['Lean 4 proof', 'Have Lean 4 check every step of the formal argument against its stated assumptions.'],
  ['Independent review', 'Have a separate reviewer look for unsupported claims and missed assumptions.'],
];
const desktopX = [9, 25.5, 41.5, 57.5, 73.5, 89];
const mobileY = [9, 24.5, 40, 55.5, 71, 87.5];
const faultPattern = [-1, -1, 1, -1, -1, 3, -1, 0, -1, -1, 2];
const label = 'Drafts from AI agents travel through four checks. Passed drafts reach the published stack; rejected drafts take the copper revision loop back to the agents.';

function mount(host, index) {
  const noteId = `vf-note-${index}`;
  const shell = document.createElement('div');
  shell.className = 'vf-shell';
  shell.innerHTML = `
    <div class="vf-head">
      <div><span class="vf-kicker">Process illustration</span><strong class="vf-heading">Verification bench</strong></div>
      <div class="vf-counts" role="group" aria-label="Simulated counts for this visit">
        <div class="vf-count vf-passed"><span class="vf-number">00</span><span class="vf-count-label">Passed</span></div>
        <div class="vf-count vf-returned"><span class="vf-number">00</span><span class="vf-count-label">Sent back</span></div>
      </div>
    </div>
    <div class="vf-board">
      <canvas role="img" aria-label="${label}"></canvas>
      <div class="vf-node"><span class="vf-node-meta">Drafts in</span><span>AI agents</span></div>
      ${gates.map(([name], i) => `<button class="vf-node" type="button" aria-controls="${noteId}" aria-pressed="false"><span class="vf-node-meta">Gate 0${i + 1}</span><span>${name}</span></button>`).join('')}
      <div class="vf-node"><span class="vf-node-meta vf-release">&#10003; Passed</span><span>Published,<br>with its check</span></div>
      <span class="vf-loop">Revision loop</span>
    </div>
    <div class="vf-foot">
      <div class="vf-detail" id="${noteId}">
        <strong class="vf-detail-title">03 types of draft</strong>
        <p class="vf-detail-text">Code, proofs and designs. Select a gate to see what it checks.</p>
      </div>
      <div class="vf-action">
        <button class="vf-try" type="button"><span aria-hidden="true">&#10022;</span> Try to sneak one through</button>
        <span class="vf-status" role="status"></span>
      </div>
    </div>`;

  const board = shell.querySelector('.vf-board');
  const canvas = board.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const background = document.createElement('canvas');
  const backdrop = background.getContext('2d');
  if (!ctx || !backdrop) return;
  const nodes = board.querySelectorAll('.vf-node');
  const buttons = board.querySelectorAll('button');
  const detailTitle = shell.querySelector('.vf-detail-title');
  const detailText = shell.querySelector('.vf-detail-text');
  const tryButton = shell.querySelector('.vf-try');
  const status = shell.querySelector('.vf-status');
  const [passCounter, returnCounter] = shell.querySelectorAll('.vf-number');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const colors = getComputedStyle(host);
  const ice = colors.getPropertyValue('--ice').trim();
  const copper = colors.getPropertyValue('--copper').trim();
  const bed = colors.getPropertyValue('--vf-bed').trim();
  host.append(shell);
  host.setAttribute('data-vf-ready', '');
  nodes.forEach((node, i) => {
    node.style.setProperty('--vf-x', `${desktopX[i]}%`);
    node.style.setProperty('--vf-y', `${mobileY[i]}%`);
  });

  let width, height, portrait, points, returnPaths, gateAt;
  let hovered = -1, focused = -1, pinned = -1, highlighted = -1;
  let clock = 0, last = 0, next = 650, serial = 0, handle = 0;
  let visible = false, passed = 0, returned = 0, challenge = false;
  let challengeGate = 1;
  const flash = [0, 0, 0, 0];
  const tokens = [];
  const rework = [];
  const countText = (n) => String(n).padStart(2, '0');
  const along = (a, b, x) => a + (b - a) * x;

  function wire(context, joins, color, weight = 1) {
    context.beginPath();
    context.moveTo(joins[0][0], joins[0][1]);
    for (let i = 1; i < joins.length; i++) context.lineTo(joins[i][0], joins[i][1]);
    context.strokeStyle = color;
    context.lineWidth = weight;
    context.stroke();
  }

  function chip(context, x, y, r, fill, stroke) {
    const cut = r * .37;
    context.beginPath();
    context.moveTo(x - r + cut, y - r);
    context.lineTo(x + r - cut, y - r);
    context.lineTo(x + r, y - r + cut);
    context.lineTo(x + r, y + r - cut);
    context.lineTo(x + r - cut, y + r);
    context.lineTo(x - r + cut, y + r);
    context.lineTo(x - r, y + r - cut);
    context.lineTo(x - r, y - r + cut);
    context.closePath();
    if (fill) { context.fillStyle = fill; context.fill(); }
    if (stroke) { context.strokeStyle = stroke; context.stroke(); }
  }

  function badge(x, y, kind, state, special = false) {
    const ink = state === 'passed' ? ice : state === 'returned' || special ? copper : '#e5edef';
    ctx.lineWidth = 1;
    chip(ctx, x, y, special ? 10 : 8, bed, ink);
    ctx.beginPath();
    if (state === 'passed') {
      ctx.moveTo(x - 4, y); ctx.lineTo(x - 1, y + 3); ctx.lineTo(x + 4.5, y - 3);
    } else if (special) {
      ctx.moveTo(x - 5, y); ctx.lineTo(x - 1, y - 1); ctx.lineTo(x, y - 5);
      ctx.lineTo(x + 1, y - 1); ctx.lineTo(x + 5, y); ctx.lineTo(x + 1, y + 1);
      ctx.lineTo(x, y + 5); ctx.lineTo(x - 1, y + 1); ctx.closePath();
    } else if (kind === 0) {
      ctx.moveTo(x - 2, y - 3); ctx.lineTo(x - 5, y); ctx.lineTo(x - 2, y + 3);
      ctx.moveTo(x + 2, y - 3); ctx.lineTo(x + 5, y); ctx.lineTo(x + 2, y + 3);
    } else if (kind === 1) {
      ctx.moveTo(x - 4, y - 3); ctx.lineTo(x + 4, y - 3);
      ctx.moveTo(x - 4, y); ctx.lineTo(x + 1, y);
      ctx.moveTo(x - 4, y + 3); ctx.lineTo(x + 3, y + 3);
    } else {
      ctx.moveTo(x, y - 4); ctx.lineTo(x + 4, y); ctx.lineTo(x, y + 4);
      ctx.lineTo(x - 4, y); ctx.closePath();
    }
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = ink;
    ctx.stroke();
  }

  function stack(size, illustrated) {
    const [x, y] = points[5];
    const visibleCards = Math.min(size, 6);
    ctx.lineWidth = 1;
    for (let i = 5; i >= 0; i--) {
      ctx.globalAlpha = i < visibleCards ? (illustrated ? .66 : 1) : .20;
      chip(ctx, x + 4 * i - 7, y - 2.5 * i + 6, 12, bed, ice);
    }
    ctx.globalAlpha = 1;
    if (visibleCards) badge(x - 7, y + 6, 0, 'passed');
  }

  function cacheBoard() {
    backdrop.clearRect(0, 0, width, height);
    backdrop.fillStyle = '#353d40';
    for (let y = 15; y < height; y += 14) {
      for (let x = 14; x < width; x += 14) backdrop.fillRect(x, y, 1, 1);
    }
    const a = points[0], b = points[5];
    const [x, y] = a;
    const bend = portrait ? width * .105 : height * .79;
    const side = portrait ? [[bend, y + 9], [bend + 9, y], a] : [[x + 12, bend], [x, bend - 12], a];
    backdrop.globalAlpha = .62;
    for (const path of returnPaths) wire(backdrop, path.joins.slice(0, 3), copper);
    const [bx, by] = returnPaths[3].joins[2];
    wire(backdrop, [[bx, by], ...side], copper);
    backdrop.globalAlpha = 1;
    const dx = portrait ? 0 : 1, dy = portrait ? 1 : 0;
    wire(backdrop, [[x - dy * 3, y - dx * 3], [b[0] - dy * 3, b[1] - dx * 3]], '#424b4e');
    wire(backdrop, [[x + dy * 3, y + dx * 3], [b[0] + dy * 3, b[1] + dx * 3]], '#424b4e');
    for (let i = 0; i < 5; i++) {
      const [x0, y0] = points[i], [x1, y1] = points[i + 1];
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
      wire(backdrop, [[mx - dx * 3 - dy * 3, my - dy * 3 - dx * 3], [mx, my], [mx - dx * 3 + dy * 3, my - dy * 3 + dx * 3]], '#acb7ba', 1.2);
      if (!i) continue;
      backdrop.lineWidth = 1;
      chip(backdrop, x0, y0, 19, bed, '#758084');
      chip(backdrop, x0, y0, 13, null, '#485255');
      for (let tick = -8; tick <= 8; tick += 8) {
        backdrop.fillStyle = '#8e999d';
        backdrop.fillRect(x0 - 1 + dy * tick + dx * 19, y0 - 1 + dx * tick + dy * 19, dx ? 5 : 2, dx ? 2 : 5);
        backdrop.fillRect(x0 - 1 + dy * tick - dx * 22, y0 - 1 + dx * tick - dy * 22, dx ? 5 : 2, dx ? 2 : 5);
      }
    }
    const mx = portrait ? bend : (a[0] + points[2][0]) / 2;
    const my = portrait ? (a[1] + points[3][1]) / 2 : bend;
    wire(backdrop, [[mx + dx * 4 - dy * 4, my + dy * 4 - dx * 4], [mx, my], [mx + dx * 4 + dy * 4, my + dy * 4 + dx * 4]], copper, 1.5);
    chip(backdrop, x, y, 16, bed, '#758084');
  }

  function resize() {
    const rect = board.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    width = rect.width;
    height = rect.height;
    portrait = getComputedStyle(board).getPropertyValue('--vf-portrait').trim() === '1';
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = background.width = Math.round(width * dpr);
    canvas.height = background.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    backdrop.setTransform(dpr, 0, 0, dpr, 0, 0);
    points = desktopX.map((percent, i) => portrait ? [width * .34, height * mobileY[i] / 100] : [width * percent / 100, height * .5]);
    gateAt = desktopX.slice(1, -1).map((percent, i) => portrait
      ? (mobileY[i + 1] - mobileY[0]) / (mobileY[5] - mobileY[0])
      : (percent - desktopX[0]) / (desktopX[5] - desktopX[0]));
    const [sx, sy] = points[0];
    returnPaths = points.slice(1, -1).map(([x, y]) => {
      const bx = width * .105, by = height * .79;
      const joins = portrait
        ? [[x, y], [bx + 9, y], [bx, y - 9], [bx, sy + 9], [bx + 9, sy], points[0]]
        : [[x, y], [x, by - 8], [x - 8, by], [sx + 12, by], [sx, by - 12], points[0]];
      let length = 0;
      const stops = joins.map(([x0, y0], i) => i ? length += Math.hypot(x0 - joins[i - 1][0], y0 - joins[i - 1][1]) : 0);
      return { joins, stops, length };
    });
    cacheBoard();
    paint();
    schedule();
  }

  function onReturn(path, position, kind, special) {
    const { joins, stops, length } = path;
    const distance = position * length;
    let i = 1;
    while (i < stops.length - 1 && distance > stops[i]) i++;
    const t = (distance - stops[i - 1]) / (stops[i] - stops[i - 1]);
    badge(along(joins[i - 1][0], joins[i][0], t), along(joins[i - 1][1], joins[i][1], t), kind, 'returned', special);
  }

  function paint() {
    if (!points) return;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(background, 0, 0, width, height);
    const [sx, sy] = points[0], [ex, ey] = points[5];
    for (let i = 0; i < gates.length; i++) {
      const active = i === highlighted;
      const remaining = flash[i] - clock;
      if (!active && remaining <= 0) continue;
      ctx.lineWidth = 1.25;
      ctx.globalAlpha = remaining > 0 && !motion.matches ? Math.min(1, remaining / 190) : 1;
      chip(ctx, points[i + 1][0], points[i + 1][1], 22, null, remaining > 0 ? copper : ice);
      ctx.globalAlpha = 1;
    }
    badge(sx, sy, 0, 'draft');
    badge(sx - (portrait ? 0 : 24), sy - (portrait ? 23 : 0), 1, 'draft');
    stack(motion.matches ? Math.max(passed, 4) : passed, motion.matches);
    if (motion.matches) {
      for (let i = 0; i < 5; i++) {
        badge((points[i][0] + points[i + 1][0]) / 2, (points[i][1] + points[i + 1][1]) / 2, i % 3, i === 4 ? 'passed' : 'draft');
      }
      onReturn(returnPaths[3], .63, 2, false);
      if (flash[challengeGate] > clock) onReturn(returnPaths[challengeGate], .26, 0, true);
      return;
    }
    for (const token of tokens) {
      if (token.returning) onReturn(returnPaths[token.fault], token.progress, token.kind, token.special);
      else badge(along(sx, ex, token.progress), along(sy, ey, token.progress), token.kind, token.progress > gateAt[3] ? 'passed' : 'draft', token.special);
    }
  }

  function draft(kind, fault, progress = 0, special = false) {
    tokens.push({ kind, fault, progress, special, returning: false });
  }

  function markReturn(gate, special) {
    flash[gate] = clock + 560;
    returnCounter.textContent = countText(++returned);
    if (special) {
      status.textContent = `Caught at Gate 0${gate + 1}: ${gates[gate][0]}.`;
      challenge = false;
      tryButton.removeAttribute('aria-disabled');
    }
  }

  function tick(now) {
    handle = 0;
    const dt = last ? Math.min(now - last, 50) : 0;
    last = now;
    clock += dt;
    if (clock >= next) {
      if (rework.length) draft(rework.shift(), -1);
      else {
        draft(serial % 3, faultPattern[serial % faultPattern.length]);
        serial++;
      }
      next = clock + 830;
    }
    for (let i = tokens.length - 1; i >= 0; i--) {
      const token = tokens[i];
      token.progress += dt / (token.returning ? 2250 : 4600);
      if (token.returning) {
        if (token.progress >= 1) {
          if (!token.special) rework.push(token.kind);
          tokens.splice(i, 1);
        }
      } else if (token.fault >= 0 && token.progress >= gateAt[token.fault]) {
        token.progress = 0;
        token.returning = true;
        markReturn(token.fault, token.special);
      } else if (token.progress >= 1) {
        passCounter.textContent = countText(++passed);
        tokens.splice(i, 1);
      }
    }
    paint();
    schedule();
  }

  function schedule() {
    if (visible && !document.hidden && !motion.matches && points) {
      if (!handle) handle = requestAnimationFrame(tick);
    } else {
      if (handle) cancelAnimationFrame(handle);
      handle = 0;
      last = 0;
    }
  }

  function showNote() {
    const current = hovered >= 0 ? hovered : focused >= 0 ? focused : pinned;
    if (current === highlighted) return;
    highlighted = current;
    detailTitle.textContent = current >= 0 ? `Gate 0${current + 1} / ${gates[current][0]}` : '03 types of draft';
    detailText.textContent = current >= 0 ? gates[current][1] : 'Code, proofs and designs. Select a gate to see what it checks.';
    paint();
  }

  buttons.forEach((button, i) => {
    button.setAttribute('aria-description', gates[i][1]);
    button.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') { hovered = i; showNote(); } });
    button.addEventListener('pointerleave', () => { hovered = -1; showNote(); });
    button.addEventListener('focus', () => { focused = i; showNote(); });
    button.addEventListener('blur', () => { focused = -1; showNote(); });
    button.addEventListener('click', () => {
      pinned = pinned === i ? -1 : i;
      buttons.forEach((gate, j) => gate.setAttribute('aria-pressed', String(j === pinned)));
      showNote();
    });
  });

  tryButton.addEventListener('click', () => {
    if (challenge) return;
    challengeGate = challengeGate === 3 ? 0 : challengeGate + 1;
    if (motion.matches) {
      flash.fill(0);
      markReturn(challengeGate, true);
      paint();
      return;
    }
    challenge = true;
    tryButton.setAttribute('aria-disabled', 'true');
    status.textContent = 'Test draft in flight.';
    draft(0, challengeGate, 0, true);
  });

  function seed() {
    draft(0, -1, .14);
    draft(1, -1, .41);
    draft(2, -1, .72);
  }
  if (!motion.matches) seed();
  motion.addEventListener('change', () => {
    tokens.length = 0;
    rework.length = 0;
    flash.fill(0);
    if (challenge) markReturn(challengeGate, true);
    if (!motion.matches) seed();
    paint();
    schedule();
  });
  new ResizeObserver(resize).observe(host);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(host);
  document.addEventListener('visibilitychange', schedule);
  resize();
}

document.querySelectorAll('[data-v5="verify-flow"]').forEach(mount);
