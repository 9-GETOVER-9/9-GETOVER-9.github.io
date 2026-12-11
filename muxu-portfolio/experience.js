/* Shared motion: small, interruptible animations without a rendering framework. */
(() => {
  'use strict';
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = 'cubic-bezier(.16,1,.3,1)';
  const active = new Set();
  const locks = new Set();
  let savedOverflow = '';
  function lock(owner, value) {
    if (value) {
      if (!locks.size) savedOverflow = document.body.style.overflow;
      locks.add(owner);
      document.body.style.overflow = 'hidden';
    } else {
      locks.delete(owner);
      if (!locks.size) document.body.style.overflow = savedOverflow;
    }
  }
  function animate(element, frames, options = {}) {
    if (!element || preference.matches || !element.animate) return null;
    const animation = element.animate(frames, { duration: 480, easing: ease, ...options });
    active.add(animation);
    animation.finished.then(() => active.delete(animation), () => active.delete(animation));
    return animation;
  }
  function settle(animation, callback) {
    if (animation) animation.finished.then(callback, callback); else callback();
  }
  // Content updates happen immediately; only the new visual is animated. Rapid changes cancel safely.
  const pulses = new WeakMap();
  function refresh(element, bringIntoView = false) {
    if (!element) return;
    pulses.get(element)?.cancel();
    pulses.set(element, animate(element, [
      { opacity: .3, transform: 'translateY(9px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ], { duration: 360 }));
    if (bringIntoView && matchMedia('(max-width:760px)').matches) {
      const rect = element.getBoundingClientRect();
      if (rect.top < 70 || rect.bottom > innerHeight) element.scrollIntoView({ block: 'center', behavior: preference.matches ? 'instant' : 'smooth' });
    }
  }

  const menus = new WeakMap();
  function setMenu(menu, button, open, restoreFocus = true) {
    let state = menus.get(menu);
    if (!state) { state = { revision: 0, animations: [] }; menus.set(menu, state); }
    const revision = ++state.revision;
    const sheet = menu.querySelector('.menu-sheet');
    const overlay = menu.querySelector('.menu-overlay');
    const current = !menu.hidden ? getComputedStyle(sheet).transform : 'translateX(42px)';
    const opacity = !menu.hidden ? getComputedStyle(overlay).opacity : '0';
    state.animations.forEach(animation => animation?.cancel());
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? '关闭导航' : '打开导航');
    menu.inert = !open;
    if (open) {
      menu.hidden = false;
      lock(menu, true);
      sheet.querySelector('a')?.focus({ preventScroll: true });
    } else if (restoreFocus) button.focus({ preventScroll: true });
    state.animations = [
      animate(sheet, [{ transform: current, opacity: open ? .7 : 1 }, { transform: open ? 'translateX(0)' : 'translateX(42px)', opacity: open ? 1 : 0 }], { duration: open ? 440 : 220 }),
      animate(overlay, [{ opacity }, { opacity: open ? 1 : 0 }], { duration: open ? 300 : 220 }),
    ];
    if (open) sheet.querySelectorAll('a').forEach((link, index) => animate(link, [{ opacity: 0, translate: '18px 0' }, { opacity: 1, translate: '0 0' }], { duration: 360, delay: index * 35 }));
    settle(state.animations[0], () => {
      if (revision !== state.revision || open) return;
      menu.hidden = true;
      lock(menu, false);
    });
  }

  const dialogs = new WeakMap();
  function closeDialog(dialog) {
    const state = dialogs.get(dialog);
    if (!dialog.open || !state || state.closing) return;
    state.closing = true;
    // Read the in-flight transform before cancelling, so Escape during entry never jumps.
    const current = getComputedStyle(dialog).transform;
    state.animation?.cancel();
    dialog.dataset.closing = 'true';
    const rect = state.trigger?.isConnected ? state.trigger.getBoundingClientRect() : null;
    const target = dialog.getBoundingClientRect();
    const end = rect && rect.bottom > 0 && rect.top < innerHeight
      ? `translate(${rect.left + rect.width / 2 - target.left - target.width / 2}px,${rect.top + rect.height / 2 - target.top - target.height / 2}px) scale(.35)`
      : 'translateY(15px) scale(.96)';
    state.animation = animate(dialog, [{ transform: current, opacity: 1 }, { transform: end, opacity: 0 }], { duration: 260 });
    settle(state.animation, () => {
      dialog.close();
      delete dialog.dataset.closing;
      state.closing = false;
      lock(dialog, false);
      if (state.trigger?.isConnected) state.trigger.focus({ preventScroll: true });
    });
  }
  function openDialog(dialog, trigger) {
    if (!dialog || dialog.open) return;
    let state = dialogs.get(dialog);
    if (!state) {
      state = {};
      dialogs.set(dialog, state);
      dialog.querySelector('.dialog-close')?.addEventListener('click', () => closeDialog(dialog));
      dialog.addEventListener('cancel', event => { event.preventDefault(); closeDialog(dialog); });
      // Only a pointer gesture entirely outside the sheet dismisses it.
      let outside = false;
      const isOutside = event => {
        const rect = dialog.getBoundingClientRect();
        return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
      };
      dialog.addEventListener('pointerdown', event => { outside = event.target === dialog && isOutside(event); });
      dialog.addEventListener('click', event => { if (outside && event.target === dialog && isOutside(event)) closeDialog(dialog); outside = false; });
      dialog.addEventListener('close', () => lock(dialog, false));
    }
    state.trigger = trigger || document.activeElement;
    state.closing = false;
    const from = state.trigger?.getBoundingClientRect();
    dialog.showModal();
    lock(dialog, true);
    const to = dialog.getBoundingClientRect();
    const transform = from
      ? `translate(${from.left + from.width / 2 - to.left - to.width / 2}px,${from.top + from.height / 2 - to.top - to.height / 2}px) scale(${Math.max(.18, from.width / to.width)},${Math.max(.18, from.height / to.height)})`
      : 'translateY(20px) scale(.95)';
    state.animation = animate(dialog, [{ transform, opacity: .4 }, { transform: 'translate(0,0) scale(1)', opacity: 1 }], { duration: 640 });
    animate(dialog.querySelector('.dialog-copy') || dialog.querySelector('h2'), [{ opacity: 0, translate: '0 12px' }, { opacity: 1, translate: '0 0' }], { duration: 340, delay: 160 });
    dialog.querySelector('.dialog-close')?.focus({ preventScroll: true });
  }

  function dragRail(rail) {
    let pointer = null, startX = 0, startY = 0, startScroll = 0;
    let previousX = 0, previousTime = 0, velocity = 0, frame = 0, dragging = false, suppressClick = false;
    const stop = () => { cancelAnimationFrame(frame); frame = 0; rail.classList.remove('is-coasting'); };
    function coast(time) {
      const dt = Math.min(40, time - previousTime);
      previousTime = time;
      const before = rail.scrollLeft;
      rail.scrollLeft += velocity * 210 * (1 - Math.exp(-dt / 210));
      velocity *= Math.exp(-dt / 210);
      if (Math.abs(velocity) > .025 && Math.abs(rail.scrollLeft - before) > .1 && !document.hidden) frame = requestAnimationFrame(coast);
      else stop();
    }
    rail.addEventListener('pointerdown', event => {
      stop(); suppressClick = false;
      // Touch uses the browser's native momentum and vertical axis arbitration.
      if (event.pointerType === 'touch' || event.button !== 0) return;
      pointer = event.pointerId; dragging = false; velocity = 0;
      startX = previousX = event.clientX; startY = event.clientY;
      startScroll = rail.scrollLeft; previousTime = performance.now();
    });
    rail.addEventListener('pointermove', event => {
      if (pointer !== event.pointerId) return;
      const dx = event.clientX - startX;
      if (!dragging && Math.abs(dx) < 6) return;
      if (!dragging && Math.abs(event.clientY - startY) > Math.abs(dx)) { pointer = null; return; }
      if (!dragging) { dragging = true; rail.setPointerCapture(pointer); rail.classList.add('is-dragging'); }
      const time = performance.now();
      const dt = Math.max(8, time - previousTime);
      velocity = .6 * velocity + .4 * (previousX - event.clientX) / dt;
      rail.scrollLeft = startScroll - dx;
      previousX = event.clientX; previousTime = time;
      event.preventDefault();
    });
    function end(event) {
      if (pointer !== event.pointerId) return;
      const captured = pointer; pointer = null;
      suppressClick = dragging;
      rail.classList.remove('is-dragging');
      if (rail.hasPointerCapture(captured)) rail.releasePointerCapture(captured);
      if (dragging && event.type === 'pointerup' && performance.now() - previousTime < 90 && !preference.matches) {
        rail.classList.add('is-coasting'); previousTime = performance.now(); frame = requestAnimationFrame(coast);
      }
      dragging = false;
    }
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => rail.addEventListener(type, end));
    rail.addEventListener('pointerleave', event => { if (!dragging) end(event); });
    rail.addEventListener('click', event => {
      if (suppressClick) { suppressClick = false; event.preventDefault(); event.stopImmediatePropagation(); }
      stop();
    }, true);
    rail.addEventListener('wheel', stop, { passive: true });
    rail.addEventListener('keydown', event => {
      stop();
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      rail.scrollBy({ left: (event.key === 'ArrowRight' ? 1 : -1) * 290, behavior: preference.matches ? 'instant' : 'smooth' });
    });
    document.addEventListener('visibilitychange', stop);
    preference.addEventListener('change', stop);
  }

  // Pointer springs run only while moving and settle fully. Reading never requires a render loop.
  const springResets = [];
  if (matchMedia('(pointer:fine)').matches) {
    document.querySelectorAll('.desktop-nav a, .header-github, .intro-replay, .about-scene-portrait, .machine-frame, .editorial-art').forEach(element => {
      const depth = element.matches('.about-scene-portrait, .machine-frame, .editorial-art');
      let x = 0, y = 0, vx = 0, vy = 0, tx = 0, ty = 0, frame = 0, previous = 0, bounds;
      const reset = () => { tx = 0; ty = 0; start(); };
      function tick(time) {
        const dt = Math.min((time - previous) / 1000 || .016, .025); previous = time;
        vx += ((tx - x) * 260 - vx * 22) / .42 * dt;
        vy += ((ty - y) * 260 - vy * 22) / .42 * dt;
        x += vx * dt; y += vy * dt;
        if (depth) element.style.transform = `perspective(1000px) rotateX(${-y * .38}deg) rotateY(${x * .38}deg)`;
        else element.style.translate = `${x}px ${y}px`;
        if (Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(vx) + Math.abs(vy) > .08) frame = requestAnimationFrame(tick);
        else { frame = 0; if (!tx && !ty) { element.style.transform = ''; element.style.translate = ''; } }
      }
      function start() { if (!frame) { previous = performance.now(); frame = requestAnimationFrame(tick); } }
      const clear = () => { cancelAnimationFrame(frame); frame = 0; tx = ty = x = y = vx = vy = 0; element.style.transform = ''; element.style.translate = ''; };
      springResets.push(clear);
      element.addEventListener('pointerenter', () => { bounds = element.getBoundingClientRect(); });
      element.addEventListener('pointermove', event => {
        if (preference.matches || event.pointerType === 'touch' || !bounds) return;
        const strength = depth ? .035 : .16;
        tx = Math.max(-9, Math.min(9, (event.clientX - bounds.left - bounds.width / 2) * strength));
        ty = Math.max(-7, Math.min(7, (event.clientY - bounds.top - bounds.height / 2) * strength)); start();
      });
      element.addEventListener('pointerleave', reset);
      element.addEventListener('blur', reset);
    });
  }

  // Layered entrance; CSS content remains visible if JavaScript or the observer fails.
  if (!preference.matches && 'IntersectionObserver' in window) {
    const targets = document.querySelectorAll('.about-scene-copy > *, .about-scene-portrait, .system-section, .books-intro > *, .machine-frame, .reading-detail, .editorial-intro > *, .editorial-art, .note-item, .growth-heading, .growth-row-title');
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      animate(entry.target, [{ opacity: 0, translate: '0 22px' }, { opacity: 1, translate: '0 0' }], { duration: 650, delay: Number(entry.target.dataset.arrivalDelay || 0) });
    }), { threshold: .06 });
    targets.forEach((target, index) => { target.dataset.arrivalDelay = Math.min(index % 7 * 45, 220); observer.observe(target); });
  }
  if ('IntersectionObserver' in window) {
    const ambientObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      entry.target.classList.toggle('motion-in-view', entry.isIntersecting);
    }));
    document.querySelectorAll('.reading-machine, .editorial-art, .dna-stage, .editorial-rule, .portrait-isolated').forEach(element => ambientObserver.observe(element));
  }
  document.addEventListener('visibilitychange', () => {
    document.documentElement.classList.toggle('motion-suspended', document.hidden);
    if (document.hidden) springResets.forEach(reset => reset());
  });
  preference.addEventListener('change', () => {
    if (preference.matches) { active.forEach(animation => animation.finish()); springResets.forEach(reset => reset()); }
  });
  window.PortfolioMotion = { setMenu, openDialog, closeDialog, refresh, dragRail };
})();
