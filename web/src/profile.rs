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
        en: "I began my career in insurance in 2018, developing Java applications for policy reporting and sales. In 2022, I worked on telecommunications services. From 2023 to 2024, I developed access management tools and contributed to a digital signature application in financial services.",
        th: "ผมเริ่มทำงานในธุรกิจประกันภัยเมื่อปี 2018 โดยพัฒนาระบบรายงานข้อมูลกรมธรรม์และระบบสนับสนุนการขายด้วย Java ในปี 2022 ผมทำงานด้านระบบโทรคมนาคม และในช่วงปี 2023–2024 ผมพัฒนาระบบจัดการสิทธิ์และร่วมพัฒนาแอปพลิเคชันลายมือชื่อดิจิทัลในภาคการเงิน",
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
        summary: "I develop banking APIs with Spring Boot. I also support the SCB Connect migration and work on Redis authentication and monthly anti-money laundering report delivery.",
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
        summary: "I coordinate development work on order and payment tools and maintain Linux services. I also contribute to technical SEO and AI-assisted order review.",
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
        en: "Developed and maintained banking APIs with Spring Boot. Supported SCB Connect migration testing and reviewed Kubernetes logs and deployment settings when services failed to start as expected.",
        th: "พัฒนาและดูแล API ธนาคารด้วย Spring Boot ร่วมทดสอบการย้ายระบบ SCB Connect และตรวจสอบบันทึกเหตุการณ์กับการตั้งค่า Kubernetes เมื่อบริการเริ่มทำงานไม่สำเร็จ",
    },
    T {
        en: "Upgraded Spring Boot and Spring Cloud and updated gateway settings, dependencies and CI/CD pipelines for Azure Kubernetes Service (AKS).",
        th: "อัปเกรด Spring Boot และ Spring Cloud พร้อมปรับการตั้งค่า Gateway ไลบรารี และ CI/CD pipeline ให้รองรับ Azure Kubernetes Service (AKS)",
    },
    T {
        en: "Worked on access token renewal for Azure Managed Redis. The gateway needs a valid token when it opens a new connection, including after a previous token has expired.",
        th: "ร่วมปรับปรุงการต่ออายุโทเคนสำหรับ Azure Managed Redis เพื่อให้ Gateway ใช้โทเคนที่ยังไม่หมดอายุเมื่อเปิดการเชื่อมต่อใหม่",
    },
    T {
        en: "Contributed to monthly anti-money laundering (AML) report delivery. The service retrieves files from Azure Blob Storage and sends a ZIP attachment. It distinguishes a month with no data from an email delivery failure.",
        th: "ร่วมพัฒนาส่วนส่งรายงานด้านการป้องกันการฟอกเงิน (AML) ประจำเดือน โดยดึงไฟล์จาก Azure Blob Storage และส่งเป็นไฟล์ ZIP ทางอีเมล ระบบแยกกรณีไม่มีข้อมูลในรอบเดือนออกจากกรณีส่งอีเมลไม่สำเร็จ",
    },
    T {
        en: "Worked on customer address updates so that omitting the address preserves the existing value. A separate request is required to clear it. Reviewed test cases for address changes, income values and audit timestamps.",
        th: "ร่วมปรับปรุง API ให้คงที่อยู่เดิมเมื่อคำขอไม่ระบุข้อมูลที่อยู่ และลบข้อมูลเมื่อมีคำขอให้ลบอย่างชัดเจน ทบทวนกรณีทดสอบการแก้ไขที่อยู่ รายได้ และเวลาที่บันทึกการเปลี่ยนแปลง",
    },
    T {
        en: "Worked on file generation requests from Azure Data Factory. The API returns a job ID so the team can track processing and investigate failures in the logs.",
        th: "ร่วมพัฒนาส่วนรับคำขอสร้างไฟล์จาก Azure Data Factory โดย API ส่งรหัสงานกลับเพื่อให้ทีมติดตามสถานะและตรวจสอบข้อผิดพลาดจากบันทึกการทำงาน",
    },
];

