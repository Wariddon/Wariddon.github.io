// Glue between the Workspace page and the Rust search in search.wasm
// (source: web/search/src/lib.rs). Matching and ranking happen in Rust;
// this file only passes text in and shows or hides lessons.
// The Wasm module and index load on first use, so browsing stays light.
const form = document.querySelector(".lesson-search");
const input = document.getElementById("lesson-search");
const status = document.getElementById("search-status");
const main = document.getElementById("main");
const noResults = document.getElementById("no-results");
const groups = [...document.querySelectorAll("#all .lesson-group")];
const hint = status.innerHTML;
const encoder = new TextEncoder();
let engine;

function ready() {
  engine ??= (async () => {
    const [wasm, index] = await Promise.all([
      fetch(new URL("search.wasm", import.meta.url)).then((r) => r.arrayBuffer()),
      fetch(new URL("index.txt", import.meta.url)).then((r) => r.text()),
    ]);
    const rust = (await WebAssembly.instantiate(wasm)).instance.exports;
    const pass = (text) => {
      const bytes = encoder.encode(text);
      const ptr = rust.alloc(bytes.length);
      new Uint8Array(rust.memory.buffer, ptr, bytes.length).set(bytes);
      return [ptr, bytes.length];
    };
    rust.load(...pass(index));
    const lessons = index.split("\n").filter(Boolean).map((line) => {
      const answer = document.getElementById(line.slice(0, line.indexOf("\t")));
      return answer && answer.closest("details.entry");
    });
    return { rust, pass, lessons };
  })().catch((error) => {
    engine = undefined;
    throw error;
  });
  return engine;
}

function browse() {
  main.dataset.mode = "browse";
  document.querySelectorAll("#all details.entry[hidden]").forEach((el) => (el.hidden = false));
  groups.forEach((g) => {
    g.hidden = false;
    const small = g.querySelector(".topic-head small");
    small.textContent = small.dataset.total;
  });
  noResults.hidden = true;
  status.innerHTML = hint;
}

async function show(query) {
  const q = query.trim();
  if (!q) return browse();
  let search;
  try {
    search = await ready();
  } catch {
    status.textContent = "Search could not load. Check your connection and try again.";
    return;
  }
  if (input.value.trim() !== q) return; // a newer keystroke wins
  const { rust, pass, lessons } = search;
  const count = rust.search(...pass(q));
  const hits = new Set(new Uint32Array(rust.memory.buffer, rust.results(), count));
  main.dataset.mode = "search";
  lessons.forEach((el, i) => el && (el.hidden = !hits.has(i)));
  groups.forEach((g) => {
    const visible = g.querySelectorAll(":scope > details.entry:not([hidden])").length;
    g.hidden = visible === 0;
    g.querySelector(".topic-head small").textContent = visible;
  });
  noResults.hidden = count > 0;
  status.textContent =
    count === 0
      ? `No lessons match “${q}”.`
      : `${count} ${count === 1 ? "lesson matches" : "lessons match"} “${q}”.`;
}

function remember(q) {
  const url = new URL(location.href);
  if (q.trim()) url.searchParams.set("q", q.trim());
  else url.searchParams.delete("q");
  url.hash = "";
  history.replaceState(null, "", url);
}

function update() {
  show(input.value);
  remember(input.value);
}

input.addEventListener("focus", () => ready().catch(() => {}), { once: true });
input.addEventListener("input", update);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  update();
});

// On phones the topic list starts folded so lessons are visible first; on
// wider screens it is always open (its toggle is disabled there).
const topics = document.querySelector(".ws-topics");
const narrow = matchMedia("(max-width: 999px)");
if (topics) {
  topics.open = !narrow.matches;
  narrow.addEventListener("change", (e) => (topics.open = !e.matches));
}

const initial = new URLSearchParams(location.search).get("q");
if (initial) input.value = initial;
if (input.value.trim()) show(input.value);
