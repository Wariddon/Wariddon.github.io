const PORTFOLIO = "https://wariddon.github.io";
const utf8 = new TextEncoder();
const b64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const bytes = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));
const esc = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const uid = () => crypto.randomUUID();
const today = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0,10);
const validDate = date => /^\d{4}-\d\d-\d\d$/.test(date) && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0,10) === date;
const digest = async text => b64(await crypto.subtle.digest("SHA-256", utf8.encode(text)));

function page(body, theme, status = 200) {
  return new Response(`<!doctype html><html lang="en" data-theme="${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MyNote</title><style>
  *{box-sizing:border-box}html{color-scheme:dark;--bg:#0e0e0e;--ink:#f2f2f2;--muted:#babfbc;--line:#424943;--accent:#9be1be;--on:#112a24}html[data-theme=light]{color-scheme:light;--bg:#f4f8f5;--ink:#192e27;--muted:#476055;--line:#a7b8ad;--accent:#135c4c;--on:#fff}
  body{margin:0;padding:8px 4px 20px;background:var(--bg);color:var(--ink);font:16px/1.55 system-ui,sans-serif}h2{font-size:1.25rem;margin:0 0 12px}p{margin:6px 0 12px}.note,time{color:var(--muted)}label{display:grid;gap:4px}input,textarea,select,button{font:inherit;border-radius:7px;padding:9px 11px;min-height:44px}input,textarea,select{background:var(--bg);color:var(--ink);border:1px solid var(--line);width:100%;min-width:0}textarea{resize:vertical}button{border:0;background:var(--accent);color:var(--on);cursor:pointer;font-weight:600}.quiet{background:transparent;color:var(--ink);border:1px solid var(--line)}.row{display:flex;gap:8px;align-items:end;flex-wrap:wrap}.editor,.unlock{display:grid;gap:12px;align-content:start}.unlock{max-width:320px}.columns{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);gap:clamp(16px,3vw,48px)}header{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid var(--line);padding-bottom:10px;margin-bottom:16px}ul{list-style:none;padding:0}li{border-top:1px solid var(--line);padding:12px 0}li p{white-space:pre-wrap;overflow-wrap:anywhere}.msg{font-weight:600}@media(max-width:720px){.columns{display:block}section+section{margin-top:26px}}
  body:has(.pin-screen){padding:0}
  .pin-screen{min-height:min(100svh,650px);display:grid;place-items:center;padding:24px 8px}
  .pin-card{--surface:#181b19;--panel:#101612;--stroke:#39423c;--field:#101211;--error:#ffb8ac;width:min(100%,760px);display:grid;grid-template-columns:minmax(0,.82fr) minmax(0,1.18fr);border:1px solid var(--stroke);border-radius:18px;overflow:hidden;background:var(--surface);box-shadow:0 16px 48px #0002}
  [data-theme=light] .pin-card{--surface:#fff;--panel:#e3eee7;--stroke:#b8cabe;--field:#f9fcfa;--error:#943326}
  .book-panel{display:grid;place-items:center;background:radial-gradient(ellipse at 50% 35%,#81b39a22,transparent 68%),var(--panel);padding:32px;border-inline-end:1px solid var(--stroke)}
  .pin-book{position:relative;width:158px;aspect-ratio:.76;border-radius:5px 13px 12px 4px;border:1px solid #528770;background:linear-gradient(90deg,#234438 0 5%,#3f6d59 6%,#234639 8%,#315744 12%,#254335 82%,#203d30);transform:rotate(-7deg);box-shadow:1px 2px #acbbab,2px 4px #738778,3px 6px #bcc8bb,4px 8px #274b3a,5px 17px 18px #071c1238}
  .pin-book:after{content:"";position:absolute;inset:0 14px 0 auto;width:8px;background:repeating-linear-gradient(0deg,#19362a 0 2px,#244333 2px 3px);box-shadow:1px 0 2px #082416}
  .book-mark{position:absolute;left:23%;top:21%;width:46%;fill:#c0f1d2}
  .book-owner{position:absolute;left:18%;bottom:14%;font:600 13px/1.35 system-ui;color:#e1efde;letter-spacing:.015em}
  .pin-form{display:grid;align-content:center;gap:18px;padding:clamp(24px,4vw,48px);min-width:0}
  .pin-form h2{font-size:clamp(1.7rem,3vw,2.2rem);font-weight:650;letter-spacing:-.045em;margin:0 0 4px;line-height:1.12}
  .pin-form label{font-size:.94rem;font-weight:600;margin-bottom:6px}
  .pin-form input{background:var(--field);border:1px solid var(--stroke);height:54px;padding:8px 14px;font:600 22px/1.4 ui-monospace,monospace;letter-spacing:.4em}
  .pin-form input::placeholder{color:var(--muted);opacity:.65}
  .pin-form :focus-visible{outline:3px solid var(--accent);outline-offset:3px}
  .pin-form input[aria-invalid=true]{border-color:var(--error)}
  .pin-form .pin-message{margin:8px 0 0;color:var(--error);font-size:.94rem}
  .pin-form button{min-height:48px;display:flex;justify-content:center;align-items:center;gap:9px}
  .pin-form button:hover{filter:brightness(.95)}
  @media(max-width:570px){
    .pin-screen{min-height:auto;padding:12px 2px}
    .pin-card{max-width:390px;grid-template-columns:1fr}
    .book-panel{padding:18px;border-inline-end:0;border-bottom:1px solid var(--stroke)}
    .pin-book{width:58px;border-radius:3px 5px 5px 2px;box-shadow:1px 1px #acbbab,2px 3px #738778,4px 8px 9px #071c1238}
    .pin-book:after{right:5px;width:3px}
    .book-mark{top:32%}.book-owner{display:none}
    .pin-form{padding:22px;gap:16px}
  }
  @media(max-height:420px) and (max-width:570px){.book-panel{display:none}}
  .monthly-log{--shade:color-mix(in srgb,var(--ink) 5%,var(--bg));--rule:color-mix(in srgb,var(--line) 78%,var(--bg));padding:4px}
  .journal-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid var(--rule);padding:0 0 12px;margin-bottom:16px}
  .journal-bar h1{margin:0;font-size:clamp(1.25rem,2.2vw,1.65rem);line-height:1.2}
  .journal-tools{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px 20px;align-items:start;margin-bottom:16px}
  .month-picker{grid-column:1;grid-row:1;display:flex;align-items:center;flex-wrap:wrap;gap:8px}
  .month-picker label{min-width:0}.month-picker input{max-width:100%}
  .entry-creator{grid-column:1/-1;grid-row:1;pointer-events:none;min-width:0}
  .entry-creator summary,.entry-creator form{pointer-events:auto}
  .entry-creator summary{display:flex;justify-content:center;align-items:center;gap:.45em;list-style:none;width:max-content;margin-left:auto;border-radius:7px;min-height:44px;padding:8px 14px;color:var(--on);background:var(--accent);cursor:pointer;font-weight:650}
  .entry-creator summary::-webkit-details-marker{display:none}
  .entry-creator summary::before{content:"+";font-size:1.18em}.entry-creator[open] summary::before{content:"−"}
  .entry-creator .editor{margin-top:14px;background:var(--shade);padding:16px;border-radius:8px;grid-template-columns:minmax(0,2.2fr) minmax(100px,.7fr) minmax(140px,1fr);align-items:start}
  .entry-creator textarea{min-height:75px}.entry-creator .note{font-size:.85rem;line-height:1.4}.entry-creator .save{grid-column:1/-1}
  .log-table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:1rem}
  .log-table .date-col{width:7rem}.log-table .status-col{width:6rem}.log-table .actions-col{width:5rem}
  .log-table th,.log-table td{text-align:left;vertical-align:top;padding:12px;border-bottom:1px solid var(--rule)}
  .log-table th{background:var(--shade);font-size:.86rem;color:var(--muted);font-weight:600;border-block:1px solid var(--rule)}
  .log-table td{vertical-align:middle}.log-table .work{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.5}
  .log-table time,.entry-status{white-space:nowrap}.log-table time{font-variant-numeric:tabular-nums}
  .entry-status{display:inline-flex;align-items:center;gap:6px;font-size:.9rem}.entry-status::before{content:"";width:7px;height:7px;border-radius:50%;border:1px solid currentColor}.entry-status.done{color:var(--accent)}.entry-status.done::before{background:currentColor}
  .log-table .actions{text-align:right}.more{line-height:1;letter-spacing:.08em;min-width:44px}
  .entry-menu{text-align:left;color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:20px;width:min(340px,90vw);box-shadow:0 8px 36px #0004}
  .entry-menu::backdrop{background:#0006}.entry-menu strong,.entry-menu .menu-work{display:block}.menu-work{overflow-wrap:anywhere;margin:6px 0 14px}
  .entry-menu .row{margin-top:10px}.empty-row{color:var(--muted)}.monthly-log :focus-visible{outline:2px solid var(--accent);outline-offset:2px}
  .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}
  @media(max-width:640px){
    .monthly-log{padding:2px}.month-picker{gap:6px}.month-picker input{max-width:10.4rem}
    .entry-creator .editor{grid-template-columns:1fr 1fr}.entry-creator .work-input{grid-column:1/-1}
    .log-table th,.log-table td{padding:8px 4px}.log-table .date-col{width:3.3rem}.log-table .status-col{width:3.8rem}.log-table .actions-col{width:3.1rem}.entry-status{font-size:.83rem;gap:4px}.log-table time{font-size:.86rem}.log-table th{font-size:.8rem}
  }
  @media(max-width:440px){
    .journal-tools{display:flex;flex-direction:column;gap:9px}.entry-creator{width:100%}.entry-creator summary{margin-left:0}.entry-creator .editor{grid-template-columns:1fr}
  }
  .monthly-log input[type=checkbox]{width:20px;height:20px;min-height:0;flex:none;margin:0;accent-color:var(--accent);cursor:pointer}
  .monthly-log .check-cell{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;cursor:pointer}
  .monthly-log .repeat-option{display:flex;align-items:center;gap:10px;min-height:44px;grid-column:1/-1;cursor:pointer}
  .monthly-log .cycle-note{display:block;font-size:.8rem;line-height:1.4;color:var(--muted);margin-top:4px}
  .calendar-editor{max-width:34rem;margin:16px auto;padding:12px}.calendar-editor h1{font-size:1.5rem}.calendar-editor .editor{margin:18px 0}.entry-creator .work-input{grid-column:1/-1}
  .check-actions{display:flex;justify-content:flex-end;align-items:center;gap:10px;margin-top:12px}
  @supports selector(:has(*)){
    .monthly-log:not(:has(.check-cell input[checked]:not(:checked),.check-cell input:not([checked]):checked)) .check-actions{display:none}
  }
  body:has(.pad){padding:0}
  .pad{--paper:#151617;--edge:#303333;--pick:#1c332d;--rule:#292c2c;--danger:#ffada4;display:grid;grid-template-rows:auto minmax(0,1fr);height:100dvh;min-height:310px}
  [data-theme=light] .pad{--paper:#fff;--edge:#d4dfd8;--pick:#d8eee5;--rule:#e7efeb;--danger:#942e23}
  .padbar,.tabs,.tools,.foot,.shelf-title,.pager{display:flex;align-items:center;gap:8px}
  .padbar,.foot,.shelf-title,.pager{justify-content:space-between}
  .padbar{padding:6px 14px;border-bottom:1px solid var(--edge)}
  .pad button,.tabs button,.tabs strong,.shelf-title{font-size:14px;font-weight:600}
  .tabs strong,.tabs button,.subtle{padding:10px;color:var(--muted);background:none;border:none;display:inline-flex;align-items:center;gap:7px}
  .tabs strong{position:relative;color:var(--accent)}
  .tabs strong:after{content:"";position:absolute;inset:auto 6px -7px;height:2px;background:var(--accent)}
  .pad button:hover,.tabs button:hover{background:var(--pick);color:var(--accent)}
  .pad button:focus-visible,.tabs button:focus-visible,#list-toggle:focus-visible+.show-list{outline:2px solid var(--accent);outline-offset:-2px}
  .pad-layout{display:grid;grid-template-columns:clamp(224px,24vw,310px) minmax(0,1fr);min-height:0}
  .library{overflow:auto;border-right:1px solid var(--edge);padding:10px}
  .library .show-list{display:none;cursor:pointer}
  .shelf-title{color:var(--muted);padding:0 6px 6px}
  .pad .new{color:var(--accent);font-size:15px}
  .pad .preview{background:none;width:100%;text-align:left;padding:12px;display:grid;gap:4px;min-width:0;color:var(--ink);margin-bottom:3px}
  .preview span,.preview small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .preview span{font-size:16px}
  .preview small,.preview time,.foot,.empty{font-size:13px;color:var(--muted);font-weight:400}
  .pad .preview[aria-current]{background:var(--pick);box-shadow:inset 3px 0 var(--accent);color:var(--accent)}
  .empty{padding:12px 6px}
  .sheet{background:var(--paper);display:flex;flex-direction:column;min-height:0}
  .sheet textarea{flex:1;width:100%;padding:0 clamp(16px,3.4vw,58px);margin:18px 0 0;border:none;border-radius:0;outline:none;font:17px/34px system-ui,sans-serif;resize:none;tab-size:4;background:repeating-linear-gradient(transparent 0 33px,var(--rule) 33px 34px) local;caret-color:var(--accent)}
  .sheet textarea:focus-visible{box-shadow:inset 2px 0 var(--accent)}
  .sheet textarea::placeholder{color:var(--muted)}
  .foot{padding:5px 14px;min-height:54px;border-top:1px solid var(--edge);flex-wrap:wrap}
  .pad .danger{color:var(--danger)}
  .pad .save{padding-inline:20px}
  .pad .save:hover{background:var(--accent);color:var(--on);filter:brightness(.93)}
  .pad .alert{color:var(--danger);padding:8px 16px;margin:0;font-size:14px}
  .pad .saved{color:var(--accent)}
  .mobile-new,#list-toggle{display:none}
  @media(max-width:680px){
    #list-toggle{display:block;position:absolute;opacity:0;width:1px;height:1px;min-height:0}
    .show-list:before{content:"＋";margin-right:6px}
    #list-toggle:checked+.show-list:before{content:"−"}
  }
  .journal-bar{padding:4px 2px 6px;gap:4px}
  @media(max-width:680px){
    .padbar{padding:6px}.tabs,.tools{gap:2px}.tabs button,.tabs strong,.tools button,.pad .save{padding-inline:9px}
    .pad-layout{display:flex;flex-direction:column;position:relative}
    .library{flex:none;border:0;padding:0;display:flex;align-items:center;justify-content:space-between;max-height:44px}
    .library .show-list{display:block;font-size:14px;font-weight:600;padding:10px 14px;color:var(--accent)}
    #list-toggle:not(:checked)~.items{display:none}
    .items{position:absolute;inset:44px 0 0;z-index:1;background:var(--bg);overflow:auto;padding:8px}
    .shelf-title{display:none}.mobile-new{display:inline-flex}.sheet{flex:1}
    .sheet textarea{margin-top:8px;font-size:16px;line-height:32px;background-image:repeating-linear-gradient(transparent 0 31px,var(--rule) 31px 32px)}
    .foot{padding:3px 10px;gap:2px}.foot button{padding:6px}
  }
  @media(max-width:385px){.tabs svg,.tools svg{display:none}.tabs button,.tabs strong,.tools button,.pad .save{padding-inline:6px}.padbar{padding-inline:3px}}
  </style></head><body>${body}</body></html>`, {status, headers:{
    "content-type":"text/html; charset=utf-8","cache-control":"no-store","referrer-policy":"same-origin",
    "content-security-policy":`default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'self' ${PORTFOLIO}`,
    "x-content-type-options":"nosniff","x-robots-tag":"noindex, nofollow"
  }});
}
const hidden = (name,value) => `<input type="hidden" name="${name}" value="${esc(value)}">`;
function gate(theme, message = "", status = 200, recovery = "") {
  const pinError = status === 401 && message.startsWith("Incorrect PIN");
  const feedback = message ? `<p id="pin-message" class="pin-message" role="alert">${esc(message)}</p>` : "";
  return page(`<main class="pin-screen"><div class="pin-card">
    <div class="book-panel" aria-hidden="true"><div class="pin-book">
      <svg class="book-mark" viewBox="4 15 56 34" focusable="false"><path d="M5 16h7l2.8 20 6.7-12h3l4 12L35 16h7L31 48h-5l-4.3-12.5L15 48h-5z"/><path d="M42 16h4c7.6 0 12 3.9 12 10.3 0 5.2-3.4 9-9.1 10.1L58 48h-8.6L39.3 34.6l1.6-4.6H46c3.1 0 5-1.3 5-4s-1.9-4-5-4h-6.1z"/></svg>
      <span class="book-owner">Wariddon<br>Rattanamalee</span>
    </div></div>
    <form method="post" action="/unlock" class="pin-form" aria-labelledby="pin-title">
      ${hidden("theme",theme)}${recovery?hidden("recovery",recovery):""}<h2 id="pin-title">MyNote</h2>
      <div><label for="journal-pin">4-digit PIN</label>
      <input id="journal-pin" name="pin" type="password" inputmode="numeric" autocomplete="current-password" pattern="[0-9]{4}" minlength="4" maxlength="4" required placeholder="────" ${pinError?'aria-invalid="true"':''} ${message?'aria-describedby="pin-message"':''}>${feedback}</div>
      <button type="submit"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>Unlock MyNote</button>
    </form></div></main>`, theme, status);
}
async function verify(pin, verifier) {
  const [salt, hash] = verifier.split(".");
  const material=await crypto.subtle.importKey("raw",utf8.encode(pin),"PBKDF2",false,["deriveBits"]);
  const result=new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:bytes(salt),iterations:100000},material,256));
  const expected=bytes(hash);
  let diff=result.length^expected.length;
  for(let i=0;i<expected.length;i++) diff |= expected[i]^result[i];
  return diff===0;
}
async function cryptKey(env) {return crypto.subtle.importKey("raw", bytes(env.JOURNAL_KEY),"AES-GCM",false,["encrypt","decrypt"]);}
async function encrypt(work,key,id) {
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:utf8.encode(id)},key,utf8.encode(work));
  return b64(iv)+"."+b64(ct);
}
async function decrypt(row,key) {
  const [iv,ct]=row.body.split(".");
  return new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes(iv),additionalData:utf8.encode(row.id)},key,bytes(ct)));
}
async function allowance(db,bucket,limit,now,window) {
  const result=await db.prepare("INSERT INTO attempts VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=CASE WHEN until_time<=? THEN 1 ELSE count+1 END, until_time=CASE WHEN until_time<=? THEN excluded.until_time ELSE until_time END WHERE until_time<=? OR count<? RETURNING count").bind(bucket,now+window,now,now,now,limit).first();
  return !!result;
}
const monthPattern = /^\d{4}-(0[1-9]|1[012])$/;
const idPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
// The original entry owns the encrypted text. Later months only need overrides.
const visibleEntries = `
SELECT e.id, e.body, e.created, r.entry_id AS recurring, e.work_date AS seed_date, r.end_month, coalesce(t.type,'Uncategorized') AS type,
       CASE WHEN r.entry_id IS NULL THEN e.work_date
            ELSE ?1 || '-' || min(substr(e.work_date,9,2), strftime('%d',date(?1 || '-01','+1 month','-1 day'))) END AS work_date,
       coalesce(s.done, CASE WHEN substr(e.work_date,1,7)=?1 THEN e.done ELSE 0 END) AS done
FROM entries e
LEFT JOIN entry_types t ON t.entry_id=e.id
LEFT JOIN monthly_series r ON r.entry_id=e.id
LEFT JOIN monthly_states s ON s.entry_id=e.id AND s.month=?1
WHERE coalesce(s.skipped,0)=0 AND (
  (r.entry_id IS NULL AND e.work_date BETWEEN ?1 || '-01' AND ?1 || '-31')
  OR (r.start_month<=?1 AND (r.end_month IS NULL OR ?1<=r.end_month))
)`;

