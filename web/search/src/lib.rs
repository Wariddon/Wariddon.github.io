//! Lesson search for the static Workspace page, compiled to WebAssembly.
//!
//! The page passes `assets/search/index.txt` to [`load`] once. Each line is
//! `id \t title-and-keywords \t lesson-text`, already lowercased by the
//! exporter. [`search`] keeps the lessons that contain every query term and
//! ranks matches in the title or keywords above matches in the body.

use std::cell::RefCell;

struct Doc {
    head: String,
    body: String,
}

#[derive(Default)]
struct State {
    docs: Vec<Doc>,
    results: Vec<u32>,
}

thread_local! {
    static STATE: RefCell<State> = RefCell::default();
}

/// Reserve `len` bytes inside Wasm memory for the page to write into.
#[unsafe(no_mangle)]
pub extern "C" fn alloc(len: usize) -> *mut u8 {
    let mut buffer = Vec::<u8>::with_capacity(len);
    let ptr = buffer.as_mut_ptr();
    std::mem::forget(buffer);
    ptr
}

/// Take ownership of bytes the page wrote after calling [`alloc`].
unsafe fn take(ptr: *mut u8, len: usize) -> String {
    let bytes = unsafe { Vec::from_raw_parts(ptr, len, len) };
    String::from_utf8(bytes).unwrap_or_default()
}

/// Load the search index. Returns the number of lessons.
///
/// # Safety
/// `ptr` must come from [`alloc`] with the same `len`, filled with UTF-8.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn load(ptr: *mut u8, len: usize) -> u32 {
    let text = unsafe { take(ptr, len) };
    let docs: Vec<Doc> = text
        .lines()
        .filter_map(|line| {
            let mut parts = line.splitn(3, '\t');
            let _id = parts.next()?;
            Some(Doc {
                head: parts.next()?.to_owned(),
                body: parts.next().unwrap_or("").to_owned(),
            })
        })
        .collect();
    let count = docs.len() as u32;
    STATE.with_borrow_mut(|state| state.docs = docs);
    count
}

fn score(doc: &Doc, terms: &[String]) -> Option<u32> {
    let mut total = 0;
    for term in terms {
        if doc.head.contains(term.as_str()) {
            total += 10;
        } else if doc.body.contains(term.as_str()) {
            total += 1;
        } else {
            return None;
        }
    }
    Some(total)
}

/// Search the loaded index. Returns how many lessons matched; read their
/// positions in index order, best match first, from [`results`].
///
/// # Safety
/// `ptr` must come from [`alloc`] with the same `len`, filled with UTF-8.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn search(ptr: *mut u8, len: usize) -> u32 {
    let query = unsafe { take(ptr, len) };
    let terms: Vec<String> = query
        .to_lowercase()
        .split_whitespace()
        .map(str::to_owned)
        .collect();
    STATE.with_borrow_mut(|state| {
        let mut hits: Vec<(u32, u32)> = state
            .docs
            .iter()
            .enumerate()
            .filter_map(|(i, doc)| score(doc, &terms).map(|s| (s, i as u32)))
            .collect();
        hits.sort_by(|a, b| b.0.cmp(&a.0).then(a.1.cmp(&b.1)));
        state.results = hits.into_iter().map(|(_, i)| i).collect();
        state.results.len() as u32
    })
}

/// Pointer to the `u32` lesson positions from the last [`search`].
#[unsafe(no_mangle)]
pub extern "C" fn results() -> *const u32 {
    STATE.with_borrow(|state| state.results.as_ptr())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn run(index: &str, query: &str) -> Vec<u32> {
        unsafe {
            let p = alloc(index.len());
            std::ptr::copy_nonoverlapping(index.as_ptr(), p, index.len());
            load(p, index.len());
            let q = alloc(query.len());
            std::ptr::copy_nonoverlapping(query.as_ptr(), q, query.len());
            let n = search(q, query.len()) as usize;
            std::slice::from_raw_parts(results(), n).to_vec()
        }
    }

    #[test]
    fn ranks_title_matches_first() {
        let index = "a\tgo basics\tmentions rust once\nb\trust basics\tcargo\nc\tkafka\tqueue\n";
        assert_eq!(run(index, "Rust"), vec![1, 0]);
        assert_eq!(run(index, "rust cargo"), vec![1]);
        assert_eq!(run(index, "ไม่มี"), Vec::<u32>::new());
    }
}
