/* Geometry informed by ljj-world's MIT-licensed ProjectHelix (see THIRD_PARTY_NOTICES.md).
   Independent Canvas 2D renderer and pointer controller; no WebGL dependency. */
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
  const wrap = value => ((value % TAU) + TAU) % TAU;
  const cubic = value => value < .5 ? 4 * value ** 3 : 1 - (-2 * value + 2) ** 3 / 2;
  const edgeGutter = width => width < 3500 ? 28 : 65;
  function helixAt(x, strand, phase) {
    const direction = strand === 0 ? 1 : -1;
    return { x, y: Math.sin(x * 1.08 + phase) * .92 * direction, z: Math.cos(x * 1.08 + phase) * 1.16 * direction };
  }
  function projectFrame(width, height, count, phase, elapsed = 2000, cardWidth = 0, cardHeight = 0) {
    // Give every project its own position along the helix; paired x columns made
    // a long archive pile into two crowded stacks once the card count grew.
    const columns = count === 3 ? 2 : Math.max(1, count);
    const span = count === 3 ? 4.8 : Math.min(6.55, Math.max(2.4, (columns - 1) * 1.31));
    const extent = count > 3 ? span + 1.25 : Math.max(4.2 * width / height, span + 1.25);
    const axis = 1 - (1 - clamp(elapsed / 460)) ** 4;
    const bloom = cubic(clamp((elapsed - 460) / 1040));
    // Leave just enough room for the first and last cards at the scroll edges.
    const usableWidth = width - cardWidth - 2 * edgeGutter(width);
    const horizontalScale = count > 3 && cardWidth > 0
      ? usableWidth / (2 * span)
      : width / (2 * extent);
    const screen = (x, y) => ({
      x: width / 2 + x * horizontalScale,
      y: height / 2 - y / 4.2 * height / 2
    });
    const point = (x, strand) => {
      const world = helixAt(x, strand, phase);
      return { ...screen(x * axis, world.y * bloom), z: world.z, world };
    };
    const strands = [0, 1].map(strand => Array.from({ length: 180 }, (_, i) => point(-span - .46 + i / 179 * (span * 2 + .92), strand)));
    const rungs = Array.from({ length: 24 }, (_, i) => [point(-span + i / 23 * span * 2, 0), point(-span + i / 23 * span * 2, 1)]);
    const nodes = Array.from({ length: count }, (_, index) => {
      const strand = index % 2;
      const x = count === 3 ? (index - 1) * span : columns === 1 ? 0 : -span + index / (columns - 1) * span * 2;
      const backbone = point(x, strand);
      const offset = (strand ? -1 : 1) * (count === 3 ? 2.05 : 2.2)
        + backbone.world.y * (count === 3 ? .1 : .5);
      const center = screen(x * axis, offset * bloom);
      if (cardHeight > 0) {
        const clearance = 18;
        const verticalTravel = Math.max(0, (height - cardHeight) / 2 - clearance);
        center.y = height / 2 - (offset / 2.66) * verticalTravel * bloom;
      }
      const revealAt = .54 + Math.abs(x) / span * .2;
      const reveal = clamp((bloom - revealAt) / .13);
      const overshoot = 1 + 2.42 * (reveal - 1) ** 3 + 1.42 * (reveal - 1) ** 2;
      return { ...center, backbone, z: backbone.z, angle: Math.cos(x * 1.08 + phase) * (strand ? -1 : 1) * 7, opacity: reveal, scale: .58 + overshoot * .42 };
    });
    return { strands, rungs, nodes, bloom, axis };
  }
  // Exact exponential integration keeps momentum consistent across refresh rates.
  function momentum(velocity, seconds, decay = .38) {
    const factor = Math.exp(-seconds / decay);
    return { distance: velocity * decay * (1 - factor), velocity: velocity * factor };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { helixAt, projectFrame, momentum, wrap };
  if (typeof document === 'undefined') return;

  const stage = document.querySelector('.dna-stage');
  if (!stage) return;
  const viewport = stage.querySelector('.dna-viewport');
  const world = stage.querySelector('.dna-world');
  const canvas = stage.querySelector('.helix-canvas');
  const cards = [...stage.querySelectorAll('.dna-card')];
  const context = canvas?.getContext('2d');
  if (!context || !viewport || !world || !cards.length) return;
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 760px)');
  const dialog = document.querySelector('#project-dialog');
  const menu = document.querySelector('#mobile-menu');
  const pauseButton = stage.querySelector('.helix-pause');
  const resetButton = stage.querySelector('.helix-reset');
  const readout = stage.querySelector('.helix-readout');
  let width = 1, height = 1, cardWidth = 180, cardHeight = 142;
  let paintWidth = 1, paintRatio = 1, paintedScroll = -1;
  let phase = .44, phaseVelocity = 0, panVelocity = 0, elapsed = preference.matches || narrow.matches ? 2000 : 0;
  let autoDirection = 1, autoRemainder = 0, stepEndsAt = 0;
  let frame = 0, lastTime = 0, visible = true, manualPause = null, hovered = false, focused = false, failed = false;
  let pointer = null, dragging = false, ghostClick = false, startX = 0, startY = 0, startPhase = 0, startPan = 0, previousX = 0, previousTime = 0;
  let ink = '#353e37', accent = '#ad5b49', previousStatus = '';
  const overlayOpen = () => dialog?.open || menu && !menu.hidden;
  const autoplayPaused = () => manualPause ?? narrow.matches;
  const canAuto = () => !preference.matches && !autoplayPaused() && !hovered && !focused
    && pointer === null && performance.now() >= stepEndsAt;
  const canRender = () => visible && !document.hidden && !overlayOpen() && !failed;
  const stop = () => { cancelAnimationFrame(frame); frame = 0; lastTime = 0; };
  function requestFrame() { if (!frame && canRender()) frame = requestAnimationFrame(render); }
  function status() {
    const name = dragging ? 'dragging' : preference.matches ? 'static' : canAuto() && !overlayOpen() ? 'running' : 'paused';
    const paused = autoplayPaused();
    const signature = `${name}/${paused}/${preference.matches}/${autoDirection}`;
    if (signature === previousStatus) return;
    previousStatus = signature;
    stage.dataset.helixStatus = name;
    const label = preference.matches ? '静态模式' : paused ? '播放螺旋' : '暂停自动滚动';
    pauseButton.textContent = label;
    pauseButton.disabled = preference.matches;
    pauseButton.setAttribute('aria-pressed', String(paused || preference.matches));
    readout.textContent = dragging
      ? '拖动中'
      : name === 'running'
        ? `正在向${autoDirection > 0 ? '右' : '左'}滚动`
        : name === 'static' || paused ? '可手动拖动' : '已暂停';
  }
  function failSafe(error) {
    failed = true; stop();
    stage.classList.remove('helix-ready', 'is-helix-dragging');
    stage.querySelector('.helix-controls').hidden = true;
    cards.forEach(card => { card.style.removeProperty('--helix-transform'); card.style.opacity = ''; card.style.zIndex = ''; card.style.pointerEvents = ''; });
    console.error('Project helix fell back to the readable project grid.', error);
  }
  function stroke(points, color, opacity, lineWidth = 1) {
    context.beginPath(); points.forEach((point, index) => index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y));
    context.strokeStyle = color; context.globalAlpha = opacity; context.lineWidth = lineWidth; context.stroke();
  }
  function paint() {
    const geometry = projectFrame(width, height, cards.length, phase, elapsed, cardWidth, cardHeight);
    // The geometry stays in world coordinates while the canvas covers only the viewport.
    paintedScroll = viewport.scrollLeft;
    context.setTransform(paintRatio, 0, 0, paintRatio, -paintedScroll * paintRatio, 0);
    context.clearRect(paintedScroll, 0, paintWidth, height);
    geometry.rungs.forEach(rung => stroke(rung, ink, .16 * geometry.bloom));
    stroke(geometry.strands[1], ink, .29);
    stroke(geometry.strands[0], accent, .58, 1.1);
    geometry.nodes.forEach((node, index) => {
      stroke([node.backbone, node], accent, .34 * geometry.bloom);
      context.globalAlpha = .85 * geometry.bloom; context.fillStyle = accent;
      context.fillRect(node.backbone.x - 2, node.backbone.y - 2, 4, 4);
      const card = cards[index];
      card.style.setProperty('--helix-transform', `translate3d(${(node.x - cardWidth / 2).toFixed(2)}px,${(node.y - cardHeight / 2).toFixed(2)}px,0) scale(${node.scale.toFixed(4)}) rotateY(${node.angle.toFixed(2)}deg)`);
      card.style.opacity = node.opacity.toFixed(3);
      card.style.pointerEvents = node.opacity > .72 ? 'auto' : 'none';
      card.style.zIndex = String(12 + Math.round((node.z + 1.16) / 2.32 * 16));
    });
    context.globalAlpha = 1;
    stage.dataset.helixPhase = phase.toFixed(4);
    stage.dataset.helixEntry = elapsed < 460 ? 'axis' : elapsed < 1500 ? 'bloom' : 'live';
    status();
  }
  function render(time) {
    frame = 0;
    if (!canRender()) { lastTime = 0; return; }
    try {
      const elapsedSeconds = lastTime ? Math.max(0, (time - lastTime) / 1000) : 0;
      const dt = Math.min(elapsedSeconds, .05);
      lastTime = time;
      elapsed += elapsedSeconds * 1000;
      if (!dragging) {
        const spin = momentum(phaseVelocity, dt), pan = momentum(panVelocity, dt);
        phase = wrap(phase + spin.distance + (canAuto() && elapsed > 460 ? dt * .34 : 0));
        phaseVelocity = spin.velocity;
        if (Math.abs(panVelocity) > 2) {
          const before = viewport.scrollLeft;
          viewport.scrollLeft += pan.distance;
          panVelocity = Math.abs(viewport.scrollLeft - before) < .1 ? 0 : pan.velocity;
        }
        if (canAuto() && elapsed > 2600) {
          const maxScroll = viewport.scrollWidth - viewport.clientWidth;
          if (maxScroll > 1) {
            const next = viewport.scrollLeft + autoRemainder + autoDirection * dt * 41;
            if (next >= maxScroll || next <= 0) {
              viewport.scrollLeft = clamp(next, 0, maxScroll);
              autoDirection = next >= maxScroll ? -1 : 1;
              autoRemainder = 0;
            } else {
              viewport.scrollLeft = next;
              autoRemainder = next - viewport.scrollLeft;
            }
          }
        } else {
          autoRemainder = 0;
        }
      }
      paint();
      if (elapsed < 1500 || canAuto() || time < stepEndsAt
        || !dragging && (Math.abs(phaseVelocity) > .008 || Math.abs(panVelocity) > 2)) requestFrame();
      else lastTime = 0;
    } catch (error) { failSafe(error); }
  }
  function colors() {
    const style = getComputedStyle(document.documentElement);
    ink = style.getPropertyValue('--ink').trim() || ink;
    accent = style.getPropertyValue('--red').trim() || accent;
  }
  function resize() {
    if (failed) return;
    width = world.clientWidth; height = world.clientHeight;
    paintWidth = Math.max(1, Math.min(width, viewport.clientWidth));
    paintRatio = Math.min(devicePixelRatio || 1, 1.5);
    canvas.style.width = `${paintWidth}px`;
    canvas.width = Math.round(paintWidth * paintRatio); canvas.height = Math.round(height * paintRatio);
    cardWidth = cards[0].offsetWidth; cardHeight = cards[0].offsetHeight;
    colors(); paint(); requestFrame();
  }
  function release(event) {
    if (pointer !== event.pointerId) return;
    if (event.type === 'lostpointercapture' && event.target !== viewport) return;
    const captured = pointer; pointer = null;
    ghostClick = dragging;
    if (event.type !== 'pointerup' || preference.matches || performance.now() - previousTime > 90) phaseVelocity = panVelocity = 0;
    dragging = false; stage.classList.remove('is-helix-dragging');
    if (viewport.hasPointerCapture(captured)) viewport.releasePointerCapture(captured);
    status(); requestFrame();
  }
  viewport.addEventListener('pointerdown', event => {
    if (failed || event.button !== 0 || pointer !== null || overlayOpen()) return;
    pointer = event.pointerId; ghostClick = false; dragging = false;
    focused = false;
    phaseVelocity = panVelocity = 0;
    startX = previousX = event.clientX; startY = event.clientY; startPhase = phase; startPan = viewport.scrollLeft; previousTime = performance.now();
    status();
  });
  viewport.addEventListener('pointermove', event => {
    if (pointer !== event.pointerId) return;
    const dx = event.clientX - startX, dy = event.clientY - startY;
    if (!dragging && Math.abs(dx) < 6) return;
    if (!dragging && event.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)) { pointer = null; requestFrame(); return; }
    if (!dragging) { dragging = true; viewport.setPointerCapture(pointer); stage.classList.add('is-helix-dragging'); }
    const now = performance.now(), dt = Math.max(8, now - previousTime) / 1000;
    const speed = (event.clientX - previousX) / dt;
    const panning = viewport.scrollWidth > viewport.clientWidth + 1;
    phase = wrap(startPhase + dx * .008);
    if (panning) viewport.scrollLeft = startPan - dx;
    phaseVelocity = clamp(.55 * phaseVelocity + .45 * speed * .008, -4, 4);
    panVelocity = panning ? clamp(.55 * panVelocity - .45 * speed, -1800, 1800) : 0;
    previousX = event.clientX; previousTime = now;
    event.preventDefault(); requestFrame();
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => viewport.addEventListener(type, release));
  viewport.addEventListener('pointerleave', event => { hovered = false; if (!dragging) release(event); requestFrame(); });
  viewport.addEventListener('pointerover', event => { if (event.pointerType !== 'touch' && !dragging) { hovered = Boolean(event.target.closest('.dna-card')); if (hovered) phaseVelocity = panVelocity = 0; status(); requestFrame(); } });
  viewport.addEventListener('pointerout', event => { if (!dragging) { hovered = Boolean(event.relatedTarget?.closest?.('.dna-card')); status(); requestFrame(); } });
  viewport.addEventListener('click', event => {
    if (ghostClick && event.detail !== 0) { event.preventDefault(); event.stopImmediatePropagation(); ghostClick = false; }
  }, true);
  viewport.addEventListener('focusin', event => { if (failed) return; focused = event.target.matches(':focus-visible'); phaseVelocity = panVelocity = 0; if (focused && elapsed < 1500) { elapsed = 2000; paint(); } status(); requestFrame(); });
  viewport.addEventListener('focusout', () => { focused = false; status(); requestFrame(); });
  function rotate(direction) {
    if (failed) return;
    phase = wrap(phase + direction * .6);
    phaseVelocity = panVelocity = 0;
    const distance = cards.length > 3
      ? (width - cardWidth - 2 * edgeGutter(width)) / (cards.length - 1)
      : 210;
    // Let the browser finish the requested step before autoplay takes over.
    stepEndsAt = preference.matches ? 0 : performance.now() + 450;
    viewport.scrollBy({ left: direction * distance, behavior: preference.matches ? 'instant' : 'smooth' });
    paint(); requestFrame();
  }
  viewport.addEventListener('keydown', event => {
    if (event.key === 'Escape' && pointer !== null) { event.preventDefault(); cancelInteraction(); }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); focused = true; rotate(event.key === 'ArrowRight' ? 1 : -1); }
    if (event.code === 'Space' && event.target === viewport) { event.preventDefault(); pauseButton.click(); }
  });
  pauseButton.addEventListener('click', () => { manualPause = !autoplayPaused(); focused = hovered = false; phaseVelocity = panVelocity = 0; status(); requestFrame(); });
  resetButton.addEventListener('click', () => { phase = .44; phaseVelocity = panVelocity = 0; autoDirection = 1; viewport.scrollLeft = 0; elapsed = preference.matches ? 2000 : 0; requestFrame(); });
  stage.querySelectorAll('[data-helix-step]').forEach(button => button.addEventListener('click', () => rotate(Number(button.dataset.helixStep))));
  viewport.addEventListener('wheel', () => { panVelocity = 0; }, { passive: true });
  viewport.addEventListener('scroll', () => { if (viewport.scrollLeft !== paintedScroll) requestFrame(); }, { passive: true });
  function cancelInteraction() {
    const captured = pointer; pointer = null; ghostClick ||= dragging; dragging = false;
    if (captured !== null && viewport.hasPointerCapture(captured)) viewport.releasePointerCapture(captured);
    stage.classList.remove('is-helix-dragging');
    phaseVelocity = panVelocity = 0; stop(); status(); requestFrame();
  }
  document.addEventListener('visibilitychange', cancelInteraction);
  window.addEventListener('blur', cancelInteraction);
  narrow.addEventListener('change', () => {
    if (narrow.matches && manualPause === null) elapsed = Math.max(elapsed, 2000);
    stop(); status(); requestFrame();
  });
  preference.addEventListener('change', () => { if (failed) return; phaseVelocity = panVelocity = 0; elapsed = 2000; stop(); paint(); requestFrame(); });
  const overlayObserver = new MutationObserver(() => { phaseVelocity = panVelocity = 0; stop(); status(); requestFrame(); });
  if (dialog) overlayObserver.observe(dialog, { attributes: true, attributeFilter: ['open'] });
  if (menu) overlayObserver.observe(menu, { attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(() => { colors(); if (canRender()) paint(); requestFrame(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  if ('IntersectionObserver' in window) new IntersectionObserver(entries => { visible = entries[0].isIntersecting; stop(); requestFrame(); }).observe(viewport);
  try {
    stage.classList.add('helix-ready');
    stage.querySelector('.helix-controls').hidden = false;
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(world);
    resizeObserver.observe(viewport);
    resize();
  } catch (error) { failSafe(error); }
})();
