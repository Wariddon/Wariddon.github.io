//! The main menu on wide screens: collapse it to icons (a CSS checkbox) and
//! drag its right edge to set the width. Both are remembered.

use crate::dom::{by_id, on, query, root, save, set_css_px};
use std::{cell::Cell, rc::Rc};
use wasm_bindgen::JsCast;
use web_sys::{HtmlInputElement, KeyboardEvent, PointerEvent};

const COLLAPSED: &str = "wr-rail-collapsed";
const WIDTH: &str = "wr-rail-width";
const MIN: i32 = 170;
const MAX: i32 = 340;

fn resize(px: i32) {
    let width = px.clamp(MIN, MAX);
    set_css_px("--rail-width", width);
    save(WIDTH, &width.to_string());
}

pub fn init() {
    let Some(toggle) = by_id("rail-toggle").and_then(|e| e.dyn_into::<HtmlInputElement>().ok())
    else {
        return;
    };
    // boot.js marked <html> before paint; the checkbox takes over from here.
    toggle.set_checked(root().get_attribute("data-rail").as_deref() == Some("collapsed"));
    let _ = root().remove_attribute("data-rail");
    let input = toggle.clone();
    on(&toggle, "change", move |_| {
        save(COLLAPSED, if input.checked() { "1" } else { "0" });
    });

    let Some(handle) = query(".rail-resizer") else {
        return;
    };
    let dragging = Rc::new(Cell::new(false));
    {
        let (dragging, h) = (dragging.clone(), handle.clone());
        on(&handle, "pointerdown", move |e| {
            let Ok(e) = e.dyn_into::<PointerEvent>() else { return };
            if e.button() != 0 {
                return;
            }
            e.prevent_default();
            let _ = h.set_pointer_capture(e.pointer_id());
            let _ = root().class_list().add_1("rail-resizing");
            dragging.set(true);
        });
    }
    {
        let dragging = dragging.clone();
        on(&handle, "pointermove", move |e| {
            if let (true, Ok(e)) = (dragging.get(), e.dyn_into::<PointerEvent>()) {
                resize(e.client_x());
            }
        });
    }
    for name in ["pointerup", "pointercancel"] {
        let dragging = dragging.clone();
        on(&handle, name, move |_| {
            dragging.set(false);
            let _ = root().class_list().remove_1("rail-resizing");
        });
    }
    on(&handle, "keydown", |e| {
        let Ok(e) = e.dyn_into::<KeyboardEvent>() else { return };
        let step = match e.key().as_str() {
            "ArrowRight" => 16,
            "ArrowLeft" => -16,
            _ => return,
        };
        e.prevent_default();
        if let Some(menu) = query(".site-header") {
            resize(menu.get_bounding_client_rect().width() as i32 + step);
        }
    });
}
