//! Search and filter the full Workspace catalogue, keeping shareable views in the URL.

use crate::dom::{by_id, on, query, query_all, window};
use crate::search::Index;
use std::{
    cell::RefCell,
    collections::{HashMap, HashSet},
    rc::Rc,
};
use wasm_bindgen::{JsCast, JsValue};
use wasm_bindgen_futures::{JsFuture, spawn_local};
use web_sys::{Element, HtmlDetailsElement, HtmlElement, HtmlInputElement, Response, Url};

const PAGE_SIZE: usize = 10;
const INDEX_URL: &str = "assets/search/index.txt";


struct Lesson {
    el: HtmlElement,
    /// The lesson's anchor id and English title, for the side panel.
    id: String,
    title: String,
    /// `shelf-N` of the topic section the lesson sits in.
    topic: String,
    area: String,
    tags: Vec<String>,
    /// Order the lesson was added to the site; the newest is highest.
    seq: u32,
}

#[derive(Default)]
struct View {
    query: String,
    /// Lesson positions that match `query`; `None` when there is no query.
    hits: Option<HashSet<usize>>,
    area: String,
    tech: String,
    topic: String,
    /// `""` by topic, `"new"` newest first, `"old"` oldest first.
    sort: String,
    page: usize,
    reading: bool,

}

struct Catalog {
    lessons: Vec<Lesson>,
    by_id: HashMap<String, usize>,
    groups: Vec<Element>,
    input: HtmlInputElement,
    status: Element,
    main: Element,
    no_results: Option<HtmlElement>,

    pager: HtmlElement,
    filters: Vec<Element>,
    /// Side panel: `(shelf-N, link)` per topic, plus the "All lessons" link.
    topic_links: Vec<(String, Element)>,
    all_link: Option<Element>,
    onpage: Option<HtmlElement>,
    /// Links in "On this page", with the lesson each one points to.
    onpage_links: RefCell<Vec<(usize, Element)>>,
    hint: String,
    index: RefCell<Option<Rc<Index>>>,
    view: RefCell<View>,
}

fn set_hidden(el: &Element, hidden: bool) {
    if let Some(el) = el.dyn_ref::<HtmlElement>() {
        el.set_hidden(hidden);
    }
}

fn param(url: &Url, name: &str) -> String {
    url.search_params().get(name).unwrap_or_default()
}

impl Catalog {
    fn matches(&self, i: usize, v: &View) -> bool {
        let l = &self.lessons[i];
        v.hits.as_ref().is_none_or(|h| h.contains(&i))
            && (v.area.is_empty() || l.area == v.area)
            && (v.tech.is_empty() || l.tags.contains(&v.tech))
            && (v.topic.is_empty() || l.topic == v.topic)
    }

    fn render_topics(&self) {
        let v = self.view.borrow();
        let mark = |link: &Element, current: bool| {
            if current {
                let _ = link.set_attribute("aria-current", "true");
            } else {
                let _ = link.remove_attribute("aria-current");
            }
        };
        for (topic, link) in &self.topic_links {
            mark(link, *topic == v.topic);
        }
        if let Some(all) = &self.all_link {
            mark(all, v.topic.is_empty() && v.area.is_empty() && v.tech.is_empty() && v.query.is_empty());
        }
    }

    /// Side panel "On this page": the lessons shown in the centre, in order.
    fn render_onpage(&self, page: &[usize]) {
        let Some(section) = &self.onpage else { return };
        let Some(list) = section.query_selector("ol").ok().flatten() else {
            return;
        };
        list.set_inner_html("");
        let document = crate::dom::document();
        let mut links = Vec::new();
        for &i in page {
            let lesson = &self.lessons[i];
            let (Ok(item), Ok(link), Ok(seq)) = (
                document.create_element("li"),
                document.create_element("a"),
                document.create_element("span"),
            ) else {
                continue;
            };
            let _ = link.set_attribute("href", &format!("#{}", lesson.id));
            seq.set_class_name("onpage-seq");
            seq.set_text_content(Some(&format!("#{}", lesson.seq)));
            let _ = link.append_child(&seq);
            let _ = link.append_with_str_1(&lesson.title);
            let _ = item.append_child(&link);
            let _ = list.append_child(&item);
            links.push((i, link));
        }
        section.set_hidden(links.is_empty());
        *self.onpage_links.borrow_mut() = links;
        self.track_reading();
    }

