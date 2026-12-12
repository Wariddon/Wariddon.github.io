//! One source of truth for the portfolio and both resumes.
//!
//! Every job, project, skill and degree is written once here, in English and
//! Thai. `pages::portfolio` and `pages::resume` render from this data, so the
//! three pages cannot drift apart (different job titles, date styles, ...).

/// Which language a page is rendered in.
#[derive(Clone, Copy, PartialEq, Eq)]
pub enum Lang {
    En,
    Th,
}

/// Text in both languages.
#[derive(Clone, Copy)]
pub struct T {
    pub en: &'static str,
    pub th: &'static str,
}

impl T {
    /// The same text in both languages, e.g. a product name.
    pub const fn same(text: &'static str) -> T {
        T { en: text, th: text }
    }
    pub fn get(&self, lang: Lang) -> &'static str {
        match lang {
            Lang::En => self.en,
            Lang::Th => self.th,
        }
    }
}

/// A piece of running text that may contain a link.
#[derive(Clone, Copy)]
pub enum Piece {
    Text(&'static str),
    Link(&'static str, &'static str),
}

/// A month in a work history. `month` is 1-12, or 0 when only the year matters.
#[derive(Clone, Copy, PartialEq, Eq)]
pub struct Ym {
    pub year: u16,
    pub month: u8,
}

const fn ym(year: u16, month: u8) -> Ym {
    Ym { year, month }
}

const MONTHS_EN: [&str; 12] = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];
const MONTHS_TH: [&str; 12] = [
    "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.",
    "ธ.ค.",
];

impl Ym {
    pub fn label(self, lang: Lang) -> String {
        if self.month == 0 {
            return self.year.to_string();
        }
        let months = match lang {
            Lang::En => MONTHS_EN,
            Lang::Th => MONTHS_TH,
        };
        format!("{} {}", months[usize::from(self.month - 1)], self.year)
    }
}

/// `May 2024 – Present`, `2023 – 2024` or `2022`. One style everywhere.
pub fn period(start: Ym, end: Option<Ym>, lang: Lang) -> String {
    match end {
        None => {
            let now = T {
                en: "Present",
                th: "ปัจจุบัน",
            };
            format!("{} – {}", start.label(lang), now.get(lang))
        }
        Some(end) if end == start => start.label(lang),
        Some(end) => format!("{} – {}", start.label(lang), end.label(lang)),
    }
}

pub struct Person {
    pub name: &'static str,
    pub title: T,
    pub location: T,
    pub summary: T,
    pub email: &'static str,
    pub phone: &'static str,
    pub tel: &'static str,
    pub github: &'static str,
    pub linkedin: &'static str,
}

pub const PERSON: Person = Person {
    name: "Wariddon Rattanamalee",
    title: T {
        en: "Software Engineer",
        th: "วิศวกรซอฟต์แวร์",
    },
    location: T {
        en: "Bangkok / Nonthaburi, Thailand",
        th: "กรุงเทพฯ / นนทบุรี",
    },
    summary: T {
        en: "I have developed software since 2018, starting with insurance applications and later building Java services for telecom. In financial services, I developed tools for access requests and contributed to a digital signature system.",
        th: "ผมเริ่มพัฒนาซอฟต์แวร์ในปี 2018 จากระบบประกันภัย ก่อนพัฒนาบริการด้วย Java ในธุรกิจโทรคมนาคม ต่อมาผมพัฒนาระบบขอสิทธิ์เข้าใช้งานและร่วมพัฒนาระบบลายมือชื่อดิจิทัลในธุรกิจการเงิน",
    },
    email: "wrd8856@hotmail.com",
    phone: "099-323-2150",
    tel: "+66993232150",
    github: "https://github.com/Wariddon",
    linkedin: "https://www.linkedin.com/in/rtnmlwrd/",
};

/// A current role as shown in the portfolio's hero card.
pub struct Card {
    pub logo: &'static str,
    pub focus: &'static str,
}

