//! The portfolio page (index.html).
//!
//! Job history, current roles and education come from `crate::profile`, the
//! same data the resumes use. Everything else is static markup.

use crate::profile::{EDUCATION, JOBS, Lang};
use leptos::prelude::*;

const ICONS: &str = "assets/work-icons.svg?v=20261105-brands";

/// A line icon from `assets/work-icons.svg`.
#[component]
pub fn Icon(
    name: &'static str,
    size: u32,
    #[prop(optional)] kind: Option<&'static str>,
) -> impl IntoView {
    view! {
        <svg class=kind width=size height=size viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
            <use href=format!("{ICONS}#{name}")/>
        </svg>
    }
}

fn current_roles() -> impl IntoView {
    let cards = JOBS
        .iter()
        .filter_map(|job| job.card.as_ref().map(|card| (job, card)))
        .map(|(job, card)| {
            let start = job.start.label(Lang::En);
            view! {
                <div class="current-role">
                    <img src=card.logo alt="" width="48" height="48"/>
                    <p class="current-company">
                        <span>{job.abbr.unwrap_or(job.short)}</span>
                        " "
                        <time datetime=format!("{}-{:02}", job.start.year, job.start.month)>{format!("Since {start}")}</time>
                    </p>
                    <p>{card.focus}</p>
                    <span>{job.role(Lang::En)}</span>
                </div>
            }
        })
        .collect_view();
    view! {
        <aside class="current" aria-label="Current engineering roles">
            <p class="eyebrow">"Current roles"</p>
            {cards}
        </aside>
    }
}

fn experience() -> impl IntoView {
    let jobs = JOBS
        .iter()
        .map(|job| {
            let label = job.current().then_some("Current");
            view! {
                <article class="job" id=job.key>
                    <p class="job-date">{job.period(Lang::En)}</p>
                    <div>
                        <div class="job-heading">
                            <h3>
                                {job.company.get(Lang::En)}
                            </h3>
                        </div>
                        <p class="job-role">{job.role(Lang::En)}</p>
                        <p>{job.summary}</p>
                        {(job.key == "experience-inblackm").then(|| view! {
                            <div class="work-detail">
                                <p><strong>"Technical SEO"</strong>"I updated product page titles across languages and checked that each sitemap excluded pages marked noindex."</p>
                                <p><strong>"Playwright"</strong>"I used mock orders to test how staff claim and return work to the queue. I also checked for clipped text and horizontal scrolling on mobile and desktop layouts."</p>
                                <p><strong>"Order review"</strong>"I worked on ownership checks for order transfers and on a read-only assistant that helps staff look up order records."</p>
                            </div>
                        })}
                    </div>
                    {label.map(|text| view! { <span class="role-label">{text}</span> })}
                </article>
            }
        })
        .collect_view();
    view! {
        <section class="experience-section" id="experience" aria-labelledby="experience-title">
            <div class="wrap section">
                <div class="section-heading">
                    <div>
                        <p class="eyebrow">"2018 – Present"</p>
                        <h2 id="experience-title">"Work history"</h2>
                    </div>
                    <p>"I began in insurance, then worked in telecom and financial services. I now work in banking and consult part time for InblackM."</p>
                </div>
                <div class="experience-list">{jobs}</div>
            </div>
        </section>
    }
}

fn education() -> impl IntoView {
    let degrees = EDUCATION
        .iter()
        .map(|degree| {
            view! {
                <div>
                    <p class="small-label">{degree.years()}</p>
                    <h3>
                        <Icon name="graduation" kind="section-icon" size=20/>
                        <span>{degree.short}</span>
                    </h3>
                    <p>{degree.school.en}</p>
                </div>
            }
        })
        .collect_view();
    view! { <div class="education">{degrees}</div> }
}

