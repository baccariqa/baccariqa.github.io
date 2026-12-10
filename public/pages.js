(() => {
  const main = document.querySelector('main');
  if (!main) return;
  const pages = new Map([...main.querySelectorAll('[data-page]')].map(page => [page.dataset.page, page]));
  if (!pages.has('home') || !pages.has('projects')) return;

  const primaryLinks = document.querySelectorAll('header nav a[data-group]');
  const tabGroups = main.querySelectorAll('[data-tabs]');
  const parents = { projects: 'featured', needs: 'featured' };
  let activePage;
  let previousHash;

  function route() {
    const url = new URL(location.href);
    const filtered = ['area', 'stack', 'q'].some(key => url.searchParams.has(key));
    const entry = filtered ? pages.get('projects') : pages.get('home');
    let id = url.hash.slice(1);
    try {
      id = decodeURIComponent(id);
    } catch (error) {
      if (!(error instanceof URIError)) throw error;
      // Unknown or malformed fragments behave like a missing native anchor.
    }
    if (!id) return { page: entry };
    if (id === main.id) return { page: activePage || entry, target: main };
    const target = document.getElementById(id);
    const page = pages.get(id) || target?.closest('[data-page]');
    return page ? { page, target } : { page: activePage || entry };
  }

  function markCurrent(link, current) {
    if (current) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }

  function align(page, target, focus) {
    if (target === main) {
      if (focus) main.focus({ preventScroll: true });
      window.scrollTo(0, 0);
      return;
    }
    const heading = page.querySelector('h1, h2');
    const internal = target && target !== page && target !== heading && target.id !== page.dataset.page;
    const destination = internal ? target : heading || page;
    if (focus) {
      if (!destination.matches('a[href], button, input, select, textarea, summary, [tabindex]')) destination.tabIndex = -1;
      destination.focus({ preventScroll: true });
    }
    if (internal) destination.scrollIntoView({ block: 'start', behavior: 'instant' });
    else window.scrollTo(0, 0);
  }

  function render(navigation = false) {
    const { page, target } = route();
    const changed = page !== activePage;
    previousHash = location.hash;
    if (changed) {
      activePage = page;
      const id = page.dataset.page;
      document.documentElement.dataset.currentPage = id;
      const group = parents[id] || id;
      for (const view of pages.values()) view.hidden = view !== page;
      for (const [index, link] of primaryLinks.entries()) {
        const current = link.dataset.group === group;
        markCurrent(link, current);
        if (current) link.parentElement.style.setProperty('--nav-marker-offset', index * 100 + '%');
      }
      for (const tabs of tabGroups) {
        tabs.hidden = tabs.dataset.tabs !== group || id === 'needs';
        for (const link of tabs.querySelectorAll('a[href]')) markCurrent(link, !tabs.hidden && link.hash === '#' + id);
      }
      document.documentElement.classList.add('paged');
      document.dispatchEvent(new CustomEvent('portfolio:page-changed', { detail: { page: id } }));
    }
    if (navigation || location.hash) align(page, target, navigation);
  }

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a[href]');
    if (!link || link.target && link.target !== '_self' || link.hasAttribute('download')) return;
    const url = new URL(link.href);
    if (!url.hash || url.origin !== location.origin || url.pathname !== location.pathname) return;
    if (url.search !== location.search && !link.hasAttribute('data-interest')) return;
    if (url.hash === '#' + main.id) {
      event.preventDefault();
      align(activePage, main, true);
      return;
    }
    const destination = document.getElementById(url.hash.slice(1));
    if (!destination?.closest('[data-page]')) return;
    // Native fragment navigation can move focus again after the view has opened.
    event.preventDefault();
    if (url.href !== location.href) history.pushState(history.state, '', url);
    render(true);
  });
  window.addEventListener('popstate', () => render(true));
  window.addEventListener('hashchange', () => {
    if (location.hash !== previousHash) render(true);
  });
  document.addEventListener('portfolio:filters-changed', () => {
    if (activePage === pages.get('projects') && !location.hash) {
      history.replaceState(history.state, '', location.pathname + location.search + '#projects');
      previousHash = location.hash;
    }
  });
  render();
})();
