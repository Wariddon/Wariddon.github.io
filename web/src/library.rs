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
    /// Newest topics first: shown as "Recently added" and marked New in the topic list.
    #[serde(default)]
    recent: Vec<Recent>,
}
#[derive(Deserialize)]
struct Recent {
    shelf: usize,
    /// ISO date, e.g. 2026-12-04.
    date: String,
}

/// `2026-12-04` → `4 Dec 2026`.
fn short_date(iso: &str) -> String {
    const MONTHS: [&str; 12] = [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ];
    let mut parts = iso.split('-').map(|p| p.parse::<usize>().unwrap_or(0));
    let (y, m, d) = (
        parts.next().unwrap_or(0),
        parts.next().unwrap_or(0),
        parts.next().unwrap_or(0),
    );
    let month = MONTHS.get(m.wrapping_sub(1)).copied().unwrap_or("");
    format!("{d} {month} {y}")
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

/// Text between `begin` and the next `end`, with HTML entities decoded.
fn field(html: &str, begin: &str, end: char) -> String {
    let raw = html
        .split_once(begin)
        .map_or("", |(_, rest)| rest.split_once(end).map_or("", |x| x.0));
    html_escape::decode_html_entities(raw).into_owned()
}

/// Visible text of an HTML fragment on one lowercase line.
fn plain(html: &str) -> String {
    let mut text = String::with_capacity(html.len());
    let mut in_tag = false;
    for c in html.chars() {
        match c {
            '<' => {
                in_tag = true;
                text.push(' ');
            }
            '>' if in_tag => in_tag = false,
            _ if !in_tag => text.push(c),
            _ => {}
        }
    }
    let decoded = html_escape::decode_html_entities(&text);
    decoded
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
        .to_lowercase()
}

/// Lessons in page order: topic by topic, then lesson order inside a topic.
fn ordered(library: &Library) -> impl Iterator<Item = (usize, usize, &Lesson)> {
    (0..library.shelves.len()).flat_map(move |i| {
        library
            .lessons
            .iter()
            .filter(move |row| row.shelf == i)
            .enumerate()
            .map(move |(j, lesson)| (i, j, lesson))
    })
}

/// `assets/search/index.txt`, read by the Rust/Wasm search in the browser.
/// One line per lesson: `id \t title, topic and keywords \t lesson text`.
pub fn search_index() -> String {
    let library = &*LIBRARY;
    let mut index = String::new();
    for (i, _, lesson) in ordered(library) {
        let en = field(&lesson.html, r#"<strong lang="en">"#, '<');
        let th = field(
            &lesson.html,
            r#"<span class="lesson-subtitle" lang="th">"#,
            '<',
        );
        let terms = field(&lesson.html, "data-terms=\"", '"');
        let head = format!("{en} {th} {terms} {}", library.shelves[i]);
        let head = head.split_whitespace().collect::<Vec<_>>().join(" ");
        index.push_str(&format!(
            "{}\t{}\t{}\n",
            lesson.id,
            head.to_lowercase(),
            plain(&lesson.html)
        ));
    }
    index
}

fn search_form(query: &str, total: usize) -> String {
    let placeholder = format!("Search {total} lessons by title, keyword or technology");
    view! {
        <form class="lesson-search" role="search" method="get" action="workspace.html">
            <label class="visually-hidden" for="lesson-search">"Search lessons"</label>
            <div class="lesson-search-field">
                <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path d="M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13z M15.3 15.3 20 20"/></svg>
                <input id="lesson-search" type="search" name="q" value=query.to_string() placeholder=placeholder
                    autocomplete="off" spellcheck="false" aria-describedby="search-status"/>
                <button type="submit">"Search"</button>
            </div>
            <p id="search-status" class="search-status" role="status" aria-live="polite">
                "Search in English or Thai, for example "<kbd>"Kafka"</kbd>", "<kbd>"WebFlux"</kbd>" or "<kbd lang="th">"แพตช์"</kbd>"."
            </p>
        </form>
    }
    .to_html()
}

/// Topics shown under "Courses & interview prep", in directory order.
const COURSES: &[usize] = &[17, 14, 15, 16, 21, 22, 18, 19, 20];

/// The filter "Area" of a topic: courses, essentials (topics 0-6) or systems.
fn area(shelf: usize) -> &'static str {
    if COURSES.contains(&shelf) {
        "courses"
    } else if shelf < 7 {
        "essentials"
    } else {
        "systems"
    }
}

const AREAS: [(&str, &str); 3] = [
    ("courses", "Courses"),
    ("essentials", "Essentials"),
    ("systems", "Systems"),
];

/// Technology filters: a lesson gets a tag when its title, keywords or
/// topic name contain one of the words (matched as whole words).
const TECHS: &[(&str, &str, &[&str])] = &[
    ("rust", "Rust", &["rust", "cargo", "axum", "tokio", "leptos", "wasm", "webassembly"]),
    ("go", "Go", &["go", "golang", "goroutine", "goroutines"]),
    ("jvm", "Java & Kotlin", &["java", "kotlin", "spring", "webflux", "jvm", "maven", "gradle"]),
    ("js", "JavaScript", &["javascript", "typescript", "node", "nodejs", "js", "react", "nextjs", "angular"]),
    ("python", "Python", &["python", "django", "fastapi", "pandas"]),
    ("api", "APIs", &["api", "apis", "rest", "graphql", "grpc", "http", "webhook", "protobuf"]),
    ("data", "Databases", &["sql", "postgresql", "postgres", "mysql", "oracle", "redis", "scylladb", "database", "databases", "db2"]),
    ("queue", "Kafka & queues", &["kafka", "queue", "rabbitmq", "consumer", "producer"]),
    ("ops", "Cloud & ops", &["docker", "kubernetes", "k8s", "aks", "eks", "azure", "aws", "nginx", "linux", "pm2", "cloudflare", "deploy", "deployment"]),
    ("ai", "AI & LLMs", &["ai", "llm", "llms", "rag", "claude", "codex", "openai", "embedding", "embeddings", "prompt"]),
    ("security", "Security", &["security", "jwt", "oauth", "auth", "authentication", "turnstile", "xss", "csrf", "tls"]),
];

/// Technology tags of a lesson, from its title, keywords and topic name.
fn tags(lesson: &Lesson, shelf: &str) -> Vec<&'static str> {
    let en = field(&lesson.html, r#"<strong lang="en">"#, '<');
    let terms = field(&lesson.html, "data-terms=\"", '"');
    let text = format!("{en} {terms} {shelf}").to_lowercase();
    let words: std::collections::HashSet<&str> = text
        .split(|c: char| !(c.is_alphanumeric() || c == '+'))
        .filter(|w| !w.is_empty())
        .collect();
    TECHS
        .iter()
        .filter(|(_, _, keys)| keys.iter().any(|k| words.contains(k)))
        .map(|(id, _, _)| *id)
        .collect()
}

/// Filter buttons and the pager slot. Hidden until the Rust client starts,
/// so without scripts the page simply lists every lesson.
fn filters(area_counts: &[usize; 3], tech_counts: &[usize]) -> String {
    let button = |kind: &str, id: &str, label: &str, count: Option<usize>| {
        let pressed = if id.is_empty() { "true" } else { "false" };
        let count = count.map_or(String::new(), |n| format!(" <small>{n}</small>"));
        format!(r#"<button type="button" data-{kind}="{id}" aria-pressed="{pressed}">{label}{count}</button>"#)
    };
    let areas: String = AREAS
        .iter()
        .zip(area_counts)
        .map(|((id, label), n)| button("area", id, label, Some(*n)))
        .collect();
    let techs: String = TECHS
        .iter()
        .zip(tech_counts)
        .filter(|(_, n)| **n > 0)
        .map(|((id, label, _), n)| button("tech", id, label, Some(*n)))
        .collect();
    format!(
        r#"<div class="ws-filters" id="ws-filters" hidden>
      <div class="ws-filter-row" role="group" aria-label="Area"><span class="ws-filter-label">Area</span>{}{areas}</div>
      <div class="ws-filter-row" role="group" aria-label="Technology"><span class="ws-filter-label">Technology</span>{}{techs}</div>
      <div class="ws-filter-row" role="group" aria-label="Sort"><span class="ws-filter-label">Sort</span>{}{}{}</div>
    </div>"#,
        button("area", "", "All", None),
        button("tech", "", "All", None),
        button("sort", "", "By topic", None),
        button("sort", "new", "Newest first", None),
        button("sort", "old", "Oldest first", None),
    )
}

pub fn render(query: Option<&str>) -> String {
    let library = &*LIBRARY;
    let needle = query.unwrap_or("").trim().to_lowercase();
    let search = search_form(query.unwrap_or(""), library.lessons.len());
    let mut categories = vec![String::new(); library.shelves.len()];
    let mut groups = String::new();
    let mut lessons = vec![String::new(); library.shelves.len()];
    let mut counts = vec![0; library.shelves.len()];
    let mut area_counts = [0; 3];
    let mut tech_counts = vec![0; TECHS.len()];
    let added: std::collections::HashMap<&str, usize> = library
        .lessons
        .iter()
        .enumerate()
        .map(|(n, l)| (l.id.as_str(), n + 1))
        .collect();
    for (i, j, lesson) in ordered(library) {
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
        let summary = format!(r#"<summary><b class="lesson-number">{:02}</b>"#, j + 1);
        let lesson_tags = tags(lesson, &library.shelves[i]);
        let lesson_area = area(i);
        area_counts[AREAS.iter().position(|a| a.0 == lesson_area).unwrap()] += 1;
        for t in &lesson_tags {
            tech_counts[TECHS.iter().position(|x| x.0 == *t).unwrap()] += 1;
        }
        // Lessons are appended to library.json over time, so the position in
        // that list is the order they were added: the newest has the highest.
        let seq = added[lesson.id.as_str()];
        let marked = lesson
            .html
            .replacen(
                r#"<details class="entry""#,
                &format!(
                    r#"<details class="entry" data-area="{lesson_area}" data-tags="{}" data-seq="{seq}""#,
                    lesson_tags.join(" ")
                ),
                1,
            )
            .replacen(
                "</summary>",
                &format!(
                    r#"<span class="lesson-seq" title="Lesson {seq} of {} in the order added">#{seq}</span></summary>"#,
                    library.lessons.len()
                ),
                1,
            );
        lessons[i].push_str(&downloads(&marked).replacen("<summary>", &summary, 1));
        lessons[i].push('\n');
        counts[i] += 1;
    }
    let mut total = 0;
    let mut active = String::new();
    for (i, title) in library.shelves.iter().enumerate() {
        let count = counts[i];
        if count == 0 {
            continue;
        }
        let title = html_escape::encode_text(title);
        total += count;
        let recent = library.recent.iter().position(|r| r.shelf == i);
        let badge = if recent == Some(0) {
            r#" <b class="ws-new">New</b>"#
        } else {
            ""
        };
        categories[i] = format!(
            r##"<a href="#shelf-{i}"><span>{title}{badge}</span><small>{count}</small></a>"##
        );
        let order = match recent {
            Some(r) => format!(
                r#"<p class="topic-order">Read lessons 1 → {count} in order · Added {}</p>"#,
                short_date(&library.recent[r].date)
            ),
            None => String::new(),
        };
        // Highlight the open topic in the left block (CSS only).
        active.push_str(&format!(
            r##"#main:has(#shelf-{i}:target,#shelf-{i} :target) .ws-topics a[href="#shelf-{i}"],"##
        ));
        groups.push_str(&format!(r##"<section class="lesson-group" id="shelf-{i}"><header class="topic-head"><h2>{title}</h2><small data-total="{count}">{count}</small><a class="show-all" href="#all">Show all topics</a></header>{order}{}</section>"##, lessons[i]));
    }
    let mut directory = String::new();
    for (name, icon, indices) in [
        (
            "Courses & interview prep",
            "graduation",
            COURSES.to_vec(),
        ),
        ("Programming essentials", "platform", (0..7).collect()),
        (
            "Systems & delivery",
            "server",
            (7..14).chain(23..categories.len()).collect(),
        ),
    ] {
        let links: String = indices
            .into_iter()
            .filter_map(|i| categories.get(i))
            .map(String::as_str)
            .collect();
        if !links.is_empty() {
            directory.push_str(&format!(r#"<section id="topics-{icon}"><h3><svg aria-hidden="true" width="18" height="18"><use href="assets/work-icons.svg#{icon}"></use></svg>{name}</h3>{links}</section>"#));
        }
    }
    let mut rail = library.rail.replacen("<details>", "<details open>", 1);
    if !needle.is_empty() {
        groups = groups.replace("href=\"#", "href=\"workspace.html#");
        rail = rail.replace("href=\"#", "href=\"workspace.html#");
    }
    groups.push_str(r#"<p class="no-results" id="no-results" hidden>No lessons match this search or filter. Try fewer words, or choose All.</p>"#);
    groups.push_str(r#"<div class="ws-pager" id="ws-pager" role="navigation" aria-label="Lesson pages" hidden></div>"#);
    if total == 0 {
        groups = groups.replace(" hidden>", ">");
    }
    let mode = if needle.is_empty() {
        "browse"
    } else {
        "search"
    };
    let topics = categories.iter().filter(|c| !c.is_empty()).count();
    let mut recent = String::new();
    if needle.is_empty() && !library.recent.is_empty() {
        let items: String = library
            .recent
            .iter()
            .map(|r| {
                let title = html_escape::encode_text(&library.shelves[r.shelf]);
                let n = library.lessons.iter().filter(|l| l.shelf == r.shelf).count();
                let date = short_date(&r.date);
                format!(r##"<li><a href="#shelf-{}"><span>{title}</span><small>{date} · {n} lessons</small></a></li>"##, r.shelf)
            })
            .collect();
        recent = format!(
            r#"<section class="ws-recent" aria-labelledby="recent-heading"><h2 id="recent-heading">Recently added</h2><ol>{items}</ol></section>"#
        );
    }
    let active = active.trim_end_matches(',');
    let filters = filters(&area_counts, &tech_counts);
    format!(
        r##"<style>{active}{{background:var(--light);color:var(--teal);font-weight:600;box-shadow:inset 3px 0 var(--teal)}}</style>
<main id="main" class="ws-layout" data-mode="{mode}">
  <header class="ws-head">
    <p class="workspace-eyebrow">Engineering notes</p><h1 id="workspace-heading">Workspace</h1>
    <p class="workspace-summary">{total} lessons across {topics} topics on programming, systems, delivery and interview preparation. Lesson titles are in English; lesson content is in Thai.</p>
    {search}
    {filters}
    {recent}
  </header>
  <div class="results ws-center" id="all">{groups}</div>
  <aside class="ws-block ws-right" aria-label="Topics and shortcuts"><button type="button" class="ws-resizer" data-side="right" aria-label="Resize or collapse the side panel" title="Drag to resize · click to collapse or expand"><span aria-hidden="true"></span></button><div class="ws-scroll">
    <details class="ws-topics" open><summary>Topics</summary>
      <a class="ws-all" href="#all"><span>All lessons</span><small>{total}</small></a>
      {directory}
    </details>
    <section class="featured" aria-labelledby="featured-heading"><h2 id="featured-heading">Featured lessons</h2><nav class="ws-featured">
    <a href="workspace.html#interview-live">Live coding interview</a><a href="workspace.html#rust-first-program">Rust: first program</a>
    <a href="workspace.html#kotlin-webflux-mono">Kotlin WebFlux: Mono</a><a href="workspace.html#llm-rag">LLM &amp; RAG</a>
    <a href="workspace.html#security-patch-rollout">Security patch rollout</a><a href="workspace.html#cloudflare-mail-evidence">Cloudflare mail routing</a>
    <a href="workspace.html#jvm-inside">JVM internals &amp; GC</a><a href="workspace.html#jvm-interview-summary">JVM interview cheat sheet</a></nav></section>
    {rail}
  </div></aside>
</main>
"##
    )
}
