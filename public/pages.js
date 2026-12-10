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
      if (!destination.matches('a[href], button, input, select, textarea, [tabindex]')) destination.tabIndex = -1;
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
      for (const link of primaryLinks) markCurrent(link, link.dataset.group === group);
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
    if (link.hasAttribute('data-interest') && url.search !== location.search) {
      event.preventDefault();
      history.pushState(null, '', url);
      render(true);
      return;
    }
    if (url.search !== location.search) return;
    // Keep a deep-linked page and its query through the skip link and a reload.
    if (url.hash === '#' + main.id && activePage !== pages.get('home')) {
      event.preventDefault();
      align(activePage, main, true);
    } else if (location.hash === url.hash) {
      event.preventDefault();
      render(true);
    }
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
