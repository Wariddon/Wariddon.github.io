//! Build-time syntax highlighting for lesson code blocks (VS Code Dark+ colours).
//!
//! Each `<figure class="snippet">…<pre><code>…</code></pre>` gets its language from the
//! caption (file extension or words such as PowerShell) and falls back to the code itself.
//! Program output stays plain. Tokens become `<span class="tk-…">`, so the page needs no script.

#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Lang {
    Js,
    Py,
    Rust,
    Go,
    Java,
    Sql,
    Shell,
    Json,
    Yaml,
    Toml,
    Markup,
    Css,
    Plain,
}

const JS_CTRL: &[&str] = &[
    "if", "else", "return", "for", "while", "do", "switch", "case", "break", "continue", "try",
    "catch", "finally", "throw", "import", "export", "from", "default", "await", "yield", "of", "in",
];
const JS_DECL: &[&str] = &[
    "const", "let", "var", "function", "class", "extends", "new", "this", "super", "typeof",
    "instanceof", "void", "delete", "true", "false", "null", "undefined", "interface", "type",
    "enum", "implements", "readonly", "as", "keyof", "public", "private", "protected", "static",
    "get", "set", "async", "satisfies", "declare", "namespace", "abstract",
];
const PY_CTRL: &[&str] = &[
    "if", "elif", "else", "for", "while", "try", "except", "finally", "raise", "return", "import",
    "from", "as", "with", "yield", "await", "pass", "break", "continue", "match", "case", "assert",
    "del", "global", "nonlocal",
];
const PY_DECL: &[&str] = &[
    "def", "class", "lambda", "True", "False", "None", "and", "or", "not", "in", "is", "self",
    "cls", "async",
];
const RS_CTRL: &[&str] = &[
    "if", "else", "match", "for", "while", "loop", "return", "break", "continue", "use", "mod",
    "await", "in",
];
const RS_DECL: &[&str] = &[
    "fn", "let", "mut", "pub", "struct", "enum", "impl", "trait", "type", "const", "static", "self",
    "Self", "crate", "super", "where", "as", "dyn", "ref", "move", "async", "unsafe", "true",
    "false", "extern",
];
const GO_CTRL: &[&str] = &[
    "if", "else", "for", "range", "switch", "case", "default", "return", "break", "continue", "go",
    "defer", "select", "import", "package", "goto", "fallthrough",
];
const GO_DECL: &[&str] = &[
    "func", "var", "const", "type", "struct", "interface", "map", "chan", "true", "false", "nil",
];
const JAVA_CTRL: &[&str] = &[
    "if", "else", "for", "while", "do", "switch", "case", "default", "return", "break", "continue",
    "try", "catch", "finally", "throw", "throws", "import", "package", "when",
];
const JAVA_DECL: &[&str] = &[
    "public", "private", "protected", "static", "final", "class", "interface", "extends",
    "implements", "void", "int", "long", "boolean", "double", "float", "char", "byte", "short",
    "new", "this", "super", "null", "true", "false", "var", "val", "fun", "record", "enum",
    "abstract", "synchronized", "override", "data", "object", "suspend", "instanceof",
];
const SQL_KW: &[&str] = &[
    "select", "from", "where", "join", "left", "right", "inner", "outer", "full", "cross", "on",
    "group", "by", "order", "having", "limit", "offset", "insert", "into", "values", "update",
    "set", "delete", "create", "table", "index", "primary", "key", "references", "foreign", "not",
    "null", "unique", "default", "and", "or", "in", "is", "as", "with", "begin", "commit",
    "rollback", "alter", "drop", "distinct", "union", "all", "case", "when", "then", "else", "end",
    "exists", "between", "like", "asc", "desc", "if", "returning", "conflict", "do", "nothing",
    "view", "trigger", "explain", "analyze", "for", "skip", "locked", "constraint", "check",
    "cascade", "partition", "over", "keyspace", "using", "grant", "true", "false",
];
const CSS_KW: &[&str] = &["important", "media", "supports", "import", "keyframes", "layer", "container"];
const SHELL_KW: &[&str] = &[
    "if", "then", "else", "elif", "fi", "for", "do", "done", "in", "while", "case", "esac",
    "function", "foreach", "return", "exit", "export",
];