const entryTypes = ["Uncategorized", "Work", "Bills", "Home", "Personal", "Learning", "Health", "Other"];
const typeOptions = selected => entryTypes.map(type =>
  '<option' + (selected === type ? ' selected' : '') + '>' + type + '</option>').join("");

function calendarText(value) {
  return value.replace(/\r\n?/g,"\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,"")
    .replace(/\\/g,"\\\\").replace(/\n/g,"\\n").replace(/[,;]/g,c => "\\" + c);
}

function foldCalendarLine(line) {
  let result = "", length = 0;
  for (const character of line) {
    const size = utf8.encode(character).length;
    if (length + size > 75) { result += "\r\n "; length = 1; }
    result += character;
    length += size;
  }
  return result;
}

function lastDay(month) {
  const date = new Date(month + "-01T12:00:00Z");
  date.setUTCMonth(date.getUTCMonth()+1,0);
  return date.getUTCDate();
}
const calendarStamp = date => date.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"");

async function calendarFile(env,entry,month,time) {
  const day = Number(entry.seed_date.slice(-2));
  const clock = time.replace(":","") + "00";
  const localStamp = m => m.replace("-","") + String(Math.min(day,lastDay(m))).padStart(2,"0") + "T" + clock;
  // Select the last available date through the due day, including in February.
  const monthDays = Array.from({length:day > 28 ? day - 27 : 1},(_,i) => Math.min(day,28)+i);
  let rule = "RRULE:FREQ=MONTHLY;BYMONTHDAY=" + monthDays.join(",");
  if(day > 28) rule += ";BYSETPOS=-1";
  if(entry.end_month) rule += ";UNTIL=" + calendarStamp(new Date(entry.end_month+"-"+lastDay(entry.end_month)+"T23:59:59+07:00"));
  const {results} = await env.DB.prepare("SELECT month FROM monthly_states WHERE entry_id=? AND skipped=1 AND month>=? ORDER BY month").bind(entry.id,month).all();
  const work = await decrypt(entry, await cryptKey(env));
  const lines = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Wariddon//Work journal//EN","CALSCALE:GREGORIAN",
    "BEGIN:VTIMEZONE","TZID:Asia/Bangkok","BEGIN:STANDARD","DTSTART:19700101T000000","TZOFFSETFROM:+0700","TZOFFSETTO:+0700","TZNAME:ICT","END:STANDARD","END:VTIMEZONE",
    "BEGIN:VEVENT","UID:"+entry.id+"@wariddon.github.io","DTSTAMP:"+calendarStamp(new Date()),"DTSTART;TZID=Asia/Bangkok:"+localStamp(month),
    "DURATION:PT5M",rule,...results.map(row => "EXDATE;TZID=Asia/Bangkok:"+localStamp(row.month)),
    "SUMMARY:"+calendarText(work.split(/\r?\n/)[0]),"DESCRIPTION:"+calendarText(work),"CATEGORIES:"+calendarText(entry.type),"CLASS:PRIVATE","TRANSP:TRANSPARENT",
    "BEGIN:VALARM","ACTION:DISPLAY","TRIGGER:PT0M","DESCRIPTION:"+calendarText(work),"END:VALARM","END:VEVENT","END:VCALENDAR"];
  return new Response(lines.map(foldCalendarLine).join("\r\n")+"\r\n",{headers:{
    "content-type":"text/calendar; charset=utf-8","content-disposition":'attachment; filename="monthly-reminder.ics"',
    "cache-control":"private, no-store","x-content-type-options":"nosniff","referrer-policy":"no-referrer"
  }});
}

