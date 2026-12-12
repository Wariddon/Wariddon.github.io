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
        text: "I automated monthly AML reports with Spring Boot and Azure Blob Storage. The service sends a ZIP file, reports an empty month or alerts the team if delivery fails.",
        link: ("index.html#experience-scb", "SCB experience"),
    },
    Case {
        image: "assets/project-previews/handover-flow.svg?v=dark-artwork",
        alt: "Order handover workflow: check owner, check status, then save the order and queue together.",
        label: "InblackM · Part-time",
        title: "Handing over an order",
        text: "I added an ownership check before each handover and updated the order and queue in one transaction. A retry cannot transfer the same order twice.",
        link: ("index.html#experience-inblackm", "InblackM experience"),
    },
    Case {
        image: "assets/project-previews/assistant-flow.svg?v=dark-artwork",
        alt: "Read-only assistant workflow: retrieve records, validate the answer and show the evidence.",
        label: "InblackM · AI integration",
        title: "An assistant that cites its evidence",
        text: "I integrated the OpenAI Responses API with a read-only order search. The server verifies each reference against retrieved records and keeps the source results visible if validation fails.",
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