pub struct Job {
    /// Anchor in the portfolio, e.g. `experience-scb`.
    pub key: &'static str,
    /// Full company name used in the resumes.
    pub company: T,
    /// Shorter name used in the portfolio, with an optional abbreviation.
    pub short: &'static str,
    pub abbr: Option<&'static str>,
    pub start: Ym,
    /// `None` while the job is current.
    pub end: Option<Ym>,
    pub role: &'static str,
    pub part_time: bool,
    /// One paragraph for the portfolio's experience list.
    pub summary: &'static str,
    pub bullets: &'static [T],
    pub card: Option<Card>,
}

impl Job {
    pub fn current(&self) -> bool {
        self.end.is_none()
    }
    /// `Senior Tech Development Consultant · Part-time` / `· พาร์ตไทม์`.
    pub fn role(&self, lang: Lang) -> String {
        if !self.part_time {
            return self.role.to_owned();
        }
        let part = T {
            en: "Part-time",
            th: "พาร์ตไทม์",
        };
        format!("{} · {}", self.role, part.get(lang))
    }
    pub fn period(&self, lang: Lang) -> String {
        period(self.start, self.end, lang)
    }
}

/// Newest first.
pub const JOBS: &[Job] = &[
    Job {
        key: "experience-scb",
        company: T {
            en: "Siam Commercial Bank (SCB)",
            th: "ธนาคารไทยพาณิชย์ (SCB)",
        },
        short: "Siam Commercial Bank",
        abbr: Some("SCB"),
        start: ym(2024, 5),
        end: None,
        role: "Software Engineering, Full Stack Developer",
        part_time: false,
        summary: "I build banking APIs and help test changes to SCB Connect. I also work on how services reconnect to Redis and send monthly anti-money laundering reports.",
        bullets: BULLETS_0,
        card: Some(Card {
            logo: "assets/scb.png",
            focus: "Banking APIs and cloud migration",
        }),
    },
    Job {
        key: "experience-inblackm",
        company: T::same("InblackM"),
        short: "InblackM",
        abbr: None,
        start: ym(2026, 6),
        end: None,
        role: "Senior Tech Development Consultant",
        part_time: true,
        summary: "I coordinate work on order and payment tools and maintain Linux servers. I also work on technical SEO and use Playwright to test staff tools.",
        bullets: BULLETS_1,
        card: Some(Card {
            logo: "assets/inblackm.png",
            focus: "Commerce, technical SEO and AI",
        }),
    },
    Job {
        key: "experience-tisco",
        company: T {
            en: "TISCO Financial Group",
            th: "กลุ่มทิสโก้ (TISCO Financial Group)",
        },
        short: "TISCO Financial Group",
        abbr: None,
        start: ym(2023, 0),
        end: Some(ym(2024, 0)),
        role: "Backend Developer",
        part_time: false,
        summary: "I built forms and services for staff to request access to internal systems. I also worked on digital signatures and helped test system performance with LoadRunner.",
        bullets: BULLETS_2,
        card: None,
    },
    Job {
        key: "experience-cat",
        company: T {
            en: "CAT Telecom Public Company Limited",
            th: "บริษัท กสท โทรคมนาคม จำกัด (มหาชน)",
        },
        short: "CAT Telecom",
        abbr: None,
        start: ym(2022, 0),
        end: Some(ym(2022, 0)),
        role: "Programmer / Java Developer",
        part_time: false,
        summary: "I developed and tested Java services that use Oracle and ran them in Docker and Podman.",
        bullets: BULLETS_3,
        card: None,
    },
    Job {
        key: "experience-thai-insurance",
        company: T {
            en: "Thai Insurance Public Company Limited",
            th: "บริษัท ไทยประกันภัย จำกัด (มหาชน)",
        },
        short: "Thai Insurance",
        abbr: None,
        start: ym(2018, 0),
        end: Some(ym(2022, 0)),
        role: "Programmer",
        part_time: false,
        summary: "I built a Java API for submitting insurance policies to the Office of Insurance Commission (OIC) and worked on TMB Tablet and internal applications.",
        bullets: BULLETS_4,
        card: None,
    },
];

