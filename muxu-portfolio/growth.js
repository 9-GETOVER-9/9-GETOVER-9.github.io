const growthDetails = {
  observe: '从自己遇到的卡点出发，先问问题在哪里。自己的学习体验是起点，也要承认它不能代表所有人。',
  prototype: '做出小而可用的版本，让想法能够被检验。技术实现会借助 AI，但需求判断和使用流程需要自己持续理解。',
  iterate: '使用过程中发现不顺手，就继续调整。听力网站已经经历了持续打磨，下一步仍需要更多真实使用反馈。',
  review: '记录有效与无效的部分，留下判断依据，再把反馈带回下一轮。',
  english: '英语学习是我持续遇到真实问题的地方，也成为听力网站和阅读训练工具的出发点。',
  reading: '阅读之后，我希望留下可回看的理解，把有用的观点放进具体生活或项目中检验。',
  notes: '我会把学习和项目里的卡点写下来。记录帮助我看清过程，也避免把计划当作已完成的成果。',
  continue: '比起一个完美的起点，我更想要一个可以继续改进的作品。',
};

/* Circular arc and focus/zoom sequence informed by the MIT-licensed ljj-world
   CircularGallery / DeskArchivePage. Native DOM renderer; see THIRD_PARTY_NOTICES.md. */