    /// Mark the "On this page" link of the lesson at the top of the screen.
    fn track_reading(&self) {
        let links = self.onpage_links.borrow();
        let mut current = None;
        for (i, link) in links.iter() {
            let top = self.lessons[*i].el.get_bounding_client_rect().top();
            if top <= 140.0 || current.is_none() {
                current = Some(link);
            }
            if top > 140.0 {
                break;
            }
        }
        for (_, link) in links.iter() {
            if Some(link) == current {
                let _ = link.set_attribute("aria-current", "true");
            } else {
                let _ = link.remove_attribute("aria-current");
            }
        }
        // Keep the highlighted entry inside the box's own scroll area
        // (scrollIntoView would also move the page).
        if let (Some(link), Some(box_)) = (
            current.and_then(|l| l.dyn_ref::<HtmlElement>()),
            self.onpage.as_ref(),
        ) {
            let top = f64::from(link.offset_top());
            let height = f64::from(box_.client_height());
            let scroll = f64::from(box_.scroll_top());
            if top < scroll + 40.0 || top > scroll + height - 40.0 {
                box_.set_scroll_top((top - height / 2.0).max(0.0) as i32);
            }
        }
    }

    fn matched(&self) -> Vec<usize> {
        let v = self.view.borrow();
        let mut list: Vec<usize> = (0..self.lessons.len()).filter(|&i| self.matches(i, &v)).collect();
        match v.sort.as_str() {
            "new" => list.sort_by_key(|&i| std::cmp::Reverse(self.lessons[i].seq)),
            "old" => list.sort_by_key(|&i| self.lessons[i].seq),
            _ => {}
        }
        list
    }

    fn render(&self) {
        let matched = self.matched();
        let pages = if self.view.borrow().reading { 1 } else { matched.len().div_ceil(PAGE_SIZE).max(1) };
        let page = self.view.borrow().page.min(pages - 1);
        self.view.borrow_mut().page = page;
        let visible = if pages == 1 {
            &matched[..]
        } else {
            &matched[page * PAGE_SIZE..((page + 1) * PAGE_SIZE).min(matched.len())]
        };
        let shown: HashSet<usize> = visible.iter().copied().collect();
        for (i, lesson) in self.lessons.iter().enumerate() {
            lesson.el.set_hidden(!shown.contains(&i));
        }
        // Sorted views list lessons across topics: CSS flattens the topic
        // sections and `order` puts each lesson in place.
        let sorted = !self.view.borrow().sort.is_empty();
        for (rank, &i) in matched.iter().enumerate() {
            let style = self.lessons[i].el.style();
            if sorted {
                let _ = style.set_property("order", &rank.to_string());
            } else {
                let _ = style.remove_property("order");
            }
        }
        // Topic headers: hidden when nothing on this page; count = all matches.
        let mut per_topic: HashMap<&str, usize> = HashMap::new();
        for &i in &matched {
            *per_topic.entry(self.lessons[i].topic.as_str()).or_default() += 1;
        }
        let on_page: HashSet<&str> = shown.iter().map(|&i| self.lessons[i].topic.as_str()).collect();
        for group in &self.groups {
            let id = group.id();
            set_hidden(group, !on_page.contains(id.as_str()));
            if let Some(small) = group.query_selector(".topic-head small").ok().flatten() {
                let n = per_topic.get(id.as_str()).copied().unwrap_or(0);
                small.set_text_content(Some(&n.to_string()));
            }
        }
        if let Some(n) = &self.no_results {
            n.set_hidden(!matched.is_empty());
        }
        self.render_onpage(visible);
        self.render_pager(page, pages, matched.len());
        self.render_topics();
        self.render_status(matched.len());
        self.render_filters();

        self.remember();
    }

