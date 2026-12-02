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
// the same shelf letter and lesson number as the topic directory.
fn static_search(library: &Library) -> String {
    let mut options = String::new();
    for i in 0..library.shelves.len() {
        let letter = char::from(b'A' + u8::try_from(i).unwrap());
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
        }
    }
    format!(
        r#"<form class="lesson-lookup" role="search" method="dialog">
    <div class="lookup-input"><input type="search" list="lesson-index" placeholder="Search lessons · ค้นหาบทเรียน" aria-label="Search lessons in Thai or English" aria-describedby="lookup-help" autocomplete="off"><button type="reset">Clear</button></div>
    <datalist id="lesson-index">{options}</datalist>
    <div class="lookup-results"><p id="lookup-help">For Q08, choose topic Q, then lesson Q08. <span lang="th">เช่น Q08 เลือกหมวด Q แล้วเปิดบท Q08</span></p></div></form>"#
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
    let mut categories = vec![String::new(); library.shelves.len()];
    let mut groups = String::new();
    let mut total = 0;
    for (i, title) in library.shelves.iter().enumerate() {
        let title = html_escape::encode_text(title);
        let mut count = 0;
        let mut lessons = String::new();
        let letter = char::from(b'A' + u8::try_from(i).unwrap());
        for (j, lesson) in library
            .lessons
            .iter()
            .filter(|row| row.shelf == i)
            .enumerate()
        {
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

            let summary = format!(
                r#"<summary><b class="lesson-number"><span class="lookup-letter">{letter}</span>{:02}</b>"#,
                j + 1
            );
            lessons.push_str(&downloads(&lesson.html).replacen("<summary>", &summary, 1));
            lessons.push('\n');
            count += 1;
        }
        if count == 0 {
            continue;
        }
        total += count;
        categories[i] = format!(
            r##"<a href="#shelf-{i}"><b class="lookup-letter">{letter}</b><span>{title}</span><small>{count}</small></a>"##
        );
        groups.push_str(&format!(r##"<section class="lesson-group" id="shelf-{i}"><header class="topic-head"><a href="#catalog">← Topics</a><h2>{title}</h2><small>{count}</small></header>{lessons}</section>"##));
    }
    let mut directory = String::new();
    for (name, icon, indices) in [
        (
            "Courses & interview prep",
            "graduation",
            vec![17, 14, 15, 16, 18, 19, 20],
        ),
        ("Programming essentials", "platform", (0..7).collect()),
        (
            "Systems & delivery",
            "server",
            (7..14).chain(21..categories.len()).collect(),
        ),
    ] {
        let links: String = indices
            .into_iter()
            .filter_map(|i| categories.get(i))
            .map(String::as_str)
            .collect();
        if !links.is_empty() {
            directory.push_str(&format!(r#"<section id="topics-{icon}"><h2><svg aria-hidden="true" width="23" height="23"><use href="assets/work-icons.svg#{icon}"></use></svg>{name}</h2>{links}</section>"#));
        }
    }
    let mut rail = library.rail.clone();
    if !needle.is_empty() {
        groups = groups.replace("href=\"#", "href=\"workspace.html#");
        rail = rail.replace("href=\"#", "href=\"workspace.html#");
    }
    if total == 0 {
        groups.push_str("<p>No matching lessons. Try a shorter search.</p>");
    }
    let mode = if needle.is_empty() {
        "browse"
    } else {
        "search-results"
    };
    format!(
        r##"<main id="main" class="{mode}"><div id="catalog"><section class="workspace-bar"><div class="workspace-bar-inner"><h1 id="workspace-heading">Workspace</h1>{search}</div></section>
    <div class="topic-title"><h2>Topics</h2><a href="#all">All {total} lessons →</a></div>
    <div role="navigation" class="topic-jumps" aria-label="Jump to topic group">
    <a href="#topics-graduation">Courses <b class="lookup-letter">O–U</b></a>
    <a href="#topics-platform">Essentials <b class="lookup-letter">A–G</b></a>
    <a href="#topics-server">Systems <b class="lookup-letter">H–N</b></a></div>
    <div class="topic-grid">{directory}</div>
    <h2 class="direct-title">Quick access</h2><div class="quick-lessons" aria-label="Lesson shortcuts">
    <a href="workspace.html#interview-live">Live coding</a><a href="workspace.html#rust-first-program">Rust</a>
    <a href="workspace.html#kotlin-webflux-mono">WebFlux</a><a href="workspace.html#llm-rag">LLM &amp; RAG</a>
    <a href="workspace.html#security-patch-rollout">Security patches</a><a href="workspace.html#cloudflare-mail-evidence">Cloudflare</a></div>
    {rail}</div><div class="results" id="all">{groups}</div></main>"##
    )
}
