use leptos::prelude::*;
use percent_encoding::{NON_ALPHANUMERIC, utf8_percent_encode};
use serde::Deserialize;
use std::sync::LazyLock;
#[derive(Deserialize)]
struct Lesson {
    id: String,
    shelf: usize,
    html: String,
}
#[derive(Deserialize)]
struct Library {
    shelves: Vec<String>,
    lessons: Vec<Lesson>,
    /// Newest topics first: shown as "Recently added" and marked New in the topic list.
    #[serde(default)]
    recent: Vec<Recent>,
}
#[derive(Deserialize)]
struct Recent {
    shelf: usize,
    /// ISO date, e.g. 2026-12-04.
    date: String,
}

/// `2026-12-04` → `4 Dec 2026`.
fn short_date(iso: &str) -> String {
    const MONTHS: [&str; 12] = [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ];
    let mut parts = iso.split('-').map(|p| p.parse::<usize>().unwrap_or(0));
    let (y, m, d) = (
        parts.next().unwrap_or(0),
        parts.next().unwrap_or(0),
        parts.next().unwrap_or(0),
    );
    let month = MONTHS.get(m.wrapping_sub(1)).copied().unwrap_or("");
    format!("{d} {month} {y}")
}
static LIBRARY: LazyLock<Library> =
    LazyLock::new(|| serde_json::from_str(include_str!("../content/library.json")).unwrap());