    fn render_status(&self, count: usize) {
        let v = self.view.borrow();
        let _ = self
            .main
            .set_attribute("data-mode", if v.query.is_empty() { "live" } else { "search" });
        if v.sort.is_empty() {
            let _ = self.main.remove_attribute("data-sort");
        } else {
            let _ = self.main.set_attribute("data-sort", &v.sort);
        }
        if v.reading {
            let _ = self.main.set_attribute("data-reading", "true");
        } else {
            let _ = self.main.remove_attribute("data-reading");
        }
        if v.topic.is_empty() {
            let _ = self.main.remove_attribute("data-topic");
        } else {
            let _ = self.main.set_attribute("data-topic", &v.topic);
        }
        let q = v.query.trim();
        let filtered = !(v.area.is_empty() && v.tech.is_empty() && v.topic.is_empty());
        let lessons = if count == 1 { "lesson" } else { "lessons" };
        if !q.is_empty() {
            let verb = if count == 1 { "matches" } else { "match" };
            let scope = if filtered { " with these filters" } else { "" };
            let text = match count {
                0 => format!("No lessons match “{q}”{scope}."),
                n => format!("{n} {lessons} {verb} “{q}”{scope}."),
            };
            self.status.set_text_content(Some(&text));
        } else if filtered {
            self.status.set_text_content(Some(&format!("{count} {lessons} with these filters.")));
        } else {
            self.status.set_inner_html(&self.hint);
        }
    }

    fn render_filters(&self) {
        let v = self.view.borrow();
        for button in &self.filters {
            let (attr, current) = if button.has_attribute("data-area") {
                ("data-area", &v.area)
            } else if button.has_attribute("data-sort") {
                ("data-sort", &v.sort)
            } else {
                ("data-tech", &v.tech)
            };
            let value = button.get_attribute(attr).unwrap_or_default();
            let pressed = if &value == current { "true" } else { "false" };
            let _ = button.set_attribute("aria-pressed", pressed);
        }
    }