struct Rules {
    line: &'static [&'static str],
    block: bool,
    backtick: bool,
    ctrl: &'static [&'static str],
    decl: &'static [&'static str],
    types: bool,
    ci: bool,
}

fn rules(lang: Lang) -> Rules {
    let r = |line, block, backtick, ctrl, decl, types| Rules {
        line,
        block,
        backtick,
        ctrl,
        decl,
        types,
        ci: false,
    };
    match lang {
        Lang::Js => r(&["//"], true, true, JS_CTRL, JS_DECL, true),
        Lang::Py => r(&["#"], false, false, PY_CTRL, PY_DECL, true),
        Lang::Rust => r(&["//"], true, false, RS_CTRL, RS_DECL, true),
        Lang::Go => r(&["//"], true, true, GO_CTRL, GO_DECL, true),
        Lang::Java => r(&["//"], true, false, JAVA_CTRL, JAVA_DECL, true),
        Lang::Css => r(&[], true, false, &[], CSS_KW, false),
        Lang::Sql => Rules {
            ci: true,
            ..r(&["--"], true, false, &[], SQL_KW, false)
        },
        _ => r(&["#"], false, false, &[], &[], false),
    }
}

/// Language from the caption first, then from the code.
pub fn detect(caption: &str, code: &str) -> Lang {
    let cap = caption.to_lowercase();
    // Program output stays plain: "ผลจริง", "ผลลัพธ์", "ผลที่ได้", "output", "GC log", …
    let output_words = ["ผลจริง", "ผลลัพธ์", "ผลที่", "ผลจาก", "ผลรัน", "output", "transcript", "stdout"];
    let cap_words: Vec<&str> = cap.split(|c: char| !c.is_alphanumeric()).collect();
    if cap.starts_with("ผล") || output_words.iter().any(|w| cap.contains(w)) || cap_words.iter().any(|w| matches!(*w, "log" | "logs")) {
        return Lang::Plain;
    }
    for part in cap.split(|c: char| c.is_whitespace() || c == '·' || c == '(' || c == ')' || c == ',') {
        let name = part.rsplit('/').next().unwrap_or(part);
        if name == "dockerfile" || name.starts_with(".env") {
            return Lang::Shell;
        }
        let Some((_, ext)) = name.rsplit_once('.') else { continue };
        let lang = match ext {
            "js" | "mjs" | "cjs" | "ts" | "tsx" | "jsx" | "mts" => Lang::Js,
            "py" => Lang::Py,
            "rs" => Lang::Rust,
            "go" => Lang::Go,
            "java" | "kt" | "kts" | "gradle" => Lang::Java,
            "sql" | "cql" => Lang::Sql,
            "sh" | "ps1" | "bash" | "env" | "ini" | "conf" | "properties" | "service" => Lang::Shell,
            "json" | "jsonc" => Lang::Json,
            "yml" | "yaml" => Lang::Yaml,
            "toml" => Lang::Toml,
            "html" | "vue" | "xml" | "svg" => Lang::Markup,
            "css" => Lang::Css,
            "md" | "txt" | "log" | "csv" => Lang::Plain,
            _ => continue,
        };
        return lang;
    }
    let named: &[(&str, Lang)] = &[
        ("powershell", Lang::Shell),
        ("terminal", Lang::Shell),
        ("shell", Lang::Shell),
        ("bash", Lang::Shell),
        ("cqlsh", Lang::Sql),
        ("postgresql", Lang::Sql),
        ("sql", Lang::Sql),
        ("typescript", Lang::Js),
        ("javascript", Lang::Js),
        ("jsx", Lang::Js),
        ("nestjs", Lang::Js),
        ("python", Lang::Py),
        ("rust", Lang::Rust),
        ("kotlin", Lang::Java),
        ("java", Lang::Java),
        ("toml", Lang::Toml),
        ("yaml", Lang::Yaml),
        ("json", Lang::Json),
        ("html", Lang::Markup),
        ("css", Lang::Css),
        ("npm", Lang::Shell),
        ("go", Lang::Go),
    ];
    let words: Vec<&str> = cap
        .split(|c: char| !c.is_alphanumeric())
        .filter(|w| !w.is_empty())
        .collect();
    for (w, lang) in named {
        if words.contains(w) {
            return *lang;
        }
    }
    sniff(code)
}

