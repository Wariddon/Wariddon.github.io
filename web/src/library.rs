use leptos::prelude::*;
use percent_encoding::{NON_ALPHANUMERIC, utf8_percent_encode};
use serde::Deserialize;
use std::sync::LazyLock;
#[derive(Deserialize)]
struct Lesson {
    id: String,
    shelf: usize,
    html: String,
}
#[derive(Deserialize)]
struct Library {
    shelves: Vec<String>,
    lessons: Vec<Lesson>,
    rail: String,
}
static LIBRARY: LazyLock<Library> =
    LazyLock::new(|| serde_json::from_str(include_str!("../content/library.json")).unwrap());

// Keep code downloads available as native links in the static edition.
fn downloads(html: &str) -> String {
    let mut result = String::new();
    let mut rest = html;
    while let Some((before, figure)) = rest.split_once("data-filename=\"") {
        let filename = figure.split('"').next().unwrap();
        let (caption, tail) = figure.split_once("</figcaption>").unwrap();
        let code = tail
            .split_once("<pre><code>")
            .unwrap()
            .1
            .split_once("</code>")
            .unwrap()
            .0;
        let source = html_escape::decode_html_entities(code);
        let bytes = utf8_percent_encode(&source, NON_ALPHANUMERIC);
        result.push_str(&format!(r#"{before}data-filename="{caption} · <a download="{filename}" href="data:text/plain;charset=utf-8,{bytes}%0A">ดาวน์โหลด {filename}</a></figcaption>"#));
        rest = tail;
    }
    result.push_str(rest);
    result
}
// A datalist can suggest text but cannot navigate. The matching links use
// the same shelf letter and lesson number, with native radios to pick a shelf.
fn static_search(library: &Library) -> String {
    let mut options = String::new();
    let mut picker = String::new();
    for (i, shelf) in library.shelves.iter().enumerate() {
        let letter = char::from(b'A' + u8::try_from(i).unwrap());
        let shelf = html_escape::encode_double_quoted_attribute(shelf);
        picker.push_str(&format!(r#"<label title="{shelf}"><input type="radio" name="group" aria-label="{letter} · {shelf}">{letter}</label><div class="code-links"><strong>{shelf}</strong>"#));
        for (j, lesson) in library
            .lessons
            .iter()
            .filter(|row| row.shelf == i)
            .enumerate()
        {
            let field = |begin: &str, end: char| {
                let raw = lesson
                    .html
                    .split_once(begin)
                    .unwrap()
                    .1
                    .split_once(end)
                    .unwrap()
                    .0;
                let decoded = html_escape::decode_html_entities(raw);
                html_escape::encode_double_quoted_attribute(&decoded).into_owned()
            };
            let en = field(r#"<strong lang="en">"#, '<');
            let th = field(r#"<span class="lesson-subtitle" lang="th">"#, '<');
            let terms = field("data-terms=\"", '"');
            let code = format!("{letter}{:02}", j + 1);
            options.push_str(&format!(r#"<option value="{code} · {en} · {th} · {terms} [{code}]" label="{code} · {th} · {en}"></option>"#));
            picker.push_str(&format!(r##"<a href="#{}" aria-label="{code} · {en} · {th}" title="{en} · {th}"><b>{code}</b><span>{en}<small lang="th">{th}</small></span></a>"##, lesson.id));
        }
        picker.push_str("</div>");
    }
    format!(
        r#"<form class="lesson-lookup" role="search" method="dialog">
    <div class="lookup-input"><input type="search" list="lesson-index" placeholder="Search lessons · ค้นหาบทเรียน" aria-label="Search lessons in Thai or English" aria-describedby="lookup-help" autocomplete="off"><button type="reset">Clear</button></div>
    <datalist id="lesson-index">{options}</datalist>
    <div class="lookup-results"><p id="lookup-help">Choose the first letter of the suggested code, then the lesson. <span lang="th">เช่น Q08 เลือก Q แล้วแตะชื่อบท</span></p>
    <div class="code-picker" role="group" aria-label="Lesson codes">{picker}</div>
    <p lang="th">ถ้าไม่มีคำแนะนำ ลองใช้คำสั้นลง หรือเลือกหมวดด้านล่าง</p></div></form>"#
    )
}

pub fn render(query: Option<&str>) -> String {
    let library = &*LIBRARY;
    let needle = query.unwrap_or("").trim().to_lowercase();
    let search=match query {
        Some(q)=>view!{<form class="workspace-search" method="get" action="workspace.html">
            <input type="search" name="q" value=q.to_string() aria-label="Search lessons" placeholder="Search lessons"/>
            <button type="submit">"Search"</button></form>}.to_html(),
        None=>static_search(library),
    };
    let mut categories = String::new();
    let mut groups = String::new();
    let mut total = 0;
    for (i, title) in library.shelves.iter().enumerate() {
        let title = html_escape::encode_text(title);
        let mut count = 0;
        let mut lessons = String::new();
        for lesson in library.lessons.iter().filter(|row| row.shelf == i) {
            if !needle.is_empty() {
                let haystack = html_escape::decode_html_entities(&lesson.html).to_lowercase();
                if !needle
                    .split_whitespace()
                    .all(|term| haystack.contains(term))
                {
                    continue;
                }
            }
            assert!(lesson.html.contains(&format!("id=\"{}\"", lesson.id)));
            lessons.push_str(&downloads(&lesson.html));
            lessons.push('\n');
            count += 1;
        }
        if count == 0 {
            continue;
        }
        total += count;
        categories.push_str(&format!(
            r##"<a href="#shelf-{i}">{title} <small>{count}</small></a>"##
        ));
        groups.push_str(&format!(r##"<section class="lesson-group" id="shelf-{i}"><h2>{title}</h2><a href="#catalog">All categories ↑</a>{lessons}</section>"##));
    }
    let mut rail = library.rail.clone();
    if !needle.is_empty() {
        groups = groups.replace("href=\"#", "href=\"workspace.html#");
        rail = rail.replace("href=\"#", "href=\"workspace.html#");
    }
    if total == 0 {
        groups.push_str("<p>No matching lessons. Try a shorter search.</p>");
    }
    format!(
        r##"<main id="main"><section class="workspace-bar"><div class="workspace-bar-inner"><h1 id="workspace-heading">Workspace</h1>{search}</div></section>
    <div class="quick-lessons" aria-label="Lesson shortcuts">
    <a href="workspace.html#interview-live">Live coding</a><a href="workspace.html#rust-first-program">Rust</a>
    <a href="workspace.html#kotlin-webflux-mono">WebFlux</a><a href="workspace.html#llm-rag">LLM &amp; RAG</a>
    <a href="workspace.html#security-patch-rollout">Security patches</a><a href="workspace.html#cloudflare-mail-evidence">Cloudflare</a></div>
    <div class="catalog-layout" id="catalog"><aside class="shelves"><details open><summary>Categories</summary><div class="shelf-list"><a href="workspace.html">All lessons</a>{categories}</div></details></aside>
    {rail}<section class="results"><div class="result-head"><h2>Lessons</h2><span>{total} lessons</span></div>{groups}</section></div></main>"##
    )
}
