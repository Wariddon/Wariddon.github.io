// Workspace side blocks: drag the inner edge to resize, click it to
// collapse or expand. Widths are remembered in this browser only.
(() => {
  const root = document.documentElement;
  const MIN = 180, MAX = 440;
  const key = (side) => `wr-ws-${side}`;
  const read = (side) => {
    try { return localStorage.getItem(key(side)); } catch { return null; }
  };
  const write = (side, value) => {
    try { localStorage.setItem(key(side), value); } catch {}
  };
  function apply(side, value) {
    if (value === "collapsed") {
      root.dataset[`ws${side[0].toUpperCase()}${side.slice(1)}`] = "collapsed";
      return;
    }
    delete root.dataset[`ws${side[0].toUpperCase()}${side.slice(1)}`];
    const px = Number(value);
    if (px >= MIN && px <= MAX) root.style.setProperty(`--ws-${side}`, `${px}px`);
  }
  // Before first paint, so the blocks do not jump.
  for (const side of ["left", "right"]) {
    const saved = read(side);
    if (saved) apply(side, saved);
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".ws-resizer").forEach((handle) => {
      const side = handle.dataset.side;
      const block = handle.closest(".ws-block");
      const collapsed = () => read(side) === "collapsed";
      const sync = () => handle.setAttribute("aria-expanded", String(!collapsed()));
      sync();
      let width = parseInt(getComputedStyle(root).getPropertyValue(`--ws-${side}`), 10) || 240;
      const toggle = () => {
        if (collapsed()) {
          apply(side, String(width));
          write(side, String(width));
        } else {
          width = Math.round(block.getBoundingClientRect().width) || width;
          apply(side, "collapsed");
          write(side, "collapsed");
        }
        sync();
      };
      // Enter or Space on the focused handle (mouse clicks are handled below).
      handle.addEventListener("click", (e) => { if (e.detail === 0) toggle(); });

      handle.addEventListener("pointerdown", (event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        const startX = event.clientX;
        const base = collapsed() ? MIN : block.getBoundingClientRect().width;
        let moved = false;
        handle.setPointerCapture(event.pointerId);
        root.classList.add("ws-resizing");
        const move = (e) => {
          const dx = (e.clientX - startX) * (side === "left" ? 1 : -1);
          if (!moved && Math.abs(dx) < 4) return;
          moved = true;
          const w = Math.round(Math.min(MAX, Math.max(MIN, base + dx)));
          apply(side, String(w));
          write(side, String(w));
        };
        const up = () => {
          handle.removeEventListener("pointermove", move);
          root.classList.remove("ws-resizing");
          if (!moved) toggle();
          sync();
        };
        handle.addEventListener("pointermove", move);
        handle.addEventListener("pointerup", up, { once: true });
        handle.addEventListener("pointercancel", up, { once: true });
      });

      handle.addEventListener("keydown", (e) => {
        const step = e.shiftKey ? 40 : 16;
        const grow = side === "left" ? "ArrowRight" : "ArrowLeft";
        const shrink = side === "left" ? "ArrowLeft" : "ArrowRight";
        if (e.key !== grow && e.key !== shrink) return;
        e.preventDefault();
        const w = collapsed() ? MIN : block.getBoundingClientRect().width;
        const next = Math.round(Math.min(MAX, Math.max(MIN, w + (e.key === grow ? step : -step))));
        apply(side, String(next));
        write(side, String(next));
        sync();
      });
    });
  });
})();