pub struct Project {
    pub name: &'static str,
    pub url: &'static str,
    pub about: T,
}

pub const PROJECTS: &[Project] = &[
    Project {
        name: "Git Deck",
        url: "https://github.com/Wariddon/git-deck",
        about: T {
            en: "I built a Windows dashboard that shows the current branch and uncommitted changes across multiple repositories. A local PowerShell service reads the Git status for each repository.",
            th: "ผมพัฒนาเครื่องมือบน Windows สำหรับดู branch ปัจจุบันและรายการที่ยังไม่ได้ commit ของหลายโปรเจกต์ในหน้าเดียว โดยใช้ PowerShell อ่านสถานะ Git จากแต่ละโปรเจกต์",
        },
    },
    Project {
        name: "AI Deck",
        url: "https://github.com/Wariddon/ai-deck",
        about: T {
            en: "I built a Windows app that resumes Codex CLI and Claude Code sessions. I can send code changes and test results from one tool to the other for review.",
            th: "ผมพัฒนาแอปบน Windows สำหรับเปิดบทสนทนาเดิมใน Codex CLI และ Claude Code และส่งโค้ดที่แก้ไขพร้อมผลทดสอบให้อีกเครื่องมือช่วยตรวจ",
        },
    },
    Project {
        name: "WRisp",
        url: "https://github.com/Wariddon/WRisp",
        about: T {
            en: "I built a Windows browser in Rust using WebView2 to display pages. It pauses inactive tabs and releases their resources after longer periods of inactivity. Tabs playing audio stay active.",
            th: "ผมพัฒนาเบราว์เซอร์บน Windows ด้วย Rust โดยใช้ WebView2 แสดงหน้าเว็บ ระบบจะพักแท็บที่ไม่ได้ใช้งานและคืนหน่วยความจำเมื่อพักไว้นาน ยกเว้นแท็บที่กำลังเล่นเสียง",
        },
    },
    Project {
        name: "Tax Calculation API",
        url: "https://github.com/Wariddon/assessment-tax-go",
        about: T {
            en: "For a Go assessment, I built an API with Echo that calculates tax for individual requests and CSV uploads. I wrote tests for the calculation logic.",
            th: "ผมพัฒนา API ด้วย Go และ Echo ในแบบทดสอบการเขียนโปรแกรม รองรับการคำนวณภาษีทีละรายการและการอัปโหลดไฟล์ CSV พร้อมเขียนชุดทดสอบการคำนวณ",
        },
    },
    Project {
        name: "Go Vault Client",
        url: "https://github.com/Wariddon/go-vault-local",
        about: T {
            en: "I wrote a small Go client to practise reading application secrets from a local HashiCorp Vault instance running in Docker.",
            th: "ผมเขียนโปรแกรมด้วย Go เพื่อทดลองอ่านค่าลับของแอปพลิเคชันจาก HashiCorp Vault ที่รันด้วย Docker บนเครื่องส่วนตัว",
        },
    },
];

pub struct Skill {
    pub name: T,
    pub en: &'static [Piece],
    pub th: &'static [Piece],
}

impl Skill {
    pub fn pieces(&self, lang: Lang) -> &'static [Piece] {
        match lang {
            Lang::En => self.en,
            Lang::Th => self.th,
        }
    }
}

use Piece::{Link, Text};

