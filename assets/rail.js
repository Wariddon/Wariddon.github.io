// Desktop side menu: remembers whether it is collapsed and how wide it was
// dragged. The collapse toggle is a CSS checkbox, so it works without this.
(() => {
  const root = document.documentElement;
  const KEY = "wr-rail-collapsed", WIDTH = "wr-rail-width";
  const MIN = 170, MAX = 340;
  const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const width = (px) => root.style.setProperty("--rail-width", `${px}px`);

  // Applied before the page paints, so the menu does not jump.
  const saved = get(KEY) === "1";
  if (saved) root.dataset.rail = "collapsed";
  const savedWidth = Number(get(WIDTH));
  if (savedWidth >= MIN && savedWidth <= MAX) width(savedWidth);

  document.addEventListener("DOMContentLoaded", () => {
    const toggle = document.getElementById("rail-toggle");
    if (!toggle) return;
    toggle.checked = saved;
    delete root.dataset.rail;
    toggle.addEventListener("change", () => set(KEY, toggle.checked ? "1" : "0"));

    const handle = document.querySelector(".rail-resizer");
    if (!handle) return;
    const resize = (px) => {
      const w = Math.round(Math.min(MAX, Math.max(MIN, px)));
      width(w);
      set(WIDTH, String(w));
    };
    handle.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      handle.setPointerCapture(event.pointerId);
      root.classList.add("rail-resizing");
      const move = (e) => resize(e.clientX);
      const up = () => {
        root.classList.remove("rail-resizing");
        handle.removeEventListener("pointermove", move);
      };
      handle.addEventListener("pointermove", move);
      handle.addEventListener("pointerup", up, { once: true });
      handle.addEventListener("pointercancel", up, { once: true });
    });
    handle.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      const current = document.querySelector(".site-header").getBoundingClientRect().width;
      resize(current + (e.key === "ArrowRight" ? 16 : -16));
    });
  });
})();