const BULLETS_1: &[T] = &[
    T {
        en: "Coordinate development of pricing and payment tools. Built React and Next.js screens that help staff review grouped orders and identify the employee responsible for each order.",
        th: "ดูแลงานของทีมพัฒนาเครื่องมือกำหนดราคาและตรวจสอบการชำระเงิน พัฒนาหน้าจอด้วย React และ Next.js ให้พนักงานตรวจสอบคำสั่งซื้อแบบกลุ่มและดูผู้รับผิดชอบแต่ละรายการ",
    },
    T {
        en: "Worked on checks for order ownership and status before a transfer. The order and its queue entry are updated together to keep staff assignments consistent.",
        th: "ร่วมพัฒนาขั้นตอนตรวจสอบผู้รับผิดชอบและสถานะก่อนส่งต่อคำสั่งซื้อ โดยปรับปรุงข้อมูลคำสั่งซื้อพร้อมกับรายการในคิวเพื่อให้ทั้งสองส่วนแสดงผู้รับผิดชอบตรงกัน",
    },
    T {
        en: "Worked on expiry rules for unpaid packages and the display of QR payment details for staff review.",
        th: "ร่วมพัฒนาเงื่อนไขหมดอายุของแพ็กเกจที่ยังไม่ชำระเงินและการแสดงข้อมูลการชำระผ่าน QR เพื่อให้พนักงานตรวจสอบ",
    },
    T {
        en: "Contributed to staff single sign-on (SSO) and reviewed how the applications validate sessions and handle sign-out.",
        th: "ร่วมพัฒนาการเข้าสู่ระบบครั้งเดียว (SSO) สำหรับพนักงาน และตรวจสอบการจัดการเซสชันเมื่อเข้าและออกจากระบบ",
    },
    T {
        en: "Worked on sitemap rules for a multilingual storefront so that pages marked noindex are excluded from the sitemap.",
        th: "ร่วมปรับเกณฑ์การสร้าง sitemap สำหรับหน้าร้านหลายภาษา เพื่อไม่ให้รวมหน้าที่กำหนด noindex",
    },
    T {
        en: "Updated page titles and main headings across languages so customers can identify the page and product in their selected language.",
        th: "ปรับชื่อหน้าเว็บและหัวข้อหลักให้ตรงกับภาษาและสินค้าที่ลูกค้ากำลังดู รวมถึงหน้าที่เปิดผ่าน URL ที่ไม่ได้ระบุภาษา",
    },
    T {
        en: "Contributed to a read-only assistant using the OpenAI Responses API to help staff look up order records.",
        th: "ร่วมพัฒนาผู้ช่วยค้นข้อมูลคำสั่งซื้อแบบอ่านอย่างเดียวสำหรับพนักงานด้วย OpenAI Responses API",
    },
    T {
        en: "The service checks the order references in an answer against the records it retrieved. Staff can inspect the original results directly.",
        th: "ระบบตรวจสอบเลขอ้างอิงในคำตอบกับข้อมูลที่ค้นพบ และพนักงานสามารถเปิดดูผลการค้นหาต้นทางได้โดยตรง",
    },
    T {
        en: "Contributed to Go services for managing organization settings and checking employee location at clock-in.",
        th: "ร่วมพัฒนาบริการด้วย Go สำหรับจัดการการตั้งค่าขององค์กรและตรวจสอบพื้นที่เมื่อลงเวลาทำงาน",
    },
    T {
        en: "Worked on OpenID Connect sign-in and integrated Next.js member pages with a Rust API.",
        th: "ร่วมพัฒนาการเข้าสู่ระบบด้วย OpenID Connect และเชื่อมหน้าสมาชิกใน Next.js กับ API ที่เขียนด้วย Rust",
    },
    T {
        en: "Reviewed PostgreSQL query plans and indexing options for order queue lookups.",
        th: "ตรวจสอบแผนการประมวลผลคำสั่ง SQL และพิจารณาการใช้ดัชนีสำหรับค้นหาข้อมูลคิวงานใน PostgreSQL",
    },
    T {
        en: "Maintained Linux services running Nginx and PM2. Applied security patches and reviewed PostgreSQL backup and recovery procedures.",
        th: "ดูแลบริการบน Linux ที่ใช้ Nginx และ PM2 ติดตั้งแพตช์ความปลอดภัย และทบทวนขั้นตอนสำรองและกู้คืนข้อมูล PostgreSQL",
    },
    T {
        en: "Worked on Cloudflare Turnstile checks during sign-in and reviewed email delivery logs to investigate missing verification codes.",
        th: "ร่วมปรับปรุงการตรวจสอบการเข้าสู่ระบบด้วย Cloudflare Turnstile และวิเคราะห์บันทึกการนำส่งอีเมลเมื่อผู้ใช้ไม่ได้รับรหัสยืนยัน",
    },
];

const BULLETS_2: &[T] = &[
    T {
        en: "Translated business requirements for access requests into Angular forms and Python services that process submissions. Worked with the project team to investigate defects identified during testing.",
        th: "วิเคราะห์ข้อกำหนดของกระบวนการขอสิทธิ์เข้าใช้งานระบบ พัฒนาหน้ารับคำขอด้วย Angular และบริการประมวลผลด้วย Python พร้อมร่วมวิเคราะห์ข้อผิดพลาดที่พบระหว่างการทดสอบกับทีมโครงการ",
    },
    T {
        en: "Contributed to a Java digital signature application, investigated defects and supported performance testing with LoadRunner.",
        th: "ร่วมพัฒนาระบบลายมือชื่อดิจิทัลด้วย Java วิเคราะห์ข้อผิดพลาด และร่วมทดสอบประสิทธิภาพด้วย LoadRunner",
    },
];

const BULLETS_3: &[T] = &[
    T {
        en: "Developed Java and Spring Boot features backed by Oracle and tested them against business requirements. Used GitLab for version control and Docker and Podman to run application containers.",
        th: "พัฒนาฟังก์ชันด้วย Java และ Spring Boot เชื่อมต่อฐานข้อมูล Oracle และทดสอบตามข้อกำหนดทางธุรกิจ ใช้ GitLab จัดการเวอร์ชันโค้ด และใช้ Docker กับ Podman สำหรับเรียกใช้งานแอปพลิเคชันในคอนเทนเนอร์",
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