/// Guess the language from the code when the caption does not say.
fn sniff(code: &str) -> Lang {
    let has = |s: &str| code.contains(s);
    let starts = |s: &str| code.lines().any(|l| l.trim_start().starts_with(s));
    let t = code.trim_start();
    if (t.starts_with('{') || t.starts_with('[')) && has("\":") && !has(";") {
        return Lang::Json;
    }
    if starts("fn ") || starts("pub fn") || has("let mut ") || starts("impl ") || starts("use std") || has("println!") {
        return Lang::Rust;
    }
    if starts("package ") && has("func ") || starts("func ") || has(":= ") && has("fmt.") {
        return Lang::Go;
    }
    if has("Mono<") || has("Flux<") || has("public class ") || has("System.out") || has("@Override") || starts("public ") && has(";") || has("private final ") {
        return Lang::Java;
    }
    if starts("def ") || starts("class ") && has("):") || starts("from ") && has(" import ") || starts("import ") && !has(";") && !has(" from ") || has("print(") && !has(";") || has("self.") {
        return Lang::Py;
    }
    if has("=>") || starts("const ") || starts("let ") || starts("function ") || starts("export ") || has("console.") || starts("import ") && has(" from ") || has("require(") {
        return Lang::Js;
    }
    if code.lines().any(|l| l.trim_end().ends_with(';') && (l.contains(".replace(") || l.contains("//"))) {
        return Lang::Js;
    }
    if (starts(".") || starts("@media") || starts(":root")) && has("{") && has(";") {
        return Lang::Css;
    }
    let upper = code.to_uppercase();
    if (upper.contains("SELECT ") && upper.contains(" FROM ")) || upper.contains("CREATE TABLE") || upper.contains("INSERT INTO") || upper.contains("UPDATE ") && upper.contains(" SET ") {
        return Lang::Sql;
    }
    if t.starts_with('<') {
        return Lang::Markup;
    }
    const CMDS: &[&str] = &[
        "npm ", "npx ", "pnpm ", "yarn ", "cd ", "git ", "docker ", "kubectl ", "cargo ", "go ",
        "python ", "pip ", "node ", "curl ", "mvn ", "./", "$ ", "ssh ", "sudo ", "Set-", "Get-",
        "$env:", "uv ", "brew ", "apt ", "mkdir ", "psql ", "redis-cli", "pm2 ", "helm ", "make ",
    ];
    let lines: Vec<&str> = code.lines().map(str::trim_start).filter(|l| !l.is_empty()).collect();
    let cmd_lines = lines.iter().filter(|l| l.starts_with('#') || CMDS.iter().any(|c| l.starts_with(c))).count();
    let env_like = lines.iter().all(|l| l.starts_with('#') || l.split_once('=').is_some_and(|(k, _)| !k.is_empty() && k.chars().all(|c| c.is_ascii_uppercase() || c.is_ascii_digit() || c == '_')));
    if !lines.is_empty() && (env_like && lines.iter().any(|l| !l.starts_with('#')) || has("; do") || has("; then")) {
        return Lang::Shell;
    }
    if !lines.is_empty() && cmd_lines * 2 >= lines.len() && cmd_lines > lines.iter().filter(|l| l.starts_with('#')).count() {
        return Lang::Shell;
    }
    if lines.iter().filter(|l| l.contains(": ") || l.starts_with("- ")).count() * 2 > lines.len() && !has(";") && !has("(") {
        return Lang::Yaml;
    }
    Lang::Plain
}