pub const SKILLS: &[Skill] = &[
    Skill {
        name: T {
            en: "Backend",
            th: "ระบบหลังบ้าน (Backend)",
        },
        en: &[Text("Java, Kotlin, Spring Boot, Spring Cloud Gateway, Spring WebFlux, Project Reactor (Mono), Node.js, Express.js, Go, Python, Rust")],
        th: &[Text("Java, Kotlin, Spring Boot, Spring Cloud Gateway, Spring WebFlux, Project Reactor (Mono), Node.js, Express.js, Go, Python, Rust")],
    },
    Skill {
        name: T {
            en: "Frontend",
            th: "หน้าเว็บ (Frontend)",
        },
        en: &[Text("JavaScript, React, Next.js, Angular, Technical SEO")],
        th: &[Text("JavaScript, React, Next.js, Angular, Technical SEO")],
    },
    Skill {
        name: T {
            en: "Data and integration",
            th: "ข้อมูลและการเชื่อมต่อระบบ",
        },
        en: &[Text("PostgreSQL, SQL Server, MySQL, Oracle, DB2, Informix, Redis, Kafka, REST, SOAP, OpenID Connect")],
        th: &[Text("PostgreSQL, SQL Server, MySQL, Oracle, DB2, Informix, Redis, Kafka, REST, SOAP, OpenID Connect")],
    },
    Skill {
        name: T {
            en: "Cloud and delivery",
            th: "Cloud และ Deployment",
        },
        en: &[Text("Azure AKS, Azure Data Factory, Blob Storage, Azure Managed Redis, Microsoft Entra Managed Identity, Amazon EKS, Docker, Kubernetes, Jenkins, Argo CD, GitLab")],
        th: &[Text("Azure AKS, Azure Data Factory, Blob Storage, Azure Managed Redis, Microsoft Entra Managed Identity, Amazon EKS, Docker, Kubernetes, Jenkins, Argo CD, GitLab")],
    },
    Skill {
        name: T {
            en: "Server operations and security",
            th: "เซิร์ฟเวอร์และความปลอดภัย",
        },
        en: &[Text("Linux, Nginx, PM2, PostgreSQL backups and recovery, security updates, Cloudflare Turnstile and email troubleshooting")],
        th: &[Text("ดูแล Linux, Nginx และ PM2 ตรวจขั้นตอนสำรองและกู้คืน PostgreSQL ติดตั้งแพตช์ความปลอดภัย ใช้ Cloudflare Turnstile และตรวจปัญหาการส่งอีเมล")],
    },
    Skill {
        name: T {
            en: "Development and release process",
            th: "การพัฒนาและนำระบบขึ้นใช้งาน",
        },
        en: &[
            Text("I help test how APIs handle invalid data and check services before and after a release. See my notes on "),
            Link("workspace.html#sdlc-backend-delivery", "SDLC"),
            Text(" and a worked "),
            Link("workspace.html#tdd-address-patch", "TDD example"),
            Text("."),
        ],
        th: &[
            Text("ผมร่วมทดสอบการทำงานของ API เมื่อได้รับข้อมูลผิดรูปแบบ และตรวจว่าบริการทำงานได้ก่อนและหลังอัปเดตระบบ อ่านเพิ่มเติมเรื่อง "),
            Link("workspace.html#sdlc-backend-delivery", "SDLC"),
            Text(" และ "),
            Link("workspace.html#tdd-address-patch", "ตัวอย่าง TDD พร้อมเฉลย"),
            Text(" ใน Workspace"),
        ],
    },
    Skill {
        name: T {
            en: "Testing and diagnostics",
            th: "การทดสอบและการวิเคราะห์ปัญหา",
        },
        en: &[Text("Regression testing, Playwright, Postman, Bruno, Kibana, Grafana, LoadRunner")],
        th: &[Text("Regression testing, Playwright, Postman, Bruno, Kibana, Grafana, LoadRunner")],
    },
    Skill {
        name: T {
            en: "AI-assisted development",
            th: "การใช้ AI ในงานพัฒนา",
        },
        en: &[Text("I use Claude and Codex to investigate bugs, review code and draft tests.")],
        th: &[Text("ผมใช้ Claude และ Codex ช่วยหาสาเหตุของข้อผิดพลาด ตรวจโค้ด และร่างชุดทดสอบ")],
    },
    Skill {
        name: T {
            en: "AI integration",
            th: "การเชื่อมต่อระบบกับ AI",
        },
        en: &[Text("I use the OpenAI Responses API for order lookups. The service checks order numbers in each answer against the original records.")],
        th: &[Text("ผมใช้ OpenAI Responses API ในผู้ช่วยค้นคำสั่งซื้อ โดยให้ระบบตรวจเลขคำสั่งซื้อในคำตอบกับข้อมูลต้นทาง")],
    },
];

