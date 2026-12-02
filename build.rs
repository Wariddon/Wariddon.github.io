// From the site root: rustc build.rs, then run build (or build --check).
// Page bodies stay editable HTML. Only the shared header and style URL are generated.
use std::{env, fs, io};

const NAV: [(&str, &str, &str); 6] = [
    ("index", "Portfolio", "M3 4h18v16H3z M3 10h18 M10 10v10"),
    ("resume", "Resume", "M5 3h10l4 4v14H5z M9 11h6 M9 15h6"),
    (
        "presentation",
        "Presentation",
        "M2 4h20 M4 4v12h16V4 M12 16v3l-4 3 M12 19l4 3",
    ),
    ("video", "Video", "M3 5h18v14H3z M10 9l5 3-5 3z"),
    (
        "workspace",
        "Workspace",
        "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
    ),
    ("interview", "Interview", "M3 4h18v13H10l-5 4v-4H3z M8 10h8"),
];

fn header(active: &str) -> String {
    let mut html = String::from(
        r#"
    <a class="brand" href="index.html?v=20261106-scb"><img src="assets/favicon.svg?v=wr2" width="36" height="36" alt=""><span>Wariddon<span class="brand-dot">.</span></span></a>
    <nav class="site-links" aria-label="Main navigation">
"#,
    );
    for (slug, label, path) in NAV {
        let current = if active == slug {
            r#" aria-current="page""#
        } else {
            ""
        };
        html.push_str(&format!(r#"      <a href="{slug}.html"{current}><svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17"><path d="{path}"/></svg>{label}</a>
"#));
    }
    html.push_str(r#"    </nav>
    <button class="appearance-toggle" type="button" aria-label="Dark mode" aria-pressed="false" title="Dark mode" hidden><span aria-hidden="true" class="theme-symbol"></span><span>Dark mode</span></button>
  "#);
    html
}

fn main() -> io::Result<()> {
    let check = env::args().any(|arg| arg == "--check");
    let style = fs::read_to_string("site-shell.css")?.replace("\r\n", "\n");
    let version = style.bytes().fold(0x811c9dc5u32, |hash, byte| {
        (hash ^ u32::from(byte)).wrapping_mul(0x01000193)
    });
    let mut changes = Vec::new();
    for slug in NAV.iter().map(|item| item.0).chain(["resume-th"]) {
        let file = format!("{slug}.html");
        let original = fs::read_to_string(&file)?;
        let mut page = original.clone();
        let marker = "site-header\" lang=\"en\">";
        let start = page.find(marker).expect("missing site header") + marker.len();
        let end = start + page[start..].find("</header>").expect("unclosed header");
        let newline = if page[start..].starts_with("\r\n") {
            "\r\n"
        } else {
            "\n"
        };
        let active = slug.strip_suffix("-th").unwrap_or(slug);
        page.replace_range(start..end, &header(active).replace('\n', newline));
        let css = "site-shell.css?v=";
        let start = page.find(css).expect("missing stylesheet") + css.len();
        let end = start + page[start..].find('"').expect("unclosed style URL");
        page.replace_range(start..end, &format!("{version:08x}"));
        if page != original {
            assert!(!check, "rebuild {}", file);
            changes.push((file, page));
        }
    }
    for (file, page) in changes {
        fs::write(file, page)?;
    }
    Ok(())
}
