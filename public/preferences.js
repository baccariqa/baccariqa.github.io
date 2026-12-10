(() => {
  const url = new URL(location.href);
  const navigation = performance.getEntriesByType('navigation')[0];
  // History and reload restore the language of the URL the visitor opened.
  const revisiting = navigation?.type === 'back_forward' || navigation?.type === 'reload';
  let language;
  let theme;
  try {
    language = localStorage.getItem('portfolio-language');
    theme = localStorage.getItem('portfolio-theme');
    if (url.searchParams.get('lang') === 'pt' && !revisiting) {
      language = 'pt';
      localStorage.setItem('portfolio-language', language);
    }
  } catch {}
  document.documentElement.dataset.theme = ['light', 'dark'].includes(theme) ? theme : 'system';
  const filtered = ['area', 'q', 'stack'].some(key => url.searchParams.has(key));
  if (!revisiting && url.pathname === '/' && url.searchParams.get('lang') !== 'pt') {
    // Both canonical documents have a stable language on a first visit.
    // Shared deep links still open in the visitor's browser language.
    const sharedLink = url.hash || filtered;
    const browserEnglish = sharedLink && !(navigator.language || 'pt').toLowerCase().startsWith('pt');
    const preferred = language || (browserEnglish ? 'en' : 'pt');
    if (preferred === 'en') {
      url.pathname = '/en/';
      location.replace(url);
      return;
    }
  }

  try {
    if (sessionStorage.getItem('portfolio-intro-seen')) return;
    sessionStorage.setItem('portfolio-intro-seen', '1');
  } catch {
    return;
  }
  const home = ['/', '/en/'].includes(url.pathname) && (!url.hash || url.hash === '#home');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  if (revisiting || !home || filtered || !motion.matches) return;

  const root = document.documentElement;
  const listeners = new AbortController();
  const options = { signal: listeners.signal, passive: true, capture: true };
  function closeIntro() {
    root.classList.remove('brand-opening');
    listeners.abort();
  }
  for (const type of ['pointerdown', 'click', 'keydown', 'wheel', 'pagehide', 'hashchange']) {
    window.addEventListener(type, closeIntro, options);
  }
  motion.addEventListener('change', closeIntro, options);
  document.addEventListener('animationend', event => {
    if (event.animationName === 'brand-intro-exit') closeIntro();
  }, options);
  root.classList.add('brand-opening');
})();
