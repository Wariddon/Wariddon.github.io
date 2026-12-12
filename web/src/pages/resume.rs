//! The English and Thai resumes (resume.html, resume-th.html).
//!
//! Both are rendered from `crate::profile`; only the interface labels below
//! differ between the two languages.

use crate::profile::{EDUCATION, JOBS, Job, Lang, PERSON, PROJECTS, Piece, SKILLS, T, TRAINING};
use leptos::prelude::*;

struct Labels {
    sections: T,
    current: T,
    projects: T,
    earlier: T,
    skills: T,
    education: T,
    training: T,
    email: T,
    download: T,
    open: T,
    back: T,
    slides: T,
}

const LABELS: Labels = Labels {
    sections: T {
        en: "Resume sections",
        th: "หัวข้อเรซูเม่",
    },
    current: T {
        en: "Current experience",
        th: "งานปัจจุบัน",
    },
    projects: T {
        en: "Personal projects",
        th: "โปรเจกต์ส่วนตัว",
    },
    earlier: T {
        en: "Earlier roles",
        th: "ประสบการณ์ก่อนหน้า",
    },
    skills: T {
        en: "Technical skills",
        th: "ทักษะทางเทคนิค",
    },
    education: T {
        en: "Education",
        th: "การศึกษา",
    },
    training: T {
        en: "Professional development",
        th: "การอบรมเพิ่มเติม",
    },
    email: T {
        en: "Email",
        th: "อีเมล",
    },
    download: T {
        en: "Download PDF",
        th: "ดาวน์โหลด PDF",
    },
    open: T {
        en: "Open PDF ↗",
        th: "เปิด PDF ↗",
    },
    back: T {
        en: "Back to portfolio",
        th: "กลับหน้าผลงาน",
    },
    slides: T {
        en: "Open the slides →",
        th: "เปิดสไลด์แนะนำตัวภาษาอังกฤษ →",
    },
};

/// The PDF exported from Word for each language (the `v` busts caches).
fn pdf(lang: Lang) -> &'static str {
    match lang {
        Lang::En => "assets/Wariddon_Rattanamalee_Resume.pdf?v=199726a80855",
        Lang::Th => "assets/Wariddon_Rattanamalee_Resume_TH.pdf?v=ac4f041e25bb",
    }
}

fn rich(pieces: &'static [Piece]) -> impl IntoView {
    pieces
        .iter()
        .map(|piece| match *piece {
            Piece::Text(text) => text.into_any(),
            Piece::Link(href, text) => view! { <a href=href>{text}</a> }.into_any(),
        })
        .collect_view()
}

fn job(job: &'static Job, lang: Lang) -> impl IntoView {
    // Job titles stay in English; mark them so screen readers switch voice.
    let role_lang = (lang == Lang::Th && !job.part_time).then_some("en");
    let sections: &[(&str, &[T])] = if job.key == "experience-inblackm" {
        let th = lang == Lang::Th;
        &[
            (if th { "ทีมและระบบคำสั่งซื้อ" } else { "Team and order management" }, &job.bullets[..3]),
            ("Technical SEO", &job.bullets[3..5]),
            (if th { "AI สำหรับตรวจสอบคำสั่งซื้อ" } else { "AI for order review" }, &job.bullets[5..7]),
            (if th { "ระบบหลังบ้านและโครงสร้างพื้นฐาน" } else { "Backend and infrastructure" }, &job.bullets[7..]),
        ]
    } else {
        &[("", job.bullets)]
    };
    let groups = sections.iter().map(|&(title, items)| {
        let heading = (!title.is_empty()).then(|| view! { <h4>{title.to_owned()}</h4> });
        let bullets = items.iter().map(|b| view! { <li>{b.get(lang)}</li> }).collect_view();
        view! { {heading}<ul>{bullets}</ul> }
    }).collect_view();
    view! {
        <article class="employment">
            <header>
                <h3>{job.company.get(lang)}</h3>
                <span>{job.period(lang)}</span>
            </header>
            <p class="role" lang=role_lang>{job.role(lang)}</p>
            {groups}
        </article>
    }
}

