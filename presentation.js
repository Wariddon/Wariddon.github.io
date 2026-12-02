(window.portfolioSections ||= {})["presentation"] = function (listen) {
  const fullTitles = [
    "Wariddon Rattanamalee",
    "Professional Profile",
    "Technical Skills",
    "Professional Experience",
    "Thai Insurance PCL",
    "CAT Telecom",
    "TISCO Financial Group",
    "Siam Commercial Bank (SCB)",
    "InblackM",
    "Questions and Discussion",
    "Appendix",
    "Software Development Life Cycle (SDLC)",
    "Software Testing",
    "Test-Driven Development (TDD)",
    "Application and Server Security",
    "User Accounts and Authentication",
    "JWT Access Tokens",
    "Docker & Kubernetes",
    "Architecture Styles",
    "Kotlin WebFlux with Mono",
    "How the WebFlux request completes",
    "Anticipated Questions \u2014 Technical",
    "Anticipated Questions \u2014 Projects & Experience",
    "Anticipated Questions \u2014 Behavioral",
    "Thank you",
  ];
  const image = document.querySelector('#slide-image');
  const position = document.querySelector('#slide-position');
  const previous = document.querySelector('#previous-slide');
  const next = document.querySelector('#next-slide');
  const zoom = document.querySelector('#slide-zoom');
  const zoomButton = document.querySelector('#zoom-slide');
  const viewport = zoom.querySelector('.zoom-viewport');
  zoomButton.addEventListener('click', () => {
    const enlarged = image.cloneNode();
    enlarged.removeAttribute('id');
    viewport.replaceChildren(enlarged);
    zoom.querySelector('#zoom-title').textContent = image.alt;
    zoom.showModal();
    viewport.scrollTo(0, 0);
    viewport.focus({preventScroll: true});
    window.frameElement?.scrollIntoView({block: 'start', behavior: 'instant'});
  });
  const overview = document.querySelector('#slide-overview');
  const grid = document.querySelector('#thumbnail-grid');
  const shell = document.querySelector('#presentation-shell');
  const fullscreen = document.querySelector('#fullscreen-button');
  const exitPresentation = document.querySelector('#exit-presentation');
  const error = document.querySelector('#slide-error');
  const decks = {
    full: { titles: fullTitles, directory: 'slides', pdf: 'Wariddon_Rattanamalee_Presentation.pdf', originalArtwork: true },
    short: { titles: ["Wariddon Rattanamalee", "Where I\u2019ve worked", "My work at SCB", "Keeping Redis connections alive", "My work at InblackM", "How I use Claude and Codex", "Contact"], directory: 'slides-short', pdf: 'Wariddon_Rattanamalee_Presentation_Short.pdf', darkSlides: [0, 6] }
  };
  const assetVersion = "20261202-auth";
  let deckKey = new URL(location.href).searchParams.get('deck') === 'short' ? 'short' : 'full';
  let titles = decks[deckKey].titles;
  let current = 0;
  let buttons = [];
  const source = index => `assets/${decks[deckKey].directory}/slide-${String(index+1).padStart(2,'0')}.png?v=${assetVersion}`;
  function applyArtworkTheme(img, index) {
    const deck = decks[deckKey];
    img.toggleAttribute('data-original-artwork', Boolean(deck.originalArtwork));
    img.toggleAttribute('data-dark-artwork', deck.darkSlides?.includes(index) ?? false);
  }

  function buildOverview() {
    grid.replaceChildren();
    buttons = titles.map((title,index) => {
      const button = document.createElement('button');
      button.type = 'button'; button.setAttribute('aria-label',`Slide ${index+1}: ${title}`);
      const preview = document.createElement('img'); preview.src = source(index); preview.alt = ''; preview.loading = 'lazy'; preview.width = 1280; preview.height = 720;
      applyArtworkTheme(preview, index);
      const caption = document.createElement('span'); const number = document.createElement('strong'); number.textContent = String(index+1).padStart(2,'0'); caption.append(number,document.createTextNode(title));
      button.append(preview,caption); button.addEventListener('click',()=>{ show(index); overview.close(); }); grid.append(button); return button;
    });
    document.querySelectorAll('[data-deck]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.deck===deckKey)));
    document.querySelector('#deck-download').href=`assets/${decks[deckKey].pdf}?v=${assetVersion}`;
    document.querySelector('#slide-error a').href=`assets/${decks[deckKey].pdf}?v=${assetVersion}`;
  }
  function chooseDeck(key) {
    if(!Object.hasOwn(decks,key)) return;
    deckKey=key; titles=decks[key].titles;
    const url=new URL(location.href); url.searchParams.set('deck',key); url.hash='slide=1';
    history.replaceState(history.state,'',url); buildOverview(); show(0,false);
  }
  document.querySelectorAll('[data-deck]').forEach(button=>button.addEventListener('click',()=>chooseDeck(button.dataset.deck)));
  function show(index,updateAddress=true) {
    current = Math.max(0,Math.min(titles.length-1,Number.isFinite(index)?Math.trunc(index):0));
    error.hidden = true;
    image.alt = `Slide ${current+1}: ${titles[current]}`;
    applyArtworkTheme(image, current);
    if (zoom.open) zoom.close();
    image.src = source(current);
    zoomButton.disabled = !image.complete || !image.naturalWidth;
    position.replaceChildren(document.createTextNode(`${current+1} / ${titles.length}`)); const label = document.createElement('span'); label.textContent = titles[current]; position.append(label);
    previous.disabled = current === 0; next.disabled = current === titles.length-1;
    buttons.forEach((button,i)=>{ if(i===current)button.setAttribute('aria-current','true');else button.removeAttribute('aria-current'); });
    if(updateAddress) { const url=new URL(location.href); url.hash=`slide=${current+1}`; history.replaceState(history.state,'',url); }
    document.title = `${current+1}/${titles.length} ${titles[current]} | Wariddon Rattanamalee`;
    [current-1,current+1].filter(i=>i>=0&&i<titles.length).forEach(i=>{ const preload = new Image(); preload.src = source(i); });
  }
  function fromAddress() { const raw=new URLSearchParams(location.hash.slice(1)).get('slide'); show(raw?Number(raw)-1:0,false); }
  previous.addEventListener('click',()=>show(current-1)); next.addEventListener('click',()=>show(current+1));
  document.querySelector('#overview-button').addEventListener('click',()=>{ overview.showModal(); buttons[current].focus(); });
  document.querySelector('#close-overview').addEventListener('click',()=>overview.close());
  overview.addEventListener('click',event=>{ if(event.target===overview){const rect=overview.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)overview.close();} });
  function presentationMode(active) { shell.classList.toggle('presenting',active); exitPresentation.hidden=!active; fullscreen.setAttribute('aria-pressed',String(active)); fullscreen.textContent=active?'Exit presentation':'Present'; }
  async function leavePresentation() { presentationMode(false); if(document.fullscreenElement) { try { await document.exitFullscreen(); } catch {} } }
  async function toggleFullscreen() {
    if(shell.classList.contains('presenting')) { await leavePresentation(); return; }
    presentationMode(true);
    // Keep presentation mode available when a browser declines native full screen.
    if(document.fullscreenEnabled && shell.requestFullscreen) { try { await shell.requestFullscreen(); } catch {} }
  }
  fullscreen.addEventListener('click',toggleFullscreen);
  exitPresentation.addEventListener('click',leavePresentation);
  listen(document, 'fullscreenchange',()=>{if(!document.fullscreenElement)presentationMode(false);});
  listen(document, 'keydown',event=>{
    if(zoom.open||overview.open||event.altKey||event.ctrlKey||event.metaKey||event.target.closest('input,textarea,select'))return;
    if(['ArrowRight','PageDown'].includes(event.key)||(event.code==='Space'&&!event.target.closest('button,a'))){event.preventDefault();show(current+1);}
    else if(['ArrowLeft','PageUp'].includes(event.key)){event.preventDefault();show(current-1);}
    else if(event.key==='Home'){event.preventDefault();show(0);}
    else if(event.key==='End'){event.preventDefault();show(titles.length-1);}
    else if(event.key.toLowerCase()==='f'&&!event.repeat&&!fullscreen.hidden){event.preventDefault();toggleFullscreen();}
    else if(event.key==='Escape'&&shell.classList.contains('presenting')){event.preventDefault();leavePresentation();}
  });
  let touch = null;
  document.querySelector('#slide-stage').addEventListener('pointerdown',event=>{if(event.pointerType==='touch')touch={x:event.clientX,y:event.clientY,id:event.pointerId};});
  listen(window, 'pointerup',event=>{if(!touch||touch.id!==event.pointerId)return;const dx=event.clientX-touch.x,dy=event.clientY-touch.y;touch=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4)show(current+(dx<0?1:-1));});
  listen(window, 'pointercancel',()=>{touch=null;});
  image.addEventListener('error',()=>{error.hidden=false; zoomButton.disabled=true;}); image.addEventListener('load',()=>{error.hidden=true; zoomButton.disabled=false;});
  listen(window, 'hashchange',fromAddress); buildOverview(); fromAddress();
};
