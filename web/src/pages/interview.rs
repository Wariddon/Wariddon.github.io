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
        alt: "The service emails a ZIP file, notifies the team if there is no data or alerts them if delivery fails.",
        label: "SCB",
        title: "Automating monthly AML reports",
        text: "I built a Spring Boot service that retrieves anti-money laundering (AML) reports from Azure Blob Storage and emails them as a ZIP file. The compliance team receives a notice when there is no data for the month and a separate alert if delivery fails.",
        link: ("index.html#experience-scb", "My work at SCB"),
    },
    Case {
        image: "assets/project-previews/handover-flow.svg?v=dark-artwork",
        alt: "Order handover workflow: check owner, check status, then save the order and queue together.",
        label: "InblackM · Part-time",
        title: "Transferring order ownership",
        text: "I restricted order transfers to the current owner. The system updates the order and its queue entry in one transaction. I also added a check to prevent duplicate transfers when a request is retried.",
        link: ("index.html#experience-inblackm", "My work at InblackM"),
    },
    Case {
        image: "assets/project-previews/assistant-flow.svg?v=dark-artwork",
        alt: "Read-only assistant workflow: retrieve records, validate the answer and show the evidence.",
        label: "InblackM · AI integration",
        title: "Checking order references in AI responses",
        text: "I built a read-only assistant with the OpenAI Responses API. The server checks each order reference against the search results. Staff can still open the original records if a check fails.",
        link: ("index.html#experience-inblackm", "My work at InblackM"),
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
