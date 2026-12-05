//! Small helpers around web-sys.

use wasm_bindgen::{JsCast, closure::Closure};
use web_sys::{Document, Element, Event, EventTarget, HtmlElement, Window};

pub fn window() -> Window {
    web_sys::window().expect("running in a browser")
}

pub fn document() -> Document {
    window().document().expect("page has a document")
}

/// `<html>`, where page-wide state lives as attributes and CSS variables.
pub fn root() -> HtmlElement {
    document()
        .document_element()
        .and_then(|e| e.dyn_into().ok())
        .expect("page has <html>")
}

pub fn by_id(id: &str) -> Option<Element> {
    document().get_element_by_id(id)
}

pub fn query(selector: &str) -> Option<Element> {
    document().query_selector(selector).ok().flatten()
}

pub fn query_all(selector: &str) -> Vec<Element> {
    let list = match document().query_selector_all(selector) {
        Ok(list) => list,
        Err(_) => return Vec::new(),
    };
    (0..list.length())
        .filter_map(|i| list.item(i))
        .filter_map(|n| n.dyn_into().ok())
        .collect()
}

/// Read a remembered value; `None` when storage is blocked (private mode).
pub fn load(key: &str) -> Option<String> {
    window().local_storage().ok()??.get_item(key).ok()?
}

pub fn save(key: &str, value: &str) {
    if let Ok(Some(storage)) = window().local_storage() {
        let _ = storage.set_item(key, value);
    }
}

/// Run `f` for every `name` event on `target`, for the life of the page.
pub fn on(target: &EventTarget, name: &str, f: impl FnMut(Event) + 'static) {
    let closure = Closure::<dyn FnMut(Event)>::new(f);
    let _ = target.add_event_listener_with_callback(name, closure.as_ref().unchecked_ref());
    closure.forget();
}

/// Run `f` once the page's HTML has been parsed.
pub fn when_ready(f: impl FnOnce() + 'static) {
    if document().ready_state() != "loading" {
        f();
        return;
    }
    let mut f = Some(f);
    on(&document(), "DOMContentLoaded", move |_| {
        if let Some(f) = f.take() {
            f();
        }
    });
}

pub fn set_css_px(name: &str, px: i32) {
    let _ = root().style().set_property(name, &format!("{px}px"));
}
