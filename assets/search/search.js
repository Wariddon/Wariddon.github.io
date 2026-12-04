// Glue between the Workspace page and the Rust search in search.wasm
// (source: web/search/src/lib.rs). Matching and ranking happen in Rust;
// this file only passes text in and shows or hides lessons.
const form = document.querySelector(".lesson-search");
const input = document.getElementById("lesson-search");
const status = document.getElementById("search-status");
const main = document.getElementById("main");
const noResults = document.getElementById("no-results");
const hint = status.innerHTML;

const [wasm, index] = await Promise.all([
  fetch(new URL("search.wasm", import.meta.url)).then((r) => r.arrayBuffer()),
  fetch(new URL("index.txt", import.meta.url)).then((r) => r.text()),
]);
const { exports: rust } = (await WebAssembly.instantiate(wasm)).instance;
const encoder = new TextEncoder();

function pass(text) {
  const bytes = encoder.encode(text);
  const ptr = rust.alloc(bytes.length);
  new Uint8Array(rust.memory.buffer, ptr, bytes.length).set(bytes);
  return [ptr, bytes.length];
}

rust.load(...pass(index));
const lessons = index.split("\n").filter(Boolean).map((line) => {
  const answer = document.getElementById(line.slice(0, line.indexOf("\t")));
  return answer && answer.closest("details.entry");
});
const groups = [...document.querySelectorAll("#all .lesson-group")];

function show(query) {
  const q = query.trim();
  const searching = q.length > 0;
  main.classList.toggle("browse", !searching);
  main.classList.toggle("search-results", searching);
  if (!searching) {
    lessons.forEach((el) => el && (el.hidden = false));
    groups.forEach((g) => {
      g.hidden = false;
      const small = g.querySelector(".topic-head small");
      small.textContent = small.dataset.total;
    });
    noResults.hidden = true;
    status.innerHTML = hint;
    return;
  }
  const count = rust.search(...pass(q));
  const hits = new Set(new Uint32Array(rust.memory.buffer, rust.results(), count));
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

input.addEventListener("input", () => {
  show(input.value);
  remember(input.value);
});
form.addEventListener("submit", (event) => {
  event.preventDefault();
  show(input.value);
  remember(input.value);
});

const initial = new URLSearchParams(location.search).get("q");
if (initial) input.value = initial;
show(input.value);
