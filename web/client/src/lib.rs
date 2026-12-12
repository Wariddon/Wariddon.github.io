//! Everything the site does in the browser, written in Rust and compiled to
//! WebAssembly with wasm-bindgen:
//!
//! * [`rail`]: the main menu remembers its width and collapsed state.
//! * [`panel`]: the Workspace side panel can be dragged wider or collapsed.
//! * [`finder`]: the Workspace lesson search ([`search`] is the engine).
//!
//! `assets/client/boot.js` applies saved sizes before the first paint and
//! then starts this module.

pub mod search;

#[cfg(target_arch = "wasm32")]
mod dom;
#[cfg(target_arch = "wasm32")]
mod finder;
#[cfg(target_arch = "wasm32")]
mod panel;
#[cfg(target_arch = "wasm32")]
mod rail;

#[cfg(target_arch = "wasm32")]
#[wasm_bindgen::prelude::wasm_bindgen(start)]
pub fn start() {
    dom::when_ready(|| {
        rail::init();
        panel::init();
        finder::init();
        // The theme lives in a sibling HTML file. Keep the selected slide,
        // lesson and search filters when switching between the two.
        if let Some(link) = dom::query(".appearance-toggle") {
            let route = link.get_attribute("href").unwrap_or_default();
            let anchor = link.clone();
            dom::on(&link, "click", move |_| {
                let location = dom::window().location();
                let query = location.search().unwrap_or_default();
                let hash = location.hash().unwrap_or_default();
                let _ = anchor.set_attribute("href", &format!("{route}{query}{hash}"));
            });
        }
    });
}
