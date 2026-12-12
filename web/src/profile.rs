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
        en: "My career in software engineering began in 2018 with the development of a Java service for submitting insurance policies to the Office of Insurance Commission. In 2022, I moved into telecommunications, developing backend services and operational reports. From 2023 to 2024, I worked in financial services on access governance and digital signatures.",
        th: "ผมเริ่มทำงานด้านวิศวกรรมซอฟต์แวร์ในปี 2018 โดยพัฒนาระบบส่งข้อมูลกรมธรรม์ให้สำนักงานคณะกรรมการกำกับและส่งเสริมการประกอบธุรกิจประกันภัย (คปภ.) ด้วย Java ในปี 2022 ผมรับผิดชอบการพัฒนาระบบหลังบ้านและรายงานในธุรกิจโทรคมนาคม ก่อนย้ายมาพัฒนาระบบบริหารสิทธิ์การเข้าถึงและลายมือชื่อดิจิทัลในภาคการเงินช่วงปี 2023–2024",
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
        summary: "I develop banking APIs with Spring Boot. I supported the SCB Connect migration, updated how services reconnect to Azure Managed Redis and automated monthly anti-money laundering (AML) reports.",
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
        summary: "I lead the team that builds pricing and payment tools. I also manage Linux services, improve how search engines index our multilingual storefront and develop a read-only assistant for order reviews.",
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
            en: "I built a Windows tool that shows the current branch and pending changes across Git repositories in one browser view. A local PowerShell service collects the data so I can sort changes by date.",
            th: "ผมพัฒนาเครื่องมือบน Windows สำหรับดูสถานะของหลาย Git repository ในหน้าเดียว โดยใช้ PowerShell ดึงข้อมูลจากเครื่องมาแสดงในเบราว์เซอร์ ผมจึงตรวจสอบ branch ปัจจุบันและเรียงงานที่ค้างอยู่ตามวันที่ได้",
        },
    },
    Project {
        name: "AI Deck",
        url: "https://github.com/Wariddon/ai-deck",
        about: T {
            en: "I built a Windows app that lets me resume Codex CLI and Claude Code sessions. I can ask one tool to make a change and send the diff and test results to the other for review.",
            th: "ผมพัฒนาแอปบน Windows สำหรับเปิดบทสนทนาเดิมใน Codex CLI และ Claude Code เพื่อทำงานต่อ โดยให้เครื่องมือหนึ่งแก้โค้ด แล้วส่ง diff และผลทดสอบให้อีกเครื่องมือช่วยตรวจทาน",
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
        en: &[Text("Linux server administration, Nginx, PM2, PostgreSQL backup and restore, security patching, Cloudflare Turnstile and email delivery diagnostics")],
        th: &[Text("ดูแล Linux, Nginx และ PM2 สำรองและกู้คืน PostgreSQL ติดตั้งแพตช์ความปลอดภัย ตั้งค่า Cloudflare Turnstile และวิเคราะห์ปัญหาการส่งอีเมล")],
    },
    Skill {
        name: T {
            en: "Development and release process",
            th: "การพัฒนาและนำระบบขึ้นใช้งาน",
        },
        en: &[
            Text("I work with the team to define how APIs should handle unusual inputs, review regression tests and check service health before and after each release. See my notes on "),
            Link("workspace.html#sdlc-backend-delivery", "SDLC"),
            Text(" and a worked "),
            Link("workspace.html#tdd-address-patch", "TDD example"),
            Text("."),
        ],
        th: &[
            Text("ผมร่วมกับทีมกำหนดว่า API ควรตอบกลับอย่างไรเมื่อได้รับข้อมูลผิดรูปแบบ ทบทวนชุดทดสอบ regression และตรวจสอบการตั้งค่าและสถานะของบริการก่อนและหลังการเปิดใช้งานแต่ละครั้ง อ่านเพิ่มเติมเรื่อง "),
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
        en: &[Text("Claude and OpenAI Codex for debugging, code review, refactoring, SQL, regression tests and technical documentation")],
        th: &[Text("ใช้ Claude และ OpenAI Codex วิเคราะห์โค้ด ตรวจสอบข้อผิดพลาด ปรับโครงสร้างโค้ด เขียนชุดทดสอบและ SQL รวมถึงจัดทำเอกสารทางเทคนิค")],
    },
    Skill {
        name: T {
            en: "AI integration",
            th: "การเชื่อมต่อระบบกับ AI",
        },
        en: &[Text("OpenAI Responses API, server-side data retrieval, structured JSON responses and verification of order references")],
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
    en: "Completed the KBTG Java and Go Bootcamp and courses from FutureSkill, True Digital Academy and Coursera.",
    th: "ผ่านการอบรมหลักสูตร KBTG Java and Go Bootcamp และเรียนหลักสูตรเพิ่มเติมจาก FutureSkill, True Digital Academy และ Coursera",
};

// Resume bullet points, in the same order as `JOBS`.

const BULLETS_0: &[T] = &[
    T {
        en: "Developed banking APIs with Spring Boot and supported the SCB Connect migration from user acceptance testing (UAT) through release. Reviewed Kubernetes events and deployment settings to diagnose stalled rollouts on Amazon EKS.",
        th: "พัฒนา API สำหรับระบบธนาคารด้วย Spring Boot และร่วมทดสอบการย้ายระบบ SCB Connect ตั้งแต่ขั้นตอนตรวจรับโดยผู้ใช้ (UAT) จนถึงวันเปิดใช้งานจริง วิเคราะห์ Kubernetes events และการตั้งค่า Deployment เพื่อหาสาเหตุที่การอัปเดตระบบบน Amazon EKS หยุดชะงัก",
    },
    T {
        en: "Upgraded Spring Boot and Spring Cloud and updated gateway settings, dependencies and CI/CD pipelines for Azure Kubernetes Service (AKS).",
        th: "อัปเกรด Spring Boot และ Spring Cloud พร้อมปรับการตั้งค่า Gateway ไลบรารี และ CI/CD pipeline ให้รองรับ Azure Kubernetes Service (AKS)",
    },
    T {
        en: "A service could lose access to Azure Managed Redis if the gateway reused an expired Microsoft Entra token. I updated the shared connection libraries to renew tokens and made the gateway obtain the current token whenever it reconnects.",
        th: "เมื่อ Gateway เชื่อมต่อ Azure Managed Redis อีกครั้งด้วยโทเคน Microsoft Entra ที่หมดอายุ บริการอาจเชื่อมต่อไม่สำเร็จ ผมจึงปรับไลบรารีส่วนกลางให้ต่ออายุโทเคนและให้ Gateway ใช้โทเคนล่าสุดทุกครั้งที่เปิดการเชื่อมต่อใหม่",
    },
    T {
        en: "Developed a service that retrieves monthly anti-money laundering (AML) reports from Azure Blob Storage and distributes them as a ZIP attachment via SMTP. Separate notifications allow the compliance team to distinguish a month with no reportable data from an email delivery failure.",
        th: "พัฒนาบริการที่ดึงรายงานด้านการป้องกันการฟอกเงิน (AML) ประจำเดือนจาก Azure Blob Storage และส่งเป็นไฟล์ ZIP ทางอีเมลผ่าน SMTP โดยแยกการแจ้งเตือนเพื่อให้ฝ่ายกำกับดูแลทราบว่ารอบเดือนนั้นไม่มีข้อมูลที่ต้องรายงาน หรือเกิดข้อผิดพลาดในการนำส่งอีเมล",
    },
    T {
        en: "Customers may update their details without changing their address. I revised the API to retain the existing address when the field is omitted and remove it only on an explicit request. I added regression tests for both scenarios, large income values and audit timestamps.",
        th: "เมื่อลูกค้าแก้ไขข้อมูลส่วนอื่นโดยไม่ได้ส่งที่อยู่มา ระบบต้องคงที่อยู่เดิมไว้ ผมจึงปรับ API ให้ลบที่อยู่เฉพาะเมื่อได้รับคำขอให้ลบอย่างชัดเจน พร้อมเพิ่มชุดทดสอบทั้งสองกรณี รวมถึงกรณีรายได้มูลค่าสูงและการบันทึกเวลาสำหรับตรวจสอบย้อนหลัง",
    },
    T {
        en: "File generation can continue after the initial request. I developed an API that returns a job ID immediately, checks for duplicate submissions and logs each processing stage so the team can trace a failed request from Azure Data Factory.",
        th: "งานสร้างไฟล์อาจใช้เวลานาน ผมจึงพัฒนา API ให้ส่งรหัสงานกลับไปยัง Azure Data Factory ทันทีและสร้างไฟล์ต่อในเบื้องหลัง ระบบตรวจสอบคำขอซ้ำและบันทึกแต่ละขั้นตอนเพื่อให้ทีมงานติดตามสาเหตุเมื่องานไม่สำเร็จ",
    },
];

const BULLETS_1: &[T] = &[
    T {
        en: "I lead the development of pricing and payment verification tools. I designed React and Next.js screens that enable operations staff to review grouped orders, identify the assigned employee and check the relevant fulfillment round.",
        th: "ผมนำทีมพัฒนาเครื่องมือกำหนดราคาและตรวจสอบการชำระเงิน โดยออกแบบหน้าจอด้วย React และ Next.js ให้ฝ่ายปฏิบัติการตรวจสอบคำสั่งซื้อแบบกลุ่ม ระบุผู้รับผิดชอบ และติดตามรอบการดำเนินงานของแต่ละรายการได้",
    },
    T {
        en: "Staff rely on the work queue to identify who is responsible for each order. I restricted transfers to the current owner and updated the order and queue in one transaction. I tested repeated requests and rollback to verify that both records retained the same assignment.",
        th: "พนักงานใช้คิวงานเพื่อดูว่าใครรับผิดชอบแต่ละคำสั่งซื้อ ผมจึงกำหนดให้เฉพาะผู้รับผิดชอบปัจจุบันส่งต่องานได้ และให้ระบบบันทึกคำสั่งซื้อกับคิวงานในธุรกรรมเดียวกัน ผมทดสอบการส่งคำขอซ้ำและการย้อนกลับเมื่อบันทึกไม่สำเร็จ เพื่อยืนยันว่าทั้งสองส่วนระบุผู้รับผิดชอบตรงกัน",
    },
    T {
        en: "Set individual expiry dates for unpaid packages and preserved the original QR payment details for staff to review.",
        th: "กำหนดวันหมดอายุแยกตามแพ็กเกจที่ยังไม่ชำระเงิน และเก็บข้อมูลการชำระผ่าน QR เดิมไว้ให้พนักงานตรวจสอบ",
    },
    T {
        en: "Implemented single sign-on (SSO) for staff across System and Audit. Added regression tests for sign-in, session validation and sign-out.",
        th: "เชื่อมการเข้าสู่ระบบแบบ SSO ระหว่าง System และ Audit พร้อมทดสอบการเข้าสู่ระบบ การออกจากระบบ และการตรวจสอบ session ของแต่ละแอป",
    },
    T {
        en: "Search engines could receive conflicting instructions when the sitemap included pages marked noindex. I aligned the sitemap with the indexing rules for product and review pages across languages and added tests to detect any excluded page that reappears.",
        th: "หาก sitemap ระบุหน้าที่ตั้งค่า noindex ไว้ เครื่องมือค้นหาจะได้รับข้อมูลที่ขัดแย้งกัน ผมจึงปรับการสร้าง sitemap ให้ใช้เกณฑ์เดียวกับหน้าสินค้าและหน้ารีวิวในแต่ละภาษา พร้อมเพิ่มชุดทดสอบเพื่อตรวจจับหน้าที่ถูกยกเว้นแต่ยังปรากฏใน sitemap",
    },
    T {
        en: "Updated page titles and main headings across languages so customers can identify the page and product in their selected language.",
        th: "ปรับชื่อหน้าเว็บและหัวข้อหลักให้ตรงกับภาษาและสินค้าที่ลูกค้ากำลังดู รวมถึงหน้าที่เปิดผ่าน URL ที่ไม่ได้ระบุภาษา",
    },
    T {
        en: "To help staff investigate order inquiries, I developed a read-only assistant using the OpenAI Responses API. The server retrieves relevant orders and queue entries, then verifies each reference in the response against the retrieved records.",
        th: "ผมพัฒนาผู้ช่วย AI ด้วย OpenAI Responses API เพื่อให้พนักงานค้นข้อมูลประกอบการตอบข้อซักถามเกี่ยวกับคำสั่งซื้อ โดยจำกัดสิทธิ์ให้อ่านข้อมูลเท่านั้น เซิร์ฟเวอร์จะตรวจสอบเลขอ้างอิงในคำตอบกับคำสั่งซื้อและคิวงานที่ค้นพบ",
    },
    T {
        en: "If the assistant cites an order that cannot be verified, staff can inspect the original search results and continue their review without relying on the generated answer.",
        th: "หากผู้ช่วยอ้างถึงคำสั่งซื้อที่ตรวจสอบไม่ได้ พนักงานสามารถเปิดผลการค้นหาต้นฉบับและดำเนินการตรวจสอบต่อจากข้อมูลจริงได้โดยตรง",
    },
    T {
        en: "Contributed to a Go-based ERP system that separates credentials by organization and checks whether employees are within an authorized branch area when recording attendance.",
        th: "ร่วมพัฒนาระบบ ERP ด้วย Go เพื่อแยกข้อมูลรับรองของแต่ละองค์กรและตรวจสอบว่าพนักงานอยู่ในพื้นที่ของสาขาที่ได้รับอนุญาตขณะลงเวลาทำงาน",
    },
    T {
        en: "Implemented OpenID Connect sign-in and connected Next.js profiles, groups, and feeds to a Rust API. Developed storefront and catalog features for a separate marketplace.",
        th: "พัฒนาระบบสมาชิกด้วย OpenID Connect และเชื่อมหน้าโปรไฟล์ กลุ่ม และฟีดใน Next.js กับ API ที่เขียนด้วย Rust รวมถึงดูแลหน้าร้านและรายการสินค้าของ marketplace",
    },
    T {
        en: "Added an index to a PostgreSQL work queue and examined 18 query plans from the production workload. All 18 used the new index.",
        th: "เพิ่มดัชนีสำหรับคิวงานใน PostgreSQL และตรวจสอบแผนการประมวลผลคำสั่ง SQL จากระบบที่ใช้งานจริงจำนวน 18 กรณี ผลการตรวจสอบยืนยันว่าทั้ง 18 กรณีใช้ดัชนีใหม่",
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
        en: "Translated business requirements for access requests into Angular forms and Python services that process submissions. Worked with the project team to investigate defects identified during testing.",
        th: "วิเคราะห์ข้อกำหนดของกระบวนการขอสิทธิ์เข้าใช้งานระบบ พัฒนาหน้ารับคำขอด้วย Angular และบริการประมวลผลด้วย Python พร้อมร่วมวิเคราะห์ข้อผิดพลาดที่พบระหว่างการทดสอบกับทีมโครงการ",
    },
    T {
        en: "Contributed to a Java application that signs documents and verifies signatures using multiple certificates. Investigated defects during acceptance testing and supported performance testing with LoadRunner.",
        th: "ร่วมพัฒนาแอปพลิเคชัน Java สำหรับลงนามและตรวจสอบลายมือชื่อดิจิทัลในเอกสารด้วยใบรับรองหลายฉบับ วิเคราะห์ข้อผิดพลาดระหว่างการทดสอบและร่วมทดสอบประสิทธิภาพด้วย LoadRunner",
    },
];

const BULLETS_3: &[T] = &[
    T {
        en: "Developed Java and Spring Boot services backed by Oracle, prepared operational reports with JasperReports and tested application behavior against requirements agreed with the project owner. Used Docker and Podman to run application containers.",
        th: "พัฒนาบริการด้วย Java และ Spring Boot เชื่อมต่อฐานข้อมูล Oracle จัดทำรายงานด้วย JasperReports และทดสอบการทำงานตามข้อกำหนดที่ตกลงร่วมกับเจ้าของโครงการ โดยใช้ Docker และ Podman สำหรับเรียกใช้งานแอปพลิเคชันในคอนเทนเนอร์",
    },
];

const BULLETS_4: &[T] = &[
    T {
        en: "Developed Java web applications and database procedures for policy administration, account statements and transactions involving insurance partners.",
        th: "พัฒนาเว็บแอปพลิเคชันด้วย Java และเขียน stored procedure สำหรับงานบริหารกรมธรรม์ การจัดทำรายการเดินบัญชี และการดำเนินงานร่วมกับคู่ค้าประกันภัย",
    },
    T {
        en: "Built the DMSPilot REST API to submit policies to the Office of Insurance Commission (OIC) in real time, using digital certificates and AES encryption.",
        th: "พัฒนา DMSPilot REST API สำหรับส่งข้อมูลกรมธรรม์ให้ คปภ. แบบเรียลไทม์ พร้อมจัดการใบรับรองและเข้ารหัสข้อมูลด้วย AES",
    },
    T {
        en: "Developed TMB Tablet features for insurance sales and agent licensing. The supporting services used Java and Spring with SQL Server, DB2 and Informix.",
        th: "พัฒนาฟังก์ชันการขายประกันภัยและการจัดการใบอนุญาตตัวแทนใน TMB Tablet โดยใช้ Java และ Spring ร่วมกับ SQL Server, DB2 และ Informix สำหรับระบบสนับสนุน",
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