    fn render_pager(&self, page: usize, pages: usize, total: usize) {
        self.pager.set_hidden(pages <= 1);
        if pages <= 1 {
            self.pager.set_inner_html("");
            return;
        }
        let first = page * PAGE_SIZE + 1;
        let last = ((page + 1) * PAGE_SIZE).min(total);
        let mut html = format!(r#"<span class="ws-pager-range">{first}–{last} of {total}</span>"#);
        let button = |to: usize, label: &str, current: bool, disabled: bool| {
            let mut attrs = format!(r#"type="button" data-page="{to}""#);
            if current {
                attrs.push_str(r#" aria-current="page""#);
            }
            if disabled {
                attrs.push_str(" disabled");
            }
            format!("<button {attrs}>{label}</button>")
        };
        html.push_str(&button(page.saturating_sub(1), "‹ Prev", false, page == 0));
        // 1 … 4 5 6 … 13: first, last and two either side of the current page.
        let mut last_shown = None;
        for p in 0..pages {
            if p == 0 || p + 1 == pages || p.abs_diff(page) <= 1 {
                if last_shown.is_some_and(|l: usize| p > l + 1) {
                    html.push_str(r#"<span class="ws-pager-gap" aria-hidden="true">…</span>"#);
                }
                html.push_str(&button(p, &(p + 1).to_string(), p == page, false));
                last_shown = Some(p);
            }
        }
        html.push_str(&button((page + 1).min(pages - 1), "Next ›", false, page + 1 == pages));
        self.pager.set_inner_html(&html);
    }

    /// Keep the view in the address bar so it can be shared or bookmarked.
    fn remember(&self) {
        let Ok(url) = Url::new(&window().location().href().unwrap_or_default()) else {
            return;
        };
        let v = self.view.borrow();
        let params = url.search_params();
        for (name, value) in [
            ("q", v.query.trim()),
            ("area", &v.area),
            ("tech", &v.tech),
            ("sort", &v.sort),
        ] {
            if value.is_empty() {
                params.delete(name);
            } else {
                params.set(name, value);
            }
        }
        if v.page == 0 {
            params.delete("page");
        } else {
            params.set("page", &(v.page + 1).to_string());
        }
        if let Ok(history) = window().history() {
            let _ = history.replace_state_with_url(&JsValue::NULL, "", Some(&url.href()));
        }
    }

    async fn index(&self) -> Result<Rc<Index>, JsValue> {
        if let Some(index) = self.index.borrow().clone() {
            return Ok(index);
        }
        let response: Response = JsFuture::from(window().fetch_with_str(INDEX_URL))
            .await?
            .dyn_into()?;
        if !response.ok() {
            return Err(JsValue::from_str("index not found"));
        }
        let text = JsFuture::from(response.text()?).await?;
        let index = Rc::new(Index::parse(&text.as_string().unwrap_or_default()));
        *self.index.borrow_mut() = Some(index.clone());
        Ok(index)
    }

    /// Apply the text in the search box, loading the index if needed.
    async fn search(self: Rc<Self>, query: String, initial: bool) {
        let q = query.trim().to_owned();
        if !initial {
            self.view.borrow_mut().page = 0;
        }
        if q.is_empty() {
            {
                let mut v = self.view.borrow_mut();
                v.query.clear();
                v.hits = None;
            }
            return self.render();
        }
        let index = match self.index().await {
            Ok(index) => index,
            Err(_) => {
                self.status
                    .set_text_content(Some("Search could not load. Check your connection and try again."));
                return;
            }
        };
        if self.input.value().trim() != q {
            return; // a newer keystroke wins
        }
        let hits = index
            .search(&q)
            .into_iter()
            .filter_map(|i| self.by_id.get(&index.ids()[i]).copied())
            .collect();
        {
            let mut v = self.view.borrow_mut();
            v.query = q;
            v.hits = Some(hits);
        }
        self.render();
    }

    /// `#shelf-N` picks a topic, `#all` clears it, a lesson id jumps to the
    /// page that holds that lesson (clearing filters that would hide it).
    fn follow_hash(&self, initial: bool) {
        let hash = window().location().hash().unwrap_or_default();
        let target = hash.trim_start_matches('#');
        let reading = target.starts_with("read-");
        let topic = target.replacen("read-", "shelf-", 1);
        if topic.starts_with("shelf-") || target == "all" || (target.is_empty() && !initial) {
            if !initial || reading || target == "all" {
                *self.view.borrow_mut() = View::default();
                self.input.set_value("");
            }
            if self.groups.iter().any(|group| group.id() == topic) {
                let mut v = self.view.borrow_mut();
                v.topic = topic.clone();
                v.reading = reading;
            }
            for lesson in &self.lessons {
                if let Some(details) = lesson.el.dyn_ref::<HtmlDetailsElement>() {
                    details.set_open(reading && lesson.topic == topic);
                }
            }
            for picker in query_all(".topic-picker, .ws-recent, .search-options") {
                if let Some(details) = picker.dyn_ref::<HtmlDetailsElement>() {
                    details.set_open(false);
                }
            }
        } else if let Some(&i) = self.by_id.get(target) {
            let visible = self.matches(i, &self.view.borrow());
            if !visible {
                let mut v = self.view.borrow_mut();
                *v = View::default();
                self.input.set_value("");
            }
            if let Some(pos) = self.matched().iter().position(|&idx| idx == i) {
                self.view.borrow_mut().page = pos / PAGE_SIZE;
            }
            self.render();
            let lesson = &self.lessons[i].el;
            if let Some(d) = lesson.dyn_ref::<HtmlDetailsElement>() {
                d.set_open(true);
            }
            if let Some(answer) = by_id(target) {
                answer.scroll_into_view();
            }
            return;
        }
        self.render();
        if topic.starts_with("shelf-") {
            if let Some(section) = by_id(&topic) { section.scroll_into_view(); }
        }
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

fn collect_lessons() -> (Vec<Lesson>, HashMap<String, usize>) {
    let mut lessons = Vec::new();
    let mut ids = HashMap::new();
    for el in query_all("#all details.entry") {
        let Ok(el) = el.dyn_into::<HtmlElement>() else { continue };
        let id = el
            .query_selector(":scope > .answer")
            .ok()
            .flatten()
            .map(|a| a.id())
            .unwrap_or_default();
        let topic = el
            .closest(".lesson-group")
            .ok()
            .flatten()
            .map(|g| g.id())
            .unwrap_or_default();
        let tags = el
            .get_attribute("data-tags")
            .unwrap_or_default()
            .split_whitespace()
            .map(str::to_owned)
            .collect();
        ids.insert(id.clone(), lessons.len());
        let seq = el
            .get_attribute("data-seq")
            .and_then(|s| s.parse().ok())
            .unwrap_or(0);
        let title = el
            .query_selector(":scope > summary strong")
            .ok()
            .flatten()
            .and_then(|t| t.text_content())
            .unwrap_or_default();
        lessons.push(Lesson {
            id: id.clone(),
            title,
            seq,
            area: el.get_attribute("data-area").unwrap_or_default(),
            el,
            topic,
            tags,
        });
    }
    (lessons, ids)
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
    follow_width();
    let (lessons, by_id_map) = collect_lessons();
    let url = Url::new(&window().location().href().unwrap_or_default()).ok();
    let view = View {
        area: url.as_ref().map(|u| param(u, "area")).unwrap_or_default(),
        tech: url.as_ref().map(|u| param(u, "tech")).unwrap_or_default(),
        sort: url
            .as_ref()
            .map(|u| param(u, "sort"))
            .filter(|s| s == "new" || s == "old")
            .unwrap_or_default(),
        page: url.as_ref().and_then(|u| param(u,"page").parse::<usize>().ok()).unwrap_or(1).saturating_sub(1),
        ..View::default()
    };
    if let Some(q) = url.as_ref().map(|u| param(u, "q")).filter(|q| !q.is_empty()) {
        input.set_value(&q);
    }
    let catalog = Rc::new(Catalog {
        lessons,
        by_id: by_id_map,
        pager: by_id("ws-pager").unwrap().dyn_into().unwrap(),
        groups: query_all("#all .lesson-group"),
        hint: status.inner_html(),
        no_results: by_id("no-results").and_then(|e| e.dyn_into().ok()),
        filters: query_all("#ws-filters button"),
        topic_links: query_all(".ws-topics section a[href^='#shelf-']")
            .into_iter()
            .map(|a| (a.get_attribute("href").unwrap_or_default().trim_start_matches('#').to_owned(), a))
            .collect(),
        all_link: query(".ws-topics .ws-all"),
        onpage: by_id("ws-onpage").and_then(|e| e.dyn_into().ok()),
        onpage_links: RefCell::new(Vec::new()),
        index: RefCell::new(None),
        view: RefCell::new(view),
        input: input.clone(),
        status,
        main,

    });
    if let Some(bar) = by_id("ws-filters") {
        set_hidden(&bar, false);
    }

    // Typing searches; the index starts downloading as soon as the box has focus.
    {
        let c = catalog.clone();
        on(&input, "focus", move |_| {
            let c = c.clone();
            spawn_local(async move {
                let _ = c.index().await;
            });
        });
    }
    {
        let c = catalog.clone();
        on(&input, "input", move |_| spawn_local(c.clone().search(c.input.value(), false)));
    }
    {
        let c = catalog.clone();
        on(&form, "submit", move |e| {
            e.prevent_default();
            spawn_local(c.clone().search(c.input.value(), false));
        });
    }
    // Filter buttons: choosing the pressed one again goes back to All.
    for button in &catalog.filters {
        let c = catalog.clone();
        let b = button.clone();
        on(button, "click", move |_| {
            {
                let mut v = c.view.borrow_mut();
                v.page = 0;
                let sort = b.has_attribute("data-sort");
                let (attr, slot) = if b.has_attribute("data-area") {
                    ("data-area", &mut v.area)
                } else if sort {
                    ("data-sort", &mut v.sort)
                } else {
                    ("data-tech", &mut v.tech)
                };
                let value = b.get_attribute(attr).unwrap_or_default();
                // Sort is a choice of three; filters toggle back to All.
                *slot = if *slot == value && !sort { String::new() } else { value };
            }
            c.render();
        });
    }
    // Pager: event delegation, since its buttons are rebuilt on every render.
    {
        let c = catalog.clone();
        on(&catalog.pager.clone(), "click", move |e| {
            let Some(button) = e
                .target()
                .and_then(|t| t.dyn_into::<Element>().ok())
                .and_then(|t| t.closest("button[data-page]").ok().flatten())
            else {
                return;
            };
            let Some(page) = button.get_attribute("data-page").and_then(|p| p.parse().ok()) else {
                return;
            };
            c.view.borrow_mut().page = page;
            if let Ok(url) = Url::new(&window().location().href().unwrap_or_default()) {
                let topic = c.view.borrow().topic.clone();
                url.set_hash(&topic);
                if let Ok(history) = window().history() {
                    let _ = history.replace_state_with_url(&JsValue::NULL, "", Some(&url.href()));
                }
            }
            c.render();
            if let Some(list) = by_id("all") {
                list.scroll_into_view();
            }
        });
    }
    {
        let c = catalog.clone();
        on(&window(), "hashchange", move |_| c.follow_hash(false));
    }
    {
        let c = catalog.clone();
        on(&window(), "scroll", move |_| c.track_reading());
    }

    let first = input.value();
    catalog.follow_hash(true);
    if !first.trim().is_empty() {
        spawn_local(catalog.clone().search(first, true));
    }
}
