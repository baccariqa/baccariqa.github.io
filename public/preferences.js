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
  if (!revisiting && url.pathname === '/' && url.searchParams.get('lang') !== 'pt') {
    // Both canonical documents have a stable language on a first visit.
    // Shared deep links still open in the visitor's browser language.
    const sharedLink = url.hash || ['area', 'q', 'stack'].some(key => url.searchParams.has(key));
    const browserEnglish = sharedLink && !(navigator.language || 'pt').toLowerCase().startsWith('pt');
    const preferred = language || (browserEnglish ? 'en' : 'pt');
    if (preferred === 'en') {
      url.pathname = '/en/';
      location.replace(url);
    }
  }
})();
