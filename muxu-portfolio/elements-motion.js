/* Original Canvas 2D artwork. The intro uses one timeline for the glyphs, track and reveal. */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = n => Math.max(0, Math.min(1, n));
  const ease = n => { n = clamp(n); return n * n * (3 - 2 * n); };
  const intro = { first: 150, step: 575, gather: 3050, orbit: 4350, title: 8480, reveal: 9150, end: 9950 };
  const items = [
    { key: 'metal', glyph: '金', color: '#b8a16a', label: '让想法落地' },
    { key: 'wood', glyph: '木', color: '#78a284', label: '学习与生长' },
    { key: 'water', glyph: '水', color: '#77a5b9', label: '理解与流动' },
    { key: 'fire', glyph: '火', color: '#ca785c', label: '表达与探索' },
    { key: 'earth', glyph: '土', color: '#b49572', label: '复盘与积累' }
  ];
  // Accumulate visible time only: returning from another tab never skips the sequence.
  function createClock() {
    let last = null, time = 0;
    return { tick(now) { if (last !== null) time += Math.max(0, Math.min(64, now - last)); last = now; return time; }, resetFrame() { last = null; }, get time() { return time; } };
  }
  function introState(time, width, height) {
    const gather = ease((time - intro.gather) / (intro.orbit - intro.gather));
    const turn = ease((time - intro.orbit) / (intro.title - intro.orbit));
    const narrow = width <= 600;
    const radiusX = Math.min(width * (narrow ? .36 : .355), height * (narrow ? .47 : .54));
    const radiusY = radiusX * (narrow ? .9 : .66);
    const exit = ease((time - intro.reveal) / (intro.end - intro.reveal));
    const phase = time < intro.gather ? 'reveal'
      : time < intro.orbit ? 'gather'
        : time < intro.title ? 'orbit'
          : time < intro.reveal ? 'title' : 'exit';
    return {
      phase, gather, turn, radiusX, radiusY, exit,
      name: ease((time - intro.title) / 370),
      selected: Math.max(0, Math.min(items.length - 1, Math.floor((time - intro.first) / intro.step))),
      done: time >= intro.end,
      nodes: items.map((item, i) => {
        const age = time - intro.first - i * intro.step;
        const opacity = ease(age / 290);
        const settle = ease(age / 650);
        const angle = -Math.PI / 2 + i * TAU / items.length + turn * TAU;
        const offset = angle - .26 * (1 - settle) * (1 - gather);
        const rest = (narrow ? .68 : .52) + settle * .18;
        const position = rest + (1 - rest) * gather;
        const emphasis = (1 - ease((age - 390) / 510)) * opacity * (1 - gather);
        return {
          ...item, opacity, emphasis, angle: offset, position,
          scale: .69 + .14 * opacity + .18 * emphasis,
          x: Math.cos(offset) * radiusX * position,
          y: Math.sin(offset) * radiusY * position
        };
      })
    };
  }
  function gridPoint(x, y, time, pointer) {
    const dx = x - pointer.x, dy = y - pointer.y;
    const distance = Math.hypot(dx, dy);
    const influence = pointer.active ? Math.exp(-distance * distance / 26000) : 0;
    return { x: x + Math.sin(y * .009 + time * .0003) * 3 + dx * influence * .13,
      y: y + Math.sin(x * .009 + time * .0004) * 3 + dy * influence * .13, influence };
  }
  const api = { items, createClock, introState, gridPoint };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (!root.document) return;
  root.FiveElementsMotion = api;
  const doc = root.document;
  const reduce = root.matchMedia('(prefers-reduced-motion: reduce)');
  const fine = root.matchMedia('(hover: hover) and (pointer: fine)');
  const pointer = { x: -1000, y: -1000, active: false };
  let dark = doc.documentElement.dataset.theme === 'dark';
  const ink = () => dark ? '#a1baac' : '#5b7665';
  const suspended = () => doc.hidden || !!doc.querySelector('dialog[open], .mobile-menu:not([hidden]), .entry-overlay');

  function canvasLayer(className, parent) {
    const canvas = doc.createElement('canvas');
    canvas.className = className;
    canvas.setAttribute('aria-hidden', 'true');
    parent.append(canvas);
    const ctx = canvas.getContext('2d');
    return { canvas, ctx, fit(width, height) {
      const dpr = Math.min(root.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    } };
  }
  function stroke(ctx, opacity, draw) {
    ctx.globalAlpha = opacity; ctx.beginPath(); draw(); ctx.stroke();
  }
  function dot(ctx, x, y, r, opacity) {
    ctx.globalAlpha = opacity; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  function drawIntroTrail(ctx, node, cx, cy, radiusX, radiusY, strength) {
    const start = node.angle - .86 * strength;
    const end = node.angle;
    const rx = radiusX * node.position;
    const ry = radiusY * node.position;
    const color = ctx.createLinearGradient(
      cx + Math.cos(start) * rx, cy + Math.sin(start) * ry,
      cx + Math.cos(end) * rx, cy + Math.sin(end) * ry
    );
    color.addColorStop(0, `${node.color}00`);
    color.addColorStop(.4, `${node.color}30`);
    color.addColorStop(1, node.color);
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    const drawArc = () => ctx.ellipse(cx, cy, rx, ry, 0, start, end);
    ctx.lineWidth = 8;
    stroke(ctx, strength * .22, drawArc);
    ctx.lineWidth = 2.5;
    stroke(ctx, strength, drawArc);
  }
  // Each element has its own geometry, not five recolorings of one particle effect.
  function motif(ctx, key, x, y, size, time, opacity = 1) {
    const t = time / 1000;
    ctx.save(); ctx.translate(x, y); ctx.scale(size / 180, size / 180); ctx.lineWidth = .85;
    if (key === 'wood') {
      for (let branch = 0; branch < 9; branch++) {
        const direction = branch % 2 ? -1 : 1;
        const endX = direction * (55 + branch * 13), endY = -125 + branch * 26;
        const sway = Math.sin(t * .6 + branch) * 9;
        stroke(ctx, opacity * .46, () => { ctx.moveTo(-115, 130); ctx.bezierCurveTo(-20, 45, endX * .4, endY + sway + 25, endX, endY + sway); });
        for (let leaf = 0; leaf < 4; leaf++) {
          const p = .38 + leaf * .18, lx = -115 * (1 - p) + endX * p, ly = 130 * (1 - p) + (endY + sway) * p - Math.sin(p * Math.PI) * 30;
          ctx.save(); ctx.translate(lx, ly); ctx.rotate(-.7 + direction * .8 + Math.sin(t + leaf) * .1);
          ctx.globalAlpha = opacity * (.26 + leaf * .08); ctx.beginPath(); ctx.ellipse(0, 0, 8, 2.8, 0, 0, TAU); ctx.fill(); ctx.restore();
        }
        const p = (t * .085 + branch / 9) % 1;
        dot(ctx, -115 * (1 - p) + endX * p, 130 * (1 - p) + (endY + sway) * p - Math.sin(p * Math.PI) * 30, 1.8, opacity * .8);
      }
    } else if (key === 'water') {
      for (let line = 0; line < 13; line++) stroke(ctx, opacity * (.18 + line % 3 * .13), () => {
        for (let u = -190; u <= 190; u += 5) {
          const v = Math.sin(u * .019 + t * .8 + line * .3) * (16 + line) + (line - 6) * 10;
          if (u === -190) ctx.moveTo(u, v); else ctx.lineTo(u, v);
        }
      });
      for (let i = 0; i < 3; i++) { const phase = (t * .17 + i / 3) % 1; stroke(ctx, opacity * (1 - phase) * .3, () => ctx.ellipse(0, 0, 40 + phase * 140, 12 + phase * 48, -.25, 0, TAU)); }
    } else if (key === 'fire') {
      for (let i = 0; i < 12; i++) stroke(ctx, opacity * .4, () => {
        ctx.moveTo((i - 6) * 9, 100);
        ctx.bezierCurveTo(-80 + i * 13, 30, Math.sin(t + i) * 45, -45, Math.sin(t * .6 + i) * 45, -145 + i % 4 * 18);
      });
      for (let i = 0; i < 34; i++) { const p = (t * (.13 + i % 4 * .025) + i * .139) % 1; dot(ctx, Math.sin(i * 8 + t + p * 3) * (65 * (1 - p) + 5), 100 - p * 260, 1 + i % 3 * .4, opacity * Math.sin(p * Math.PI) * .8); }
    } else if (key === 'earth') {
      for (let line = 0; line < 12; line++) stroke(ctx, opacity * .4, () => {
        for (let a = 0; a <= TAU + .06; a += .06) {
          const radius = 28 + line * 11 + Math.sin(a * 3 + line * .3 + t * .2) * 12 + Math.cos(a * 5) * 5;
          const px = Math.cos(a) * radius, py = Math.sin(a) * radius * .6;
          if (!a) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
      });
    } else {
      for (let i = 0; i < 5; i++) {
        const a = t * .18 + i * .62;
        stroke(ctx, opacity * .48, () => ctx.ellipse(0, 0, 85 + i * 12, 27 + i * 9, a, 0, TAU));
        dot(ctx, Math.cos(t * .6 + i) * (85 + i * 12), Math.sin(t * .6 + i) * (27 + i * 9), 2, opacity * .85);
      }
      ctx.save(); ctx.rotate(t * .13); stroke(ctx, opacity * .4, () => { ctx.rect(-42, -42, 84, 84); }); ctx.restore();
    }
    ctx.restore();
  }

  api.startIntro = function (overlay, complete) {
    const visual = overlay.querySelector('.entry-visual');
    const layer = canvasLayer('element-intro-canvas', visual);
    if (!layer.ctx) { complete(); return () => {}; }
    const nodes = [...overlay.querySelectorAll('.entry-node')];
    const name = overlay.querySelector('.entry-identity');
    const progress = overlay.querySelector('.entry-progress i');
    const caption = overlay.querySelector('.entry-phase');
    let width, height, revealTarget, frame = 0, stopped = false;
    const clock = createClock();
    function resize() {
      width = visual.clientWidth;
      height = visual.clientHeight;
      layer.fit(width, height);
      const portrait = width > 760;
      const anchor = doc.querySelector(portrait ? '.hero .portrait-frame' : '#hero-title')?.getBoundingClientRect();
      revealTarget = anchor?.width ? {
        x: Math.max(0, Math.min(width, anchor.left + anchor.width * (portrait ? .54 : .46))),
        y: Math.max(0, Math.min(height, anchor.top + anchor.height * (portrait ? .38 : .54)))
      } : null;
    }
    function render(now) {
      frame = 0;
      if (stopped || doc.hidden) return;
      const time = clock.tick(now), state = introState(time, width, height), ctx = layer.ctx;
      overlay.dataset.phase = state.phase;
      ctx.clearRect(0, 0, width, height);
      const cx = width / 2, cy = height * .48;
      const { radiusX, radiusY, gather } = state;
      const gridRadius = Math.hypot(cx, cy) * (.2 + .95 * ease(time / intro.orbit));
      visual.style.setProperty('--entry-grid-reach', `${gridRadius}px`);
      ctx.fillStyle = '#b5c4ac';
      for (let i = 0; i < 34; i++) {
        const angle = i * 2.39996 + time * .000018;
        const distance = .6 + Math.sqrt(i / 34) * .84;
        const light = (.18 + .15 * Math.sin(i + time * .001) ** 2) * ease(time / 900);
        dot(ctx, cx + Math.cos(angle) * radiusX * distance, cy + Math.sin(angle) * radiusY * distance, i % 9 === 0 ? 1.5 : .8, light);
      }
      ctx.strokeStyle = '#90a78f';
      ctx.lineWidth = 1;
      if (gather < 1) {
        stroke(ctx, .25 * ease(time / 900) * (1 - gather), () => {
          ctx.ellipse(cx, cy, radiusX * 1.095, radiusY * 1.13, 0, 0, TAU);
        });
      }
      stroke(ctx, .13 + .49 * gather, () => ctx.ellipse(cx, cy, radiusX, radiusY, 0, 0, TAU));
      const lock = (time - intro.orbit + 180) / 780;
      if (lock > 0 && lock < 1) {
        const spread = 1 + .035 * ease(lock);
        ctx.strokeStyle = '#c1ce9d';
        stroke(ctx, .34 * Math.sin(lock * Math.PI), () => {
          ctx.ellipse(cx, cy, radiusX * spread, radiusY * spread, 0, 0, TAU);
        });
      }
      ctx.strokeStyle = '#9eb49e';
      stroke(ctx, .27 * gather * (1 - state.name), () => {
        ctx.moveTo(cx - 10, cy); ctx.lineTo(cx - 4, cy);
        ctx.moveTo(cx + 4, cy); ctx.lineTo(cx + 10, cy);
        ctx.moveTo(cx, cy - 10); ctx.lineTo(cx, cy - 4);
        ctx.moveTo(cx, cy + 4); ctx.lineTo(cx, cy + 10);
      });
      state.nodes.forEach((node, i) => {
        nodes[i].style.opacity = String(node.opacity);
        nodes[i].style.transform = `translate(${node.x}px,${node.y}px) scale(${node.scale})`;
        if (!node.opacity) return;
        ctx.strokeStyle = node.color; ctx.fillStyle = node.color;
        if (node.emphasis > .02) {
          motif(ctx, node.key, cx + node.x, cy + node.y, Math.min(198, width * .32), time, node.emphasis);
        }
        if (gather > .02) {
          drawIntroTrail(ctx, node, cx, cy, radiusX, radiusY, gather * (1 - state.name * .34));
        }
      });
      name.style.opacity = String(state.name * (1 - ease(state.exit / .15)));
      name.style.transform = `translateY(${(1 - state.name) * 8}px)`;
      progress.style.transform = `scaleX(${clamp(time / intro.end)})`;
      const active = items[state.selected];
      const phaseLabel = { reveal: `${active.glyph} · ${active.label}`, gather: '五行汇聚', orbit: '五行环绕', title: '认识我', exit: '进入首页' }[state.phase];
      if (caption.textContent !== phaseLabel) caption.textContent = phaseLabel;
      if (state.phase === 'exit') {
        // Start at the orbit center and guide the opening towards the homepage's focal point.
        const wide = width > 760;
        const shift = ease(state.exit * (wide ? 2.8 : 4));
        const x = cx + ((revealTarget?.x ?? cx) - cx) * shift * (wide ? .8 : .68);
        const y = cy + ((revealTarget?.y ?? cy) - cy) * shift * (wide ? .6 : .94);
        const reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
        const hole = state.exit * (reach + 8);
        visual.style.setProperty('--entry-hole-x', `${x}px`);
        visual.style.setProperty('--entry-hole-y', `${y}px`);
        visual.style.setProperty('--entry-hole', `${hole}px`);
        visual.style.setProperty('--entry-cover-opacity', String(1 - state.exit));
        ctx.strokeStyle = '#b9cba3';
        ctx.lineWidth = 2;
        stroke(ctx, .8 * (1 - state.exit), () => ctx.arc(x, y, hole + 2, 0, TAU));
      }
      if (state.done) { stop(); complete(); } else frame = root.requestAnimationFrame(render);
    }
    function visibility() { root.cancelAnimationFrame(frame); frame = 0; clock.resetFrame(); if (!doc.hidden && !stopped) frame = root.requestAnimationFrame(render); }
    function stop() { stopped = true; root.cancelAnimationFrame(frame); root.removeEventListener('resize', resize); doc.removeEventListener('visibilitychange', visibility); }
    resize(); root.addEventListener('resize', resize); doc.addEventListener('visibilitychange', visibility); frame = root.requestAnimationFrame(render);
    return stop;
  };

  const background = canvasLayer('living-grid', doc.body);
  const foreground = canvasLayer('pointer-atmosphere', doc.body);
  const panel = doc.querySelector('#element-panel');
  const art = panel ? canvasLayer('element-living-art', panel) : null;
  const cursor = doc.createElement('span'); cursor.className = 'element-cursor'; cursor.setAttribute('aria-hidden', 'true'); doc.body.append(cursor);
  let width, height, panelWidth = 0, panelHeight = 0, inView = false, frame = 0, previousPaint = 0;
  let cursorX = 0, cursorY = 0, trail = [], bursts = [], activeKey = 'wood';
  const clock = createClock();
  const resize = () => {
    width = root.innerWidth; height = root.innerHeight;
    background.fit(width, height); foreground.fit(width, height);
    if (art) { panelWidth = panel.clientWidth; panelHeight = panel.clientHeight; art.fit(panelWidth, panelHeight); }
  };
  function render(now) {
    frame = 0;
    if (reduce.matches || suspended()) return;
    frame = root.requestAnimationFrame(render);
    if (now - previousPaint < 30) return; // Cap ambient drawing at ~30 fps; DOM interactions remain independent.
    previousPaint = now;
    const time = clock.tick(now), ctx = background.ctx, fx = foreground.ctx;
    if (!ctx || !fx) return;
    ctx.clearRect(0, 0, width, height); ctx.strokeStyle = ink(); ctx.fillStyle = ink(); ctx.lineWidth = .7;
    const step = width < 600 ? 46 : 64;
    // Two crossing wave fields plus traveling pulses and reactive intersections.
    for (let axis = 0; axis < 2; axis++) {
      const length = axis ? height : width, across = axis ? width : height;
      for (let line = -step; line < length + step; line += step) {
        stroke(ctx, dark ? .11 : .095, () => {
          for (let v = -20; v <= across + 20; v += 24) {
            const p = gridPoint(axis ? v : line, axis ? line : v, time, pointer);
            if (v === -20) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
          }
        });
      }
    }
    for (let x = 0; x < width; x += step) for (let y = 0; y < height; y += step) {
      const p = gridPoint(x, y, time, pointer);
      const pulse = Math.max(0, Math.sin(x * .012 + y * .007 - time * .0012)) ** 18;
      if (p.influence > .05 || pulse > .1) dot(ctx, p.x, p.y, 1 + p.influence * 1.6, .12 + pulse * .28 + p.influence * .4);
    }
    if (art && inView) {
      const a = art.ctx; a.clearRect(0, 0, panelWidth, panelHeight);
      a.strokeStyle = items.find(item => item.key === activeKey).color; a.fillStyle = a.strokeStyle;
      motif(a, activeKey, panelWidth * .72, panelHeight * .28, Math.min(panelWidth * .46, 230), time, dark ? .8 : .8);
      panel.dataset.motionState = 'running';
    }
    fx.clearRect(0, 0, width, height);
    if (pointer.active && fine.matches) {
      cursorX += (pointer.x - cursorX) * .22; cursorY += (pointer.y - cursorY) * .22;
      cursor.style.transform = `translate3d(${cursorX}px,${cursorY}px,0)`;
      trail.push({ x: pointer.x, y: pointer.y, time });
      if (trail.length > 18) trail.shift();
      fx.strokeStyle = ink(); fx.lineWidth = 1;
      for (let i = 1; i < trail.length; i++) stroke(fx, i / trail.length * .25 * Math.max(0, 1 - (time - trail[i].time) / 500), () => { fx.moveTo(trail[i - 1].x, trail[i - 1].y); fx.lineTo(trail[i].x, trail[i].y); });
    }
    bursts = bursts.filter(b => time - b.time < 850);
    bursts.forEach(b => {
      const p = clamp((time - b.time) / 850), r = 12 + ease(p) * 83;
      fx.strokeStyle = b.color; fx.fillStyle = b.color; fx.lineWidth = .8;
      stroke(fx, (1 - p) * .5, () => fx.arc(b.x, b.y, r, 0, TAU));
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + p; dot(fx, b.x + Math.cos(a) * r, b.y + Math.sin(a) * r, 2 * (1 - p), (1 - p) * .7); }
    });
  }
  function sync() {
    root.cancelAnimationFrame(frame); frame = 0; clock.resetFrame();
    const paused = reduce.matches || suspended();
    doc.documentElement.classList.toggle('elements-motion-paused', paused);
    if (panel) panel.dataset.motionState = paused || !inView ? 'paused' : 'running';
    if (paused) { cursor.classList.remove('is-visible'); foreground.ctx?.clearRect(0, 0, width, height); trail = []; bursts = []; }
    else frame = root.requestAnimationFrame(render);
  }
  doc.addEventListener('pointermove', event => {
    if (!fine.matches || reduce.matches || suspended()) return;
    if (!pointer.active) { cursorX = event.clientX; cursorY = event.clientY; }
    pointer.x = event.clientX; pointer.y = event.clientY; pointer.active = true;
    cursor.classList.add('is-visible'); cursor.classList.toggle('is-over-link', !!event.target.closest('a,button,summary,[role="tab"]'));
  }, { passive: true });
  function leave() { pointer.active = false; cursor.classList.remove('is-visible'); trail = []; }
  doc.documentElement.addEventListener('pointerleave', leave); root.addEventListener('blur', leave);
  doc.addEventListener('click', event => {
    if (reduce.matches || suspended() || event.detail === 0) return;
    bursts.push({ x: event.clientX, y: event.clientY, time: clock.time, color: items.find(i => i.key === activeKey).color });
    if (bursts.length > 6) bursts.shift();
  });
  doc.addEventListener('elementchange', event => { if (items.some(i => i.key === event.detail)) activeKey = event.detail; });
  if (panel && 'IntersectionObserver' in root) new IntersectionObserver(entries => { inView = entries[0].isIntersecting; panel.dataset.motionState = inView && !suspended() && !reduce.matches ? 'running' : 'paused'; }, { threshold: .05 }).observe(panel);
  if (art && 'ResizeObserver' in root) new ResizeObserver(resize).observe(panel);
  // Observe actual overlays rather than polling selectors for every background frame.
  new MutationObserver(records => { if (records.some(r => r.type === 'childList' || r.attributeName === 'open' || r.attributeName === 'hidden')) sync(); }).observe(doc.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['open', 'hidden'] });
  new MutationObserver(() => { dark = doc.documentElement.dataset.theme === 'dark'; }).observe(doc.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  root.addEventListener('resize', resize); doc.addEventListener('visibilitychange', sync); reduce.addEventListener('change', sync); fine.addEventListener('change', leave);
  resize(); sync();
})(typeof window !== 'undefined' ? window : globalThis);
