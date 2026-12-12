//! The private work journal page (todo.html): a frame around the online
//! journal service, which checks the PIN on its own server.

use leptos::prelude::*;

const SERVICE: &str = "https://wariddon-work-journal.reaperdestoyer2.chatgpt.site/";

pub fn render(light: bool) -> String {
    let theme = if light { "light" } else { "dark" };
    let url = format!("{SERVICE}?theme={theme}");
    view! {
        <main id="main" class="journal online-journal">
            <header class="journal-head">
                <h1>"Work journal"</h1>
                <a class="note" href=url.clone()>"Open the journal in full view"</a>
            </header>
            <iframe title="Private work journal · PIN required" name="work-journal" src=url referrerpolicy="strict-origin"></iframe>
        </main>
    }
    .to_html()
}