fn hero() -> impl IntoView {
    view! {
            <section class="hero wrap" id="top" aria-labelledby="hero-title">
                <div class="hero-main">
                    <p class="eyebrow">"Software Engineer · Bangkok, Thailand"</p>
                    <h1 id="hero-title">
                        "Wariddon"
                        <br/>
                        <span>"Rattanamalee"</span>
                    </h1>
                    <p class="intro">"I develop banking APIs with Java and Spring Boot. As a part-time consultant, I also coordinate work on tools for managing orders and checking payments."</p>
                    <div class="hero-actions">
                        <a class="button primary" href="resume.html">
                            "View resume "
                            <span aria-hidden="true">"→"</span>
                        </a>
                        <a class="button secondary" href="video-short.html">
                            "Watch intro · 0:45 "
                            <span aria-hidden="true">"▷"</span>
                        </a>
                    </div>
                    <details class="install-guide" id="install">
                        <summary>"Install as an app"</summary>
                        <p>
                            <strong>"iPhone or iPad"</strong>
                            " · In Safari, tap Share, then Add to Home Screen. Turn on Open as Web App if shown."
                        </p>
                        <p>
                            <strong>"Android"</strong>
                            " · In Chrome, open the menu and choose Install app or Add to Home screen."
                        </p>
                        <p>
                            <strong>"Computer"</strong>
                            " · In Chrome or Edge, choose the install icon in the address bar."
                        </p>
                    </details>
                </div>
                <svg class="wr-mark" viewBox="-4 7 74 54" aria-hidden="true" focusable="false">
                    <defs>
                        <g id="initials">
                            <path id="wr-w" pathLength="1" d="M5 16h7l2.8 20 6.7-12h3l4 12L35 16h7L31 48h-5l-4.3-12.5L15 48h-5z"/>
                            <path id="wr-r" pathLength="1" d="M42 16h4c7.6 0 12 3.9 12 10.3 0 5.2-3.4 9-9.1 10.1L58 48h-8.6L39.3 34.6l1.6-4.6H46c3.1 0 5-1.3 5-4s-1.9-4-5-4h-6.1z"/>
                        </g>
                        <linearGradient id="wr-jade" x2=".65" y2="1">
                            <stop stop-color="var(--wr-top)"/>
                            <stop offset="1" stop-color="var(--wr-base)"/>
                        </linearGradient>
                        <pattern id="wr-grid" width="4" height="4" patternUnits="userSpaceOnUse">
                            <circle cx="1" cy="0.5" r=".12" fill="currentColor"/>
                        </pattern>
                    </defs>
                    <g class="wr-guides">
                        <rect x="0" y="10" width="65" height="48" fill="url(#wr-grid)" opacity=".32"/>
                        <path opacity=".42" d="M-2 16H68M-2 48H68M5 9V57M58 9V57M44.4 9L27.9 57M37.4 9L20.9 57"/>
                        <path stroke-width=".2" d="M4 16h2m-1-1v2M57 16h2m-1-1v2M4 48h2m-1-1v2M57 48h2m-1-1v2"/>
                    </g>
                    <g class="wr-solid">
                        <g class="wr-depth">
                            <use href="#initials" x="3.2" y="4.4"/>
                            <use href="#initials" x="2.8" y="3.85"/>
                            <use href="#initials" x="2.4" y="3.3"/>
                            <use href="#initials" x="2" y="2.75"/>
                            <use href="#initials" x="1.6" y="2.2"/>
                            <use href="#initials" x="1.2" y="1.65"/>
                            <use href="#initials" x="0.8" y="1.1"/>
                            <use href="#initials" x="0.4" y="0.55"/>
                        </g>
                        <use href="#wr-w" fill="url(#wr-jade)"/>
                        <use href="#wr-r" fill="var(--ink)"/>
                    </g>
                    <use class="wr-trace" href="#initials"/>
                </svg>
                {current_roles()}
            </section>
    }
}

