/* Small enhancements for the approved editorial layouts; scene engines stay separate. */
(() => {
  'use strict';
  document.querySelectorAll('[data-element-link]').forEach(link => link.addEventListener('click', () => {
    const key = link.dataset.elementLink;
    const tab = document.querySelector(`.element-tab[data-element="${key}"]`);
    if (tab) tab.click();
    else try { sessionStorage.setItem('portfolio-element', key); } catch (_) { /* Optional navigation context. */ }
  }));
  if (document.querySelector('.element-tab')) {
    try {
      const key = sessionStorage.getItem('portfolio-element');
      if (key && location.hash === '#elements') document.querySelector(`.element-tab[data-element="${key}"]`)?.click();
      sessionStorage.removeItem('portfolio-element');
    } catch (_) { /* The wood tab remains the default. */ }
  }
  const filters = [...document.querySelectorAll('[data-note-filter]')];
  const notes = [...document.querySelectorAll('[data-note]')];
  filters.forEach(button => button.addEventListener('click', () => {
    const category = button.dataset.noteFilter;
    filters.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
    notes.forEach(note => { note.hidden = category !== 'all' && note.querySelector('small').textContent !== category; });
    const selected = notes.find(note => !note.hidden && note.classList.contains('is-active')) || notes.find(note => !note.hidden);
    selected?.click();
  }));
})();
