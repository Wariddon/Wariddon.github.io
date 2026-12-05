//! `<head>` of every page: title, description, sharing preview, stylesheets.

use leptos::prelude::*;

const SITE: &str = "https://wariddon.github.io/";
const PREVIEW: &str = "https://wariddon.github.io/assets/social-preview.png";

/// How the page looks when its link is shared.
pub struct Share {
    pub title: &'static str,
    pub description: &'static str,
    /// `None` uses the site preview image (1200×630).
    pub image: Option<&'static str>,
    pub image_alt: &'static str,
}

pub struct Meta {
    pub title: &'static str,
    pub description: &'static str,
    /// Path after the site root; `""` is the home page.
    pub path: &'static str,
    pub share: Option<Share>,
    pub styles: &'static [&'static str],
    pub scripts: &'static [&'static str],
    /// Link the English and Thai resumes to each other for search engines.
    pub resume_alternates: bool,
    pub noindex: bool,
}

const ALT: &str = "Wariddon Rattanamalee, Software Engineer";

pub fn page(base: &str) -> Meta {
    let share = |title, description| {
        Some(Share {
            title,
            description,
            image: None,
            image_alt: ALT,
        })
    };
    match base {
        "index" => Meta {
            title: "Wariddon Rattanamalee | Software Engineer",
            description: "Wariddon Rattanamalee, Software Engineer working across backend services, full-stack applications and AI-assisted development. Explore experience, selected work and resume.",
            path: "",
            share: Some(Share {
                title: "Wariddon Rattanamalee — Software Engineer",
                description: "Backend services, full-stack applications and AI-assisted development. Selected work across banking and digital platforms.",
                image: None,
                image_alt: "Wariddon Rattanamalee, Software Engineer. Java, Spring Boot, Node.js, React and Next.js.",
            }),
            styles: &["styles.css?v=experience-only", "reading.css?v=forest", "portfolio-ui.css?v=black", "site-shell.css?v=4a752116", "signature.css?v=2"],
            scripts: &[],
            resume_alternates: false,
            noindex: false,
        },
        "resume" => Meta {
            title: "Resume | Wariddon Rattanamalee",
            description: "Read and download Wariddon Rattanamalee's software engineering resume, including work at SCB and InblackM.",
            path: "resume.html",
            share: share("Wariddon Rattanamalee Resume", "Software engineering experience across banking and digital platforms."),
            styles: &["styles.css?v=forest", "materials.css?v=forest", "material-embed.css?v=20261105-interview", "resume.css?v=1", "reading.css?v=forest", "portfolio-ui.css?v=black", "site-shell.css?v=4a752116"],
            scripts: &[],
            resume_alternates: true,
            noindex: false,
        },
        "resume-th" => Meta {
            title: "เรซูเม่ภาษาไทย | Wariddon Rattanamalee",
            description: "ประวัติการทำงานและทักษะของ Wariddon Rattanamalee พร้อมดาวน์โหลดเรซูเม่ภาษาไทย",
            path: "resume-th.html",
            share: share("เรซูเม่ภาษาไทยของ Wariddon Rattanamalee", "ประสบการณ์พัฒนาซอฟต์แวร์สำหรับธนาคารและแพลตฟอร์มดิจิทัล"),
            styles: &["styles.css?v=forest", "materials.css?v=forest", "material-embed.css?v=20261105-interview", "resume.css?v=1", "reading.css?v=forest", "portfolio-ui.css?v=black", "site-shell.css?v=4a752116"],
            scripts: &[],
            resume_alternates: true,
            noindex: false,
        },
        "presentation" => Meta {
            title: "Slides | Wariddon Rattanamalee",
            description: "See my software engineering work in a short seven-slide deck or the full 26-slide presentation.",
            path: "presentation.html",
            share: share("Slides · Wariddon Rattanamalee", "Software engineering experience across banking and digital platforms."),
            styles: &["styles.css?v=forest", "materials.css?v=slide-zoom", "material-embed.css?v=20261105-interview", "portfolio-ui.css?v=black", "site-shell.css?v=4a752116"],
            scripts: &[],
            resume_alternates: false,
            noindex: false,
        },
        "video" => Meta {
            title: "Career video | Wariddon Rattanamalee",
            description: "A short video about software engineering experience across insurance, telecom, banking and digital platforms. Watch with English narration.",
            path: "video.html",
            share: Some(Share {
                title: "Career video | Wariddon Rattanamalee",
                description: "An English introduction to my software engineering work. Watch the 45-second highlights or the full 2-minute video.",
                image: Some("https://wariddon.github.io/assets/video/poster.jpg?v=20261202-api"),
                image_alt: ALT,
            }),
            styles: &["styles.css?v=forest", "video.css?v=compact-captions", "video-extras.css?v=interview-embed", "portfolio-ui.css?v=black", "site-shell.css?v=4a752116"],
            scripts: &[],
            resume_alternates: false,
            noindex: false,
        },
        "interview" => Meta {
            title: "Interview | Wariddon Rattanamalee",
            description: "Watch my introduction, see the 7 slides, and read about my projects and work experience.",
            path: "interview.html",
            share: share("Interview · Wariddon Rattanamalee", "Career video, slides, project examples and resume in one place."),
            styles: &["styles.css?v=forest", "interview.css?v=20261105-interview-ready", "portfolio-ui.css?v=black", "site-shell.css?v=4a752116"],
            scripts: &[],
            resume_alternates: false,
            noindex: false,
        },
        "workspace" => Meta {
            title: "Workspace · Engineering notes | Wariddon",
            description: "My notes on coding, debugging, running servers, and preparing for technical interviews. Browse English categories and read Thai lessons with English and Thai titles.",
            path: "workspace.html",
            share: share("Workspace · Engineering notes", "Lessons on programming, systems, delivery and interview preparation. English titles, Thai lessons."),
            styles: &["styles.css?v=forest", "materials.css?v=forest", "library.css?v=topics", "portfolio-ui.css?v=black", "site-shell.css?v=4a752116", "workspace.css?v=tight1"],
            scripts: &["assets/workspace-layout.js?v=1"],
            resume_alternates: false,
            noindex: false,
        },
        "todo" => Meta {
            title: "Work journal | Wariddon",
            description: "Private work journal. Unlock with a PIN.",
            path: "todo.html",
            share: None,
            styles: &["styles.css?v=forest", "portfolio-ui.css?v=black", "site-shell.css?v=4a752116", "todo.css?v=head2"],
            scripts: &[],
            resume_alternates: false,
            noindex: true,
        },
        other => panic!("no page metadata for {other}"),
    }
}

