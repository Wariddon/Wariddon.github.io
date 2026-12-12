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
    fn label(self, lang: Lang) -> String {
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
        en: "I’ve built software for banking, insurance and digital commerce since 2018. I design Java and Spring Boot APIs, migrate services to Kubernetes and lead a team building order and payment systems. My work also covers technical SEO, AI tools for order review and the Linux infrastructure behind these services.",
        th: "ผมพัฒนาซอฟต์แวร์สำหรับธุรกิจธนาคาร ประกันภัย และอีคอมเมิร์ซมาตั้งแต่ปี 2018 งานหลักของผมคือออกแบบ API ด้วย Java และ Spring Boot ย้ายบริการขึ้น Kubernetes และนำทีมพัฒนาระบบคำสั่งซื้อและการชำระเงิน ผมยังดูแลเซิร์ฟเวอร์ Linux ปรับ Technical SEO ให้หน้าร้าน และพัฒนาเครื่องมือ AI เพื่อช่วยทีมตรวจสอบคำสั่งซื้อ",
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
        summary: "I develop Spring Boot APIs for banking services. I supported the SCB Connect migration, updated how services reconnect to Azure Managed Redis and automated monthly AML report delivery.",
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
        summary: "I lead the team building pricing, order review and payment tools. I also work on technical SEO for the multilingual storefront, a read-only AI assistant for staff and the Linux services behind the platform.",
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
            th: "กลุ่มทิสโก้",
        },
        short: "TISCO Financial Group",
        abbr: None,
        start: ym(2023, 0),
        end: Some(ym(2024, 0)),
        role: "Backend Developer",
        part_time: false,
        summary: "I built Python APIs and Angular screens for access requests, contributed to a Java digital signature service and supported performance testing with LoadRunner.",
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
        summary: "I developed and tested Spring Boot features backed by Oracle and used Docker and Podman to run the services.",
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
        summary: "I built a Java API for submitting insurance policies to the Office of Insurance Commission and worked on TMB Tablet and internal applications.",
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
            en: "I developed a Windows workspace for managing multiple Git repositories. A local PowerShell service powers a browser view for monitoring the current branch and sorting pending work by date.",
            th: "ผมพัฒนาแอปบน Windows สำหรับติดตามหลาย Git repository ผ่านเบราว์เซอร์จากหน้าเดียว โดยใช้ PowerShell ทำงานบนเครื่อง แสดง branch ปัจจุบันและจัดเรียงงานค้างจากแต่ละ repository ตามวันที่",
        },
    },
    Project {
        name: "AI Deck",
        url: "https://github.com/Wariddon/ai-deck",
        about: T {
            en: "I developed a Windows desktop app for Codex CLI and Claude Code. It resumes existing sessions, assigns implementation to one tool, and passes its diff and test results to the other for review.",
            th: "ผมพัฒนาแอปบน Windows สำหรับดำเนินงานต่อจากบทสนทนาเดิมใน Codex CLI หรือ Claude Code เมื่อใช้ทั้งสองเครื่องมือ ผมให้เครื่องมือหนึ่งแก้ไขโค้ด แล้วส่ง diff และผลการทดสอบให้อีกเครื่องมือตรวจสอบ",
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
        en: &[Text("Java, Kotlin, Spring Boot, Spring Cloud Gateway, Spring WebFlux, Node.js, Express.js, Go, Python, Rust")],
        th: &[Text("Java, Kotlin, Spring Boot, Spring Cloud Gateway, Spring WebFlux, Node.js, Express.js, Go, Python, Rust")],
    },
    Skill {
        name: T {
            en: "Frontend",
            th: "หน้าเว็บ (Frontend)",
        },
        en: &[Text("JavaScript, React, Next.js, Angular")],
        th: &[Text("JavaScript, React, Next.js, Angular")],
    },
    Skill {
        name: T {
            en: "Data and integration",
            th: "ข้อมูลและการเชื่อมต่อระบบ",
        },
        en: &[Text("PostgreSQL, SQL Server, MySQL, Oracle, DB2, Redis, Kafka, REST and SOAP APIs")],
        th: &[Text("PostgreSQL, SQL Server, MySQL, Oracle, DB2, Redis, Kafka, REST API และ SOAP API")],
    },
    Skill {
        name: T {
            en: "Cloud and delivery",
            th: "Cloud และ Deployment",
        },
        en: &[Text("Azure AKS, Azure Managed Redis, Blob Storage, Entra Managed Identity, AWS, Docker, Kubernetes, Jenkins, Argo CD, GitLab")],
        th: &[Text("Azure AKS, Azure Managed Redis, Blob Storage, Entra Managed Identity, AWS, Docker, Kubernetes, Jenkins, Argo CD, GitLab")],
    },
    Skill {
        name: T {
            en: "Server operations and security",
            th: "เซิร์ฟเวอร์และความปลอดภัย",
        },
        en: &[Text("Linux server administration, Nginx, PM2, PostgreSQL backup and restore, security patching, Cloudflare Turnstile and email delivery diagnostics")],
        th: &[Text("ดูแล Linux, Nginx และ PM2 สำรองและกู้คืน PostgreSQL ติดตั้งแพตช์ความปลอดภัย ตั้งค่า Cloudflare Turnstile และวิเคราะห์ปัญหาการส่งอีเมล")],
    },
    Skill {
        name: T {
            en: "Software delivery",
            th: "กระบวนการพัฒนาและปล่อยระบบ",
        },
        en: &[
            Text("I agree on API behavior and edge cases, review regression tests, and check configuration and service health around a release. See my notes on "),
            Link("workspace.html#sdlc-backend-delivery", "SDLC"),
            Text(" and a worked "),
            Link("workspace.html#tdd-address-patch", "TDD example"),
            Text("."),
        ],
        th: &[
            Text("ผมตกลงพฤติกรรมของ API และเคสขอบกับทีม ตรวจชุดทดสอบ Regression และเช็ก Config กับสถานะบริการก่อนและหลังปล่อย ดูโน้ต "),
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
            en: "AI development",
            th: "การใช้ AI ในงานพัฒนา",
        },
        en: &[Text("Claude and OpenAI Codex for tracing requests, reviewing changes and drafting regression tests")],
        th: &[Text("ใช้ Claude และ OpenAI Codex วิเคราะห์โค้ด ตรวจสอบข้อผิดพลาด ปรับโครงสร้างโค้ด เขียนชุดทดสอบและ SQL รวมถึงจัดทำเอกสารทางเทคนิค")],
    },
    Skill {
        name: T {
            en: "AI integration",
            th: "การผสาน AI เข้ากับระบบ",
        },
        en: &[Text("OpenAI Responses API, server-side context retrieval, structured JSON output, evidence references and response validation")],
        th: &[Text("ดึงข้อมูลฝั่งเซิร์ฟเวอร์และตรวจสอบคำตอบรูปแบบ JSON จาก OpenAI Responses API เทียบกับข้อมูลต้นทาง")],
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
    en: "Completed the KBTG Java and Go Bootcamp and additional coursework through FutureSkill, True Digital Academy, and Coursera.",
    th: "ผ่านการอบรมหลักสูตร KBTG Java and Go Bootcamp และศึกษาต่อผ่าน FutureSkill, True Digital Academy และ Coursera",
};

// Resume bullet points, in the same order as `JOBS`.

const BULLETS_0: &[T] = &[
    T {
        en: "Developed Spring Boot banking APIs and supported the SCB Connect migration through testing and release. Investigated stalled AWS EKS rollouts using Kubernetes events and deployment settings.",
        th: "พัฒนา API ธนาคารด้วย Spring Boot และร่วมย้าย SCB Connect ตั้งแต่การทดสอบ UAT จนถึงการนำขึ้น production วิเคราะห์ Kubernetes events และการตั้งค่า Deployment เพื่อหาสาเหตุที่ Pod ค้างหลัง deploy บน AWS EKS",
    },
    T {
        en: "Modernized Spring Boot and Spring Cloud services for Azure AKS, including gateway configuration, dependencies, and CI/CD settings.",
        th: "อัปเกรด Spring Boot และ Spring Cloud พร้อมปรับ Gateway, library และ CI/CD pipeline ให้รองรับ Azure AKS",
    },
    T {
        en: "Integrated Azure Managed Redis using Entra Managed Identity and updated token renewal and connection pooling to refresh credentials on reconnect.",
        th: "เชื่อมบริการกับ Azure Managed Redis ผ่าน Entra Managed Identity ปรับขั้นตอนต่ออายุ token และสลับ connection pool เพื่อให้บริการใช้ token ใหม่เมื่อเชื่อมต่ออีกครั้ง",
    },
    T {
        en: "Automated monthly AML report emails by retrieving files from Azure Blob Storage, sending ZIP attachments via SMTP, and notifying the team of missing data or delivery failures.",
        th: "พัฒนาระบบส่งรายงาน AML รายเดือน โดยอ่านไฟล์จาก Azure Blob Storage จัดเป็นไฟล์แนบ ZIP และส่งอีเมลผ่าน SMTP พร้อมแจ้งทีมเมื่อไม่มีข้อมูลหรือส่งไม่สำเร็จ",
    },
    T {
        en: "Updated customer APIs to distinguish omitted addresses from requests to clear them. Added regression tests for address changes, large income values, and audit timestamps.",
        th: "ปรับ API ให้แยกกรณีไม่ส่งข้อมูลที่อยู่และกรณีขอล้างที่อยู่เดิม เพิ่มชุดทดสอบการแก้ไขที่อยู่ ยอดรายได้สูง และเวลาที่บันทึกเพื่อการตรวจสอบย้อนหลัง",
    },
    T {
        en: "Developed an Azure Data Factory batch API that returns a job ID during file generation, detects duplicate requests, and logs each stage.",
        th: "พัฒนา API รับงานจาก Azure Data Factory โดยตรวจสอบคำขอซ้ำและส่ง job ID กลับทันที เพื่อให้ทีมติดตามขั้นตอนสร้างไฟล์จาก log",
    },
];

const BULLETS_1: &[T] = &[
    T {
        en: "Led the development team and built React and Next.js tools for pricing, payments and order review. Staff can see who is responsible for each group of orders.",
        th: "นำทีมพัฒนาและสร้างเครื่องมือกำหนดราคา ตรวจสอบการชำระเงิน และติดตามคำสั่งซื้อด้วย React และ Next.js โดยแสดงผู้รับผิดชอบแต่ละกลุ่มคำสั่งซื้อให้ทีมงานเห็นได้ทันที",
    },
    T {
        en: "Restricted handovers to current order owners and prevented duplicate transfers on retry. Set unpaid packages to expire individually and retained the original QR payment for staff review.",
        th: "ตรวจสอบผู้รับผิดชอบคำสั่งซื้อก่อนส่งต่องานและป้องกันการส่งต่อซ้ำเมื่อระบบ retry กำหนดให้แพ็กเกจที่ยังไม่ชำระหมดอายุแยกกัน โดยยังเปิดดูรายการ QR เดิมได้",
    },
    T {
        en: "Integrated staff SSO across System and Audit, including session verification, sign-in and sign-out, and regression testing.",
        th: "เชื่อมการเข้าสู่ระบบแบบ SSO ระหว่าง System และ Audit พร้อมทดสอบการเข้าสู่ระบบ การออกจากระบบ และการตรวจสอบ session ของแต่ละแอป",
    },
    T {
        en: "Aligned sitemap entries with the indexing rules for product and review pages. Added tests to catch cases where the sitemap listed a page marked noindex.",
        th: "ปรับ sitemap ให้ใช้เกณฑ์เดียวกับหน้าสินค้าและหน้ารีวิวในการกำหนดว่าให้ระบบค้นหาจัดทำดัชนีหน้าใด พร้อมเพิ่มเทสต์ตรวจกรณีที่ sitemap มีหน้าที่กำหนด noindex",
    },
    T {
        en: "Updated page titles and main headings across languages so customers can identify the page and product in their selected language.",
        th: "ปรับชื่อหน้าเว็บและหัวข้อหลักให้ตรงกับภาษาและสินค้าที่ลูกค้ากำลังดู รวมถึงหน้าที่เปิดผ่าน URL ที่ไม่ได้ระบุภาษา",
    },
    T {
        en: "Built a read-only order assistant using the OpenAI Responses API. The server retrieves relevant orders and checks the references in each structured response against those records.",
        th: "พัฒนาผู้ช่วยค้นหาคำสั่งซื้อแบบอ่านอย่างเดียวด้วย OpenAI Responses API โดยให้เซิร์ฟเวอร์ค้นข้อมูลและตรวจสอบรายการที่ AI อ้างถึงในคำตอบรูปแบบ JSON กับข้อมูลต้นทาง",
    },
    T {
        en: "Kept the original search results available when an AI response fails validation, so staff can review the order directly without relying on an unverified answer.",
        th: "ออกแบบให้พนักงานเปิดดูผลการค้นหาต้นฉบับได้แม้คำตอบของ AI ไม่ผ่านการตรวจสอบ จึงตรวจสอบคำสั่งซื้อต่อจากข้อมูลจริงได้ทันที",
    },
    T {
        en: "Contributed to Go ERP services for multi-tenant administration, tenant secret storage, and attendance geofencing.",
        th: "ร่วมพัฒนาบริการ ERP ด้วย Go สำหรับหลายองค์กร รองรับการจัดเก็บข้อมูลลับแยกตามองค์กรและการตรวจสอบพื้นที่ลงเวลาทำงาน",
    },
    T {
        en: "Implemented OpenID Connect sign-in and connected Next.js profiles, groups, and feeds to a Rust API. Developed storefront and catalog features for a separate marketplace.",
        th: "พัฒนาระบบสมาชิกด้วย OpenID Connect และเชื่อมหน้าโปรไฟล์ กลุ่ม และฟีดใน Next.js กับ API ที่เขียนด้วย Rust รวมถึงดูแลหน้าร้านและรายการสินค้าของ marketplace",
    },
    T {
        en: "Added a PostgreSQL index for a production queue and verified that all 18 query plans reviewed used it.",
        th: "เพิ่ม index สำหรับคิวงานบน PostgreSQL ใน production และตรวจสอบ query plan ทั้ง 18 กรณี ยืนยันว่าทุกกรณีใช้ index ใหม่",
    },
    T {
        en: "Maintained Linux servers running Nginx, PostgreSQL, and PM2. Applied security patches, tested database restores, and verified service health after cutovers.",
        th: "ดูแล Linux, Nginx, PostgreSQL และ PM2 โดยติดตั้งแพตช์ความปลอดภัย ทดสอบการกู้คืนฐานข้อมูลจากข้อมูลสำรอง และตรวจสอบความพร้อมของบริการหลังอัปเดต",
    },
    T {
        en: "Integrated Cloudflare Turnstile and verified that sign-in rejected missing or invalid tokens. Traced missing OTP emails using Cloudflare delivery events and SMTP responses.",
        th: "ติดตั้ง Cloudflare Turnstile ในขั้นตอนเข้าสู่ระบบและทดสอบว่าคำขอที่ไม่มี token หรือใช้ token ไม่ถูกต้องไม่สามารถเปิด session ได้ วิเคราะห์ปัญหาการส่งอีเมล OTP จากประวัติการส่งบน Cloudflare และรหัสตอบกลับของ SMTP",
    },
];

const BULLETS_2: &[T] = &[
    T {
        en: "Developed Python backend services and Angular interfaces for access governance workflows.",
        th: "พัฒนาบริการด้วย Python และส่วนติดต่อผู้ใช้ด้วย Angular สำหรับจัดการสิทธิ์การเข้าถึงระบบ",
    },
    T {
        en: "Contributed to a Java digital signature system, investigated defects, and supported performance testing with LoadRunner.",
        th: "ร่วมพัฒนาระบบลายมือชื่อดิจิทัลด้วย Java วิเคราะห์สาเหตุของข้อผิดพลาด และทดสอบประสิทธิภาพด้วย LoadRunner",
    },
];

const BULLETS_3: &[T] = &[
    T {
        en: "Developed Java and Spring Boot features and supported testing with Oracle, Docker, Podman, and GitLab.",
        th: "พัฒนาฟังก์ชันด้วย Java และ Spring Boot พร้อมร่วมทดสอบระบบโดยใช้ Oracle, Docker, Podman และ GitLab",
    },
];

const BULLETS_4: &[T] = &[
    T {
        en: "Developed Java web applications, backend services, stored procedures and database-driven business workflows.",
        th: "พัฒนาเว็บแอปพลิเคชันและระบบหลังบ้านด้วย Java รวมถึงเขียน stored procedure สำหรับงานภายใน",
    },
    T {
        en: "Developed the DMSPilot REST API for real-time policy submission to OIC, including certificate handling and AES encryption.",
        th: "พัฒนา DMSPilot REST API สำหรับส่งข้อมูลกรมธรรม์ให้ คปภ. แบบเรียลไทม์ พร้อมจัดการใบรับรองและเข้ารหัสข้อมูลด้วย AES",
    },
    T {
        en: "Developed TMB Tablet and internal administrative, statement, partner, and agent systems using Java, Spring, SQL Server, DB2, and Informix.",
        th: "พัฒนา TMB Tablet และระบบภายในสำหรับงานธุรการ รายการเดินบัญชี การจัดการคู่ค้าและตัวแทน ด้วย Java, Spring, SQL Server, DB2 และ Informix",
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
    fn every_job_has_both_languages() {
        for job in JOBS {
            assert!(!job.bullets.is_empty(), "{}", job.key);
            for b in job.bullets {
                assert!(!b.en.is_empty() && !b.th.is_empty(), "{}", job.key);
            }
        }
    }
}