fn jobs(current: bool, lang: Lang) -> impl IntoView {
    JOBS.iter()
        .filter(move |j| j.current() == current)
        .map(move |j| job(j, lang))
        .collect_view()
}

fn header(lang: Lang) -> impl IntoView {
    let other = match lang {
        Lang::En => view! { <a href="resume-th.html" hreflang="th" lang="th" aria-label="ดูเรซูเม่ภาษาไทย">"ภาษาไทย"</a> },
        Lang::Th => view! { <a href="resume.html" hreflang="en" lang="en" aria-label="English resume">"English"</a> },
    };
    let hreflang = match lang {
        Lang::En => "en",
        Lang::Th => "th",
    };
    view! {
        <header class="intro">
            <div class="cv-identity">
                <strong>{PERSON.title.get(lang)}</strong>
                <h1>{PERSON.name}</h1>
                <p>{PERSON.location.get(lang)}</p>
            </div>
            <p class="summary">{PERSON.summary.get(lang)}</p>
            <div class="contacts">
                <div class="cv-actions">
                    {other}
                    <a class="download" href=pdf(lang) hreflang=hreflang download="">{LABELS.download.get(lang)}</a>
                    <a href=pdf(lang)>{LABELS.open.get(lang)}</a>
                </div>
                <div class="cv-channels">
                    <a href=format!("mailto:{}", PERSON.email)>{LABELS.email.get(lang)}</a>
                    <a href=format!("tel:{}", PERSON.tel)>{PERSON.phone}</a>
                    <a href=PERSON.github>"GitHub"</a>
                    <a href=PERSON.linkedin>"LinkedIn"</a>
                </div>
            </div>
        </header>
    }
}

fn sections(lang: Lang) -> impl IntoView {
    let l = &LABELS;
    let projects = PROJECTS
        .iter()
        .map(|p| {
            view! {
                <article class="employment">
                    <h3><a href=p.url>{p.name}</a></h3>
                    <p>{p.about.get(lang)}</p>
                </article>
            }
        })
        .collect_view();
    let skills = SKILLS
        .iter()
        .map(|s| view! { <div><dt>{s.name.get(lang)}</dt><dd>{rich(s.pieces(lang))}</dd></div> })
        .collect_view();
    let degrees = EDUCATION
        .iter()
        .map(|d| {
            view! {
                <article>
                    <header><h3>{d.degree.get(lang)}</h3><span>{d.years()}</span></header>
                    <p>{d.place(lang)}</p>
                </article>
            }
        })
        .collect_view();
    view! {
        <section id="experience"><h2>{l.current.get(lang)}</h2>{jobs(true, lang)}</section>
        <section id="projects"><h2>{l.projects.get(lang)}</h2>{projects}</section>
        <section id="earlier"><h2>{l.earlier.get(lang)}</h2>{jobs(false, lang)}</section>
        <section id="skills"><h2>{l.skills.get(lang)}</h2><dl>{skills}</dl></section>
        <section id="education">
            <h2>{l.education.get(lang)}</h2>
            {degrees}
            <h3>{l.training.get(lang)}</h3>
            <p>{TRAINING.get(lang)}</p>
        </section>
    }
}

pub fn render(lang: Lang) -> String {
    let l = &LABELS;
    let nav = [
        ("experience", l.current),
        ("projects", l.projects),
        ("earlier", l.earlier),
        ("skills", l.skills),
        ("education", l.education),
    ]
    .map(|(id, label)| view! { <a href=format!("#{id}")>{label.get(lang)}</a> })
    .collect_view();
    let main = view! {
        <main class="cv" id="resume-main">
            {header(lang)}
            <div class="cv-layout">
                <nav aria-label=l.sections.get(lang)>{nav}</nav>
                <div class="cv-content">{sections(lang)}</div>
            </div>
        </main>
    };
    let footer = view! {
        <footer class="document-footer">
            <a href="index.html?v=20261106-scb">{l.back.get(lang)}</a>
            <a href="presentation.html?v=20261106-scb">{l.slides.get(lang)}</a>
        </footer>
    };
    format!("{}\n{}", main.to_html(), footer.to_html())
}
