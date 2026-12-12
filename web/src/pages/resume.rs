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
        en: "Current roles",
        th: "งานปัจจุบัน",
    },
    projects: T {
        en: "Projects and technical writing",
        th: "โครงการส่วนตัวและบทความเทคนิค",
    },
    earlier: T {
        en: "Previous roles",
        th: "ประสบการณ์ที่ผ่านมา",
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
        en: "View PDF",
        th: "ดู PDF",
    },
    back: T {
        en: "Back to portfolio",
        th: "กลับหน้า Portfolio",
    },
    slides: T {
        en: "View slides →",
        th: "ดูสไลด์ภาษาอังกฤษ →",
    },
};

/// The PDF exported from Word for each language (the `v` busts caches).
fn pdf(lang: Lang) -> &'static str {
    match lang {
        Lang::En => "assets/Wariddon_Rattanamalee_Resume.pdf?v=7d844dde349b",
        Lang::Th => "assets/Wariddon_Rattanamalee_Resume_TH.pdf?v=2774f9f709bd",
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
    let th = lang == Lang::Th;
    let sections: &[(&str, &[T])] = if job.key == "experience-inblackm" {
        &[
            (if th { "คำสั่งซื้อและการชำระเงิน" } else { "Orders and payments" }, &job.bullets[..3]),
            (if th { "การเข้าสู่ระบบของพนักงาน" } else { "Staff single sign-on" }, &job.bullets[3..4]),
            ("Technical SEO", &job.bullets[4..6]),
            (if th { "การทดสอบด้วย Playwright" } else { "Browser testing with Playwright" }, &job.bullets[6..8]),
            (if th { "AI ช่วยตรวจสอบคำสั่งซื้อ" } else { "AI for order review" }, &job.bullets[8..10]),
            (if th { "ระบบ ERP และระบบสมาชิก" } else { "ERP and member services" }, &job.bullets[10..12]),
            (if th { "ฐานข้อมูล เซิร์ฟเวอร์ และความปลอดภัย" } else { "Databases and server security" }, &job.bullets[12..]),
        ]
    } else if job.key == "experience-scb" {
        &[
            (if th { "SCB Connect และ Kubernetes" } else { "SCB Connect and Kubernetes" }, &job.bullets[..2]),
            (if th { "การเชื่อมต่อ Redis อีกครั้ง" } else { "Reconnecting to Redis" }, &job.bullets[2..3]),
            (if th { "ระบบส่งรายงาน AML รายเดือน" } else { "Monthly AML reporting" }, &job.bullets[3..4]),
            (if th { "การแก้ไขข้อมูลลูกค้าผ่าน API" } else { "Customer data updates" }, &job.bullets[4..5]),
            (if th { "การติดตามงานสร้างไฟล์" } else { "Tracking file requests" }, &job.bullets[5..]),
        ]
    } else {
        &[("", job.bullets)]
    };
    let groups = sections.iter().enumerate().map(|(i, &(title, items))| {
        let anchor = match (job.key, i) {
            ("experience-scb", 1) => Some("case-redis"),
            ("experience-scb", 2) => Some("case-reports"),
            ("experience-inblackm", 0) => Some("case-orders"),
            ("experience-inblackm", 1) => Some("case-sso"),
            ("experience-inblackm", 2) => Some("case-seo"),
            ("experience-inblackm", 3) => Some("case-playwright"),
            ("experience-inblackm", 4) => Some("case-assistant"),
            _ => None,
        };
        let heading = (!title.is_empty()).then(|| view! { <h4 id=anchor>{title.to_owned()}</h4> });
        let bullets = items.iter().map(|b| view! { <li>{b.get(lang)}</li> }).collect_view();
        view! { {heading}<ul>{bullets}</ul> }
    }).collect_view();
    view! {
        <article class="employment" id=job.key.replace("experience-", "case-").replace("thai-insurance", "insurance")>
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
    let banking = T { en: "I develop banking APIs with Java and Spring Boot, test migrations to Kubernetes and investigate startup failures. I also helped build a service that emails monthly anti-money laundering reports.", th: "ผมพัฒนา API ธนาคารด้วย Java และ Spring Boot ร่วมทดสอบการย้ายระบบบน Kubernetes และหาสาเหตุเมื่อบริการเริ่มทำงานไม่ได้ รวมถึงร่วมพัฒนาระบบส่งรายงานป้องกันการฟอกเงินประจำเดือนทางอีเมล" };
    let consulting = T { en: "I coordinate development of order and payment tools, build staff interfaces with React and Next.js and maintain Linux servers. I also work on technical SEO and test staff workflows with Playwright.", th: "ผมประสานงานกับทีมพัฒนาระบบคำสั่งซื้อและการชำระเงิน พัฒนาหน้าจอด้วย React และ Next.js ดูแลเซิร์ฟเวอร์ Linux ปรับ Technical SEO และใช้ Playwright ทดสอบขั้นตอนการทำงานของพนักงาน" };
    let current_period = |key: &str| {
        JOBS.iter().find(|job| job.key == key).expect("current role").period(lang)
    };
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
            <div class="summary">
                <div><strong><a href="#earlier">{if lang == Lang::Th { "2018–2024 · ประกันภัย โทรคมนาคม และการเงิน" } else { "2018–2024 · Insurance, telecom and finance" }}</a></strong>
                    <p>{PERSON.summary.get(lang)}</p></div>
                <div><strong><a href="#case-scb">{current_period("experience-scb")}{if lang == Lang::Th { " · ระบบธนาคาร" } else { " · Banking systems" }}</a></strong>
                    <p>{banking.get(lang)}</p></div>
                <div><strong><a href="#case-inblackm">{current_period("experience-inblackm")}{if lang == Lang::Th { " · ที่ปรึกษาอีคอมเมิร์ซ (พาร์ตไทม์)" } else { " · E-commerce consulting (part-time)" }}</a></strong>
                    <p>{consulting.get(lang)}</p></div>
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
        <section id="education">
            <h2>{l.education.get(lang)}</h2>
            {degrees}
        </section>
        <section id="experience"><h2>{l.current.get(lang)}</h2>{jobs(true, lang)}</section>
        <section id="earlier"><h2>{l.earlier.get(lang)}</h2>{jobs(false, lang)}</section>
        <section id="projects"><h2>{l.projects.get(lang)}</h2>{projects}
            <article class="employment">
                <h3><a href="workspace.html#kotlin-webflux-mono">"Kotlin, Spring WebFlux and Mono"</a></h3>
                <p>{if lang == Lang::Th { "ผมใช้ตัวอย่าง Kotlin อธิบายว่าเมื่อใดควรใช้ map หรือ flatMap ใน Spring WebFlux และจะแยกกรณีไม่พบข้อมูลออกจากข้อผิดพลาดได้อย่างไร" } else { "I use a Kotlin example to explain when to use map and flatMap in Spring WebFlux and how to tell missing data from an error." }}</p>
            </article>
        </section>
        <section id="skills"><h2>{l.skills.get(lang)}</h2><dl>{skills}</dl></section>
        <section id="training">
            <h2>{l.training.get(lang)}</h2>
            <p>{TRAINING.get(lang)}</p>
        </section>
    }
}

pub fn render(lang: Lang) -> String {
    let l = &LABELS;
    let nav = [
        ("education", l.education),
        ("experience", l.current),
        ("earlier", l.earlier),
        ("projects", l.projects),
        ("skills", l.skills),
        ("training", l.training),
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