fn esc(out: &mut String, s: &str) {
    for c in s.chars() {
        match c {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            _ => out.push(c),
        }
    }
}

fn span(out: &mut String, class: &str, s: &str) {
    if s.is_empty() {
        return;
    }
    out.push_str("<span class=\"tk-");
    out.push_str(class);
    out.push_str("\">");
    esc(out, s);
    out.push_str("</span>");
}

fn is_ident_start(c: char) -> bool {
    c.is_ascii_alphabetic() || c == '_' || c == '$'
}

fn is_ident(c: char) -> bool {
    c.is_ascii_alphanumeric() || c == '_' || c == '$'
}

/// Index just past a quoted string that starts at `i` (stops at end of line unless `multi`).
fn string_end(s: &[char], i: usize, q: char, multi: bool) -> usize {
    let mut j = i + 1;
    while j < s.len() {
        match s[j] {
            '\\' => j += 2,
            c if c == q => return j + 1,
            '\n' if !multi => return j,
            _ => j += 1,
        }
    }
    s.len()
}

/// C-like languages, Python and SQL.
fn code_tokens(src: &str, lang: Lang) -> String {
    let r = rules(lang);
    let s: Vec<char> = src.chars().collect();
    let text = |a: usize, b: usize| s[a..b.min(s.len())].iter().collect::<String>();
    let starts_at = |i: usize, p: &str| p.chars().enumerate().all(|(k, c)| s.get(i + k) == Some(&c));
    let mut out = String::with_capacity(src.len() * 2);
    let mut i = 0;
    let mut prev_sig = ' ';
    while i < s.len() {
        let c = s[i];
        if r.line.iter().any(|p| starts_at(i, p)) {
            let end = s[i..].iter().position(|&c| c == '\n').map_or(s.len(), |p| i + p);
            span(&mut out, "com", &text(i, end));
            i = end;
            continue;
        }
        if r.block && starts_at(i, "/*") {
            let end = (i + 2..s.len().saturating_sub(1))
                .find(|&k| s[k] == '*' && s[k + 1] == '/')
                .map_or(s.len(), |k| k + 2);
            span(&mut out, "com", &text(i, end));
            i = end;
            continue;
        }
        if lang == Lang::Py && (starts_at(i, "\"\"\"") || starts_at(i, "'''")) {
            let q: String = s[i..i + 3].iter().collect();
            let end = (i + 3..s.len()).find(|&k| starts_at(k, &q)).map_or(s.len(), |k| k + 3);
            span(&mut out, "str", &text(i, end));
            i = end;
            continue;
        }
        let rust_char = lang != Lang::Rust
            || (c == '\'' && (s.get(i + 2) == Some(&'\'') || s.get(i + 1) == Some(&'\\')));
        if c == '"' || (c == '\'' && rust_char) || (c == '`' && r.backtick) {
            let end = string_end(&s, i, c, c == '`');
            let mut tok = text(i, end);
            // Python/JS string prefixes were already emitted as identifiers; fine.
            let after = s[end.min(s.len())..].iter().find(|c| !c.is_whitespace());
            let class = if lang == Lang::Js && after == Some(&':') && prev_sig != '?' { "prop" } else { "str" };
            if tok.is_empty() {
                tok.push(c);
            }
            span(&mut out, class, &tok);
            i = end.max(i + 1);
            prev_sig = c;
            continue;
        }
        if c.is_ascii_digit() && !(i > 0 && is_ident(s[i - 1])) {
            let mut j = i + 1;
            while j < s.len() && (s[j].is_ascii_alphanumeric() || s[j] == '_' || (s[j] == '.' && s.get(j + 1).is_some_and(char::is_ascii_digit))) {
                j += 1;
            }
            span(&mut out, "num", &text(i, j));
            i = j;
            prev_sig = '0';
            continue;
        }
        if (c == '@' && lang != Lang::Sql) || (c == '#' && lang == Lang::Rust && s.get(i + 1).is_some_and(|&n| n == '[' || n == '!')) {
            let mut j = i + 1;
            if c == '#' {
                let close = s[i..].iter().position(|&x| x == ']').map_or(s.len(), |p| i + p + 1);
                span(&mut out, "fn", &text(i, close));
                i = close;
                continue;
            }
            while j < s.len() && (is_ident(s[j]) || s[j] == '.') {
                j += 1;
            }
            span(&mut out, "fn", &text(i, j));
            i = j;
            continue;
        }
        if is_ident_start(c) {
            let mut j = i + 1;
            while j < s.len() && is_ident(s[j]) {
                j += 1;
            }
            let word = text(i, j);
            let key = if r.ci { word.to_lowercase() } else { word.clone() };
            let next = s[j..].iter().find(|c| **c != ' ').copied();
            let after_dot = i > 0 && s[i - 1] == '.';
            let class = if !after_dot && r.ctrl.contains(&key.as_str()) {
                "ctl"
            } else if !after_dot && r.decl.contains(&key.as_str()) {
                "kw"
            } else if lang == Lang::Rust && next == Some('!') {
                "fn"
            } else if next == Some('(') || (lang == Lang::Js && next == Some('`')) {
                "fn"
            } else if r.types && word.starts_with(|c: char| c.is_ascii_uppercase()) && word.chars().any(|c| c.is_ascii_lowercase()) {
                "type"
            } else if next == Some(':') && (lang == Lang::Css || lang == Lang::Js && matches!(prev_sig, '{' | ',' | '\n')) {
                "prop"
            } else {
                ""
            };
            if class.is_empty() {
                esc(&mut out, &word);
            } else {
                span(&mut out, class, &word);
            }
            i = j;
            prev_sig = 'a';
            continue;
        }
        if !c.is_whitespace() || c == '\n' {
            prev_sig = c;
        }
        let mut b = [0; 4];
        esc(&mut out, c.encode_utf8(&mut b));
        i += 1;
    }
    out
}