fn technologies() -> impl IntoView {
    let names = ["Java / Spring Boot", "Node.js", "React / Next.js", "Go", "PostgreSQL", "Azure"];
    view! {
        <div class="technology-band" aria-label="Core technologies">
            <div class="wrap">{names.map(|name| view! { <span>{name}</span> }).collect_view()}</div>
        </div>
    }
}

fn approach() -> impl IntoView {
    view! {
            <section class="section wrap" id="approach" aria-labelledby="approach-title">
                <div class="section-heading">
                    <div>
                        <p class="eyebrow">"Development and testing"</p>
                        <h2 id="approach-title">"How I use AI"</h2>
                    </div>
                    <p>"I use Claude and Codex to trace bugs and draft tests. I review the code and repeat the steps that caused the problem to check the fix."</p>
                </div>
                <div class="ai-contexts">
                    <div>
                        <span class="small-label company-label">"SCB"</span>
                        <h3>"Renewing Redis credentials"</h3>
                        <p>"I traced how the gateway renews its access token and opens a new connection to Azure Managed Redis."</p>
                    </div>
                    <div>
                        <span class="small-label company-label">"InblackM"</span>
                        <h3>"Verifying order references"</h3>
                        <p>"I worked on a read-only assistant for order review. Staff can compare order references in the response with the original records."</p>
                    </div>
                </div>
                <ol class="workflow">
                    <li>
                        <span>"01"</span>
                        <div>
                            <h3>"Reproduce"</h3>
                            <p>"I reproduce the problem and record what should happen."</p>
                        </div>
                    </li>
                    <li>
                        <span>"02"</span>
                        <div>
                            <h3>"Trace"</h3>
                            <p>"I use AI to locate the code that handles the request."</p>
                        </div>
                    </li>
                    <li>
                        <span>"03"</span>
                        <div>
                            <h3>"Review"</h3>
                            <p>"I check the proposed change against the business rules."</p>
                        </div>
                    </li>
                    <li>
                        <span>"04"</span>
                        <div>
                            <h3>"Test"</h3>
                            <p>"I rerun the failing case and check for regressions."</p>
                        </div>
                    </li>
                </ol>
            </section>
    }
}

fn toolkit() -> impl IntoView {
    view! {
            <section class="skills-section">
                <div class="wrap section">
                    <div class="section-heading">
                        <div>
                            <p class="eyebrow">"Engineering tools"</p>
                            <h2>"Technical skills"</h2>
                        </div>
                    </div>
                    <fieldset class="role-choice wrap">
                        <legend>"Show first"</legend>
                        <label>
                            <input type="radio" name="role" checked=true/>
                            " Overview"
                        </label>
                        " "
                        <label>
                            <input type="radio" name="role" id="backend"/>
                            " Backend"
                        </label>
                        " "
                        <label>
                            <input type="radio" name="role" id="fullstack"/>
                            " Full-stack"
                        </label>
                    </fieldset>
                    <div class="toolkit">
                        <div>
                            <h3>
                                <Icon name="server" kind="section-icon" size=20/>
                                <span>"Backend & integration"</span>
                            </h3>
                            <p>"Java, Spring Boot, Spring Cloud Gateway, Node.js, Go, Rust, Python, REST and SOAP"</p>
                        </div>
                        <div>
                            <h3>
                                <Icon name="globe" kind="section-icon" size=20/>
                                <span>"Web, SEO & automation"</span>
                            </h3>
                            <p>"React, Next.js, Angular, JavaScript, technical SEO and Playwright"</p>
                        </div>
                        <div>
                            <h3>
                                <Icon name="cloud" kind="section-icon" size=20/>
                                <span>"Data & infrastructure"</span>
                            </h3>
                            <p>"PostgreSQL, SQL Server, MySQL, Oracle, Redis, Kafka, Azure, AWS, Docker, Kubernetes"</p>
                        </div>
                        <div>
                            <h3>
                                <Icon name="tools" kind="section-icon" size=20/>
                                <span>"Delivery & diagnostics"</span>
                            </h3>
                            <p>"Jenkins, Argo CD, GitLab, PM2, Kibana, Grafana, Postman, Bruno"</p>
                        </div>
                    </div>
                </div>
            </section>
    }
}

