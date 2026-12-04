// Remembers whether the desktop side menu is collapsed. The toggle itself is
// a checkbox styled by rail.css, so it works without this file.
(() => {
  const KEY = "wr-rail-collapsed";
  let saved = false;
  try { saved = localStorage.getItem(KEY) === "1"; } catch {}
  // Applied before the page paints, so the menu does not flash open.
  if (saved) document.documentElement.dataset.rail = "collapsed";
  document.addEventListener("DOMContentLoaded", () => {
    const toggle = document.getElementById("rail-toggle");
    if (!toggle) return;
    toggle.checked = saved;
    delete document.documentElement.dataset.rail;
    toggle.addEventListener("change", () => {
      try { localStorage.setItem(KEY, toggle.checked ? "1" : "0"); } catch {}
    });
  });
})();
