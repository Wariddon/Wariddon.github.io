/* The original HTML URLs also work independently, in embeds and without routing. */
(() => {
  const pages = new Set(['index', 'resume', 'resume-th', 'presentation', 'video', 'workspace', 'interview']);
  const pageName = url => url.pathname.split('/').pop().replace(/\.html$/, '') || 'index';
  const pageAssets = 'style, link[rel="stylesheet"], link[rel="canonical"], link[rel="alternate"], meta[name="description"], meta[property], meta[name^="twitter:"]';
  const loaded = new Map();
  let current = location.pathname;
  let active = new AbortController();
  let pending;

  function mount() {
    const init = window.portfolioSections?.[pageName(location)];
    init?.((target, type, handler) => target.addEventListener(type, handler, {signal: active.signal}));
  }
  mount();
  if (window !== window.top || location.protocol === 'file:') return;

  function loadScript(source) {
    const url = source.src;
    if (!loaded.has(url)) {
      const present = [...document.scripts].some(script => script.src === url);
      if (present) return Promise.resolve();
      loaded.set(url, new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = url;
        script.onload = resolve;
        script.onerror = reject;
        document.head.append(script);
      }));
    }
    return loaded.get(url);
  }

  function prepareStyles(next, hints) {
    const currentStyles = new Set([...document.querySelectorAll('link[rel="stylesheet"]')].map(link => link.href));
    return Promise.all([...next.querySelectorAll('link[rel="stylesheet"]')].filter(link => !currentStyles.has(link.href)).map(link =>
      new Promise((resolve, reject) => {
        const hint = document.createElement('link');
        hint.rel = 'preload';
        hint.as = 'style';
        hint.href = link.href;
        hint.onload = resolve;
        hint.onerror = reject;
        hints.push(hint);
        document.head.append(hint);
      })
    ));
  }

  async function visit(url, restore = false) {
    pending?.abort();
    const request = new AbortController();
    pending = request;
    const hints = [];
    const header = document.querySelector('.site-header');
    header.setAttribute('aria-busy', 'true');
    try {
      const response = await fetch(url, {signal: request.signal});
      if (!response.ok) throw Error('Page unavailable');
      const next = new DOMParser().parseFromString(await response.text(), 'text/html');
      const incoming = next.querySelector('.site-header');
      if (!incoming || !next.querySelector('main')) throw Error('Missing section');
      const scripts = [];
      for (const script of next.querySelectorAll('script[data-section],script[src*="video-data.js"],script[src*="assets/video/content.js"]')) {
        scripts.push(loadScript(script));
      }
      await Promise.all([prepareStyles(next, hints), ...scripts]);
      if (request.signal.aborted) return;
      const position = restore ? history.state?.sectionScroll : null;
      if (!restore) {
        history.replaceState({...history.state, sectionScroll: scrollY}, '');
        history.pushState(null, '', url);
      }
      active.abort();
      active = new AbortController();
      current = location.pathname;
      document.querySelectorAll('video,audio').forEach(media => media.pause());
      document.title = next.title;
      document.documentElement.lang = next.documentElement.lang;
      document.head.querySelectorAll(pageAssets).forEach(node => node.remove());
      document.head.append(...next.head.querySelectorAll(pageAssets));
      document.body.className = next.body.className;
      header.className = incoming.className;
      const selected = incoming.querySelector('nav [aria-current]')?.getAttribute('href');
      for (const link of header.querySelectorAll('nav a')) {
        if (link.getAttribute('href') === selected) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      }
      incoming.replaceWith(header);
      document.body.replaceChildren(...next.body.childNodes);
      mount();
      const main = document.querySelector('main');
      main.tabIndex = -1;
      main.focus({preventScroll: true});
      const anchor = document.getElementById(location.hash.slice(1));
      const tab = header.querySelector('nav [aria-current]');
      const nav = header.querySelector('nav');
      if (tab && nav.scrollWidth > nav.clientWidth) {
        nav.scrollLeft += tab.getBoundingClientRect().left - nav.getBoundingClientRect().left
          - (nav.clientWidth - tab.offsetWidth) / 2;
      }
      if (position != null) scrollTo(0, position);
      else if (anchor) anchor.scrollIntoView();
      else scrollTo(0, 0);
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        main.animate([{opacity: .65}, {opacity: 1}], {duration: 150});
      }
    } catch (error) {
      if (!request.signal.aborted) {
        if (location.href === url.href) location.reload();
        else location.assign(url);
      }
    } finally {
      hints.forEach(hint => hint.remove());
      if (pending === request) header.removeAttribute('aria-busy');
    }
  }

  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const url = new URL(link.href);
    if (url.origin !== location.origin || url.pathname === location.pathname ||
        !/^\/(?:[\w-]+\.html)?$/.test(url.pathname) || !pages.has(pageName(url)) || url.searchParams.has('embed')) return;
    event.preventDefault();
    visit(url);
  });
  window.addEventListener('popstate', event => {
    pending?.abort();
    if (location.pathname === current) return;
    event.stopImmediatePropagation();
    visit(new URL(location.href), true);
  }, true);
})();