async function saveChecks(db, form, month) {
  const previous = new Set(form.getAll("previous"));
  const checked = new Set(form.getAll("checked"));
  const changed = [...new Set([...previous,...checked])]
    .filter(id => previous.has(id) !== checked.has(id) && idPattern.test(id))
    .map(id => ({id, done:Number(checked.has(id))}));
  if (!changed.length) return;
  const patch = JSON.stringify(changed);
  const changes = `WITH changes AS (
    SELECT json_extract(value,'$.id') AS id, json_extract(value,'$.done') AS done FROM json_each(?2)
  ), visible AS (${visibleEntries}) `;
  await db.batch([
    db.prepare(changes + `UPDATE entries SET done=changes.done FROM changes
      JOIN visible ON visible.id=changes.id WHERE entries.id=changes.id AND visible.recurring IS NULL`).bind(month,patch),
    db.prepare(changes + `INSERT INTO monthly_states(entry_id,month,done)
      SELECT changes.id,?1,changes.done FROM changes JOIN visible ON visible.id=changes.id
      WHERE visible.recurring IS NOT NULL
      ON CONFLICT(entry_id,month) DO UPDATE SET done=excluded.done`).bind(month,patch)
  ]);
}

async function journal(env,token,theme,month,message="",filter="") {
  if(!monthPattern.test(month)) month=today().slice(0,7);
  const {results}=await env.DB.prepare(visibleEntries + " ORDER BY work_date DESC,created DESC,id").bind(month).all();
  const auth=hidden("token",token)+hidden("theme",theme)+hidden("month",month)+hidden("filter",filter);
  const op=(url,extra,button)=>`<form method="post" action="${url}">${auth}${extra}<button class="quiet">${button}</button></form>`;
  const key = await cryptKey(env);
  const dateFormat = new Intl.DateTimeFormat("en-GB", {day:"numeric", month:"short", timeZone:"UTC"});
  const rows = await Promise.all(results.filter(entry => !filter || entry.type===filter).map(async entry => {
    const work = await decrypt(entry, key);
    const date = esc(entry.work_date);
    const shortDate = dateFormat.format(new Date(entry.work_date + "T12:00:00Z"));
    const menu = "manage-" + esc(entry.id);
    const selected = hidden("id", entry.id);
    const actions = entry.recurring
      ? op("/reminder", selected, "Calendar reminder") + op("/stop-repeat", selected, "Stop after this month")
      : op("/repeat", selected, "Repeat monthly") + (entry.done ? "" : op("/done", selected, "Mark done today"));
    const checkboxName = esc("Done, " + entry.work_date + ", " + work.slice(0,100));
    return `<tr><td><time datetime="${date}" title="${date}">${shortDate}</time></td>
      <td class="work">${esc(work)}<small class="cycle-note">${esc(entry.type)}${entry.recurring ? " · Monthly" : ""}</small></td>
      <td><label class="check-cell"><input type="checkbox" form="checks" name="checked" value="${esc(entry.id)}" aria-label="${checkboxName}" ${entry.done ? "checked" : ""}></label>
        ${entry.done ? `<input type="hidden" form="checks" name="previous" value="${esc(entry.id)}">` : ""}</td>
      <td class="actions"><button class="quiet more" type="button" popovertarget="${menu}" aria-label="Manage entry for ${date}" title="Manage entry">•••</button>
        <div class="entry-menu" id="${menu}" popover><strong>Manage entry</strong><p class="menu-work">${esc(work.slice(0,120))}${work.length>120?"…":""}</p>
        <time datetime="${date}">${date}</time><form class="row" method="post" action="/type">${auth}${selected}<label>Entry type<select name="type">${typeOptions(entry.type)}</select></label><button class="quiet">Save type</button></form><div class="row">${actions}${op("/confirm-remove",selected,"Remove")}
        <button class="quiet" type="button" popovertarget="${menu}" popovertargetaction="hide">Close</button></div></div>
      </td></tr>`;
  }));
  return page(`<main class="monthly-log"><div class="journal-bar"><nav class="tabs">${op("/notes","",pen+"Notepad")}<strong>Monthly log</strong></nav>${op("/lock","","Lock")}</div>
    ${message ? `<p class="msg" role="status">${esc(message)}</p>` : ""}
    <div class="journal-tools"><form method="post" action="/view" class="month-picker">
      ${hidden("token",token)}${hidden("theme",theme)}
      <label><span class="sr-only">Month</span><input type="month" name="month" required value="${month}"></label><label><span class="sr-only">Filter by type</span><select name="filter"><option value="">All types</option>${typeOptions(filter)}</select></label><button class="quiet">View month</button>
    </form>
    <details class="entry-creator"><summary>Add entry</summary>
      <form method="post" action="/save" class="editor">${auth}${hidden("id",uid())}
        <label class="work-input">Work<textarea required maxlength="4000" name="work" rows="2"></textarea></label>
        <label>Type<select name="type">${typeOptions(filter)}</select></label>
        <label>Status<select name="status"><option value="done">Done</option><option value="todo">To do</option></select></label>
        <label>Work date<input type="date" name="date"><small class="note">Leave blank for today (UTC+7).</small></label>
        <label class="repeat-option"><input type="checkbox" name="repeat" value="monthly">Repeat monthly</label>
        <div class="save"><button>Save entry</button></div></form>
    </details></div>
    <table class="log-table"><caption class="sr-only">Work entries for ${month}</caption>
      <colgroup><col class="date-col"><col><col class="status-col"><col class="actions-col"></colgroup>
      <thead><tr><th scope="col">Date</th><th scope="col">Work</th><th scope="col">Done</th><th scope="col" class="actions">Actions</th></tr></thead>
      <tbody>${rows.join("") || ('<tr><td colspan="4" class="empty-row">' + (filter ? "No " + esc(filter.toLowerCase()) + " entries this month." : "No entries this month.") + "</td></tr>")}</tbody>
    </table><form method="post" id="checks" action="/checks">${auth}
      <div class="check-actions"><span>Unsaved changes</span><button>Save changes</button></div></form></main>`,theme);
}
const icon = d => `<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${d}"/></svg>`;
const pen = icon("M4 4h11M4 9h6M4 14h3M18 7l3 3-10 10-4 1 1-4z");
const lock = icon("M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3");
const noteTime = new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",timeZone:"Asia/Bangkok"});
const noteSize = 16000;
const pageSize = 24;
const plain = f => (f.get("text")||"").replace(/\r\n?/g,"\n");
const noteHash = (token,text) => digest(token+"\n"+text);