fn career_video() -> impl IntoView {
    view! {
            <section class="career-film wrap" aria-labelledby="career-film-title">
                <a class="career-film-image" href="video-short.html" aria-label="Watch the 45-second introduction in English">
                    <img src="assets/video/poster.jpg?v=20261212-motion" width="1280" height="720" alt="Watch my 45-second introduction to my work at SCB and InblackM." loading="lazy"/>
                    <span class="career-film-play">
                        <Icon name="play" size=18/>
                        "Watch highlights "
                        <span>"0:45"</span>
                    </span>
                </a>
                <div class="career-film-copy">
                    <p class="eyebrow">"Video introduction"</p>
                    <h2 id="career-film-title">"My work at SCB and InblackM"</h2>
                    <p>"Watch the 45-second introduction for a summary of my current roles. The full video also covers my earlier work in insurance, telecom and access management."</p>
                    <div class="career-film-bottom">
                        <a class="text-link" href="video-short.html">
                            "Watch highlights "
                            <span aria-hidden="true">"→"</span>
                        </a>
                        <a class="text-link" href="video.html">"Full video · 2:21"</a>
                        <a class="text-link" href="interview.html">
                            "Interview overview "
                            <span aria-hidden="true">"→"</span>
                        </a>
                        <span>"English audio and captions"</span>
                    </div>
                </div>
            </section>
    }
}

fn contact() -> impl IntoView {
    view! {
            <section class="contact-section" id="contact" aria-labelledby="contact-title">
                <div class="wrap section">
                    <p class="eyebrow">"Job opportunities"</p>
                    <h2 id="contact-title">"Contact me"</h2>
                    <p class="contact-intro">"I’m interested in backend and full-stack engineering roles, particularly in banking, payments and commerce."</p>
                    <a class="email-link" href="mailto:wrd8856@hotmail.com">
                        <Icon name="mail" kind="contact-main-icon" size=26/>
                        "wrd8856@hotmail.com "
                        <span aria-hidden="true">"↗"</span>
                    </a>
                    <div class="contact-links">
                        <a href="https://www.linkedin.com/in/rtnmlwrd/" target="_blank" rel="noopener noreferrer">"LinkedIn ↗"</a>
                        <a href="https://github.com/Wariddon" target="_blank" rel="noopener noreferrer">
                            <Icon name="git-branch" kind="inline-icon" size=16/>
                            "GitHub ↗"
                        </a>
                        <a href="resume.html">
                            <Icon name="report" kind="inline-icon" size=16/>
                            "Resume"
                        </a>
                        <a href="presentation.html">
                            <Icon name="play" kind="inline-icon" size=16/>
                            "Slides"
                        </a>
                        <a href="video.html">"Video introduction"</a>
                        <a href="interview.html">"Interview overview"</a>
                        <span id="copy-status" role="status" aria-live="polite"/>
                    </div>
                </div>
            </section>
    }
}

pub fn render() -> String {
    let main = view! {
        <main id="main">
            <div class="section-links wrap">
                <a href="#education">"Education"</a>
                <a href="#experience">"Experience"</a>
                <a href="#approach">"How I use AI"</a>
                <a href="#contact">"Contact"</a>
            </div>
            {hero()}
            <section class="wrap academic" id="education">
                <h2>"Education"</h2>
                {education()}
            </section>
            {technologies()}
            {experience()}
            {approach()}
            {toolkit()}
            {career_video()}
            {contact()}
        </main>
    };
    let footer = view! {
            <footer class="footer wrap">
                <p>
                    "© "
                    <span id="year">"2026"</span>
                    " Wariddon Rattanamalee"
                </p>
                <a href="#top">"Back to top ↑"</a>
            </footer>
    };
    format!("{}\n{}", main.to_html(), footer.to_html())
}
