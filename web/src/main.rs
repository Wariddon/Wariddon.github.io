mod data;
mod journal;
mod library;
mod media;
mod nav;

use axum::{
    Router,
    extract::{Path, Query},
    http::StatusCode,
    response::Html,
    routing::get,
};
use leptos::prelude::*;
use nav::NAV;
use std::{collections::HashMap, fs};
use tower_http::services::{ServeDir, ServeFile};

fn content(name: &str, ext: &str) -> String {
    fs::read_to_string(format!("web/content/{name}.{ext}"))
        .unwrap()
        .replace("\r\n", "\n")
}
fn filename(slug: &str, light: bool) -> String {
    format!("{slug}{}.html", if light { "-light" } else { "" })
}

#[component]
fn Header(active: String, slug: String, light: bool) -> impl IntoView {
    let links=NAV.iter().map(|&(key,label,path)|{
        view!{<a aria-label=label title=label href=filename(key,light) aria-current=(key==active).then_some("page")>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17"><path d=path/></svg><span class="wide-label">{label}</span><span class="small-label-nav">{label}</span>
        </a>}
    }).collect_view();
    let theme = if light { "Dark mode" } else { "Light mode" };
    view! {<header class="document-header site-header" lang="en">
        <a class="brand" href=filename("index",light)><img src="assets/favicon.svg?v=wr2" width="36" height="36" alt=""/><span>"Wariddon"<span class="brand-dot">"."</span></span></a>
        <nav class="site-links" aria-label="Main navigation">{links}</nav>
        <div class="profiles"><a href="https://github.com/Wariddon">"GitHub ↗"</a><a href="https://www.linkedin.com/in/rtnmlwrd/">"LinkedIn ↗"</a></div>
        <div class="rail-actions">
            <a class="appearance-toggle" href=filename(&slug,!light) aria-label=theme title=theme><span aria-hidden="true">"◐"</span><span>{theme}</span></a>
            // Desktop sidebar collapse: a checkbox styled by CSS (works without
            // JavaScript); assets/rail.js remembers it and the dragged width.
            <input type="checkbox" id="rail-toggle" class="rail-toggle-input" aria-label="Collapse menu"/>
            <label class="rail-toggle" for="rail-toggle" title="Collapse or expand the menu">
                <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18"><path d="M15 6l-6 6 6 6"/></svg>
            </label>
        </div>
        <button type="button" class="rail-resizer" aria-label="Resize menu" title="Drag to resize the menu"></button>
    </header>}
}

fn pages() -> Vec<String> {
    let mut names: Vec<_> = NAV.iter().map(|x| x.0.to_string()).collect();
    names.extend(
        [
            "resume-th",
            "presentation-short",
            "video-short",
            "todo",
            "interview",
        ]
        .map(String::from),
    );
    for short in [false, true] {
        for (_, c) in media::chapters(short).into_iter().skip(1) {
            names.push(format!("{}-{}", media::film_slug(short), c.key));
        }
    }
    names
}

fn render(slug: &str, light: bool, query: Option<&str>) -> String {
    let page = slug.split('-').next().unwrap();
    let base = if slug == "resume-th" { slug } else { page };
    let lang = if base == "resume-th" { "th" } else { "en" };
    let (class, mut body) = match page {
        "workspace" => ("library", library::render(query)),
        "presentation" => ("presentation-page", media::slides(slug.ends_with("short"))),
        "video" => ("video-page", media::film(slug)),
        "interview" => ("", media::interview()),
        "resume" => ("document-page", content(base, "body")),
        _ => ("", content(base, "body")),
    };
    if light && page == "todo" {
        body = body.replace("?theme=dark", "?theme=light");
    }
    if light {
        body = body.replace(
            "action=\"workspace.html\"",
            "action=\"workspace-light.html\"",
        );
        for name in pages() {
            body = body.replace(
                &format!("href=\"{name}.html"),
                &format!("href=\"{name}-light.html"),
            );
        }
    }
    let theme = if light { "light" } else { "dark" };
    let mut head = content(base, "head");
    // Sub-pages share their section's head; give each its own tab title.
    if let Some(sub) = media::subtitle(slug) {
        let (before, after) = head.split_once("<title>").unwrap();
        let (_, rest) = after.split_once(" | ").unwrap();
        head = format!("{before}<title>{sub} | {rest}");
    }
    if !light {
        head = head.replace("content=\"#173b38\"", "content=\"#0e0e0e\"");
    }
    let header =
        view! {<Header active=page.to_owned() slug=slug.to_owned() light=light/>}.to_html();
    let main = if page == "resume" {
        "resume-main"
    } else {
        "main"
    };
    let skip = if lang == "th" {
        "ข้ามไปยังเนื้อหา"
    } else {
        "Skip to content"
    };
    // Same-origin scripts only: assets/rail.js on every page, plus the
    // Workspace search, which is Rust compiled to WebAssembly.
    let scripts = if page == "workspace" {
        "'self' 'wasm-unsafe-eval'"
    } else {
        "'self'"
    };
    format!(
        r##"<!doctype html>
<html lang="{lang}" data-theme="{theme}">
<head>
<meta http-equiv="Content-Security-Policy" content="script-src {scripts}; object-src 'none'; base-uri 'none'">
{head}
<link rel="manifest" href="/assets/pwa/app.webmanifest">
<link rel="apple-touch-icon" sizes="180x180" href="/assets/pwa/wr-apple-180.png">
<meta name="apple-mobile-web-app-title" content="Wariddon">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<link rel="stylesheet" href="static.css?v=nav5">
<link rel="stylesheet" href="rail.css?v=3">
<script src="assets/rail.js?v=2"></script>
</head>
<body class="{class}">
<a class="skip" href="#{main}">{skip}</a>
{header}
{body}
</body></html>
"##
    )
}

