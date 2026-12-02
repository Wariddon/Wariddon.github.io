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
pub fn render(query: Option<&str>) -> String {
    let library = &*LIBRARY;
    let needle = query.unwrap_or("").trim().to_lowercase();
    let search=match query {
        Some(q)=>view!{<form class="workspace-search" method="get" action="workspace.html">
            <input type="search" name="q" value=q.to_string() aria-label="Search lessons" placeholder="Search lessons"/>
            <button type="submit">"Search"</button></form>}.to_html(),
        None=>String::from("<p>Search with Ctrl+F, ⌘F or Find in page on mobile.</p>"),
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
    <div class="catalog-layout" id="catalog"><aside class="shelves"><details open><summary>Categories</summary><div class="shelf-list"><a href="workspace.html">All lessons</a>{categories}</div></details></aside>
    {rail}<section class="results"><div class="result-head"><h2>Lessons</h2><span>{total} lessons</span></div>{groups}</section></div></main>"##
    )
}
