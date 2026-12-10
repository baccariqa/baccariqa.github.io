(() => {
  const url = new URL(location.href);
  let language;
  let theme;
  try {
    language = localStorage.getItem('portfolio-language');
    theme = localStorage.getItem('portfolio-theme');
    if (url.searchParams.get('lang') === 'pt') {
      language = 'pt';
      localStorage.setItem('portfolio-language', language);
    }
  } catch {}
  document.documentElement.dataset.theme = ['light', 'dark'].includes(theme) ? theme : 'system';
  if (url.pathname === '/' && url.searchParams.get('lang') !== 'pt') {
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
