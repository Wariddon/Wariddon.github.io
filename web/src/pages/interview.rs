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
        text: "Spring Boot reads reports from Azure Blob Storage and emails them as ZIP files. It alerts the team when there is no data or delivery fails.",
        link: ("index.html?v=20261106-scb#experience-scb", "SCB experience"),
    },
    Case {
        image: "assets/project-previews/handover-flow.svg?v=dark-artwork",
        alt: "Order handover workflow: check owner, check status, then save the order and queue together.",
        label: "InblackM · Part-time",
        title: "Handing over an order",
        text: "Staff can hand over an order from the review screen. The order and queue update together.",
        link: ("index.html?v=20261106-scb#experience-inblackm", "InblackM experience"),
    },
    Case {
        image: "assets/project-previews/assistant-flow.svg?v=dark-artwork",
        alt: "Read-only assistant workflow: retrieve records, validate the answer and show the evidence.",
        label: "InblackM · AI integration",
        title: "An assistant that cites its evidence",
        text: "The assistant checks the response format and its references to order records. If validation fails, staff can still see the search results.",
        link: ("index.html?v=20261106-scb#experience-inblackm", "InblackM experience"),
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