// Keep code downloads available as native links in the static edition.
fn downloads(html: &str) -> String {
    let mut result = String::new();
    let mut rest = html;
    while let Some((before, figure)) = rest.split_once("data-filename=\"") {
        let filename = figure.split('"').next().unwrap();
        let (caption, tail) = figure.split_once("</figcaption>").unwrap();
        let code = tail
            .split_once("<pre><code>")
            .unwrap()
            .1
            .split_once("</code>")
            .unwrap()
            .0;
        let source = html_escape::decode_html_entities(code);
        let bytes = utf8_percent_encode(&source, NON_ALPHANUMERIC);
        result.push_str(&format!(r#"{before}data-filename="{caption} · <a download="{filename}" href="data:text/plain;charset=utf-8,{bytes}%0A">ดาวน์โหลด {filename}</a></figcaption>"#));
        rest = tail;
    }
    result.push_str(rest);
    result
}

/// Text between `begin` and the next `end`, with HTML entities decoded.
fn field(html: &str, begin: &str, end: char) -> String {
    let raw = html
        .split_once(begin)
        .map_or("", |(_, rest)| rest.split_once(end).map_or("", |x| x.0));
    html_escape::decode_html_entities(raw).into_owned()
}

/// Visible text of an HTML fragment on one lowercase line.
fn plain(html: &str) -> String {
    let mut text = String::with_capacity(html.len());
    let mut in_tag = false;
    for c in html.chars() {
        match c {
            '<' => {
                in_tag = true;
                text.push(' ');
            }
            '>' if in_tag => in_tag = false,
            _ if !in_tag => text.push(c),
            _ => {}
        }
    }
    let decoded = html_escape::decode_html_entities(&text);
    decoded
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
        .to_lowercase()
}

/// Lessons in page order: topic by topic, then lesson order inside a topic.
fn ordered(library: &Library) -> impl Iterator<Item = (usize, usize, &Lesson)> {
    (0..library.shelves.len()).flat_map(move |i| {
        library
            .lessons
            .iter()
            .filter(move |row| row.shelf == i)
            .enumerate()
            .map(move |(j, lesson)| (i, j, lesson))
    })
}

/// `assets/search/index.txt`, read by the Rust/Wasm search in the browser.
/// One line per lesson: `id \t title, topic and keywords \t lesson text`.
pub fn search_index() -> String {
    let library = &*LIBRARY;
    let mut index = String::new();
    for (i, _, lesson) in ordered(library) {
        let en = field(&lesson.html, r#"<strong lang="en">"#, '<');
        let th = field(
            &lesson.html,
            r#"<span class="lesson-subtitle" lang="th">"#,
            '<',
        );
        let terms = field(&lesson.html, "data-terms=\"", '"');
        let head = format!("{en} {th} {terms} {}", library.shelves[i]);
        let head = head.split_whitespace().collect::<Vec<_>>().join(" ");
        index.push_str(&format!(
            "{}\t{}\t{}\n",
            lesson.id,
            head.to_lowercase(),
            plain(&lesson.html)
        ));
    }
    index
}

fn search_form(query: &str, total: usize) -> String {
    let placeholder = "Search · ค้นหาบทเรียน";
    view! {
        <form class="lesson-search" role="search" method="get" action="workspace.html">
            <label class="visually-hidden" for="lesson-search">"Search lessons"</label>
            <div class="lesson-search-field">
                <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path d="M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13z M15.3 15.3 20 20"/></svg>
                <input id="lesson-search" type="search" name="q" value=query.to_string() placeholder=placeholder
                    autocomplete="off" spellcheck="false" aria-describedby="search-status"/>
                <button type="submit">"Search"</button>
            </div>
            <div class="ws-search-tools">
                <label><input type="checkbox" name="full" value="1" id="ws-full"/>"Search lesson text and code"</label>
                <button type="button" id="ws-reset" hidden>"Clear filters"</button>
            </div>
            <p id="search-status" class="search-status" role="status" aria-live="polite">
                {format!("{total} lessons · Search in English or Thai")}
            </p>
        </form>
    }
    .to_html()
}

/// Topics shown under "Courses & interview prep", in directory order.
const TOPIC_INTROS: &[&str] = &[
    "ค่า null กับเลขศูนย์อาจทำให้โปรแกรมตัดสินใจคนละทาง ลองไล่จากความหมายของข้อมูล ไปถึงจุดที่ควรจัดการข้อผิดพลาดและวิธีเก็บเงินกับเวลา",
    "เริ่มจากคำถามว่าต้องค้น เพิ่ม หรือตรวจค่าซ้ำบ่อยที่สุด คำตอบจะช่วยเลือกโครงสร้างข้อมูล ก่อนขยับไปค้นข้อมูลที่เรียงแล้วและสำรวจ Tree กับ Graph",
    "เมื่อลองเขียนเงื่อนไขเดียวกันในหลายภาษา สิ่งที่ต่างกันคือชนิดข้อมูล วิธีรัน และวิธีทดสอบ ตัวอย่างในหัวข้อนี้พาเห็นความต่างเหล่านั้นผ่านงานเล็ก ๆ",
    "เมื่อแอปช้าหรือมองไม่เห็นอุปกรณ์ ให้ตามเส้นทางตั้งแต่ process ไปถึงทรัพยากรของเครื่อง แล้วใช้สิ่งที่วัดได้แยกสาเหตุ",
    "ตามการกรอกฟอร์มหนึ่งครั้งตั้งแต่กดแป้นพิมพ์ ผ่านการตรวจข้อมูล จนถึงการบันทึก จะเห็นว่าข้อผิดพลาดที่หน้าเว็บกับการส่งคำขอซ้ำต้องจัดการคนละจุด",
    "เริ่มที่สัญญาระหว่างผู้เรียกกับ API ทั้ง method, status และข้อมูลที่ต้องส่ง แล้วค่อยเปรียบเทียบว่า REST, GraphQL หรือ gRPC เหมาะกับสัญญาแบบไหน",
    "ก่อนแก้ SQL ให้ระบุก่อนว่าหนึ่งแถวแทนอะไร หลักเดียวกันช่วยอธิบายทั้งแถวที่เพิ่มหลัง JOIN งานที่รันซ้อน และข้อมูลเก่าที่ต้องอ่านย้อนหลัง",
    "การแยก service เปลี่ยนทั้งขอบเขตข้อมูลและวิธีส่งงาน ลองตามคำขอข้ามส่วนต่าง ๆ เพื่อดูว่าแต่ละส่วนรับผิดชอบอะไร",
    "ตามการเปลี่ยนโค้ดจาก diff ในเครื่องไปถึง commit ที่ใช้งานจริง แต่ละช่วงมีหลักฐานให้ตรวจว่าของที่ปล่อยตรงกับของที่ทีมทดสอบ",
    "เลือกขอบเขตทดสอบจากอาการที่ต้องการจับ แล้วใช้ผลจากแต่ละ environment ช่วยแยกว่าโค้ด ข้อมูล หรือการตั้งค่าต่างกันตรงไหน",
    "การยืนยันตัวตนเป็นเพียงจุดเริ่มต้น ตามต่อว่าบัญชีมีสิทธิ์อะไร การเชื่อมต่อเข้ารหัสตรงไหน และหลังเปลี่ยน credential ยังเข้าใช้งานได้อย่างไร",
    "มองการ deploy เป็นงานที่ต้องตรวจผลและย้อนกลับได้ กรณีตัวอย่างพาไล่ตั้งแต่ pipeline จนถึงปัญหาที่ผู้ใช้ปลายทางพบ",
    "ใช้ diff และผลทดสอบเป็นหลักฐานในการรับงานจาก AI เมื่อส่งต่องานระหว่างเครื่องมือ ให้ตรวจด้วยว่าแต่ละตัวเข้าถึงข้อมูลและทำอะไรได้บ้าง",
    "กรณีงานจริงในหัวข้อนี้ฝึกแยกสิ่งที่ระบบรายงานออกจากผลที่ผู้ใช้ได้รับ เช่น คิวจบแล้วต้องตรวจอะไรต่อถึงจะยืนยันการส่งมอบได้",
    "ค่อย ๆ สร้างร้านค้าจากโปรแกรม Go ตัวแรก เมื่อเปลี่ยนที่เก็บข้อมูลจะเห็นประโยชน์ของ interface ก่อนทดสอบและ build ร้านทั้งระบบ",
    "เริ่มจากรัน Rust แล้วต่อยอดเป็นร้านค้าที่บันทึกทั้งสต็อกและคำสั่งซื้อใน SQLite จากนั้นใช้หน้า Next.js ตรวจการทำงานตั้งแต่ต้นจนจบ",
    "เริ่มจากกฎว่าออเดอร์สถานะไหนยกเลิกได้ แล้วค่อยย้ายจากการเรียก method ตรง ๆ ไปเป็นลำดับงานใน Mono เมื่อเข้าใจว่าแต่ละขั้นคืนค่าหรือคืน Mono จะเลือก map กับ flatMap และเขียนเทสต์ได้ง่ายขึ้น",
    "ใช้ตำแหน่งที่สมัครกำหนดเรื่องที่จะซ้อม จากนั้นลองแก้โจทย์พร้อมพูดเหตุผลออกเสียง แล้วใช้ mock interview ตรวจว่าช่วงไหนยังอธิบายไม่ชัด",
    "เริ่มจากข้อจำกัดของระบบก่อนเลือก pattern แล้วใช้ตัวอย่าง parser และร้านค้าที่กำลังโตเปรียบเทียบต้นทุนของแต่ละทางเลือก",
    "ไล่จากการเลือกโมเดลให้เหมาะกับงาน ลงไปดูว่าโมเดลเลือก token ถัดไปอย่างไร แล้วกลับมาวัดคุณภาพของฟีเจอร์ก่อนปล่อย",
    "เมื่อ agent หลายตัวใช้ความจำร่วมกัน ให้เริ่มออกแบบจากคำถามที่ต้องอ่านจริง แล้วจึงกำหนด partition และรูปแบบจัดเก็บใน ScyllaDB",
    "ตามโค้ด Java จากต้นทางไปถึง CPU แล้วดูว่าเมื่อหลาย thread เห็นข้อมูลเดียวกัน กฎของ JVM ช่วยรับประกันอะไรได้บ้าง",
    "เว็บนี้ใช้ Rust สร้างไฟล์ที่นำขึ้นเว็บได้โดยตรง ลองตามจากการ export ไปจนถึงการเทียบพฤติกรรมก่อนและหลังย้ายระบบ",
    "เริ่มจากโปรเจกต์ Node.js ที่รันได้ ฝึกโครงสร้างข้อมูลกับ HTTP แล้วนำทักษะเหล่านั้นมารวมกันในโจทย์สัมภาษณ์และงาน take-home",
    "เริ่มจากชนิดข้อมูลและการยืมค่า ก่อนใช้ trait อธิบายพฤติกรรมร่วม เมื่อถึงงานหลาย thread จะเห็นว่า ownership มีผลต่อการแชร์ข้อมูลอย่างไร",
    "ตามคำขอจากหน้าเว็บไปยังบริการของ Cloudflare ดูว่าส่วนไหนต้องจัดหาเอง แล้วจึงเพิ่มการตรวจคำขอและติดตามผลตอนใช้งานจริง",
    "เตรียม environment ที่รันโจทย์ซ้ำได้ก่อน แล้วฝึกเลือก list, dict หรือ set ให้เหมาะกับงาน ปิดท้ายด้วยการอ่านและวิจารณ์โค้ด FastAPI",
    "เริ่มจากอ่าน route ของ App Router แล้วตามข้อมูลจากการเรนเดอร์ไปถึง cache เมื่อแก้ข้อมูลจะอธิบายได้ว่าจุดไหนต้อง revalidate",
    "เริ่มที่ปัญหาการส่งกุญแจให้ถึงอีกฝ่ายอย่างปลอดภัย แล้วตามไปดูบทบาทของ RSA ในการตรวจลายเซ็น ก่อนวางแผนเปลี่ยนอัลกอริทึมในระบบเดิม",
    "สร้างระบบ helpdesk โดยให้หน้าเว็บและ API อยู่ใน Nuxt โปรเจกต์เดียว เมื่อเดินตามการส่งฟอร์มหนึ่งครั้งจะเห็นว่า schema และสิทธิ์ต้องตรวจที่ไหน",
    "ตามคำขอจองห้องจาก Nuxt ผ่าน Go ลง PostgreSQL โดยแยกกฎเวลาและการจองออกมาทดสอบได้ ก่อนลองทั้งระบบผ่านหน้าเว็บ",
    "เริ่มจากสิ่งที่อยู่ใน image ของ BookRoom แล้วตามไปว่า Kubernetes จัดการ config และข้อมูลถาวรอย่างไร ก่อนนำ image เดิมผ่าน pipeline ไปใช้งานจริง",
    "ลองเขียนระบบร้านค้าด้วย Java 17 ตั้งแต่สร้างตะกร้า คิดค่าส่ง ไปจนถึงทดสอบการออกใบเสร็จเมื่อได้รับแจ้งชำระเงินซ้ำ",
    "ลองทดสอบเว็บแจ้งซ่อมด้วย Playwright และ TypeScript ตั้งแต่กรอกฟอร์มไปจนถึงอ่าน trace และเทียบภาพหน้าจอ ดาวน์โหลด Desk Lab ในบทแรกเพื่อฝึกทั้ง 13 เคส",
    "ตามคำขอจองห้องผ่าน event loop ของ WebFlux ลง PostgreSQL ด้วย R2DBC แล้ววัดผลจริงว่า operator, backpressure, retry และการ block thread เปลี่ยนเวลาตอบอย่างไร ก่อนทดสอบและนำขึ้น container",
    "ตามการจองหนึ่งครั้งจากตาราง outbox ผ่าน Kafka ไปถึงการแจ้งเตือน แล้วลองทำให้ระบบพังทีละจุด ทั้งส่งซ้ำ ข้อความเสีย consumer หยุด และ deploy ใหม่ เพื่อดูว่าไม่มี event ไหนหาย",
    "ระบบรับออเดอร์ใช้ Connection Pool เพื่อเชื่อมต่อฐานข้อมูล เก็บงานรอส่งด้วย Outbox Pattern และใช้ Circuit Breaker เพื่อพักการส่งเมื่อปลายทางมีปัญหา ลองทำให้คำยืนยันหายแล้วดูว่าทำไมผู้รับจึงสร้างการแจ้งเตือนเพียงครั้งเดียว",
];

const COURSES: &[usize] = &[36, 35, 34, 33, 32, 24, 23, 26, 27, 28, 29, 30, 31, 17, 14, 15, 16, 21, 22, 18, 19, 20];

const REPO: &str = "https://github.com/Wariddon/Wariddon.github.io";

/// Where each course's runnable code lives in this repository: (topic, folder, note).
/// Courses not listed here keep their examples inside the lessons.
const COURSE_CODE: &[(usize, &str, &str)] = &[
    (14, "courses/go-shop", ""),
    (15, "courses/rust-shop", ""),
    (19, "courses/llm-practice", ""),
    (20, "courses/agent-memory", ""),
    (22, "web", "โค้ดของเว็บนี้เอง (Rust)"),
    (23, "courses/node-interview", ""),
    (26, "courses/python-interview", ""),
    (27, "courses/next-basics", ""),
    (28, "courses/crypto-rsa-pqc", ""),
    (29, "courses/nuxt-fullstack", ""),
    (30, "courses/nuxt-go-booking", ""),
    (31, "courses/nuxt-go-booking", "โปรเจกต์เดียวกับคอร์ส Nuxt + Go: ไฟล์ของคอร์สนี้อยู่ใน deploy/ และ Dockerfile"),
    (33, "courses/playwright-desk", "หรือดาวน์โหลด <a href=\"courses/playwright-desk.zip\">playwright-desk.zip</a>"),
    (34, "courses/spring-webflux-booking", ""),
    (35, "courses/nuxt-go-booking", "โปรเจกต์เดียวกับคอร์ส Nuxt + Go: ไฟล์ของคอร์สนี้อยู่ใน compose.kafka.yaml, backend/cmd/relay และ backend/cmd/notifier"),
    (36, "courses/backend-reliability", "ใช้ Python 3.10 ขึ้นไป เปิดโฟลเดอร์นี้แล้วรัน <code>python -B lab.py</code> ได้เลย"),
];

/// The "code for this course" line under a course's intro: a link to the folder
/// and how to get it, or a plain note that the code is inside each lesson.
fn course_code(shelf: usize) -> String {
    match COURSE_CODE.iter().find(|(s, _, _)| *s == shelf) {
        Some((_, dir, note)) => {
            let note = if note.is_empty() { String::new() } else { format!("<br>{note}") };
            format!(
                r#"<p class="topic-code" lang="th"><b>โค้ดของคอร์ส</b> <a href="{REPO}/tree/main/{dir}">github.com/Wariddon/Wariddon.github.io/{dir}</a><br>ในเครื่อง: <code>git clone {REPO}.git</code> แล้วเปิด <code>Wariddon.github.io/{dir}</code>{note}</p>"#
            )
        }
        // Cloudflare (25) is a course too, but it is listed with the topics.
        None if COURSES.contains(&shelf) || shelf == 25 => {
            r#"<p class="topic-code" lang="th"><b>โค้ดของคอร์ส</b> คอร์สนี้ไม่มีโปรเจกต์แยก โค้ดตัวอย่างอยู่ในเนื้อหาของแต่ละบท</p>"#.to_string()
        }
        None => String::new(),
    }
}

/// The same pointer at the top of every lesson of a course with a project, so a
/// reader who lands on one lesson (search, a shared link) also sees where the code is.
fn lesson_code(shelf: usize, html: &str) -> String {
    let Some((_, dir, _)) = COURSE_CODE.iter().find(|(s, _, _)| *s == shelf) else {
        return html.to_string();
    };
    let Some(start) = html.find(r#"class="answer""#) else {
        return html.to_string();
    };
    let at = start + html[start..].find('>').unwrap() + 1;
    format!(
        r#"{}<p class="lesson-code" lang="th"><b>โค้ดของคอร์ส</b> <a href="{REPO}/tree/main/{dir}">{dir}</a> บน GitHub</p>{}"#,
        &html[..at],
        &html[at..]
    )
}

/// The filter "Area" of a topic: courses, essentials (topics 0-6) or systems.
fn area(shelf: usize) -> &'static str {
    if COURSES.contains(&shelf) {
        "courses"
    } else if shelf < 7 {
        "essentials"
    } else {
        "systems"
    }
}

const AREAS: [(&str, &str); 3] = [
    ("courses", "Courses"),
    ("essentials", "Essentials"),
    ("systems", "Systems"),
];

/// Technology filters: a lesson gets a tag when its title, keywords or
/// topic name contain one of the words (matched as whole words).
const TECHS: &[(&str, &str, &[&str])] = &[
    ("rust", "Rust", &["rust", "cargo", "axum", "tokio", "leptos", "wasm", "webassembly"]),
    ("go", "Go", &["go", "golang", "goroutine", "goroutines"]),
    ("jvm", "Java & Kotlin", &["java", "kotlin", "spring", "webflux", "jvm", "maven", "gradle"]),
    ("js", "JavaScript", &["javascript", "typescript", "node", "nodejs", "js", "react", "nextjs", "angular"]),
    ("python", "Python", &["python", "django", "fastapi", "pandas"]),
    ("api", "APIs", &["api", "apis", "rest", "graphql", "grpc", "http", "webhook", "protobuf"]),
    ("data", "Databases", &["sql", "postgresql", "postgres", "mysql", "oracle", "redis", "scylladb", "database", "databases", "db2"]),
    ("queue", "Kafka & queues", &["kafka", "queue", "rabbitmq", "consumer", "producer"]),
    ("ops", "Cloud & operations", &["docker", "kubernetes", "k8s", "aks", "eks", "azure", "aws", "nginx", "linux", "pm2", "cloudflare", "deploy", "deployment"]),
    ("ai", "AI & LLMs", &["ai", "llm", "llms", "rag", "claude", "codex", "openai", "embedding", "embeddings", "prompt"]),
    ("security", "Security", &["security", "jwt", "oauth", "auth", "authentication", "turnstile", "xss", "csrf", "tls"]),
];

/// Technology tags of a lesson, from its title, keywords and topic name.
fn tags(lesson: &Lesson, shelf: &str) -> Vec<&'static str> {
    let en = field(&lesson.html, r#"<strong lang="en">"#, '<');
    let terms = field(&lesson.html, "data-terms=\"", '"');
    let text = format!("{en} {terms} {shelf}").to_lowercase();
    let words: std::collections::HashSet<&str> = text
        .split(|c: char| !(c.is_alphanumeric() || c == '+'))
        .filter(|w| !w.is_empty())
        .collect();
    TECHS
        .iter()
        .filter(|(_, _, keys)| keys.iter().any(|k| words.contains(k)))
        .map(|(id, _, _)| *id)
        .collect()
}

/// Filter buttons and the pager slot. Hidden until the Rust client starts,
/// so without scripts the page simply lists every lesson.
fn filters(area_counts: &[usize; 3], tech_counts: &[usize]) -> String {
    let button = |kind: &str, id: &str, label: &str, count: Option<usize>| {
        let pressed = if id.is_empty() { "true" } else { "false" };
        let count = count.map_or(String::new(), |n| format!(" <small>{n}</small>"));
        format!(r#"<button type="button" data-{kind}="{id}" data-label="{label}" aria-pressed="{pressed}">{label}{count}</button>"#)
    };
    let areas: String = AREAS
        .iter()
        .zip(area_counts)
        .map(|((id, label), n)| button("area", id, label, Some(*n)))
        .collect();
    let techs: String = TECHS
        .iter()
        .zip(tech_counts)
        .filter(|(_, n)| **n > 0)
        .map(|((id, label, _), n)| button("tech", id, label, Some(*n)))
        .collect();
    format!(
        r#"<div class="ws-filters" id="ws-filters" hidden>
      <div class="ws-filter-row" role="group" aria-label="Lesson type"><span class="ws-filter-label">Lesson type</span>{}{areas}</div>
      <div class="ws-filter-row" role="group" aria-label="Technology"><span class="ws-filter-label">Technology</span>{}{techs}</div>
      <div class="ws-filter-row" role="group" aria-label="Sort order"><span class="ws-filter-label">Sort by</span>{}{}{}</div>
    </div>"#,
        button("area", "", "All", None),
        button("tech", "", "All", None),
        button("sort", "", "By topic", None),
        button("sort", "new", "Newest first", None),
        button("sort", "old", "Oldest first", None),
    )
}

pub fn render(query: Option<&str>) -> String {
    let library = &*LIBRARY;
    let needle = query.unwrap_or("").trim().to_lowercase();
    let search = search_form(query.unwrap_or(""), library.lessons.len());
    let mut categories = vec![String::new(); library.shelves.len()];
    let mut groups = String::new();
    let mut lessons = vec![String::new(); library.shelves.len()];
    let mut counts = vec![0; library.shelves.len()];
    let mut area_counts = [0; 3];
    let mut tech_counts = vec![0; TECHS.len()];
    let added: std::collections::HashMap<&str, usize> = library
        .lessons
        .iter()
        .enumerate()
        .map(|(n, l)| (l.id.as_str(), n + 1))
        .collect();
    for (i, j, lesson) in ordered(library) {
        if !needle.is_empty() {
            let haystack = html_escape::decode_html_entities(&lesson.html).to_lowercase();
            if !needle
                .split_whitespace()
                .all(|term| haystack.contains(term))
            {
                continue;
            }
        }
        assert!(lesson.html.contains(&format!("id=\"{}\"", lesson.id)));
        let summary = format!(r#"<summary><b class="lesson-number">{:02}</b>"#, j + 1);
        let lesson_tags = tags(lesson, &library.shelves[i]);
        let lesson_area = area(i);
        area_counts[AREAS.iter().position(|a| a.0 == lesson_area).unwrap()] += 1;
        for t in &lesson_tags {
            tech_counts[TECHS.iter().position(|x| x.0 == *t).unwrap()] += 1;
        }
        // Lessons are appended to library.json over time, so the position in
        // that list is the order they were added: the newest has the highest.
        let seq = added[lesson.id.as_str()];
        let marked = lesson
            .html
            .replacen(
                r#"<details class="entry""#,
                &format!(
                    r#"<details class="entry" data-area="{lesson_area}" data-tags="{}" data-seq="{seq}""#,
                    lesson_tags.join(" ")
                ),
                1,
            )
            .replacen(
                "</summary>",
                &format!(
                    r#"<span class="lesson-seq" title="Library entry {seq} of {}">#{seq}</span></summary>"#,
                    library.lessons.len()
                ),
                1,
            );
        lessons[i].push_str(&crate::highlight::apply(&downloads(&lesson_code(i, &marked))).replacen("<summary>", &summary, 1));
        lessons[i].push('\n');
        counts[i] += 1;
    }
    let mut total = 0;
    let mut active = String::new();
    for (i, title) in library.shelves.iter().enumerate() {
        let count = counts[i];
        if count == 0 {
            continue;
        }
        let title = html_escape::encode_text(title);
        total += count;
        let recent = library.recent.iter().position(|r| r.shelf == i);
        let badge = if recent == Some(0) {
            r#" <b class="ws-new">New</b>"#
        } else {
            ""
        };
        categories[i] = format!(
            r##"<a href="#shelf-{i}"><span>{title}{badge}</span><small>{count}</small></a>"##
        );
        let order = match recent {
            Some(r) => format!(
                r#"<p class="topic-order">{count} lessons · Added {}</p>"#,
                short_date(&library.recent[r].date)
            ),
            None => String::new(),
        };
        // Highlight the open topic in the left block (CSS only).
        active.push_str(&format!(
            r##"#main:has(#shelf-{i}:target,#shelf-{i} :target) .ws-topics a[href="#shelf-{i}"],"##
        ));
        let intro = TOPIC_INTROS.get(i).copied().unwrap_or("");
        let code = course_code(i);
        groups.push_str(&format!(r##"<section class="lesson-group" id="shelf-{i}"><header class="topic-head"><h2>{title}</h2><small data-total="{count}">{count}</small><a class="read-topic" href="#read-{i}">Read full topic</a><a class="show-all" href="#all">All lessons</a></header><p class="topic-intro" lang="th">{intro}</p>{code}{order}{}</section>"##, lessons[i]));
    }
    let mut directory = String::new();
    let paths: &[(&str, &[usize])] = &[
        ("Programming foundations", &[0, 32, 1, 2, 3, 4, 5, 6]),
        ("Languages and web projects", &[24, 14, 15, 22, 16, 21, 27, 29, 30]),
        ("Architecture and delivery", &[7, 18, 36, 8, 9, 33, 11, 25, 31]),
        ("Security and privacy", &[10, 28]),
        ("AI and engineering notes", &[19, 12, 20, 13]),
        ("Interview practice", &[17, 23, 26]),
    ];
    let mut listed = vec![false; categories.len()];
    for &(name, indices) in paths {
        let mut links = String::new();
        let mut count = 0;
        for &i in indices {
            if let Some(link) = categories.get(i) {
                links.push_str(link);
                count += counts[i];
                listed[i] = true;
            }
        }
        if count > 0 {
            directory.push_str(&format!(r#"<section class="lesson-track"><h3>{name}</h3>{links}</section>"#));
        }
    }
    for (i, link) in categories.iter().enumerate() {
        if !listed[i] { directory.push_str(link); }
    }
    if !needle.is_empty() {
        groups = groups.replace("href=\"#", "href=\"workspace.html#");
    }
    groups.push_str(r#"<p class="no-results" id="no-results" hidden>No lessons found. Try fewer words or remove a filter.</p>"#);

    groups.push_str(r#"<div class="ws-pager" id="ws-pager" role="navigation" aria-label="Lesson pages" hidden></div>"#);
    if total == 0 {
        groups = groups.replace(" hidden>", ">");
    }
    let mode = if needle.is_empty() {
        "browse"
    } else {
        "search"
    };

    let mut recent = String::new();
    if needle.is_empty() && !library.recent.is_empty() {
        let items: String = library
            .recent
            .iter()
            .map(|r| {
                let title = html_escape::encode_text(&library.shelves[r.shelf]);
                let n = library.lessons.iter().filter(|l| l.shelf == r.shelf).count();
                let date = short_date(&r.date);
                format!(r##"<li><a href="#shelf-{}"><span>{title}</span><small>{date} · {n} lessons</small></a></li>"##, r.shelf)
            })
            .collect();
        recent = format!(
            r#"<details class="ws-recent"><summary>Recently added</summary><ol>{items}</ol></details>"#
        );
    }
    let active = active.trim_end_matches(',');
    let filters = filters(&area_counts, &tech_counts);
    format!(
        r##"<style>{active}{{background:var(--light);color:var(--teal);font-weight:600;box-shadow:inset 3px 0 var(--teal)}}</style>
<main id="main" class="ws-layout" data-mode="{mode}">
  <header class="ws-head">
    <h1 id="workspace-heading">Workspace</h1>
    {search}
    <div role="navigation" class="ws-topics learning-paths" aria-label="Browse lessons">
      <div class="catalog-bar"><details class="topic-picker"><summary>Browse by topic</summary><div class="path-list">{directory}</div></details><a class="ws-all" href="workspace.html">All {total} lessons</a></div>
    </div>
    <details class="search-options"><summary>Filter and sort</summary>{filters}</details>
    {recent}
  </header>
  <div class="results ws-center" id="all"><a id="ws-read-match" hidden></a>{groups}</div>
  <aside class="ws-block ws-right" aria-label="Topics and lessons on this page"><button type="button" class="ws-resizer" data-side="right" aria-label="Resize or collapse the side panel" title="Drag to resize · click to collapse or expand"><span aria-hidden="true"></span></button><div class="ws-scroll">
    <section class="ws-onpage" id="ws-onpage" aria-labelledby="onpage-heading" hidden><h2 id="onpage-heading">Lessons on this page</h2><ol></ol></section>
  </div></aside>
</main>
"##
    )
}
