import { animate } from './assets/vendor/motion-mini.js';

const reducedMotion = '(prefers-reduced-motion: reduce)';
const running = new Map();

function play(element, keyframes, duration) {
  if (!element || matchMedia(reducedMotion).matches || running.has(element)) return;
  const animation = animate(element, keyframes, { duration, ease: 'easeOut' });
  running.set(element, animation);
  animation.finished.then(() => {
    if (running.get(element) === animation) running.delete(element);
  });
}

if ('animate' in Element.prototype) {
  matchMedia(reducedMotion).addEventListener('change', event => {
    if (event.matches) {
      for (const animation of running.values()) animation.complete();
      running.clear();
    }
  });

  if ('IntersectionObserver' in window) {
    const entrance = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entrance.unobserve(entry.target);
        play(entry.target, { transform: ['translateY(5px)', 'none'] }, 0.22);
      }
    });
    for (const feature of document.querySelectorAll('#featured .feature')) {
      // Cards already in view keep their first painted position.
      if (!feature.getClientRects().length || feature.getBoundingClientRect().top >= document.documentElement.clientHeight) {
        entrance.observe(feature);
      }
    }
  }

  const pages = new Map([...document.querySelectorAll('main [data-page]')]
    .map(page => [page.dataset.page, page]));
  document.addEventListener('portfolio:page-changed', event => {
    const destination = event.detail?.page;
    // Featured cards already have their own entrance.
    if (destination === 'featured') return;
    play(pages.get(destination), { opacity: [0.92, 1] }, 0.16);
  });

  const results = document.querySelector('.project-grid');
  const empty = document.querySelector('#empty');
  document.addEventListener('portfolio:filters-changed', () => {
    play(empty?.hidden ? results : empty, { opacity: [0.86, 1] }, 0.14);
  });
}
