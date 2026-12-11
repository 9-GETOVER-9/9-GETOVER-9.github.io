const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const introKey = 'muxu-portfolio-intro-v1';
const hero = document.querySelector('.hero');
const replayButton = document.querySelector('.intro-replay');
let introActive = false;
let activeIntroFinish = null;

function finishIntro(overlay, replayed) {
  if (!overlay.isConnected) return;
  overlay.remove();
  introActive = false;
  document.body.style.overflow = '';
  hero?.classList.add('hero-arrived');
  try { sessionStorage.setItem(introKey, 'seen'); } catch (_) { /* Storage can be disabled. */ }
  if (replayed) replayButton?.focus({ preventScroll: true });
  else document.activeElement?.blur?.();
}

function playIntro(replayed = false) {
  if (introActive || motionPreference.matches) return;
  introActive = true;
  if (replayed) window.scrollTo({ top: 0, behavior: 'instant' });

  const overlay = document.createElement('div');
  overlay.className = 'entry-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', '木旭林晖的五行开场');
  overlay.innerHTML = `
    <div class="entry-grid" aria-hidden="true"></div>
    <div class="entry-content" aria-hidden="true">
      <p class="entry-kicker mono">FIVE ELEMENTS · ONE GROWING STORY</p>
      <div class="entry-elements">
        <span style="--entry-order:0;--entry-color:#83b891">木</span>
        <span style="--entry-order:1;--entry-color:#d77b61">火</span>
        <span style="--entry-order:2;--entry-color:#c2a477">土</span>
        <span style="--entry-order:3;--entry-color:#d5c89e">金</span>
        <span style="--entry-order:4;--entry-color:#86aec1">水</span>
      </div>
      <div class="entry-rule"></div>
      <p class="entry-name">木旭林晖<span>.</span></p>
      <p class="entry-subtitle mono">LEARN · MAKE · GROW</p>
    </div>
    <button class="entry-skip mono" type="button" aria-label="跳过开场动画">跳过开场 ↗</button>
    <span class="entry-counter mono" aria-hidden="true">01 — 05 / THE ELEMENTS</span>`;
  document.body.append(overlay);
  document.body.style.overflow = 'hidden';
  const skip = overlay.querySelector('.entry-skip');
  let finished = false;
  const complete = () => {
    if (finished) return;
    finished = true;
    activeIntroFinish = null;
    window.clearTimeout(fallback);
    document.removeEventListener('keydown', onKeydown);
    finishIntro(overlay, replayed);
  };
  const onKeydown = event => {
    if (event.key === 'Escape') complete();
    if (event.key === 'Tab') { event.preventDefault(); skip.focus(); }
  };
  skip.addEventListener('click', complete);
  overlay.addEventListener('animationend', event => {
    if (event.target === overlay && event.animationName === 'entry-close') complete();
  });
  document.addEventListener('keydown', onKeydown);
  const fallback = window.setTimeout(complete, 3400);
  activeIntroFinish = complete;
  skip.focus({ preventScroll: true });
}

let seenIntro = false;
try { seenIntro = sessionStorage.getItem(introKey) === 'seen'; } catch (_) { /* Storage can be disabled. */ }
const forceIntro = new URLSearchParams(location.search).get('intro') === '1';
if ((!seenIntro || forceIntro) && (!location.hash || location.hash === '#home')) playIntro();
replayButton?.addEventListener('click', () => playIntro(true));

if (!motionPreference.matches && 'IntersectionObserver' in window) {
  const revealTargets = [...document.querySelectorAll(
    '.section-head, .project-card, .book-notes article, .method-line article, .writing-list details, .about-photo, .about-copy'
  )];
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-revealed');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -30px 0px' });
  revealTargets.forEach(target => {
    target.classList.add('will-reveal');
    revealObserver.observe(target);
  });
}

const projectFeature = document.querySelector('.project-feature');
const bookStage = document.querySelector('.book-stage');
const projectsSection = document.querySelector('.projects');
const booksSection = document.querySelector('.books');
const clamp01 = value => Math.min(1, Math.max(0, value));

function expansionProgress(element) {
  const top = element.getBoundingClientRect().top;
  const height = window.innerHeight;
  const progress = clamp01((height * .94 - top) / (height * .38));
  return progress * progress * (3 - 2 * progress);
}

function updateScrollExpansion() {
  if (!projectFeature || !bookStage || motionPreference.matches) return;
  const projectProgress = expansionProgress(projectFeature);
  const bookProgress = expansionProgress(bookStage);
  const closed = 1 - bookProgress;
  const bookOffset = window.innerWidth <= 500 ? 46 : 78;

  projectsSection.style.setProperty('--project-inset', `${(36 * (1 - projectProgress)).toFixed(2)}%`);
  projectsSection.style.setProperty('--project-scale', (0.94 + 0.06 * projectProgress).toFixed(3));
  projectsSection.style.setProperty('--project-grid-opacity', (0.35 * (1 - projectProgress)).toFixed(3));
  booksSection.style.setProperty('--book-left', `${(bookOffset * closed).toFixed(1)}px`);
  booksSection.style.setProperty('--book-right', `${(-bookOffset * closed).toFixed(1)}px`);
  booksSection.style.setProperty('--book-scale', (0.92 + 0.08 * bookProgress).toFixed(3));

  projectsSection.classList.add('scroll-expand-ready');
  booksSection.classList.add('scroll-expand-ready');
}

function onMotionPreferenceChange() {
  if (motionPreference.matches) {
    activeIntroFinish?.();
    projectsSection?.classList.remove('scroll-expand-ready');
    booksSection?.classList.remove('scroll-expand-ready');
  } else {
    updateScrollExpansion();
  }
}
motionPreference.addEventListener?.('change', onMotionPreferenceChange);
updateScrollExpansion();

if (!motionPreference.matches && window.matchMedia('(pointer: fine)').matches) {
  const portrait = document.querySelector('.hero-art');
  portrait?.addEventListener('pointermove', event => {
    const bounds = portrait.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    portrait.style.setProperty('--portrait-x', `${(x * 17).toFixed(1)}px`);
    portrait.style.setProperty('--portrait-y', `${(y * 13).toFixed(1)}px`);
  });
  portrait?.addEventListener('pointerleave', () => {
    portrait.style.setProperty('--portrait-x', '0px');
    portrait.style.setProperty('--portrait-y', '0px');
  });
}

let progressTicking = false;
function updateProgress() {
  const available = document.documentElement.scrollHeight - window.innerHeight;
  const progress = available > 0 ? Math.min(1, Math.max(0, window.scrollY / available)) : 0;
  document.documentElement.style.setProperty('--page-progress', `${(progress * 100).toFixed(2)}%`);
  updateScrollExpansion();
  progressTicking = false;
}
window.addEventListener('scroll', () => {
  if (progressTicking) return;
  progressTicking = true;
  requestAnimationFrame(updateProgress);
}, { passive: true });
window.addEventListener('resize', () => requestAnimationFrame(updateProgress), { passive: true });
updateProgress();