pub struct Degree {
    /// Resume heading, e.g. `Master of Business Administration`.
    pub degree: T,
    /// Portfolio heading, e.g. `MBA, Finance and Banking`.
    pub short: &'static str,
    pub school: T,
    pub field: T,
    pub start: u16,
    pub end: u16,
}

impl Degree {
    pub fn years(&self) -> String {
        period(ym(self.start, 0), Some(ym(self.end, 0)), Lang::En)
    }
    /// `Ramkhamhaeng University, Finance and Banking` / Thai without a comma.
    pub fn place(&self, lang: Lang) -> String {
        let sep = if lang == Lang::En { ", " } else { " " };
        format!("{}{sep}{}", self.school.get(lang), self.field.get(lang))
    }
}

pub const EDUCATION: &[Degree] = &[
    Degree {
        degree: T {
            en: "Master of Business Administration",
            th: "บริหารธุรกิจมหาบัณฑิต",
        },
        short: "MBA, Finance and Banking",
        school: T {
            en: "Ramkhamhaeng University",
            th: "มหาวิทยาลัยรามคำแหง",
        },
        field: T {
            en: "Finance and Banking",
            th: "สาขาการเงินและการธนาคาร",
        },
        start: 2022,
        end: 2024,
    },
    Degree {
        degree: T {
            en: "Bachelor of Science",
            th: "วิทยาศาสตรบัณฑิต",
        },
        short: "BSc, Computer Science",
        school: T {
            en: "Burapha University",
            th: "มหาวิทยาลัยบูรพา",
        },
        field: T {
            en: "Computer Science",
            th: "สาขาวิทยาการคอมพิวเตอร์",
        },
        start: 2014,
        end: 2018,
    },
];

pub const TRAINING: T = T {
    en: "Completed the KBTG Java and Go Bootcamp and courses from FutureSkill, True Digital Academy and Coursera.",
    th: "ผ่านการอบรมหลักสูตร KBTG Java and Go Bootcamp และเรียนหลักสูตรเพิ่มเติมจาก FutureSkill, True Digital Academy และ Coursera",
};

// Resume bullet points, in the same order as `JOBS`.

