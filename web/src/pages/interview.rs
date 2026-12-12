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
        title: "Monthly AML report delivery",
        text: "Contributed to monthly anti-money laundering (AML) report delivery. The service retrieves files from Azure Blob Storage and sends a ZIP attachment. It distinguishes a month with no data from an email delivery failure.",
        link: ("index.html#experience-scb", "My work at SCB"),
    },
    Case {
        image: "assets/project-previews/handover-flow.svg?v=dark-artwork",
        alt: "Order handover workflow: check owner, check status, then save the order and queue together.",
        label: "InblackM · Part-time",
        title: "Transferring order ownership",
        text: "Worked on checks for order ownership and status before a transfer. The order and its queue entry are updated together to keep staff assignments consistent.",
        link: ("index.html#experience-inblackm", "My work at InblackM"),
    },
    Case {
        image: "assets/project-previews/assistant-flow.svg?v=dark-artwork",
        alt: "Read-only assistant workflow: retrieve records, validate the answer and show the evidence.",
        label: "InblackM · AI integration",
        title: "Checking order references in AI responses",
        text: "Contributed to a read-only order assistant using the OpenAI Responses API. The service checks order references against retrieved records. Staff can review the source records directly.",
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
