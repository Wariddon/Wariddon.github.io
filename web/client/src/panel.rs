//! The Workspace side panel: drag its inner edge to resize, click the edge
//! (or press Enter on it) to collapse or expand. Remembered per browser.

use crate::dom::{load, on, query, root, save, set_css_px};
use std::{cell::RefCell, rc::Rc};
use wasm_bindgen::JsCast;
use web_sys::{Element, KeyboardEvent, MouseEvent, PointerEvent};

/// `"collapsed"` or the width in pixels; boot.js reads it before paint.
const KEY: &str = "wr-ws-right";
/// The last width, kept while collapsed so expanding restores it.
const WIDTH: &str = "wr-ws-right-width";
const MIN: i32 = 180;
const MAX: i32 = 440;

#[derive(Default)]
struct Drag {
    active: bool,
    moved: bool,
    start_x: i32,
    base: i32,
    /// Width to restore when expanding again.
    width: i32,
}

fn collapsed() -> bool {
    root().get_attribute("data-ws-right").as_deref() == Some("collapsed")
}

fn set_width(px: i32) -> i32 {
    let width = px.clamp(MIN, MAX);
    let _ = root().remove_attribute("data-ws-right");
    set_css_px("--ws-right", width);
    save(KEY, &width.to_string());
    save(WIDTH, &width.to_string());
    width
}

fn toggle(state: &mut Drag, block: &Element, handle: &Element) {
    if collapsed() {
        set_width(state.width);
    } else {
        state.width = block.get_bounding_client_rect().width() as i32;
        let _ = root().set_attribute("data-ws-right", "collapsed");
        save(KEY, "collapsed");
        save(WIDTH, &state.width.to_string());
    }
    let expanded = if collapsed() { "false" } else { "true" };
    let _ = handle.set_attribute("aria-expanded", expanded);
}

pub fn init() {
    let Some(handle) = query(".ws-resizer") else {
        return;
    };
    let Some(block) = handle.closest(".ws-block").ok().flatten() else {
        return;
    };
    let saved = [WIDTH, KEY]
        .iter()
        .find_map(|key| load(key)?.parse::<i32>().ok())
        .map_or(280, |w| w.clamp(MIN, MAX));
    let state = Rc::new(RefCell::new(Drag {
        width: saved,
        ..Drag::default()
    }));
    let expanded = if collapsed() { "false" } else { "true" };
    let _ = handle.set_attribute("aria-expanded", expanded);

    {
        let (state, block, h) = (state.clone(), block.clone(), handle.clone());
        on(&handle, "pointerdown", move |e| {
            let Ok(e) = e.dyn_into::<PointerEvent>() else { return };
            if e.button() != 0 {
                return;
            }
            e.prevent_default();
            let _ = h.set_pointer_capture(e.pointer_id());
            let mut s = state.borrow_mut();
            s.active = true;
            s.moved = false;
            s.start_x = e.client_x();
            s.base = if collapsed() {
                MIN
            } else {
                block.get_bounding_client_rect().width() as i32
            };
            let _ = root().class_list().add_1("ws-resizing");
        });
    }
    {
        let state = state.clone();
        on(&handle, "pointermove", move |e| {
            let Ok(e) = e.dyn_into::<PointerEvent>() else { return };
            let mut s = state.borrow_mut();
            if !s.active {
                return;
            }
            // The panel sits on the right, so dragging left makes it wider.
            let dx = s.start_x - e.client_x();
            if !s.moved && dx.abs() < 4 {
                return;
            }
            s.moved = true;
            s.width = set_width(s.base + dx);
        });
    }
    for name in ["pointerup", "pointercancel"] {
        let (state, block, h) = (state.clone(), block.clone(), handle.clone());
        on(&handle, name, move |_| {
            let mut s = state.borrow_mut();
            if !s.active {
                return;
            }
            s.active = false;
            let _ = root().class_list().remove_1("ws-resizing");
            if !s.moved {
                toggle(&mut s, &block, &h);
            }
        });
    }
    {
        // Enter or Space on the focused handle arrives as a click with detail 0.
        let (state, block, h) = (state.clone(), block.clone(), handle.clone());
        on(&handle, "click", move |e| {
            if e.dyn_ref::<MouseEvent>().is_some_and(|m| m.detail() == 0) {
                toggle(&mut state.borrow_mut(), &block, &h);
            }
        });
    }
    on(&handle.clone(), "keydown", move |e| {
        let Ok(e) = e.dyn_into::<KeyboardEvent>() else { return };
        let step = match e.key().as_str() {
            "ArrowLeft" => 16,
            "ArrowRight" => -16,
            _ => return,
        };
        e.prevent_default();
        let current = if collapsed() {
            MIN
        } else {
            block.get_bounding_client_rect().width() as i32
        };
        let mut s = state.borrow_mut();
        s.width = set_width(current + step);
        let _ = handle.set_attribute("aria-expanded", "true");
    });
}
