use crate::data::*;
use html_escape::encode_text;

pub fn slides(short: bool) -> String {
    let (titles, dir, pdf) = if short {
        (SHORT, "slides-short", "_Short")
    } else {
        (FULL, "slides", "")
    };
    let mut sections = String::new();
    let mut overview = String::new();
    for (i, title) in titles.iter().enumerate() {
        let n = i + 1;
        let revision = if short { "20261202-auth" } else { "940784c484" };
        let src = format!("assets/{dir}/slide-{n:02}.png?v={revision}");
        let title = encode_text(title);
        // The first slide is visible on arrival, so load it straight away.
        let loading = if n == 1 { "eager" } else { "lazy" };
        let prev = if i == 0 {
            String::from("<span></span>")
        } else {
            format!(r##"<a href="#slide={i}" aria-label="Previous slide">←</a>"##)
        };
        let next = if n == titles.len() {
            String::from("<span></span>")
        } else {
            format!(
                r##"<a href="#slide={}" aria-label="Next slide">→</a>"##,
                n + 1
            )
        };
        sections.push_str(&format!(r##"
<section id="slide={n}" class="sheet" aria-label="Slide {n}">
<img class="art" loading="{loading}" src="{src}" alt="{title}" width="1280" height="720">
<div class="paging">{prev}<span>{n} / {total} · {title}</span><button popovertarget="large-{n}">Zoom</button>{next}</div>
<div popover id="large-{n}" class="enlarged"><div class="paging"><strong>{title}</strong><button popovertarget="large-{n}" popovertargetaction="hide">Close</button></div>
<div tabindex="0" class="zoom-viewport"><img loading="lazy" src="{src}" alt="{title}"></div></div></section>"##,total=titles.len()));
        overview.push_str(&format!(r##"<a href="#slide={n}"><img loading="lazy" width="1280" height="720" src="{src}" alt="">{n}. {title}</a>"##));
    }
    let short_active = if short { "aria-current=page" } else { "" };
    let powerpoint = if short {
        ""
    } else {
        r#"<a download href="assets/Wariddon_Rattanamalee_Presentation.pptx?v=9f3db3c9aa"><span class="wide-only">Download </span>PowerPoint</a>"#
    };
    let pdf_revision = if short { "" } else { "?v=940784c484" };
    let full_count = FULL.len();
    let full_active = if short { "" } else { "aria-current=page" };
    format!(
        r##"<main class="wrap native-deck" id="main"><div role="navigation" class="tools" aria-label="Presentation options">
<h1>Slides</h1><a {short_active} href="presentation-short.html">7 slides</a>
<a {full_active} href="presentation.html">{full_count} slides</a><a href="#overview">Overview</a>
<a download href="assets/Wariddon_Rattanamalee_Presentation{pdf}.pdf{pdf_revision}"><span class="wide-only">Download </span>PDF</a>{powerpoint}
<label><input type="checkbox" id="present" aria-label="Presentation mode"><span class="present-start">Present</span><span class="present-end">Exit presentation</span></label></div>
<div class="sheets">{sections}</div><section id="overview"><h2>All slides</h2><div class="previews">{overview}</div></section></main>"##
    )
}

pub fn chapters(short: bool) -> Vec<(f64, &'static Chapter)> {
    if short {
        [(0.0, 0), (6.067, 3), (16.385, 5), (33.537, 6), (40.416, 7)]
            .into_iter()
            .map(|(time, i)| (time, &CHAPTERS[i]))
            .collect()
    } else {
        CHAPTERS.iter().map(|c| (c.start, c)).collect()
    }
}
pub fn film_slug(short: bool) -> &'static str {
    if short { "video-short" } else { "video" }
}

fn player(stem: &str, start: f64) -> String {
    format!(
        r#"<div class="native-player"><video id="experience-video" controls playsinline preload="metadata" poster="assets/video/poster.jpg?v=20261212-script">
<source type="video/mp4" src="assets/video/{stem}.mp4?v=20261212-script#t={start}">
<source type="video/webm" src="assets/video/{stem}.webm?v=20261212-script#t={start}">
<track kind="captions" srclang="en" label="English" src="assets/video/{stem}.vtt?v=20261212-script" default>
</video></div>"#
    )
}

fn chapter_title(short: bool, chapter: &Chapter) -> &'static str {
    if short && chapter.key == "closing" { "Closing remarks" } else { chapter.title }
}

pub fn film(slug: &str) -> String {
    let short = slug.starts_with("video-short");
    let base = film_slug(short);
    let (stem, cues, transcript) = if short {
        ("highlight-en", SHORT_CUES, "highlight-transcript-en")
    } else {
        ("experience-en", FULL_CUES, "transcript-en")
    };
    let mut list = String::new();
    let mut start = 0.;
    let mut related = String::new();
    for (time, c) in chapters(short) {
        let path = if time == 0. {
            base.to_owned()
        } else {
            format!("{base}-{}", c.key)
        };
        let active = if path == slug {
            start = time;
            let (heading, company, description) = match (short, c.key) {
                (true, "overview") => ("My work at SCB and InblackM", "Bangkok, Thailand", "I develop banking APIs at SCB. My part-time consulting work at InblackM covers pricing, orders and payments."),
                (true, "ai") => ("A read-only order assistant", "InblackM", "I contributed to an assistant that checks order references against the original records. It can read orders but cannot modify them."),
                (true, "closing") => ("Thank you for your time", "Wariddon Rattanamalee", "I welcome questions about my work in banking and digital commerce."),
                _ => (c.heading, c.company, c.description),
            };
            related = format!(
                "<h3>{}</h3><p><strong>{}</strong></p><p>{}</p>",
                encode_text(heading), encode_text(company), encode_text(description)
            );
            for (url, label) in c.links {
                related.push_str(&format!(r#"<a href="{url}">{label}</a> "#));
            }
            "aria-current=page"
        } else {
            ""
        };
        let seconds = time as u32;
        list.push_str(&format!(
            r#"<a {active} href="{path}.html"><time>{:02}:{:02}</time> {}</a>"#,
            seconds / 60,
            seconds % 60,
            encode_text(chapter_title(short, c))
        ));
    }
    let video = player(stem, start);
    let mut text = String::new();
    // Caption line breaks follow the audio. Readers need complete sentences.
    let mut sentence = String::new();
    let mut seconds = 0;
    for (i, &(time, _, line)) in cues.iter().enumerate() {
        if sentence.is_empty() {
            seconds = time as u32;
        } else {
            sentence.push(' ');
        }
        sentence.push_str(line);
        if line.ends_with(['.', '?', '!']) || i + 1 == cues.len() {
            text.push_str(&format!(
                "<p><time>{:02}:{:02}</time> {}</p>",
                seconds / 60, seconds % 60, encode_text(&sentence)
            ));
            sentence.clear();
        }
    }
    let short_active = if short { "aria-current=page" } else { "" };
    let full_active = if short { "" } else { "aria-current=page" };
    format!(
        r#"<main id="main" class="wrap native-film"><div role="navigation" class="tools" aria-label="Choose a video"><h1>Video introduction</h1>
<a {short_active} href="video-short.html">Highlights · 0:45</a><a {full_active} href="video.html">Full video · 2:21</a></div>
<div class="film-layout"><div>{video}<details><summary>Read the English transcript</summary>{text}</details>
<div role="navigation" class="tools" aria-label="Downloads"><a download href="assets/video/{stem}.mp4?v=20261212-script">Download MP4</a>
<a download href="assets/video/{stem}.srt?v=20261212-script">Captions (SRT)</a><a href="assets/video/{transcript}.txt?v=20261212-script">Transcript (TXT)</a></div>
<p>AI-generated English narration · <a href="https://github.com/Wariddon/Wariddon.github.io/blob/main/assets/video/VOICE-CREDITS.md">Voice credits</a></p></div>
<aside><h2>Chapters</h2><div role="navigation" class="chapter-links">{list}</div>{related}<p class="film-more"><a href="interview.html">Interview overview →</a></p></aside></div></main>"#
    )
}

pub fn interview() -> String {
    let video = player("highlight-en", 0.);
    let cases = crate::pages::interview::cases();
    format!(
        r##"<main id="main" class="wrap native-interview">
<div role="navigation" class="tools"><h1>Interview overview</h1><a href="#film">Introduction</a><a href="presentation-short.html">Slides</a>
<a href="#work">Project examples</a><a href="resume.html">Resume</a></div>
<section id="film">{video}</section>
<div role="navigation" class="tools" id="slides"><a href="presentation-short.html">View the 7-slide presentation →</a></div>
<section id="work"><h2>Project examples</h2>{cases}</section>
<div role="navigation" class="tools" id="resume"><a href="resume.html">English resume</a><a href="resume-th.html" lang="th" hreflang="th">เรซูเม่ภาษาไทย</a><a href="index.html#contact">Contact</a></div></main>"##
    )
}

/// Tab title for pages that share a section head, e.g. a video chapter.
pub fn subtitle(slug: &str) -> Option<String> {
    if slug == "presentation-short" {
        return Some("Slides · Short deck".into());
    }
    if slug == "video-short" {
        return Some("Video introduction · Highlights".into());
    }
    let (label, key) = match slug.strip_prefix("video-short-") {
        Some(key) => ("Video highlights", key),
        None => ("Video introduction", slug.strip_prefix("video-")?),
    };
    let chapter = CHAPTERS.iter().find(|c| c.key == key)?;
    Some(format!("{label} · {}", chapter_title(slug.starts_with("video-short-"), chapter)))
}