const BULLETS_0: &[T] = &[
    T {
        en: "Developed banking APIs with Spring Boot and helped test the SCB Connect migration. Checked Kubernetes logs when services failed to start.",
        th: "พัฒนา API ธนาคารด้วย Spring Boot และร่วมทดสอบการย้ายระบบ SCB Connect เมื่อบริการเริ่มทำงานไม่ได้ ผมตรวจสอบสาเหตุจากบันทึกของ Kubernetes",
    },
    T {
        en: "Worked with the team to update Spring Boot and Spring Cloud Gateway settings for the move to Azure Kubernetes Service (AKS).",
        th: "ร่วมปรับไลบรารีและการตั้งค่า Spring Boot กับ Spring Cloud Gateway เพื่อย้ายบริการไปยัง Azure Kubernetes Service (AKS)",
    },
    T {
        en: "Worked on token renewal so the gateway uses a valid access token when it reconnects to Azure Managed Redis.",
        th: "ร่วมปรับ Gateway ให้ใช้โทเคนล่าสุดเมื่อเชื่อมต่อ Azure Managed Redis อีกครั้ง",
    },
    T {
        en: "Helped build a service that emails monthly anti-money laundering (AML) reports. It tells staff whether a month had no data or an email failed to send.",
        th: "ร่วมพัฒนาระบบส่งรายงานป้องกันการฟอกเงิน (AML) รายเดือนทางอีเมล ระบบแจ้งให้ทีมทราบว่าเดือนนั้นไม่มีข้อมูลหรือส่งอีเมลไม่สำเร็จ",
    },
    T {
        en: "Updated address validation and kept the existing address when customers edited unrelated fields.",
        th: "ปรับการตรวจสอบที่อยู่และเก็บที่อยู่เดิมไว้เมื่อลูกค้าแก้ไขข้อมูลส่วนอื่น",
    },
    T {
        en: "Contributed to an API that gives the team a job ID to track each file request from Azure Data Factory.",
        th: "ร่วมพัฒนา API ที่ส่งรหัสงานกลับให้ Azure Data Factory เพื่อให้ทีมติดตามสถานะการสร้างไฟล์ได้",
    },
    T {
        en: "Handled missing FATCA status values and differences in the capitalisation of API field names.",
        th: "ปรับการอ่านข้อมูลจาก API ให้รองรับกรณีไม่มีค่าสถานะ FATCA และชื่อฟิลด์ใช้ตัวพิมพ์เล็กหรือใหญ่ต่างกัน",
    },
    T {
        en: "Added a correlation ID to gateway audit logs so the team could trace individual API requests.",
        th: "เพิ่ม correlation ID ในบันทึกของ Gateway เพื่อให้ทีมติดตามคำขอ API แต่ละรายการได้",
    },
];