/// Shell / PowerShell / Dockerfile / env files: commands, flags, variables, strings, comments.
fn shell_tokens(src: &str) -> String {
    let mut out = String::with_capacity(src.len() * 2);
    for (n, line) in src.split('\n').enumerate() {
        if n > 0 {
            out.push('\n');
        }
        let s: Vec<char> = line.chars().collect();
        let text = |a: usize, b: usize| s[a..b].iter().collect::<String>();
        let mut i = 0;
        let mut expect_cmd = true;
        // KEY=value lines (env files, ini): key gets the property colour.
        let trimmed = line.trim_start();
        if let Some(eq) = trimmed.find('=') {
            let key = &trimmed[..eq];
            if !key.is_empty() && key.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '.' || c == '-') && !trimmed.starts_with('#') {
                let indent = line.len() - trimmed.len();
                out.push_str(&line[..indent]);
                span(&mut out, "prop", key);
                out.push('=');
                esc(&mut out, &trimmed[eq + 1..]);
                continue;
            }
        }
        if trimmed.starts_with('[') && trimmed.ends_with(']') {
            span(&mut out, "type", line);
            continue;
        }
        while i < s.len() {
            let c = s[i];
            if c == '#' && (i == 0 || s[i - 1].is_whitespace()) {
                span(&mut out, "com", &text(i, s.len()));
                break;
            }
            if c == '"' || c == '\'' {
                let end = string_end(&s, i, c, false).min(s.len());
                span(&mut out, "str", &text(i, end.max(i + 1)));
                i = end.max(i + 1);
                expect_cmd = false;
                continue;
            }
            if c == '$' {
                let mut j = i + 1;
                if s.get(j) == Some(&'{') || s.get(j) == Some(&'(') {
                    esc(&mut out, "$");
                    i += 1;
                    continue;
                }
                while j < s.len() && (is_ident(s[j]) || s[j] == ':') {
                    j += 1;
                }
                if j == i + 1 {
                    // a prompt like "$ npm install"
                    esc(&mut out, "$");
                    i += 1;
                    continue;
                }
                span(&mut out, "var", &text(i, j));
                i = j;
                expect_cmd = false;
                continue;
            }
            if c == '|' || c == ';' || c == '&' || c == '(' {
                esc(&mut out, &c.to_string());
                i += 1;
                expect_cmd = true;
                continue;
            }
            if c.is_whitespace() {
                out.push(c);
                i += 1;
                continue;
            }
            let mut j = i;
            while j < s.len() && !s[j].is_whitespace() && !matches!(s[j], '|' | ';' | '"' | '\'' | '(' | ')') && !(s[j] == '$' && j > i) {
                j += 1;
            }
            let word = text(i, j.max(i + 1));
            let j = j.max(i + 1);
            if SHELL_KW.contains(&word.as_str()) {
                span(&mut out, "ctl", &word);
                expect_cmd = !matches!(word.as_str(), "in" | "export" | "return" | "exit");
            } else if expect_cmd && word.chars().next().is_some_and(|c| c.is_alphanumeric() || c == '.' || c == '/' || c == '_') {
                span(&mut out, "fn", &word);
                expect_cmd = false;
            } else if word.starts_with('-') && word.len() > 1 && !word[1..].starts_with(|c: char| c.is_ascii_digit()) {
                span(&mut out, "kw", &word);
            } else if word.chars().all(|c| c.is_ascii_digit() || c == '.') {
                span(&mut out, "num", &word);
            } else {
                esc(&mut out, &word);
            }
            i = j;
        }
    }
    out
}