impl Meta {
    /// The `<head>` content. `title` overrides the tab title for sub-pages.
    pub fn render(&self, title: Option<String>, dark: bool) -> String {
        let title = title.unwrap_or_else(|| self.title.to_owned());
        let canonical = format!("{SITE}{}", self.path);
        let theme = if dark { "#0e0e0e" } else { "#173b38" };
        let share = self
            .share
            .as_ref()
            .map_or_else(String::new, |s| s.render(&canonical));
        let alternates = self.resume_alternates.then(|| {
            view! {
                <link rel="alternate" hreflang="th" href=format!("{SITE}resume-th.html")/>
                <link rel="alternate" hreflang="en" href=format!("{SITE}resume.html")/>
                <link rel="alternate" hreflang="x-default" href=format!("{SITE}resume.html")/>
            }
        });
        let styles = self
            .styles
            .iter()
            .map(|href| view! { <link rel="stylesheet" href=*href/> })
            .collect_view();
        let scripts = self
            .scripts
            .iter()
            .map(|src| view! { <script src=*src></script> })
            .collect_view();
        let top = view! {
            <meta charset="utf-8"/>
            <meta name="viewport" content="width=device-width,initial-scale=1"/>
            <meta name="theme-color" content=theme/>
            <title>{title}</title>
            <meta name="description" content=self.description/>
            {self.noindex.then(|| view! { <meta name="robots" content="noindex,nofollow"/> })}
            <link rel="canonical" href=canonical.clone()/>
            <link rel="icon" href="assets/favicon.svg?v=wr2" type="image/svg+xml"/>
        };
        let bottom = view! { {alternates} {styles} {scripts} };
        format!("{}\n{share}{}", top.to_html(), bottom.to_html())
    }
}

/// `<meta property=...>`: Open Graph uses `property`, which Leptos's typed
/// `<meta>` element does not have, so these tags are written by hand.
fn property(name: &str, content: &str) -> String {
    let content = html_escape::encode_double_quoted_attribute(content);
    format!("<meta property=\"{name}\" content=\"{content}\">\n")
}

impl Share {
    fn render(&self, url: &str) -> String {
        let image = self.image.unwrap_or(PREVIEW);
        let mut tags = [
            ("og:type", "website"),
            ("og:title", self.title),
            ("og:description", self.description),
            ("og:url", url),
            ("og:image", image),
        ]
        .map(|(name, content)| property(name, content))
        .concat();
        if self.image.is_none() {
            tags += &property("og:image:width", "1200");
            tags += &property("og:image:height", "630");
            tags += &property("og:image:alt", self.image_alt);
            tags += &view! {
                <meta name="twitter:card" content="summary_large_image"/>
                <meta name="twitter:image" content=image/>
            }
            .to_html();
            tags.push('\n');
        }
        tags
    }
}
