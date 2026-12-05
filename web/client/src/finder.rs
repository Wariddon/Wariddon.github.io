//! The Workspace search box: filters lessons as you type and keeps the query
//! in `?q=` so results can be shared. The index downloads on first use.

use crate::dom::{by_id, on, query, query_all, window};
use crate::search::Index;
use std::{cell::RefCell, collections::HashSet, rc::Rc};
use wasm_bindgen::{JsCast, JsValue};
use wasm_bindgen_futures::{JsFuture, spawn_local};
use web_sys::{Element, HtmlDetailsElement, HtmlElement, HtmlInputElement, Response, Url};

const INDEX_URL: &str = "assets/search/index.txt";

struct Loaded {
    index: Index,
    /// The `<details>` of each lesson, in index order.
    lessons: Vec<Option<Element>>,
}

#[derive(Clone)]
struct Page {
    input: HtmlInputElement,
    status: Element,
    main: Element,
    no_results: Option<HtmlElement>,
    groups: Vec<Element>,
    hint: String,
    loaded: Rc<RefCell<Option<Rc<Loaded>>>>,
}

async fn fetch_index() -> Result<Loaded, JsValue> {
    let response: Response = JsFuture::from(window().fetch_with_str(INDEX_URL))
        .await?
        .dyn_into()?;
    if !response.ok() {
        return Err(JsValue::from_str("index not found"));
    }
    let text = JsFuture::from(response.text()?).await?;
    let index = Index::parse(&text.as_string().unwrap_or_default());
    let lessons = index
        .ids()
        .iter()
        .map(|id| by_id(id).and_then(|a| a.closest("details.entry").ok().flatten()))
        .collect();
    Ok(Loaded { index, lessons })
}

fn set_hidden(el: &Element, hidden: bool) {
    if let Some(el) = el.dyn_ref::<HtmlElement>() {
        el.set_hidden(hidden);
    }
}

impl Page {
    async fn engine(&self) -> Result<Rc<Loaded>, JsValue> {
        if let Some(loaded) = self.loaded.borrow().clone() {
            return Ok(loaded);
        }
        let loaded = Rc::new(fetch_index().await?);
        *self.loaded.borrow_mut() = Some(loaded.clone());
        Ok(loaded)
    }

    fn count_label(group: &Element) -> Option<Element> {
        group.query_selector(".topic-head small").ok().flatten()
    }

    fn browse(&self) {
        let _ = self.main.set_attribute("data-mode", "browse");
        for lesson in query_all("#all details.entry[hidden]") {
            set_hidden(&lesson, false);
        }
        for group in &self.groups {
            set_hidden(group, false);
            if let Some(small) = Self::count_label(group) {
                small.set_text_content(small.get_attribute("data-total").as_deref());
            }
        }
        if let Some(n) = &self.no_results {
            n.set_hidden(true);
        }
        self.status.set_inner_html(&self.hint);
    }

    async fn show(self, query: String) {
        let q = query.trim().to_owned();
        if q.is_empty() {
            return self.browse();
        }
        let loaded = match self.engine().await {
            Ok(loaded) => loaded,
            Err(_) => {
                self.status
                    .set_text_content(Some("Search could not load. Check your connection and try again."));
                return;
            }
        };
        if self.input.value().trim() != q {
            return; // a newer keystroke wins
        }
        let hits: HashSet<usize> = loaded.index.search(&q).into_iter().collect();
        let _ = self.main.set_attribute("data-mode", "search");
        for (i, lesson) in loaded.lessons.iter().enumerate() {
            if let Some(lesson) = lesson {
                set_hidden(lesson, !hits.contains(&i));
            }
        }
        for group in &self.groups {
            let visible = group
                .query_selector_all(":scope > details.entry:not([hidden])")
                .map_or(0, |l| l.length());
            set_hidden(group, visible == 0);
            if let Some(small) = Self::count_label(group) {
                small.set_text_content(Some(&visible.to_string()));
            }
        }
        if let Some(n) = &self.no_results {
            n.set_hidden(!hits.is_empty());
        }
        let text = match hits.len() {
            0 => format!("No lessons match “{q}”."),
            1 => format!("1 lesson matches “{q}”."),
            n => format!("{n} lessons match “{q}”."),
        };
        self.status.set_text_content(Some(&text));
    }

    /// Keep the query in the address bar so the results can be shared.
    fn remember(&self, q: &str) {
        let Ok(url) = Url::new(&window().location().href().unwrap_or_default()) else {
            return;
        };
        let q = q.trim();
        if q.is_empty() {
            url.search_params().delete("q");
        } else {
            url.search_params().set("q", q);
        }
        url.set_hash("");
        if let Ok(history) = window().history() {
            let _ = history.replace_state_with_url(&JsValue::NULL, "", Some(&url.href()));
        }
    }

    fn update(&self) {
        let value = self.input.value();
        spawn_local(self.clone().show(value.clone()));
        self.remember(&value);
    }
}

/// Fold the topic list on phones, keep it open on wider screens.
fn follow_width() {
    let Some(topics) = query(".ws-topics").and_then(|e| e.dyn_into::<HtmlDetailsElement>().ok())
    else {
        return;
    };
    let Ok(Some(narrow)) = window().match_media("(max-width: 999px)") else {
        return;
    };
    topics.set_open(!narrow.matches());
    let list = narrow.clone();
    on(&narrow, "change", move |_| topics.set_open(!list.matches()));
}

pub fn init() {
    let (Some(form), Some(input), Some(status), Some(main)) = (
        query(".lesson-search"),
        by_id("lesson-search").and_then(|e| e.dyn_into::<HtmlInputElement>().ok()),
        by_id("search-status"),
        by_id("main"),
    ) else {
        return;
    };
    let page = Page {
        hint: status.inner_html(),
        no_results: by_id("no-results").and_then(|e| e.dyn_into().ok()),
        groups: query_all("#all .lesson-group"),
        loaded: Rc::new(RefCell::new(None)),
        input: input.clone(),
        status,
        main,
    };
    follow_width();

    {
        // Start downloading the index as soon as the box is focused.
        let page = page.clone();
        on(&input, "focus", move |_| {
            let page = page.clone();
            spawn_local(async move {
                let _ = page.engine().await;
            });
        });
    }
    {
        let page = page.clone();
        on(&input, "input", move |_| page.update());
    }
    {
        let page = page.clone();
        on(&form, "submit", move |e| {
            e.prevent_default();
            page.update();
        });
    }

    let initial = Url::new(&window().location().href().unwrap_or_default())
        .ok()
        .and_then(|u| u.search_params().get("q"));
    if let Some(q) = initial {
        input.set_value(&q);
    }
    if !input.value().trim().is_empty() {
        spawn_local(page.clone().show(input.value()));
    }
}
