//! Search metadata already present in the page. Full text is opt-in.
#[derive(Default)]
pub struct Doc {
    pub title: String,
    pub topic: String,
    pub keywords: String,
    pub body: String,
}

// ASCII identifiers need word boundaries (Go vs Google, OOP vs loop).
// Thai words can be adjacent; do not require whitespace around them.
fn contains(text: &str, term: &str) -> bool {
    if !term.is_ascii() {
        return text.contains(term);
    }
    let word = |c: &u8| c.is_ascii_alphanumeric();
    text.match_indices(term).any(|(i, _)| {
        let end = i + term.len();
        !text.as_bytes()[..i].last().is_some_and(word)
            && !text.as_bytes().get(end).is_some_and(word)
    })
}

impl Doc {
    pub fn score(&self, query: &str, full: bool) -> Option<u32> {
        let mut score = 0;
        for term in query.split_whitespace() {
            score += if contains(&self.title, term) {
                12
            } else if contains(&self.topic, term) {
                8
            } else if contains(&self.keywords, term) {
                5
            } else if full && contains(&self.body, term) {
                1
            } else {
                return None;
            };
        }
        if self.topic == query || self.topic.ends_with(&format!("({query})"))
            || self.topic.starts_with(&format!("{query} ")) {
            score += 25;
        }
        if contains(&self.title, query) {
            score += 10;
        }
        Some(score)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn short_names_do_not_match_fragments() {
        for (text,q) in [("event loop","oop"),("django google cargo","go"),("javascript","java"),("fastapi","api")] {
            assert!(!contains(text,q));
        }
        assert!(contains("go: slices","go"));
        assert!(contains("ระบบฐานข้อมูล","ฐานข้อมูล"));
    }
    #[test]
    fn course_then_titles_then_keywords_then_optional_body() {
        let mut doc = Doc { body:"oop".into(), ..Default::default() };
        assert_eq!(doc.score("oop",false),None);
        let body = doc.score("oop",true).unwrap();
        doc.keywords = "oop".into();
        let tag = doc.score("oop",false).unwrap();
        doc.title = "oop examples".into();
        let title = doc.score("oop",false).unwrap();
        doc.title = "classes".into();
        doc.topic = "object-oriented programming (oop)".into();
        assert!(doc.score("oop",false).unwrap() > title && title > tag && tag > body);
        assert!(doc.score("oop classes",false).is_some());
        assert!(doc.score("oop missing",true).is_none());
    }
}
