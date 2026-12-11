const readingData = {
  atomic: ['01 / 阅读记录', '《原子习惯》', '我把它读进了自己的日常：留意环境怎样触发行为，也尝试把学习拆成更容易开始的小步。'],
  people: ['02 / 近期在读', '《人性的弱点》', '让我继续思考如何真诚地理解别人、表达自己；书里的建议也需要回到具体关系里检验。'],
  read: ['READ / 输入', '先读', '把阅读和待读清单分开。只有进入阅读笔记的书，才会出现在这个书架里。'],
  think: ['THINK / 理解', '再想', '遇到一个观点，先问它解决什么问题，以及它适不适合我的具体处境。'],
  try: ['TRY / 实践', '动手试', '把可用的想法变成小步骤，在学习和产品实践中检验。'],
  record: ['RECORD / 留痕', '写下来', '记录尝试与结果，让下一次调整有据可看。'],
};

// An inline three-level scene: shelf → book → method. Rendering commits immediately;
// cancelled animation completions never own navigation state.
(() => {
  'use strict';
  const bookIds = ['atomic', 'people'], steps = ['read', 'think', 'try', 'record'];
  function navigate(state, action, selectedBook = 'atomic') {
    if (action.type === 'book' && bookIds.includes(action.id)) return { book: action.id, step: null };
    if (action.type === 'step' && steps.includes(action.id)) return { book: state.book || selectedBook, step: action.id };
    if (action.type === 'switch') return { book: bookIds[((bookIds.indexOf(state.book || selectedBook) + action.direction) % bookIds.length + bookIds.length) % bookIds.length], step: null };
    if (action.type === 'stepSwitch' && state.step) return { ...state, step: steps[(steps.indexOf(state.step) + action.direction + steps.length) % steps.length] };
    if (action.type === 'back') return state.step ? { ...state, step: null } : { book: null, step: null };
    return state;
  }
  function createTransitions() {
    const active = new Set();
    return {
      add(animation, cleanup = () => {}) {
        if (!animation) { cleanup(); return; }
        active.add(animation);
        const done = () => { active.delete(animation); cleanup(); };
        animation.finished.then(done, done);
      },
      cancel() { [...active].forEach(animation => animation.cancel()); active.clear(); },
    };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { navigate, createTransitions, readingData };
  if (typeof document === 'undefined') return;
  const root = document.querySelector('.scene-books');
  if (!root) return;
  const overview = root.querySelector('.books-overview'), focus = root.querySelector('.book-focus');
  const spread = root.querySelector('.open-book'), entry = root.querySelector('.book-entry');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const transitions = createTransitions();
  let state = { book: null, step: null }, selectedBook = 'atomic', shelfTrigger = null, savedScroll = 0;
  const ease = 'cubic-bezier(.16,1,.3,1)';
  function animate(element, frames, options = {}, cleanup) {
    let animation = null;
    try { if (!preference.matches && element?.animate) animation = element.animate(frames, { duration: 580, easing: ease, ...options }); }
    catch (_) { /* Navigation remains complete even when animation is unavailable. */ }
    transitions.add(animation, cleanup);
    return animation;
  }
  const text = (selector, value) => { root.querySelector(selector).textContent = value; };
  function render() {
    overview.hidden = Boolean(state.book); focus.hidden = !state.book;
    root.dataset.bookView = state.step ? 'method' : state.book ? 'book' : 'shelf';
    root.dataset.book = state.book || '';
    root.dataset.bookStep = state.step || '';
    if (!state.book) {
      const selected = readingData[selectedBook];
      text('#reading-label', selected[0]); text('#reading-title', selected[1]); text('#reading-body', selected[2]);
      return;
    }
    const item = readingData[state.book], title = item[1].replace(/[《》]/g, ''), status = item[0].split(' / ')[1];
    root.dataset.bookTone = state.book === 'people' ? 'peach' : 'green';
    text('.book-state-label', item[0]); text('.book-focus-title', item[1]); text('.book-focus-summary', item[2]);
    text('.cover-title', title); text('.cover-status', status); text('.spread-title', title); text('.spread-status', status);
    text('.spread-excerpt', item[2]); text('.book-position', `0${bookIds.indexOf(state.book) + 1} / 02`);
    text('.book-back', state.step ? '← 返回书籍' : '← 返回书架');
    root.querySelectorAll('[data-book-choice]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.bookChoice === state.book)));
    entry.hidden = !state.step;
    root.querySelector('.book-step-map').hidden = Boolean(state.step);
    root.querySelectorAll('[data-book-step]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.bookStep === state.step)));
    root.querySelectorAll('.machine-book').forEach(button => {
      button.classList.toggle('is-active', button.dataset.reading === state.book);
      button.setAttribute('aria-expanded', String(button.dataset.reading === state.book));
      button.setAttribute('aria-pressed', String(button.dataset.reading === state.book));
    });
    if (state.step) {
      const step = readingData[state.step];
      text('.book-entry-title', step[1]); text('.book-entry-body', step[2]);
      text('.entry-book-title', item[1]); text('.entry-book-summary', item[2]); text('.entry-book-status', status);
      text('.step-position', `0${steps.indexOf(state.step) + 1} / 04`);
    }
    text('.book-focus-footnote', `${item[1]} · ${status} / ${state.step ? readingData[state.step][1] : '点击步骤继续展开，按 Esc 返回书架'}`);
  }
  function flyCover(source, target, returning = false) {
    if (preference.matches || !source || !target || !source.width || !target.width) return;
    const clone = document.createElement('div');
    clone.className = 'book-flight'; clone.setAttribute('aria-hidden', 'true');
    clone.dataset.tone = state.book === 'people' || shelfTrigger?.dataset.reading === 'people' ? 'peach' : 'green';
    const heading = document.createElement('strong');
    heading.textContent = readingData[state.book || shelfTrigger?.dataset.reading || 'atomic'][1].replace(/[《》]/g, '');
    clone.append(heading); document.body.append(clone);
    Object.assign(clone.style, { left: `${target.left}px`, top: `${target.top}px`, width: `${target.width}px`, height: `${target.height}px` });
    const transform = `translate(${source.left - target.left}px,${source.top - target.top}px) scale(${source.width / target.width},${source.height / target.height})`;
    animate(clone, [{ transform, opacity: .95 }, { transform: 'none', opacity: returning ? .15 : 0 }], { duration: returning ? 420 : 680 }, () => clone.remove());
  }
  function dispatch(action, trigger) {
    const previous = state, next = navigate(state, action, selectedBook);
    if (next === previous) return;
    const from = previous.book ? spread.getBoundingClientRect() : trigger?.getBoundingClientRect();
    // Capture the current presentation before cancelling; FLIP keeps the book
    // continuous when its scene changes column, size, or is interrupted midway.
    transitions.cancel();
    state = next;
    if (next.book) selectedBook = next.book;
    if (!previous.book && next.book) { shelfTrigger = trigger || root.querySelector(`[data-reading="${next.book}"]`); savedScroll = scrollY; }
    if (next.book && next.book !== previous.book) shelfTrigger = root.querySelector(`[data-reading="${next.book}"]`);
    render();
    if (!next.book) {
      root.querySelectorAll('.machine-book').forEach(button => button.setAttribute('aria-expanded', 'false'));
      window.scrollTo({ top: savedScroll, behavior: 'instant' });
      const destination = shelfTrigger?.getBoundingClientRect();
      flyCover(from, destination, true);
      animate(overview, [{ opacity: .25 }, { opacity: 1 }], { duration: 420 });
      shelfTrigger?.focus({ preventScroll: true });
      return;
    }
    if ((!previous.book && root.getBoundingClientRect().top < 60) || matchMedia('(max-width:760px)').matches) root.scrollIntoView({ block: 'start', behavior: 'instant' });
    const destination = spread.getBoundingClientRect();
    if (!previous.book) {
      flyCover(from, { left: destination.left + destination.width / 2, top: destination.top, width: destination.width / 2, height: destination.height });
      animate(root.querySelector('.book-cover'), [{ transform: 'rotateY(0deg)', opacity: 1 }, { transform: 'rotateY(-150deg)', opacity: 1, offset: .8 }, { transform: 'rotateY(-166deg)', opacity: 0 }], { duration: 860, delay: 90 });
      animate(spread, [{ opacity: .2, transform: 'translateY(30px) scale(.82) rotate(-5deg)' }, { opacity: 1, transform: 'none' }], { duration: 720 });
    } else {
      const flip = `translate(${from.left + from.width / 2 - destination.left - destination.width / 2}px,${from.top + from.height / 2 - destination.top - destination.height / 2}px) scale(${from.width / destination.width},${from.height / destination.height})`;
      animate(spread, [{ opacity: 1, transform: flip }, { opacity: 1, transform: 'none' }], { duration: 620 });
      if (previous.book !== next.book) animate(root.querySelector('.book-leaf-right'), [{ transform: 'rotateY(0)' }, { transform: 'rotateY(-24deg)', offset: .35 }, { transform: 'rotateY(0)' }], { duration: 650 });
    }
    animate(root.querySelector('.book-focus-heading'), [{ opacity: .1, translate: '0 16px' }, { opacity: 1, translate: '0 0' }], { duration: 560, delay: 100 });
    if (state.step) {
      animate(entry, [{ opacity: .1, translate: '28px 0' }, { opacity: 1, translate: '0 0' }], { duration: 500, delay: 90 });
      root.querySelector('.book-entry-title').focus({ preventScroll: true });
    } else {
      root.querySelectorAll('[data-book-step]').forEach((button, index) => animate(button, [{ opacity: 0, translate: `${index % 2 ? 16 : -16}px ${index < 2 ? -10 : 10}px` }, { opacity: 1, translate: '0 0' }], { duration: 580, delay: 240 + index * 45 }));
      animate(root.querySelector('.book-connectors'), [{ strokeDashoffset: 650, opacity: 0 }, { strokeDashoffset: 0, opacity: 1 }], { duration: 620, delay: 120 });
      (action.type === 'back' && previous.step ? root.querySelector(`[data-book-step="${previous.step}"]`) : root.querySelector('.book-focus-title')).focus({ preventScroll: true });
    }
    if (preference.matches) transitions.cancel();
  }
  root.querySelectorAll('[data-reading]').forEach(button => button.addEventListener('click', () => dispatch({ type: bookIds.includes(button.dataset.reading) ? 'book' : 'step', id: button.dataset.reading }, button)));
  root.querySelectorAll('[data-book-step]').forEach(button => button.addEventListener('click', () => dispatch({ type: 'step', id: button.dataset.bookStep }, button)));
  root.querySelectorAll('[data-book-choice]').forEach(button => button.addEventListener('click', () => dispatch({ type: 'book', id: button.dataset.bookChoice }, button)));
  root.querySelector('.book-back').addEventListener('click', () => dispatch({ type: 'back' }));
  root.querySelector('.book-previous').addEventListener('click', () => dispatch({ type: 'switch', direction: -1 }));
  root.querySelector('.book-next').addEventListener('click', () => dispatch({ type: 'switch', direction: 1 }));
  root.querySelector('.step-previous').addEventListener('click', () => dispatch({ type: 'stepSwitch', direction: -1 }));
  root.querySelector('.step-next').addEventListener('click', () => dispatch({ type: 'stepSwitch', direction: 1 }));
  root.querySelector('.book-focus-scene').addEventListener('click', event => {
    if (event.target.closest('button,a,.book-focus-heading,.book-entry')) return;
    const box = spread.getBoundingClientRect();
    if (event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom) return;
    dispatch({ type: 'back' });
  });
  root.addEventListener('keydown', event => {
    if (!state.book || !document.querySelector('#mobile-menu')?.hidden || event.altKey || event.ctrlKey || event.metaKey) return;
    if (['ArrowLeft', 'ArrowRight'].includes(event.key)) { event.preventDefault(); dispatch({ type: state.step ? 'stepSwitch' : 'switch', direction: event.key === 'ArrowRight' ? 1 : -1 }); }
  });
  document.addEventListener('keydown', event => {
    if (state.book && event.key === 'Escape' && !event.defaultPrevented && document.querySelector('#mobile-menu')?.hidden) { event.preventDefault(); dispatch({ type: 'back' }); }
  });
  preference.addEventListener('change', () => transitions.cancel());
  document.addEventListener('visibilitychange', () => { if (document.hidden) transitions.cancel(); });
  window.addEventListener('resize', () => transitions.cancel());
  root.querySelectorAll('.machine-book').forEach(button => { button.setAttribute('aria-controls', 'book-focus'); button.setAttribute('aria-expanded', 'false'); });
  focus.id = 'book-focus'; root.classList.add('books-ready'); render();
})();