/// JSON, YAML and TOML: keys, strings, numbers, literals, comments.
fn data_tokens(src: &str, lang: Lang) -> String {
    let mut out = String::with_capacity(src.len() * 2);
    for (n, line) in src.split('\n').enumerate() {
        if n > 0 {
            out.push('\n');
        }
        let s: Vec<char> = line.chars().collect();
        let text = |a: usize, b: usize| s[a..b].iter().collect::<String>();
        let trimmed = line.trim_start();
        let indent = s.len() - trimmed.chars().count();
        out.push_str(&text(0, indent));
        let mut i = indent;
        if lang == Lang::Toml && trimmed.starts_with('[') {
            let end = s.iter().rposition(|&c| c == ']').map_or(s.len(), |p| p + 1);
            span(&mut out, "type", &text(i, end));
            i = end;
        } else if lang != Lang::Json && !trimmed.starts_with('#') {
            // bare key before ':' (YAML) or '=' (TOML)
            let sep = if lang == Lang::Yaml { ':' } else { '=' };
            let start = if trimmed.starts_with("- ") { i + 2 } else { i };
            if let Some(p) = s[start..].iter().position(|&c| c == sep) {
                let key = text(start, start + p);
                if !key.trim().is_empty() && !key.contains(['"', '\'', ' ', '{', '(']) || key.trim_end().len() < key.len() && !key.trim().contains(' ') {
                    out.push_str(&text(i, start));
                    span(&mut out, "prop", &key);
                    i = start + p;
                }
            }
        }
        while i < s.len() {
            let c = s[i];
            let comment = (lang != Lang::Json && c == '#') || (lang == Lang::Json && c == '/' && s.get(i + 1) == Some(&'/'));
            if comment && (i == 0 || s[i - 1].is_whitespace()) {
                span(&mut out, "com", &text(i, s.len()));
                break;
            }
            if c == '"' || (c == '\'' && lang != Lang::Json) {
                let end = string_end(&s, i, c, false).min(s.len()).max(i + 1);
                let after = s[end..].iter().find(|c| !c.is_whitespace());
                let class = if lang == Lang::Json && after == Some(&':') { "prop" } else { "str" };
                span(&mut out, class, &text(i, end));
                i = end;
                continue;
            }
            if c.is_ascii_digit() || (c == '-' && s.get(i + 1).is_some_and(char::is_ascii_digit)) {
                let mut j = i + 1;
                while j < s.len() && (s[j].is_ascii_alphanumeric() || matches!(s[j], '.' | '_' | ':' | '-')) {
                    j += 1;
                }
                span(&mut out, "num", &text(i, j));
                i = j;
                continue;
            }
            if c.is_ascii_alphabetic() {
                let mut j = i + 1;
                while j < s.len() && is_ident(s[j]) {
                    j += 1;
                }
                let w = text(i, j);
                if matches!(w.as_str(), "true" | "false" | "null" | "yes" | "no" | "on" | "off") {
                    span(&mut out, "kw", &w);
                } else {
                    esc(&mut out, &w);
                }
                i = j;
                continue;
            }
            esc(&mut out, &c.to_string());
            i += 1;
        }
    }
    out
}