const BULLETS_1: &[T] = &[
    T {
        en: "I coordinate work on pricing and payment tools. I built React and Next.js screens that show staff which orders they handle.",
        th: "ผมประสานงานกับทีมพัฒนาเครื่องมือกำหนดราคาและตรวจสอบการชำระเงิน พร้อมสร้างหน้าจอด้วย React และ Next.js ให้พนักงานดูคำสั่งซื้อที่ตนรับผิดชอบ",
    },
    T {
        en: "Helped check order ownership before handover and update the order and queue together.",
        th: "ร่วมเพิ่มการตรวจผู้รับผิดชอบงานก่อนส่งต่อ โดยอัปเดตคำสั่งซื้อและคิวงานพร้อมกัน",
    },
    T {
        en: "Helped set expiry rules for unpaid packages and show staff the original QR payment details.",
        th: "ร่วมปรับเงื่อนไขวันหมดอายุของแพ็กเกจที่ยังไม่ชำระเงินและการแสดงข้อมูลการชำระผ่าน QR ให้พนักงานตรวจสอบ",
    },
    T {
        en: "Checked sign-in and sign-out across internal systems as part of a staff single sign-on (SSO) project.",
        th: "ร่วมพัฒนาระบบให้พนักงานใช้บัญชีเดียวเข้าได้หลายระบบ (SSO) และตรวจสอบการเข้าและออกจากแต่ละระบบ",
    },
    T {
        en: "Updated product page titles and headings for each language.",
        th: "ปรับชื่อและหัวข้อหน้าสินค้าให้ตรงกับภาษาในแต่ละหน้าของร้าน",
    },
    T {
        en: "Checked that each language’s sitemap lists eligible product pages and excludes pages marked noindex.",
        th: "ตรวจว่า sitemap ของแต่ละภาษามีหน้าสินค้าที่ต้องการให้แสดงในผลค้นหา และไม่รวมหน้าที่ระบุ noindex",
    },
    T {
        en: "Used Playwright with mock orders to check that staff could claim an order and return it to the queue.",
        th: "ใช้ Playwright ทดสอบการรับงานและคืนงานเข้าคิวด้วยคำสั่งซื้อจำลอง",
    },
    T {
        en: "Checked mobile and desktop layouts for clipped text, horizontal scrolling and buttons that were too small to tap.",
        th: "ตรวจหน้าจอมือถือและเดสก์ท็อปเพื่อหาข้อความที่ถูกตัด เนื้อหาที่ล้นจอ และปุ่มที่เล็กเกินไป",
    },
    T {
        en: "Helped build a read-only order assistant using the OpenAI Responses API.",
        th: "ร่วมพัฒนาผู้ช่วยค้นคำสั่งซื้อแบบอ่านอย่างเดียวด้วย OpenAI Responses API",
    },
    T {
        en: "The service checks order numbers in each answer against the original records. Staff can open those records to check the answer themselves.",
        th: "ระบบตรวจเลขคำสั่งซื้อในคำตอบกับข้อมูลต้นทาง พนักงานเปิดดูรายการจริงเพื่อตรวจสอบคำตอบได้",
    },
    T {
        en: "Contributed to Go services that manage company settings and check staff locations at clock-in.",
        th: "ร่วมพัฒนาบริการด้วย Go สำหรับจัดการการตั้งค่าของแต่ละบริษัทและตรวจว่าพนักงานอยู่ในพื้นที่ที่กำหนดเมื่อลงเวลาทำงาน",
    },
    T {
        en: "Connected Next.js member pages to a Rust API and helped set up sign-in with OpenID Connect.",
        th: "ร่วมตั้งค่าการเข้าสู่ระบบด้วย OpenID Connect และเชื่อมหน้าสมาชิกที่พัฒนาด้วย Next.js กับ API ที่เขียนด้วย Rust",
    },
    T {
        en: "Reviewed how PostgreSQL looks up orders in the work queue and which indexes it can use.",
        th: "ตรวจสอบวิธีที่ PostgreSQL ค้นหาคำสั่งซื้อในคิวงานและดัชนีที่ใช้ค้นหา",
    },
    T {
        en: "Maintained Linux servers running Nginx and PM2, installed security updates and reviewed how to back up and restore PostgreSQL databases.",
        th: "ดูแลเซิร์ฟเวอร์ Linux ที่ใช้ Nginx และ PM2 ติดตั้งแพตช์ความปลอดภัย และทบทวนวิธีสำรองและกู้คืนฐานข้อมูล PostgreSQL",
    },
    T {
        en: "Reviewed email logs when verification codes failed to arrive. Also helped add Cloudflare Turnstile to the sign-in page.",
        th: "ร่วมติดตั้ง Cloudflare Turnstile บนหน้าเข้าสู่ระบบ และตรวจประวัติการส่งอีเมลเมื่อผู้ใช้ไม่ได้รับรหัสยืนยัน",
    },
    T {
        en: "Updated the order list so each tab reflects the status of individual items in the work queue.",
        th: "ปรับแท็บในหน้ารายการคำสั่งซื้อให้แสดงผลตามสถานะของแต่ละรายการในคิวงาน",
    },
    T {
        en: "Updated the payment service to save related fee changes in one database transaction.",
        th: "ปรับระบบชำระเงินให้บันทึกการเปลี่ยนแปลงค่าธรรมเนียมที่เกี่ยวข้องกันในธุรกรรมฐานข้อมูลเดียว",
    },
];

const BULLETS_2: &[T] = &[
    T {
        en: "I prepared functional specifications from staff requirements and worked on two internal applications for access requests and digital signatures.",
        th: "ผมจัดทำข้อกำหนดการทำงานตามความต้องการของผู้ใช้ และร่วมพัฒนาระบบขอสิทธิ์เข้าใช้งานกับระบบลายมือชื่อดิจิทัล",
    },
    T {
        en: "Built Angular forms and Python services for staff access requests.",
        th: "พัฒนาแบบฟอร์มขอสิทธิ์เข้าใช้ระบบด้วย Angular และบริการรับคำขอด้วย Python",
    },
    T {
        en: "Contributed to a Java application for digital signatures and supported performance tests with LoadRunner.",
        th: "ร่วมพัฒนาระบบลายมือชื่อดิจิทัลด้วย Java และร่วมทดสอบประสิทธิภาพด้วย LoadRunner",
    },
];