async function notepad(env,token,theme,selected="",offset=0,notice="",draft=null) {
  const db=env.DB, key=await cryptKey(env);
  const {results}=await db.prepare("SELECT id,preview,updated FROM notes ORDER BY updated DESC,id LIMIT ? OFFSET ?").bind(pageSize+1,offset).all();
  if(offset && !results.length) return notepad(env,token,theme,selected,0,notice,draft);
  const active=selected || results[0]?.id;
  const row=active && active!=="new" ? await db.prepare("SELECT * FROM notes WHERE id=?").bind(active).first() : null;
  const id=row?.id || uid();
  const original=row ? await decrypt(row,key) : "";
  const previews=await Promise.all(results.slice(0,pageSize).map(async item=>{
    const snippet=await decrypt({id:item.id+"/preview",body:item.preview},key);
    const [title,...rest]=snippet.split("\n");
    return `<button class="preview" name="go" value="${item.id}" ${item.id===id?'aria-current="page"':""}>
      <span>${esc(title)}</span>${rest.length?`<small>${esc(rest.join(" "))}</small>`:""}<time>${noteTime.format(item.updated)}</time></button>`;
  }));
  const add=`<button class="new subtle" name="go" value="new">＋ New note</button>`;
  return page(`<main><form class="pad" action="/write" method="post">
    ${hidden("token",token)}${hidden("theme",theme)}${hidden("id",id)}${hidden("version",row?.version||0)}
    ${hidden("original",await noteHash(token,original))}${hidden("offset",offset)}
    <div class="padbar"><nav class="tabs"><strong>${pen}Notepad</strong><button name="go" value="monthly">Monthly log</button></nav>
      <div class="tools"><button class="subtle" name="go" value="lock">${lock}Lock</button><button class="save" name="go" value="save">Save</button></div>
    </div>
    <div class="pad-layout">
      <aside class="library" aria-label="Saved notes">
        <input type="checkbox" id="list-toggle" aria-controls="note-list"><label class="show-list" for="list-toggle">Notes</label>
        <div class="mobile-new">${add}</div>
        <div class="items" id="note-list"><div class="shelf-title">Notes${add}</div>
          ${previews.join("") || '<p class="empty">The first line becomes the note title.</p>'}
          <div class="pager">${offset?'<button class="subtle" name="go" value="newer">Newer</button>':""}
          ${results.length>pageSize?'<button class="subtle" name="go" value="older">Older</button>':""}</div>
        </div>
      </aside>
      <section class="sheet" aria-label="Note editor">
        ${notice && notice!=="Saved"?`<p class="alert" role="alert">${esc(notice)}</p>`:""}
        <textarea name="text" maxlength="${noteSize}" aria-label="Note text" placeholder="Start writing…" spellcheck="true">
${esc(draft??original)}</textarea>
        <div class="foot"><span role="status">${row?`<span class="saved">${notice==="Saved"?"Saved · ":""}</span>${noteTime.format(row.updated)}`:"New note"} · UTC+7</span>
          ${row?'<button name="go" value="delete" class="subtle danger">Delete</button>':""}</div>
      </section>
    </div></form></main>`,theme);
}

