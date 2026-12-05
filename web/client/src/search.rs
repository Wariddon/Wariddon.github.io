//! The lesson search engine. Pure Rust with no browser types, so it is
//! tested with `cargo test` on the host.
//!
//! The index is `assets/search/index.txt`, written by the site exporter: one
//! line per lesson, `id \t title-and-keywords \t lesson-text`, lowercased. A
//! lesson matches when it contains every query term; matches in the title or
//! keywords rank above matches in the body.

struct Doc {
    head: String,
    body: String,
}

pub struct Index {
    ids: Vec<String>,
    docs: Vec<Doc>,
}

impl Index {
    pub fn parse(text: &str) -> Index {
        let mut ids = Vec::new();
        let mut docs = Vec::new();
        for line in text.lines() {
            let mut parts = line.splitn(3, '\t');
            let (Some(id), Some(head)) = (parts.next(), parts.next()) else {
                continue;
            };
            ids.push(id.to_owned());
            docs.push(Doc {
                head: head.to_owned(),
                body: parts.next().unwrap_or("").to_owned(),
            });
        }
        Index { ids, docs }
    }

    /// Lesson ids, in index order.
    pub fn ids(&self) -> &[String] {
        &self.ids
    }

    /// Positions of the matching lessons, best match first.
    pub fn search(&self, query: &str) -> Vec<usize> {
        let terms: Vec<String> = query
            .to_lowercase()
            .split_whitespace()
            .map(str::to_owned)
            .collect();
        let mut hits: Vec<(u32, usize)> = self
            .docs
            .iter()
            .enumerate()
            .filter_map(|(i, doc)| score(doc, &terms).map(|s| (s, i)))
            .collect();
        hits.sort_by(|a, b| b.0.cmp(&a.0).then(a.1.cmp(&b.1)));
        hits.into_iter().map(|(_, i)| i).collect()
    }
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

#[cfg(test)]
mod tests {
    use super::*;

    const INDEX: &str = "a\tgo basics\tmentions rust once\nb\trust basics\tcargo\nc\tkafka\tqueue\n";

    #[test]
    fn ranks_title_matches_first() {
        let index = Index::parse(INDEX);
        assert_eq!(index.search("Rust"), vec![1, 0]);
        assert_eq!(index.search("rust cargo"), vec![1]);
        assert_eq!(index.search("ไม่มี"), Vec::<usize>::new());
        assert_eq!(index.ids(), ["a", "b", "c"]);
    }

    #[test]
    fn skips_broken_lines() {
        let index = Index::parse("only-an-id\nb\tok\t\n");
        assert_eq!(index.ids(), ["b"]);
    }
}