/// HTML / Vue / XML: tags, attributes, strings, comments.
fn markup_tokens(src: &str) -> String {
    let s: Vec<char> = src.chars().collect();
    let text = |a: usize, b: usize| s[a..b.min(s.len())].iter().collect::<String>();
    let starts_at = |i: usize, p: &str| p.chars().enumerate().all(|(k, c)| s.get(i + k) == Some(&c));
    let mut out = String::with_capacity(src.len() * 2);
    let mut i = 0;
    while i < s.len() {
        if starts_at(i, "<!--") {
            let end = (i..s.len()).find(|&k| starts_at(k, "-->")).map_or(s.len(), |k| k + 3);
            span(&mut out, "com", &text(i, end));
            i = end;
            continue;
        }
        let c = s[i];
        if c == '<' && s.get(i + 1).is_some_and(|&n| n.is_ascii_alphabetic() || n == '/' || n == '!') {
            esc(&mut out, "<");
            i += 1;
            if s[i] == '/' {
                esc(&mut out, "/");
                i += 1;
            }
            let mut j = i;
            while j < s.len() && (s[j].is_ascii_alphanumeric() || matches!(s[j], '-' | ':' | '.' | '!')) {
                j += 1;
            }
            span(&mut out, "kw", &text(i, j));
            i = j;
            while i < s.len() && s[i] != '>' {
                let c = s[i];
                if c == '"' || c == '\'' {
                    let end = string_end(&s, i, c, true);
                    span(&mut out, "str", &text(i, end));
                    i = end;
                } else if c.is_ascii_alphabetic() || matches!(c, '@' | ':' | '#' | 'v') {
                    let mut j = i + 1;
                    while j < s.len() && !s[j].is_whitespace() && !matches!(s[j], '=' | '>' | '/') {
                        j += 1;
                    }
                    span(&mut out, "prop", &text(i, j));
                    i = j;
                } else {
                    esc(&mut out, &c.to_string());
                    i += 1;
                }
            }
            continue;
        }
        esc(&mut out, &c.to_string());
        i += 1;
    }
    out
}

pub fn highlight(code: &str, lang: Lang) -> String {
    match lang {
        Lang::Plain => {
            let mut out = String::new();
            esc(&mut out, code);
            out
        }
        Lang::Shell => shell_tokens(code),
        Lang::Json | Lang::Yaml | Lang::Toml => data_tokens(code, lang),
        Lang::Markup => markup_tokens(code),
        _ => code_tokens(code, lang),
    }
}