async function writeNote(env,token,theme,f) {
  const db=env.DB, id=f.get("id"), version=Number(f.get("version"));
  const offset=Number(f.get("offset")||0), go=f.get("go")||"save", text=plain(f);
  if(!idPattern.test(id)||!Number.isSafeInteger(version)||version<0||!Number.isSafeInteger(offset)||offset<0||text.length>noteSize)
    return page("Invalid note.",theme,400);
  const conflict=()=>notepad(env,token,theme,"new",0,"This note changed on another device. Your draft is here. Save it as a separate note.",text);
  if(go==="remove"){
    const result=await db.prepare("DELETE FROM notes WHERE id=? AND version=?").bind(id,version).run();
    return notepad(env,token,theme,"",0,result.meta.changes?"":"The note changed. Nothing was deleted.");
  }
  if(go==="delete"){
    return page(`<main class="calendar-editor"><h1>Delete this note?</h1><p>This also removes it from your other devices.</p>
      <form action="/write" method="post" class="row">
      ${hidden("token",token)}${hidden("theme",theme)}${hidden("id",id)}${hidden("version",version)}${hidden("text",text)}
      <button name="go" value="cancel">Cancel</button><button class="quiet" name="go" value="remove">Delete note</button></form></main>`,theme);
  }
  if(go==="cancel"){
    const current=await db.prepare("SELECT version FROM notes WHERE id=?").bind(id).first();
    return current?.version===version ? notepad(env,token,theme,id,offset,"",text) : conflict();
  }
  // Navigation and Lock submit the editor too. Only write a changed draft.
  const changed=f.get("original")!==await noteHash(token,text);
  if(!text.trim() && (go==="save" || version && changed && go!=="lock"))
    return notepad(env,token,theme,"new",0,"Write something before saving. Use Delete to remove a saved note.",text);
  if(changed && text.trim()){
    const key=await cryptKey(env);
    const body=await encrypt(text,key,id);
    const preview=await encrypt(text.trim().slice(0,160),key,id+"/preview");
    const now=Date.now();
    const result=version===0
      ? await db.prepare("INSERT INTO notes(id,body,preview,updated,version) VALUES (?,?,?,?,1) ON CONFLICT(id) DO NOTHING").bind(id,body,preview,now).run()
      : await db.prepare("UPDATE notes SET body=?,preview=?,updated=?,version=version+1 WHERE id=? AND version=?").bind(body,preview,now,id,version).run();
    if(!result.meta.changes) return conflict();
  }
  if(go==="lock") return lockSession(db,token,theme);
  if(go==="monthly") return journal(env,token,theme,today().slice(0,7));
  if(go==="older" || go==="newer") return notepad(env,token,theme,id,Math.max(0,offset+(go==="older"?pageSize:-pageSize)));
  if(go==="new" || idPattern.test(go)) return notepad(env,token,theme,go,go==="new"?0:offset);
  return notepad(env,token,theme,id,0,"Saved");
}

