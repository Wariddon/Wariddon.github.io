use aes_gcm::{Aes256Gcm, KeyInit, Nonce, aead::Aead};
use axum::{
    Form, Router,
    extract::{DefaultBodyLimit, Query, Request, State},
    http::{HeaderMap, StatusCode, header},
    middleware::{self, Next},
    response::{Html, IntoResponse, Redirect, Response},
    routing::{get, post},
};
use chrono::{Local, NaiveDate};
use serde::{Deserialize, Serialize};
use std::{
    collections::HashMap,
    fs,
    io::{self, Write},
    path::{Path, PathBuf},
    sync::{Arc, Mutex},
    time::{Duration, Instant},
};
use tempfile::NamedTempFile;

const ADDR: &str = "127.0.0.1:39143";
const ORIGIN: &str = "http://127.0.0.1:39143";
const SESSION_AGE: Duration = Duration::from_secs(900);
const SALT_LEN: usize = 16;
type Key = [u8; 32];
type Shared = Arc<Mutex<Journal>>;
type Params = HashMap<String, String>;
type Error = (StatusCode, &'static str);

#[derive(Serialize, Deserialize)]
struct Entry {
    id: String,
    date: String,
    work: String,
    done: bool,
}

struct Session {
    key: Key,
    last_used: Instant,
}
struct Journal {
    file: PathBuf,
    sessions: HashMap<String, Session>,
    failures: Vec<Instant>,
}

fn vault_path() -> io::Result<PathBuf> {
    let root = std::env::var_os("LOCALAPPDATA")
        .ok_or_else(|| io::Error::other("LOCALAPPDATA unavailable"))?;
    Ok(PathBuf::from(root)
        .join("Wariddon")
        .join("ToDo")
        .join("journal.v1"))
}

fn random<const N: usize>() -> io::Result<[u8; N]> {
    let mut buf = [0; N];
    getrandom::fill(&mut buf).map_err(|_| io::Error::other("Random source unavailable"))?;
    Ok(buf)
}
fn identifier() -> io::Result<String> {
    Ok(random::<32>()?.iter().map(|b| format!("{b:02x}")).collect())
}
fn derive(pin: &str, salt: &[u8]) -> Key {
    let mut key = [0; 32];
    pbkdf2::pbkdf2_hmac::<sha2::Sha256>(pin.as_bytes(), salt, 600_000, &mut key);
    key
}
fn encrypt(
    file: &Path,
    key: &Key,
    salt: &[u8],
    entries: &[Entry],
    initial: bool,
) -> io::Result<()> {
    let nonce = random::<12>()?;
    let ciphertext = Aes256Gcm::new(key.into())
        .encrypt(
            Nonce::from_slice(&nonce),
            serde_json::to_vec(entries)?.as_slice(),
        )
        .map_err(|_| io::Error::other("Encryption failed"))?;
    let mut temp = NamedTempFile::new_in(file.parent().unwrap())?;
    temp.write_all(salt)?;
    temp.write_all(&nonce)?;
    temp.write_all(&ciphertext)?;
    temp.as_file().sync_all()?;
    if initial {
        temp.persist_noclobber(file)?;
    } else {
        temp.persist(file)?;
    }
    Ok(())
}
fn decrypt(data: &[u8], key: &Key) -> Result<Vec<Entry>, Error> {
    if data.len() < SALT_LEN + 12 + 16 {
        return Err(storage());
    }
    let plain = Aes256Gcm::new(key.into())
        .decrypt(
            Nonce::from_slice(&data[SALT_LEN..SALT_LEN + 12]),
            &data[SALT_LEN + 12..],
        )
        .map_err(|_| {
            (
                StatusCode::UNAUTHORIZED,
                "Could not unlock the journal. Go back and try again.",
            )
        })?;
    serde_json::from_slice(&plain).map_err(|_| storage())
}
fn storage() -> Error {
    (
        StatusCode::INTERNAL_SERVER_ERROR,
        "The journal could not be read or saved.",
    )
}
pub fn initialize() -> io::Result<()> {
    let path = vault_path()?;
    if path.exists() {
        return Err(io::Error::new(
            io::ErrorKind::AlreadyExists,
            "Journal already initialized",
        ));
    }
    let mut pin = String::new();
    io::stdin().read_line(&mut pin)?;
    let pin = pin.trim();
    if pin.len() < 8 || pin.len() > 64 || !pin.bytes().all(|b| b.is_ascii_digit()) {
        return Err(io::Error::other(
            "Expected a numeric PIN of 8 to 64 digits on stdin",
        ));
    }
    fs::create_dir_all(path.parent().unwrap())?;
    let salt = random::<SALT_LEN>()?;
    encrypt(&path, &derive(pin, &salt), &salt, &[], true)
}
fn cookie<'a>(headers: &'a HeaderMap, name: &str) -> Option<&'a str> {
    headers
        .get(header::COOKIE)?
        .to_str()
        .ok()?
        .split(';')
        .map(str::trim)
        .filter_map(|s| s.split_once('='))
        .find(|(k, _)| *k == name)
        .map(|(_, v)| v)
}
impl Journal {
    fn key(&mut self, headers: &HeaderMap) -> Option<Key> {
        self.sessions
            .retain(|_, s| s.last_used.elapsed() < SESSION_AGE);
        let session = self.sessions.get_mut(cookie(headers, "wr_journal")?)?;
        session.last_used = Instant::now();
        Some(session.key)
    }
}
async fn protect(req: Request, next: Next) -> Response {
    let h = req.headers();
    let mut response = if h.get(header::HOST).and_then(|v| v.to_str().ok()) != Some(ADDR)
        || (req.method() == axum::http::Method::POST
            && h.get(header::ORIGIN).and_then(|v| v.to_str().ok()) != Some(ORIGIN))
    {
        StatusCode::FORBIDDEN.into_response()
    } else {
        next.run(req).await
    };
    let h = response.headers_mut();
    h.insert(header::CACHE_CONTROL, "no-store".parse().unwrap());
    h.insert(header::CONTENT_SECURITY_POLICY,"default-src 'none'; style-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'".parse().unwrap());
    h.insert(header::REFERRER_POLICY, "same-origin".parse().unwrap());
    response
}
fn page(body: String, light: bool, unlocked: bool) -> Html<String> {
    let theme = if light { "light" } else { "dark" };
    let home = if light {
        "index-light.html"
    } else {
        "index.html"
    };
    let lock = if unlocked {
        r#"<form method="post" action="/lock"><button>Lock journal</button></form>"#
    } else {
        ""
    };
    Html(format!(
        r#"<!doctype html><html lang="en" data-theme="{theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>To-do List | Wariddon</title><link rel="stylesheet" href="/todo.css"></head><body class="private-journal"><header><a href="https://wariddon.github.io/{home}">Wariddon · Portfolio</a>{lock}</header><main class="journal"><h1>To-do List</h1>{body}</main></body></html>"#
    ))
}
fn credential_redirect(token: &str, seconds: u32) -> Response {
    let mut r = Redirect::to("/").into_response();
    r.headers_mut().append(
        header::SET_COOKIE,
        format!("wr_journal={token}; HttpOnly; SameSite=Strict; Path=/; Max-Age={seconds}")
            .parse()
            .unwrap(),
    );
    r
}
#[derive(Deserialize)]
struct Login {
    pin: String,
}
async fn unlock(State(shared): State<Shared>, Form(form): Form<Login>) -> Result<Response, Error> {
    let mut state = shared.lock().map_err(|_| storage())?;
    state
        .failures
        .retain(|t| t.elapsed() < Duration::from_secs(300));
    if state.failures.len() >= 5 {
        return Err((StatusCode::TOO_MANY_REQUESTS, "Try again in five minutes."));
    }
    let data = fs::read(&state.file).map_err(|_| storage())?;
    let key = derive(&form.pin, data.get(..SALT_LEN).ok_or_else(storage)?);
    if let Err(e) = decrypt(&data, &key) {
        state.failures.push(Instant::now());
        return Err(e);
    }
    state.failures.clear();
    state
        .sessions
        .retain(|_, s| s.last_used.elapsed() < SESSION_AGE);
    let token = identifier().map_err(|_| storage())?;
    state.sessions.insert(
        token.clone(),
        Session {
            key,
            last_used: Instant::now(),
        },
    );
    Ok(credential_redirect(&token, 900))
}
async fn lock(State(shared): State<Shared>, h: HeaderMap) -> Result<Response, Error> {
    if let Some(t) = cookie(&h, "wr_journal") {
        shared.lock().map_err(|_| storage())?.sessions.remove(t);
    }
    Ok(credential_redirect("", 0))
}
fn valid_date(s: &str) -> bool {
    s.len() == 10 && NaiveDate::parse_from_str(s, "%Y-%m-%d").is_ok_and(|d| d.to_string() == s)
}
async fn read(
    State(shared): State<Shared>,
    h: HeaderMap,
    Query(q): Query<Params>,
) -> Result<Response, Error> {
    let light = q
        .get("theme")
        .map(|v| v == "light")
        .unwrap_or(cookie(&h, "wr_theme") == Some("light"));
    let mut state = shared.lock().map_err(|_| storage())?;
    let view = if let Some(key) = state.key(&h) {
        let today = Local::now().date_naive().to_string();
        let month = q.get("month").map(String::as_str).unwrap_or(&today[..7]);
        if !valid_date(&format!("{month}-01")) {
            return Err((StatusCode::BAD_REQUEST, "Choose a valid month."));
        }
        let mut entries = decrypt(&fs::read(&state.file).map_err(|_| storage())?, &key)?;
        entries.retain(|e| e.date.starts_with(month));
        entries.reverse();
        entries.sort_by(|a, b| b.date.cmp(&a.date));
        let mut list = String::new();
        for e in entries {
            let date = html_escape::encode_text(&e.date);
            let work = html_escape::encode_text(&e.work);
            let status = if e.done { "Done" } else { "To do" };
            let update = if e.done {
                String::new()
            } else {
                format!(
                    r#"<form method="post" action="/done"><input type="hidden" name="id" value="{}"><button>Mark done today</button></form>"#,
                    e.id
                )
            };
            list.push_str(&format!(
                r#"<li><time datetime="{date}">{date}</time> · {status}<p>{work}</p>{update}</li>"#
            ));
        }
        if list.is_empty() {
            list = "<li>No entries for this month.</li>".to_owned();
        }
        let form_id = identifier().map_err(|_| storage())?;
        let message = if q.contains_key("saved") {
            "<p role=\"status\">Entry saved.</p>"
        } else {
            ""
        };
        page(
            format!(
                r#"<div class="columns"><section><h2>Log work</h2><form method="post" class="editor" action="/save">
<input type="hidden" name="id" value="{form_id}"><label>Work <textarea name="work" required maxlength="4000" rows="4"></textarea></label>
<label>Status <select name="status"><option value="done">Done</option><option value="todo">To do</option></select></label>
<label>Work date <input type="date" name="date" aria-describedby="date-help"></label><small id="date-help">Leave blank to use today when saving. Today is {today}.</small>
<div><button>Save entry</button></div></form></section>
<section><h2>Monthly log</h2><form class="row" action="/" method="get"><label>Month <input type="month" required name="month" value="{month}"></label><button>View month</button></form>{message}<ul class="log">{list}</ul></section></div>"#
            ),
            light,
            true,
        )
    } else {
        page(r#"<form class="editor unlock" method="post" action="/unlock"><label>PIN <input type="password" name="pin" inputmode="numeric" maxlength="64" required autocomplete="current-password" autofocus></label><div><button>Unlock journal</button></div></form>"#.into(),light,false)
    };
    let mut res = view.into_response();
    if q.contains_key("theme") {
        res.headers_mut().append(
            header::SET_COOKIE,
            format!(
                "wr_theme={}; SameSite=Strict; Path=/; HttpOnly",
                if light { "light" } else { "dark" }
            )
            .parse()
            .unwrap(),
        );
    }
    Ok(res)
}
#[derive(Deserialize)]
struct EntryForm {
    id: String,
    work: String,
    date: String,
    status: String,
}
#[derive(Deserialize)]
struct Done {
    id: String,
}
fn change(
    shared: &Shared,
    h: &HeaderMap,
    f: impl FnOnce(&mut Vec<Entry>) -> Result<String, Error>,
) -> Result<Response, Error> {
    let mut state = shared.lock().map_err(|_| storage())?;
    let Some(key) = state.key(h) else {
        return Ok(Redirect::to("/").into_response());
    };
    let raw = fs::read(&state.file).map_err(|_| storage())?;
    let mut entries = decrypt(&raw, &key)?;
    let date = f(&mut entries)?;
    encrypt(&state.file, &key, &raw[..SALT_LEN], &entries, false).map_err(|_| storage())?;
    Ok(Redirect::to(&format!("/?month={}&saved=1", &date[..7])).into_response())
}
async fn save(
    State(shared): State<Shared>,
    h: HeaderMap,
    Form(form): Form<EntryForm>,
) -> Result<Response, Error> {
    change(&shared, &h, |entries| {
        let work = form.work.trim();
        let date = if form.date.is_empty() {
            Local::now().date_naive().to_string()
        } else {
            form.date
        };
        if form.id.len() != 64
            || !form.id.bytes().all(|b| b.is_ascii_hexdigit())
            || work.is_empty()
            || work.chars().count() > 4000
            || !valid_date(&date)
            || !matches!(form.status.as_str(), "done" | "todo")
        {
            return Err((
                StatusCode::BAD_REQUEST,
                "Check the work description, date and status.",
            ));
        }
        if let Some(existing) = entries.iter().find(|e| e.id == form.id) {
            return Ok(existing.date.clone());
        }
        entries.push(Entry {
            id: form.id,
            date: date.clone(),
            work: work.into(),
            done: form.status == "done",
        });
        Ok(date)
    })
}
async fn done(
    State(shared): State<Shared>,
    h: HeaderMap,
    Form(form): Form<Done>,
) -> Result<Response, Error> {
    change(&shared, &h, |entries| {
        let e = entries
            .iter_mut()
            .find(|e| e.id == form.id)
            .ok_or((StatusCode::NOT_FOUND, "Entry not found."))?;
        if !e.done {
            e.done = true;
            e.date = Local::now().date_naive().to_string();
        }
        Ok(e.date.clone())
    })
}
pub async fn serve() -> io::Result<()> {
    let file = vault_path()?;
    if !file.is_file() {
        return Err(io::Error::other("Initialize the journal before starting."));
    }
    let app = Router::new()
        .route("/", get(read))
        .route("/unlock", post(unlock))
        .route("/lock", post(lock))
        .route("/save", post(save))
        .route("/done", post(done))
        .route(
            "/todo.css",
            get(|| async {
                (
                    [(header::CONTENT_TYPE, "text/css")],
                    include_str!("../../todo.css"),
                )
            }),
        )
        .layer(DefaultBodyLimit::max(64 * 1024))
        .layer(middleware::from_fn(protect))
        .with_state(Arc::new(Mutex::new(Journal {
            file,
            sessions: HashMap::new(),
            failures: Vec::new(),
        })));
    axum::serve(tokio::net::TcpListener::bind(ADDR).await?, app).await
}