/// Highlight every `<pre><code>` block in a lesson, using the nearest caption before it.
pub fn apply(html: &str) -> String {
    let mut out = String::with_capacity(html.len() * 2);
    let mut rest = html;
    while let Some((before, after)) = rest.split_once("<pre><code>") {
        let Some((code, tail)) = after.split_once("</code></pre>") else { break };
        let caption = before
            .rsplit_once("<figcaption")
            .and_then(|(_, c)| c.split_once('>'))
            .map_or("", |(_, c)| c.split("</figcaption>").next().unwrap_or(""));
        let caption = caption.split(" · <a download").next().unwrap_or(caption);
        let source = html_escape::decode_html_entities(code);
        let lang = detect(&html_escape::decode_html_entities(caption), &source);
        out.push_str(before);
        out.push_str(&format!("<pre><code data-lang=\"{}\">", format!("{lang:?}").to_lowercase()));
        out.push_str(&highlight(&source, lang));
        out.push_str("</code></pre>");
        rest = tail;
    }
    out.push_str(rest);
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    fn strip(html: &str) -> String {
        let mut t = String::new();
        let mut tag = false;
        for c in html.chars() {
            match c {
                '<' => tag = true,
                '>' if tag => tag = false,
                _ if !tag => t.push(c),
                _ => {}
            }
        }
        html_escape::decode_html_entities(&t).into_owned()
    }

    #[test]
    fn text_is_unchanged_for_every_language() {
        let samples = [
            "const f = (a) => `x ${a}`; // hi <b>\nif (a < 3 && b > 2) { g(\"s\\\"q\"); }",
            "def f(x):\n    \"\"\"doc\"\"\"\n    return x['k'] # c & d",
            "fn main() { let s: &'static str = \"a\"; println!(\"{s}\"); let c = 'x'; }",
            "npm run build && $env:X = \"1\" # done\ncurl -X POST localhost:3000 | jq .",
            "{\n  \"a\": [1, true, null], // c\n  \"b\": \"<x>\"\n}",
            "SELECT id, name FROM users WHERE id = 1; -- c",
            "<template><div v-if=\"a < b\" class='x'>hi</div><!-- c --></template>",
        ];
        for (code, lang) in samples.iter().zip([Lang::Js, Lang::Py, Lang::Rust, Lang::Shell, Lang::Json, Lang::Sql, Lang::Markup]) {
            assert_eq!(strip(&highlight(code, lang)), *code, "{lang:?}");
        }
    }

    #[test]
    fn detects_common_captions() {
        assert_eq!(detect("01-basics/04-functions.js", ""), Lang::Js);
        assert_eq!(detect("PowerShell · รันจาก courses/x", ""), Lang::Shell);
        assert_eq!(detect("ผลจริง · 03_factoring", "def x"), Lang::Plain);
        assert_eq!(detect("ตัวอย่างเฉลย", "def f(x):\n    return x"), Lang::Py);
        assert_eq!(detect("เฉลย · app/page.tsx", ""), Lang::Js);
    }

    #[test]
    fn colours_keywords_functions_and_strings() {
        let h = highlight("function add(a, b) { return a + b; } // c", Lang::Js);
        assert!(h.contains(r#"<span class="tk-kw">function</span>"#));
        assert!(h.contains(r#"<span class="tk-fn">add</span>"#));
        assert!(h.contains(r#"<span class="tk-ctl">return</span>"#));
        assert!(h.contains(r#"<span class="tk-com">// c</span>"#));
    }
}

#[cfg(test)]
mod report {
    /// `cargo test report -- --ignored --nocapture`: language per block across the library.
    #[test]
    #[ignore]
    fn languages_in_library() {
        let lib: serde_json::Value = serde_json::from_str(include_str!("../content/library.json")).unwrap();
        let mut counts = std::collections::BTreeMap::new();
        for l in lib["lessons"].as_array().unwrap() {
            let h = crate::highlight::apply(l["html"].as_str().unwrap());
            for part in h.split("data-lang=\"").skip(1) {
                let lang = part.split('"').next().unwrap().to_string();
                *counts.entry(lang.clone()).or_insert(0) += 1;
                if std::env::var("SHOW").ok().as_deref() == Some(lang.as_str()) {
                    let code = part.split_once('>').unwrap().1.split("</code>").next().unwrap();
                    println!("--- {}\n{}", l["id"], &code.chars().take(160).collect::<String>());
                }
            }
        }
        println!("{counts:?}");
    }
}