const sessionHash=token=>digest("notepad/v1/"+token);
async function lockSession(db,token,theme){
  await db.prepare("DELETE FROM sessions WHERE digest=?").bind(await sessionHash(token)).run();
  return gate(theme);
}

async function handle(req,env) {
  const url=new URL(req.url);
  let theme=url.searchParams.get("theme")==="light"?"light":"dark";
  if(req.method==="GET") return url.pathname==="/"?gate(theme):page("Not found.",theme,404);
  if(req.method!=="POST" || !["/notes","/write","/type","/reminder","/calendar","/unlock","/lock","/save","/view","/done","/repeat","/stop-repeat","/checks","/confirm-remove","/remove"].includes(url.pathname)) return page("Not found.",theme,404);
  if(!req.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded") || Number(req.headers.get("content-length")||0)>240000) return page("Invalid form.",theme,400);
  const source = req.headers.get("origin");
  if(source && source!==url.origin && source!==PORTFOLIO) return page("Invalid form origin.",theme,403);
  const f=new URLSearchParams(await req.text());
  theme=f.get("theme")==="light"?"light":"dark";
  const db=env.DB, now=Math.floor(Date.now()/1000);
  if(url.pathname==="/unlock") {
    const ip=await digest(req.headers.get("cf-connecting-ip")||"unknown");
    await db.batch([db.prepare("DELETE FROM sessions WHERE expires<=?").bind(now),db.prepare("DELETE FROM attempts WHERE until_time<=?").bind(now)]);
    const recovery=f.get("recovery")||"";
    if(!await allowance(db,ip,5,now,900) || !await allowance(db,"all-pins",12,now,3600) || !await allowance(db,"daily-pins",30,now,86400))
      return gate(theme,"Too many attempts. Try again later.",429,recovery);
    const pin=f.get("pin")||"";
    if(!/^\d{4}$/.test(pin) || !await verify(pin,env.JOURNAL_VERIFIER)) return gate(theme,"Incorrect PIN. Please try again.",401,recovery);
    const token=uid()+uid();
    await db.batch([
      db.prepare("INSERT INTO sessions VALUES (?,?)").bind(await sessionHash(token),now+900),
      db.prepare("DELETE FROM attempts WHERE bucket=?").bind(ip),
      db.prepare("UPDATE attempts SET count=max(0,count-1) WHERE bucket IN ('all-pins','daily-pins')")
    ]);
    if(recovery){
      try{
        const draft=await decrypt({id:"draft",body:recovery},await cryptKey(env));
        return notepad(env,token,theme,"new",0,"Your session expired. Save this draft as a new note.",draft);
      }catch{ return notepad(env,token,theme,"",0,"Could not recover the draft."); }
    }
    return notepad(env,token,theme);
  }
  const token=f.get("token")||"";
  if(token.length!==72) return gate(theme,"Enter your PIN to continue.",401);
  const hashed=await sessionHash(token);
  const session=await db.prepare("UPDATE sessions SET expires=? WHERE digest=? AND expires>? RETURNING expires").bind(now+900,hashed,now).first();
  if(!session){
    const draft=url.pathname==="/write" && plain(f);
    const recovery=draft && draft.length<=noteSize && await noteHash(token,draft)!==f.get("original")
      ? await encrypt(draft,await cryptKey(env),"draft") : "";
    return gate(theme,recovery?"Unlock to recover your draft.":"Your session has expired. Enter your PIN to continue.",401,recovery);
  }
  if(url.pathname==="/lock")return lockSession(db,token,theme);
  if(url.pathname==="/notes")return notepad(env,token,theme);
  if(url.pathname==="/write")return writeNote(env,token,theme,f);
  const id=f.get("id")||"",month=f.get("month")||today().slice(0,7);
  const filter=entryTypes.includes(f.get("filter")) ? f.get("filter") : "";
  const view=(m,msg="") => journal(env,token,theme,m,msg,filter);
  if(url.pathname==="/view")return view(month);
  if(!monthPattern.test(month)) return view(today().slice(0,7),"Choose a valid month.");
  if(url.pathname==="/checks"){
    await saveChecks(db,f,month);
    return view(month,"Checklist saved.");
  }
  if(!idPattern.test(id)) return view(month,"Invalid entry.");
  if(url.pathname==="/save"){
    const work=(f.get("work")||"").trim(),date=f.get("date")||today(),status=f.get("status");
    if(!work||work.length>4000||!validDate(date)||!["todo","done"].includes(status))return view(month,"Check the description, date and status.");
    const inserts=[db.prepare("INSERT INTO entries VALUES (?,?,?,?,?) ON CONFLICT(id) DO NOTHING")
      .bind(id,date,Number(status==="done"),await encrypt(work,await cryptKey(env),id),Date.now())];
    const type=f.get("type") || "Uncategorized";
    if(!entryTypes.includes(type)) return view(month,"Choose a valid type.");
    inserts.push(db.prepare("INSERT OR IGNORE INTO entry_types(entry_id,type) VALUES (?,?)").bind(id,type));
    if(f.get("repeat")==="monthly") inserts.push(db.prepare(
      "INSERT OR IGNORE INTO monthly_series(entry_id,start_month) SELECT id,substr(work_date,1,7) FROM entries WHERE id=?"
    ).bind(id));
    await db.batch(inserts);
    return journal(env,token,theme,date.slice(0,7),"Entry saved.",filter && filter!==type ? type : filter);
  }
  const entry=await db.prepare("SELECT * FROM (" + visibleEntries + ") WHERE id=?2").bind(month,id).first();
  if(!entry) return view(month,"This entry is no longer in this month.");
  if(url.pathname==="/type"){
    const type=f.get("type");
    if(!entryTypes.includes(type)) return view(month,"Choose a valid type.");
    await db.prepare("INSERT INTO entry_types(entry_id,type) VALUES (?,?) ON CONFLICT(entry_id) DO UPDATE SET type=excluded.type").bind(id,type).run();
    return view(month,"Type updated.");
  }
  if(url.pathname==="/reminder" || url.pathname==="/calendar"){
    if(!entry.recurring) return view(month,"Set this entry to repeat monthly first.");
    const time=f.get("time") || "09:00";
    if(url.pathname==="/calendar" && /^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return calendarFile(env,entry,month,time);
    const auth=hidden("token",token)+hidden("month",month)+hidden("theme",theme)+hidden("filter",filter);
    const work=await decrypt(entry,await cryptKey(env));
    return page(`<main class="calendar-editor"><h1>Monthly reminder</h1><p class="menu-work">${esc(work)}</p>
      <p>First reminder on <time>${esc(entry.work_date)}</time>. In shorter months the reminder moves to the last day.</p>
      <form class="editor" method="post" action="/calendar">${auth}${hidden("id",id)}
      <label>Reminder time (Bangkok)<input type="time" name="time" required value="09:00"></label>
      <button>Download calendar reminder</button></form>
      <p class="note">Import the file into your calendar and enable event notifications. To change or cancel an imported reminder, edit it in your calendar.</p>
      <form method="post" action="/view">${auth}<button class="quiet">Back to monthly log</button></form></main>`,theme);
  }
  if(url.pathname==="/repeat"){
    await db.prepare("INSERT OR IGNORE INTO monthly_series(entry_id,start_month) VALUES (?,?)").bind(id,month).run();
    return view(month,"Entry will repeat monthly.");
  }
  if(url.pathname==="/stop-repeat"){
    await db.prepare("UPDATE monthly_series SET end_month=? WHERE entry_id=? AND (end_month IS NULL OR end_month>?)").bind(month,id,month).run();
    return view(month,"Monthly repeats end after this month.");
  }
  if(url.pathname==="/done"){
    if(entry.recurring) return view(month,"Tick the checkbox and save this month’s checklist.");
    await db.prepare("UPDATE entries SET done=1,work_date=? WHERE id=? AND done=0 AND NOT EXISTS(SELECT 1 FROM monthly_series WHERE entry_id=entries.id)").bind(today(),id).run();
    return view(today().slice(0,7),"Marked done.");
  }
  if(url.pathname==="/confirm-remove"){
    const auth=hidden("token",token)+hidden("month",month)+hidden("theme",theme)+hidden("filter",filter);
    return page(`<h2>${entry.recurring ? "Remove from this month?" : "Remove this entry?"}</h2><div class="row"><form method="post" action="/remove">${auth}${hidden("id",id)}<button>Confirm removal</button></form><form method="post" action="/view">${auth}<button class="quiet">Cancel</button></form></div>`,theme);
  }
  if(entry.recurring){
    await db.batch([
      db.prepare("INSERT INTO monthly_states(entry_id,month,skipped) VALUES (?,?,1) ON CONFLICT(entry_id,month) DO UPDATE SET skipped=1").bind(id,month),
      db.prepare("DELETE FROM entries WHERE id=? AND EXISTS(SELECT 1 FROM monthly_series WHERE entry_id=entries.id AND start_month=? AND end_month=?)").bind(id,month,month)
    ]);
  }else{
    await db.prepare("DELETE FROM entries WHERE id=? AND NOT EXISTS(SELECT 1 FROM monthly_series WHERE entry_id=entries.id)").bind(id).run();
  }
  return view(month,"Entry removed.");
}
export default {async fetch(req,env){try{return await handle(req,env);}catch{return page("Journal temporarily unavailable. Please try again.", "dark",503);}}};
