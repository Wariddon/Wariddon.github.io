//! Project examples shown on the interview page.

use leptos::prelude::*;

struct Case {
    image: &'static str,
    alt: &'static str,
    label: &'static str,
    title: &'static str,
    text: &'static str,
    link: (&'static str, &'static str),
}

const CASES: &[Case] = &[
    Case {
        image: "assets/project-previews/scb-report-flow.svg?v=dark-artwork",
        alt: "Illustrated report delivery flow with separate ZIP, no-data and failure paths.",
        label: "SCB",
        title: "Monthly AML report delivery",
        text: "I automated monthly anti-money laundering (AML) reports with Spring Boot and Azure Blob Storage. The team receives a ZIP file when reports are available, a notice when there is no data, or an alert if delivery fails.",
        link: ("index.html#experience-scb", "SCB experience"),
    },
    Case {
        image: "assets/project-previews/handover-flow.svg?v=dark-artwork",
        alt: "Order handover workflow: check owner, check status, then save the order and queue together.",
        label: "InblackM · Part-time",
        title: "Handing over an order",
        text: "I added an ownership check before each handover. The order and its queue entry update in one transaction, and a retry won’t repeat a completed transfer.",
        link: ("index.html#experience-inblackm", "InblackM experience"),
    },
    Case {
        image: "assets/project-previews/assistant-flow.svg?v=dark-artwork",
        alt: "Read-only assistant workflow: retrieve records, validate the answer and show the evidence.",
        label: "InblackM · AI integration",
        title: "Checking order references in AI responses",
        text: "I built a read-only assistant with the OpenAI Responses API. The server checks each order reference against the search results. Staff can still open the original records if a check fails.",
        link: ("index.html#experience-inblackm", "InblackM experience"),
    },
];

pub fn cases() -> String {
    let cases = CASES
        .iter()
        .map(|c| {
            view! {
                <article>
                    <img src=c.image width="1280" height="800" alt=c.alt loading="lazy"/>
                    <div>
                        <p class="small-label">{c.label}</p>
                        <h3>{c.title}</h3>
                        <p>{c.text}</p>
                        <a href=c.link.0>{c.link.1}</a>
                    </div>
                </article>
            }
        })
        .collect_view();
    view! { <div class="interview-cases">{cases}</div> }.to_html()
}