type Params = HashMap<String, String>;
async fn route(
    Path(file): Path<String>,
    Query(params): Query<Params>,
) -> Result<Html<String>, StatusCode> {
    let name = file.strip_suffix(".html").ok_or(StatusCode::NOT_FOUND)?;
    let light = name.ends_with("-light");
    let mut slug = name.strip_suffix("-light").unwrap_or(name);
    if slug == "presentation-th" {
        slug = "presentation";
    }
    if slug == "presentation" && params.get("deck").is_some_and(|s| s == "short") {
        slug = "presentation-short";
    }
    if slug == "video" && params.get("cut").is_some_and(|s| s == "short") {
        slug = "video-short";
    }
    if !pages().iter().any(|s| s == slug) {
        return Err(StatusCode::NOT_FOUND);
    }
    Ok(Html(render(
        slug,
        light,
        Some(params.get("q").map_or("", String::as_str)),
    )))
}
fn outputs() -> Vec<(String, String)> {
    let mut files = vec![];
    for name in pages() {
        for light in [false, true] {
            files.push((filename(&name, light), render(&name, light, None)));
        }
    }
    // Old link kept working: the deck is English only, so send it on.
    files.push((
        "presentation-th.html".into(),
        String::from(
            r#"<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Slides | Wariddon Rattanamalee</title>
<meta name="robots" content="noindex"><link rel="canonical" href="https://wariddon.github.io/presentation.html">
<meta http-equiv="refresh" content="0; url=presentation.html"></head>
<body><p><a href="presentation.html">Open the slides</a></p></body></html>
"#,
        ),
    ));
    for stem in ["highlight-en", "experience-en"] {
        let source = fs::read_to_string(format!("assets/video/{stem}.srt")).unwrap();
        let mut vtt = String::from("WEBVTT\n\n");
        for line in source.lines() {
            if line.contains(" --> ") {
                vtt.push_str(&line.replace(',', "."));
            } else {
                vtt.push_str(line);
            }
            vtt.push('\n');
        }
        files.push((format!("assets/video/{stem}.vtt"), vtt));
    }
    files.push(("assets/search/index.txt".into(), library::search_index()));
    files
}

/// Compile `web/search` (Rust) to WebAssembly for the Workspace search box.
fn build_search() -> std::io::Result<()> {
    let manifest = "web/search/Cargo.toml";
    let status = std::process::Command::new(env!("CARGO"))
        .args([
            "build",
            "--locked",
            "--release",
            "--target",
            "wasm32-unknown-unknown",
        ])
        .args(["--manifest-path", manifest])
        .status()?;
    assert!(
        status.success(),
        "wasm build failed: rustup target add wasm32-unknown-unknown"
    );
    fs::create_dir_all("assets/search")?;
    fs::copy(
        "web/search/target/wasm32-unknown-unknown/release/workspace_search.wasm",
        "assets/search/search.wasm",
    )?;
    Ok(())
}
#[tokio::main]
async fn main() -> std::io::Result<()> {
    let command = std::env::args().nth(1).unwrap_or_else(|| "serve".into());
    match command.as_str() {
        "journal" => return journal::serve().await,
        "journal-init" => return journal::initialize(),
        _ => {}
    }
    std::env::set_current_dir(
        std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
            .parent()
            .unwrap(),
    )?;
    match command.as_str() {
        "export" | "check" => {
            if command == "export" {
                build_search()?;
                fs::create_dir_all("assets/search")?;
            }
            for (path, html) in outputs() {
                // Only the known same-origin scripts may appear.
                let lower = html.to_lowercase();
                let allowed = lower.matches("<script src=\"assets/rail.js").count()
                    + lower
                        .matches("<script src=\"assets/workspace-layout.js")
                        .count()
                    + lower
                        .matches("<script type=\"module\" src=\"assets/search/search.js")
                        .count();
                assert!(
                    lower.matches("<script").count() == allowed,
                    "unexpected script in {path}"
                );
                if command == "check" {
                    assert!(
                        fs::read_to_string(&path)?.replace("\r\n", "\n") == html,
                        "export required for {path}"
                    );
                } else {
                    fs::write(path, html)?;
                }
            }
        }
        "serve" => {
            let mut app = Router::new()
                .route("/", get(|| async { Html(render("index", false, None)) }))
                .route("/{file}", get(route))
                .nest_service("/assets", ServeDir::new("assets"))
                .nest_service("/courses", ServeDir::new("courses"));
            for entry in fs::read_dir(".")? {
                let path = entry?.path();
                if path.extension().is_some_and(|e| e == "css") {
                    app = app.route_service(
                        &format!("/{}", path.file_name().unwrap().to_string_lossy()),
                        ServeFile::new(path),
                    );
                }
            }
            let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await?;
            println!("Open http://127.0.0.1:3000");
            axum::serve(listener, app).await?;
        }
        _ => panic!("Use serve, export or check"),
    }
    Ok(())
}
