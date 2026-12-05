// The only hand-written JavaScript on the site. It runs before the page is
// painted so remembered menu and panel sizes show without a jump, then starts
// the Rust code (web/client, compiled to client_bg.wasm by wasm-bindgen).
(() => {
  const root = document.documentElement;
  const get = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  if (get("wr-rail-collapsed") === "1") root.dataset.rail = "collapsed";
  const rail = Number(get("wr-rail-width"));
  if (rail >= 170 && rail <= 340) root.style.setProperty("--rail-width", `${rail}px`);
  const panel = get("wr-ws-right");
  if (panel === "collapsed") root.dataset.wsRight = "collapsed";
  else if (panel >= 180 && panel <= 440) root.style.setProperty("--ws-right", `${panel}px`);
  import(new URL("client.js", document.currentScript.src)).then((rust) => rust.default());
})();