(() => {
  'use strict';
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const mod = (value, total) => ((value % total) + total) % total;
  const wrapDistance = (value, period) => mod(value + period / 2, period) - period / 2;
  function arcPosition(x, halfWidth, direction) {
    const bend = halfWidth * .18, radius = (halfWidth ** 2 + bend ** 2) / (2 * bend);
    const effective = Math.min(Math.abs(x), halfWidth);
    return { y: direction * (radius - Math.sqrt(Math.max(0, radius ** 2 - effective ** 2))), angle: direction * Math.sign(x) * Math.asin(effective / radius) * 180 / Math.PI };
  }
  function createRailModel(count, step = 330, reduced = false) {
    let current = 0, target = 0, gesture = null, suppress = false;
    return {
      get current() { return current; }, get target() { return target; },
      get index() { return mod(Math.round(current / step), count); },
      get dragging() { return Boolean(gesture?.dragging); },
      get active() { return Boolean(gesture); },
      get moving() { return Math.abs(target - current) > .1; },
      position(index) { return wrapDistance(index * step - current, count * step); },
      resize(value) { current = current / step * value; target = target / step * value; step = value; },
      reduce(value) { reduced = value; if (value) current = target; },
      down(x, y, touch = false) { target = current; gesture = { x, y, start: current, touch, dragging: false }; suppress = false; },
      move(x, y) {
        if (!gesture) return false;
        const dx = x - gesture.x, dy = y - gesture.y;
        if (!gesture.dragging && Math.abs(dx) < 7) return false;
        if (!gesture.dragging && gesture.touch && Math.abs(dy) > Math.abs(dx)) { gesture = null; return false; }
        gesture.dragging = true; target = gesture.start - dx * 1.15;
        if (reduced) current = target;
        return true;
      },
      release(cancelled = false) {
        if (!gesture) return;
        suppress = gesture.dragging; gesture = null;
        target = cancelled ? current : Math.round(target / step) * step;
        if (reduced) current = target;
      },
      consumeClick() { const result = suppress; suppress = false; return result; },
      cancel() { suppress ||= Boolean(gesture?.dragging); gesture = null; target = current; },
      go(direction) { gesture = null; target = (Math.round(target / step) + direction) * step; if (reduced) current = target; },
      select(index) { target = current + wrapDistance(index * step - current, count * step); if (reduced) current = target; },
      wheel(delta) { target += delta; if (reduced) current = target; },
      snap() { target = Math.round(target / step) * step; if (reduced) current = target; },
      tick(seconds) {
        current += (target - current) * (reduced ? 1 : 1 - .928 ** (Math.min(.05, seconds) * 60));
        if (Math.abs(target - current) < .1) current = target;
        const period = count * step;
        if (Math.abs(current) > period * 100) { const shift = Math.trunc(current / period) * period; current -= shift; target -= shift; }
        return current;
      },
    };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { arcPosition, createRailModel, growthDetails };
  if (typeof document === 'undefined') return;
  const root = document.querySelector('.scene-growth');
  if (!root) return;
  const dialog = document.querySelector('#growth-dialog');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const menu = document.querySelector('#mobile-menu');
  const galleries = [], effects = new Set();
  let selection = null, detailEffect = null;
  function animate(element, frames, options = {}) {
    if (preference.matches || !element?.animate) return null;
    let effect;
    try { effect = element.animate(frames, { duration: 580, easing: 'cubic-bezier(.16,1,.3,1)', ...options }); } catch (_) { return null; }
    effects.add(effect); effect.finished.then(() => effects.delete(effect), () => effects.delete(effect));
    return effect;
  }
  const blocked = () => document.hidden || dialog.open || !menu.hidden;
  function makeGallery(rail, rowIndex) {
    const row = rail.closest('.growth-row'), cards = [...rail.querySelectorAll('[data-growth]')];
    const model = createRailModel(cards.length, 330, preference.matches);
    let width = 1, height = 300, cardWidth = 300, cardHeight = 210, frame = 0, last = 0, pointer = null, visible = true, snapTimer = 0, readoutValue = '';
    const controls = document.createElement('div'); controls.className = 'growth-gallery-controls mono';
    const previous = document.createElement('button'), next = document.createElement('button'), readout = document.createElement('span');
    previous.type = next.type = 'button'; previous.textContent = '←'; next.textContent = '→';
    previous.setAttribute('aria-label', `上一张${rowIndex ? '做自己' : '做产品'}卡片`); next.setAttribute('aria-label', `下一张${rowIndex ? '做自己' : '做产品'}卡片`);
    controls.append(previous, readout, next); row.querySelector('.growth-row-title').append(controls);
    function paint() {
      cards.forEach((card, index) => {
        const x = model.position(index), arc = arcPosition(x, width / 2, rowIndex ? 1 : -1);
        const focus = Math.max(0, 1 - Math.abs(x) / (cardWidth * 1.35));
        card.style.setProperty('--gallery-transform', `translate3d(${(width / 2 + x - cardWidth / 2).toFixed(2)}px,${(height / 2 + arc.y - cardHeight / 2).toFixed(2)}px,0) rotate(${arc.angle.toFixed(3)}deg) scale(${(.91 + focus * .17).toFixed(4)})`);
        card.style.filter = `brightness(${(.78 + focus * .22).toFixed(3)})`;
        card.style.zIndex = String(10 + Math.round(focus * 10));
        card.setAttribute('aria-current', index === model.index ? 'true' : 'false');
      });
      rail.dataset.galleryIndex = String(model.index); rail.dataset.galleryPosition = model.current.toFixed(2);
      const value = `0${model.index + 1} / 0${cards.length}`;
      if (value !== readoutValue) { readout.textContent = value; readoutValue = value; }
    }
    const stop = () => { cancelAnimationFrame(frame); frame = 0; last = 0; };
    function request() { if (!frame && visible && !blocked()) frame = requestAnimationFrame(tick); }
    function tick(time) {
      frame = 0;
      if (blocked() || !visible) { last = 0; return; }
      model.tick(last ? (time - last) / 1000 : 1 / 60); last = time; paint();
      if (model.moving) request(); else last = 0;
    }
    function release(event) {
      if (pointer !== event.pointerId) return;
      const captured = pointer; pointer = null;
      model.release(event.type !== 'pointerup');
      rail.classList.remove('is-dragging');
      if (rail.hasPointerCapture(captured)) rail.releasePointerCapture(captured);
      paint(); request();
    }
    function cancel() {
      clearTimeout(snapTimer); snapTimer = 0; model.cancel(); stop();
      const captured = pointer; pointer = null;
      if (captured !== null && rail.hasPointerCapture(captured)) rail.releasePointerCapture(captured);
      rail.classList.remove('is-dragging');
    }
    function move(direction, keyboard = false) {
      if (blocked()) return;
      if (pointer !== null) cancel();
      clearTimeout(snapTimer); model.go(direction); request();
      if (keyboard && document.activeElement?.matches('[data-growth]')) cards[mod(Math.round(model.target / (cardWidth + gap())), cards.length)].focus({ preventScroll: true });
      if (preference.matches) paint();
    }
    function gap() { return Math.max(32, (width + cardWidth + 40) / cards.length - cardWidth); }
    function resize() {
      cancel();
      width = rail.clientWidth; height = rail.clientHeight;
      cardWidth = Math.min(440, Math.max(245, width * .30)); cardHeight = cardWidth * .62;
      model.resize(cardWidth + gap());
      cards.forEach(card => { card.style.width = `${cardWidth}px`; card.style.height = `${cardHeight}px`; });
      paint();
    }
    rail.addEventListener('pointerdown', event => {
      if (event.button !== 0 || pointer !== null || blocked()) return;
      clearTimeout(snapTimer); pointer = event.pointerId; model.down(event.clientX, event.clientY, event.pointerType === 'touch');
    });
    rail.addEventListener('pointermove', event => {
      if (event.pointerId !== pointer) return;
      if (model.move(event.clientX, event.clientY)) {
        rail.setPointerCapture(pointer); rail.classList.add('is-dragging'); event.preventDefault(); request();
        if (preference.matches) paint();
      } else if (!model.active) pointer = null;
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => rail.addEventListener(type, release));
    rail.addEventListener('pointerleave', event => { if (!model.dragging) release(event); });
    rail.addEventListener('click', event => { if (event.detail !== 0 && model.consumeClick()) { event.preventDefault(); event.stopImmediatePropagation(); } }, true);
    rail.addEventListener('wheel', event => {
      if (blocked() || Math.abs(event.deltaX) <= Math.abs(event.deltaY) && !event.shiftKey) return;
      event.preventDefault(); model.wheel(clamp(event.deltaX || event.deltaY, -180, 180)); request();
      if (preference.matches) paint();
      clearTimeout(snapTimer); snapTimer = setTimeout(() => { model.snap(); request(); if (preference.matches) paint(); }, 150);
    }, { passive: false });
    rail.addEventListener('keydown', event => {
      if (event.key === 'Escape' && model.active) { event.preventDefault(); cancel(); }
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      if (['ArrowLeft', 'ArrowRight'].includes(event.key)) { event.preventDefault(); move(event.key === 'ArrowRight' ? 1 : -1, true); }
    });
    rail.addEventListener('focusin', event => { const index = cards.indexOf(event.target); if (index >= 0 && event.target.matches(':focus-visible') && !dialog.open) { model.select(index); request(); if (preference.matches) paint(); } });
    cards.forEach((card, index) => card.addEventListener('click', () => {
      cancel(); selection = { gallery, index }; renderDetail(); PortfolioMotion.openDialog(dialog, card);
    }));
    previous.addEventListener('click', () => move(-1)); next.addEventListener('click', () => move(1));
    const gallery = { cards, model, cancel, request, paint, resize };
    if ('IntersectionObserver' in window) new IntersectionObserver(entries => { visible = entries[0].isIntersecting; if (!visible) cancel(); else request(); }).observe(rail);
    rail.classList.add('gallery-ready');
    new ResizeObserver(resize).observe(rail); resize();
    cards.forEach((card, index) => animate(card.querySelector('.growth-card-face'), [{ opacity: 0, transform: `translateX(${rowIndex ? 70 : -70}px) scale(.94)` }, { opacity: 1, transform: 'none' }], { duration: 760, delay: index * 90 + rowIndex * 180 }));
    return gallery;
  }
  function renderDetail(direction = 0) {
    if (!selection) return;
    const { gallery, index } = selection, card = gallery.cards[index];
    dialog.querySelector('#growth-dialog-label').textContent = `${gallery === galleries[0] ? '做产品' : '做自己'} / ${card.querySelector('small').textContent}`;
    dialog.querySelector('#growth-dialog-title').textContent = card.querySelector('strong').textContent;
    dialog.querySelector('#growth-dialog-body').textContent = growthDetails[card.dataset.growth];
    dialog.querySelector('.growth-dialog-symbol').textContent = card.querySelector('.growth-art').textContent;
    dialog.querySelector('.growth-lightbox-art').className = `growth-lightbox-art ${[...card.classList].find(name => name.startsWith('tone-'))}`;
    dialog.querySelector('.growth-dialog-count').textContent = `0${index + 1} / 0${gallery.cards.length}`;
    dialog.dataset.growthId = card.dataset.growth;
    detailEffect?.cancel();
    if (direction) detailEffect = animate(dialog.querySelector('.growth-lightbox-panel'), [{ opacity: .3, transform: `translateX(${direction * 22}px) scale(.98)` }, { opacity: 1, transform: 'none' }], { duration: 340 });
  }
  function moveDetail(direction) {
    if (!selection || !dialog.open || dialog.dataset.closing) return;
    selection.index = mod(selection.index + direction, selection.gallery.cards.length); renderDetail(direction);
  }
  dialog.querySelector('.growth-dialog-previous').addEventListener('click', () => moveDetail(-1));
  dialog.querySelector('.growth-dialog-next').addEventListener('click', () => moveDetail(1));
  let outside = false;
  dialog.addEventListener('pointerdown', event => { outside = event.target === dialog; });
  dialog.addEventListener('click', event => { if (outside && event.target === dialog) PortfolioMotion.closeDialog(dialog); outside = false; });
  document.addEventListener('keydown', event => {
    if (!dialog.open || dialog.dataset.closing || event.altKey || event.metaKey || event.ctrlKey) return;
    if (['ArrowLeft', 'ArrowRight'].includes(event.key)) { event.preventDefault(); moveDetail(event.key === 'ArrowRight' ? 1 : -1); }
  });
  let swipe = null;
  dialog.querySelector('.growth-lightbox-art').addEventListener('pointerdown', event => { if (event.pointerType === 'touch') swipe = { x: event.clientX, y: event.clientY }; });
  dialog.querySelector('.growth-lightbox-art').addEventListener('pointerup', event => {
    if (!swipe) return;
    const dx = event.clientX - swipe.x, dy = event.clientY - swipe.y; swipe = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) moveDetail(dx < 0 ? 1 : -1);
  });
  dialog.querySelector('.growth-lightbox-art').addEventListener('pointercancel', () => { swipe = null; });
  dialog.addEventListener('close', () => { detailEffect?.cancel(); swipe = null; galleries.forEach(gallery => gallery.request()); });
  document.querySelectorAll('.growth-rail').forEach((rail, index) => galleries.push(makeGallery(rail, index)));
  root.classList.add('growth-ready');
  function suspend() { galleries.forEach(gallery => blocked() ? gallery.cancel() : gallery.request()); }
  new MutationObserver(suspend).observe(dialog, { attributes: true, attributeFilter: ['open'] });
  new MutationObserver(suspend).observe(menu, { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('visibilitychange', suspend);
  window.addEventListener('blur', () => galleries.forEach(gallery => gallery.cancel()));
  preference.addEventListener('change', () => { effects.forEach(effect => effect.finish()); galleries.forEach(gallery => { gallery.cancel(); gallery.model.reduce(preference.matches); if (preference.matches) gallery.model.snap(); gallery.paint(); }); });
})();