const BULLETS_3: &[T] = &[
    T {
        en: "I translated user requirements into functional specifications for telecommunications applications and tested the resulting software.",
        th: "ผมนำความต้องการของผู้ใช้มาจัดทำข้อกำหนดการทำงานของระบบโทรคมนาคม และทดสอบระบบตามข้อกำหนดเหล่านั้น",
    },
    T {
        en: "Developed and tested Java and Spring Boot services that use Oracle. Ran the applications in Docker and Podman.",
        th: "พัฒนาและทดสอบบริการด้วย Java และ Spring Boot ที่เชื่อมกับฐานข้อมูล Oracle ใช้ Docker และ Podman สำหรับรันแอปพลิเคชัน",
    },
];

const BULLETS_4: &[T] = &[
    T {
        en: "Worked on database design and wrote stored procedures for internal insurance applications.",
        th: "ออกแบบฐานข้อมูลและเขียน stored procedure สำหรับระบบภายในบริษัทประกันภัย",
    },
    T {
        en: "Built the DMSPilot API in Java to send policy data to the Office of Insurance Commission (OIC) in real time. Used digital certificates and AES encryption to protect the data.",
        th: "พัฒนา DMSPilot API ด้วย Java เพื่อส่งข้อมูลกรมธรรม์ให้ คปภ. แบบเรียลไทม์ โดยใช้ใบรับรองดิจิทัลและเข้ารหัสข้อมูลด้วย AES",
    },
    T {
        en: "Developed TMB Tablet features for agent licensing and sales of personal accident and home insurance.",
        th: "พัฒนาฟังก์ชันใน TMB Tablet สำหรับจัดการใบอนุญาตตัวแทนและขายประกันอุบัติเหตุส่วนบุคคลกับประกันภัยบ้าน",
    },
    T {
        en: "Built tools for accounting statements and agent records, and developed web services for partners.",
        th: "พัฒนาเครื่องมือจัดทำรายการเดินบัญชีสำหรับฝ่ายบัญชี ระบบจัดการข้อมูลตัวแทน และเว็บเซอร์วิสสำหรับคู่ค้า",
    },
];

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn periods_use_one_style() {
        assert_eq!(JOBS[0].period(Lang::En), "May 2024 – Present");
        assert_eq!(JOBS[0].period(Lang::Th), "พ.ค. 2024 – ปัจจุบัน");
        assert_eq!(JOBS[3].period(Lang::En), "2022");
        assert_eq!(JOBS[4].period(Lang::Th), "2018 – 2022");
        assert_eq!(JOBS[1].role(Lang::Th), "Senior Tech Development Consultant · พาร์ตไทม์");
    }

    #[test]
    fn resume_and_portfolio_share_the_same_roles() {
        let expected = [
            ("experience-scb", "Software Engineering, Full Stack Developer", false),
            ("experience-inblackm", "Senior Tech Development Consultant", true),
            ("experience-tisco", "Backend Developer", false),
            ("experience-cat", "Programmer / Java Developer", false),
            ("experience-thai-insurance", "Programmer", false),
        ];
        assert_eq!(JOBS.len(), expected.len());
        for (job, (key, title, part_time)) in JOBS.iter().zip(expected) {
            assert_eq!((job.key, job.role, job.part_time), (key, title, part_time));
            for lang in [Lang::En, Lang::Th] {
                assert!(job.role(lang).starts_with(title));
                assert!(job.period(lang).starts_with(&job.start.label(lang)));
            }
        }
    }

    #[test]
    fn every_job_has_both_languages() {
        for job in JOBS {
            assert!(!job.bullets.is_empty(), "{}", job.key);
            for b in job.bullets {
                assert!(!b.en.is_empty() && !b.th.is_empty(), "{}", job.key);
            }
        }
    }
}

