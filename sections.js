/* The original HTML URLs also work independently, in embeds and without routing. */
(() => {
  const pages = new Set(['index', 'resume', 'resume-th', 'presentation', 'video', 'workspace', 'interview']);
  const pageName = url => url.pathname.split('/').pop().replace(/\.html$/, '') || 'index';
  const pageAssets = 'style, link[rel="stylesheet"], link[rel="canonical"], link[rel="alternate"], meta[name="description"], meta[property], meta[name^="twitter:"]';
  const loaded = new Map();
  let current = location.pathname;
  let entry = history.state?.sectionEntry;
  const nextEntry = () => String(performance.timeOrigin + performance.now());
  let active = new AbortController();
  let pending;

  function mount() {
    const init = window.portfolioSections?.[pageName(location)];
    init?.((target, type, handler) => target.addEventListener(type, handler, {signal: active.signal}));
  }
  const embedded = window !== window.top;
  const useNavigation = location.protocol !== 'file:';
  if (useNavigation && !embedded) {
    entry ||= nextEntry();
    history.replaceState({...history.state, sectionEntry: entry}, '');
    const header = document.querySelector('.site-header');
    const setHeaderHeight = () => document.documentElement.style.setProperty('--shell-height', header.offsetHeight + 'px');
    setHeaderHeight();
    new ResizeObserver(setHeaderHeight).observe(header);
  }
  mount();
  if (!useNavigation) return;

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
        history.replaceState({...history.state, sectionEntry: entry, sectionScroll: scrollY}, '');
        history.pushState({sectionEntry: nextEntry()}, '', url);
      }
      entry = history.state?.sectionEntry;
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

  function preview(url, label) {
    const dialog = document.createElement('dialog');
    dialog.className = 'asset-preview';
    dialog.setAttribute('aria-label', label);
    const bar = document.createElement('div');
    const direct = document.createElement('a');
    direct.href = url.href;
    direct.download = '';
    direct.textContent = document.documentElement.lang === 'th' ? 'ดาวน์โหลดไฟล์' : 'Download file';
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = document.documentElement.lang === 'th' ? 'ปิด' : 'Close';
    close.autofocus = true;
    close.onclick = () => dialog.close();
    bar.append(direct, close);
    let content;
    if (url.pathname.endsWith('.svg')) {
      content = document.createElement('img');
      content.alt = label;
    } else if (url.pathname.endsWith('.mp4')) {
      content = document.createElement('video');
      content.controls = true;
      document.querySelectorAll('video').forEach(video => video.pause());
    } else {
      content = document.createElement('iframe');
      content.title = label;
    }
    content.src = url.href;
    dialog.append(bar, content);
    document.body.append(dialog);
    dialog.addEventListener('close', () => dialog.remove(), {once: true});
    dialog.showModal();
  }

  const isAsset = url => /^\/assets\/.+\.(pdf|svg|txt|mp4)$/i.test(url.pathname);
  const isSection = url => /^\/(?:[\w-]+\.html)?$/.test(url.pathname) &&
    pages.has(pageName(url)) && !url.searchParams.has('embed');
  function route(url, label) {
    if (url.origin !== location.origin) return false;
    if (isAsset(url)) {
      preview(url, label);
      return true;
    }
    if (!isSection(url)) return false;
    visit(url);
    return true;
  }
  if (!embedded) {
    window.addEventListener('message', event => {
      if (event.origin !== location.origin || event.data?.type !== 'portfolio:open' ||
          ![...document.querySelectorAll('.interview-stage iframe')].some(frame => frame.contentWindow === event.source)) return;
      route(new URL(event.data.href), event.data.label);
    });
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const url = new URL(link.href);
    if (url.origin !== location.origin || link.getAttribute('href').startsWith('#')) return;
    const label = link.getAttribute('aria-label') || link.textContent.trim();
    if (embedded) {
      if (!window.frameElement?.closest('.interview-stage') || !(isSection(url) || isAsset(url))) return;
      event.preventDefault();
      window.parent.postMessage({type: 'portfolio:open', href: url.href, label}, location.origin);
    } else if (url.href === location.href) {
      event.preventDefault();
      pending?.abort();
      document.getElementById(url.hash.slice(1))?.scrollIntoView();
      if (!url.hash) scrollTo(0, 0);
    } else if (route(url, label)) event.preventDefault();
  });
  if (embedded) return;
  window.addEventListener('popstate', event => {
    pending?.abort();
    if (location.pathname === current && (!history.state?.sectionEntry || history.state.sectionEntry === entry)) return;
    event.stopImmediatePropagation();
    visit(new URL(location.href), true);
  }, true);
})();
