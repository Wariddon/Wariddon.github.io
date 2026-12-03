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
  return new Response(`<!doctype html><html lang="en" data-theme="${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Work journal</title><style>
  *{box-sizing:border-box}html{color-scheme:dark;--bg:#0e0e0e;--ink:#f2f2f2;--muted:#babfbc;--line:#424943;--accent:#9be1be;--on:#112a24}html[data-theme=light]{color-scheme:light;--bg:#f4f8f5;--ink:#192e27;--muted:#476055;--line:#a7b8ad;--accent:#135c4c;--on:#fff}
  body{margin:0;padding:8px 4px 20px;background:var(--bg);color:var(--ink);font:16px/1.55 system-ui,sans-serif}h2{font-size:1.25rem;margin:0 0 12px}p{margin:6px 0 12px}.note,time{color:var(--muted)}label{display:grid;gap:4px}input,textarea,select,button{font:inherit;border-radius:7px;padding:9px 11px;min-height:44px}input,textarea,select{background:var(--bg);color:var(--ink);border:1px solid var(--line);width:100%;min-width:0}textarea{resize:vertical}button{border:0;background:var(--accent);color:var(--on);cursor:pointer;font-weight:600}.quiet{background:transparent;color:var(--ink);border:1px solid var(--line)}.row{display:flex;gap:8px;align-items:end;flex-wrap:wrap}.editor,.unlock{display:grid;gap:12px;align-content:start}.unlock{max-width:320px}.columns{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);gap:clamp(16px,3vw,48px)}header{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid var(--line);padding-bottom:10px;margin-bottom:16px}ul{list-style:none;padding:0}li{border-top:1px solid var(--line);padding:12px 0}li p{white-space:pre-wrap;overflow-wrap:anywhere}.msg{font-weight:600}@media(max-width:720px){.columns{display:block}section+section{margin-top:26px}}
  </style></head><body>${body}</body></html>`, {status, headers:{
    "content-type":"text/html; charset=utf-8","cache-control":"no-store","referrer-policy":"same-origin",
    "content-security-policy":`default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'self' ${PORTFOLIO}`,
    "x-content-type-options":"nosniff","x-robots-tag":"noindex, nofollow"
  }});
}
const hidden = (name,value) => `<input type="hidden" name="${name}" value="${esc(value)}">`;
function gate(theme, message="",status=200) {
  return page(`<form method="post" action="/unlock" class="unlock">${hidden("theme",theme)}<label>PIN<input name="pin" type="password" inputmode="numeric" autocomplete="current-password" maxlength="64" required></label>${message?`<p role="alert">${esc(message)}</p>`:""}<div><button>Unlock journal</button></div></form>`,theme,status);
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
async function allowance(db,bucket,limit,now) {
  const result=await db.prepare("INSERT INTO attempts VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=CASE WHEN until_time<=? THEN 1 ELSE count+1 END, until_time=CASE WHEN until_time<=? THEN excluded.until_time ELSE until_time END WHERE until_time<=? OR count<? RETURNING count").bind(bucket,now+300,now,now,now,limit).first();
  return !!result;
}
async function journal(env,token,theme,month,message="") {
  if(!/^\d{4}-(0[1-9]|1[012])$/.test(month)) month=today().slice(0,7);
  const {results}=await env.DB.prepare("SELECT id,work_date,done,body FROM entries WHERE work_date>=? AND work_date<=? ORDER BY work_date DESC,created DESC,id").bind(month+"-01",month+"-31").all();
  const auth=hidden("token",token)+hidden("theme",theme)+hidden("month",month);
  const op=(url,extra,button)=>`<form method="post" action="${url}">${auth}${extra}<button class="quiet">${button}</button></form>`;
  const key=await cryptKey(env);
  const items=await Promise.all(results.map(async r=>`<li><time>${esc(r.work_date)}</time> · ${r.done?"Done":"To do"}<p>${esc(await decrypt(r,key))}</p><div class="row">${r.done?"":op("/done",hidden("id",r.id),"Mark done today")}${op("/confirm-remove",hidden("id",r.id),"Remove")}</div></li>`));
  return page(`<header><strong>Work journal</strong>${op("/lock","","Lock journal")}</header>${message?`<p class="msg" role="status">${esc(message)}</p>`:""}<div class="columns"><section><h2>Log work</h2><form method="post" action="/save" class="editor">${auth}${hidden("id",uid())}<label>Work<textarea required maxlength="4000" name="work" rows="3"></textarea></label><label>Status<select name="status"><option value="done">Done</option><option value="todo">To do</option></select></label><label>Work date<input type="date" name="date"></label><small class="note">Leave blank for today (UTC+7), or choose an earlier date.</small><div><button>Save entry</button></div></form></section><section><h2>Monthly log</h2><form method="post" action="/view" class="row">${hidden("token",token)}${hidden("theme",theme)}<label>Month<input type="month" name="month" required value="${month}"></label><button>View month</button></form><ul>${items.join("")||"<li>No entries this month.</li>"}</ul></section></div>`,theme);
}
async function handle(req,env) {
  const url=new URL(req.url);
  let theme=url.searchParams.get("theme")==="light"?"light":"dark";
  if(req.method==="GET") return url.pathname==="/"?gate(theme):page("Not found.",theme,404);
  if(req.method!=="POST" || !["/unlock","/lock","/save","/view","/done","/confirm-remove","/remove"].includes(url.pathname)) return page("Not found.",theme,404);
  if(!req.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded") || Number(req.headers.get("content-length")||0)>65536) return page("Invalid form.",theme,400);
  const source = req.headers.get("origin");
  if(source && source!==url.origin && source!==PORTFOLIO) return page("Invalid form origin.",theme,403);
  const f=new URLSearchParams(await req.text());
  theme=f.get("theme")==="light"?"light":"dark";
  const db=env.DB, now=Math.floor(Date.now()/1000);
  if(url.pathname==="/unlock") {
    const ip=await digest(req.headers.get("cf-connecting-ip")||"unknown");
    await db.batch([db.prepare("DELETE FROM sessions WHERE expires<=?").bind(now),db.prepare("DELETE FROM attempts WHERE until_time<=?").bind(now)]);
    if(!await allowance(db,ip,6,now) || !await allowance(db,"total",60,now)) return gate(theme,"Too many attempts. Try again in five minutes.",429);
    const pin=f.get("pin")||"";
    if(pin.length>64 || !await verify(pin,env.JOURNAL_VERIFIER)) return gate(theme,"Incorrect PIN. Please try again.",401);
    const token=uid()+uid();
    await db.batch([db.prepare("INSERT INTO sessions VALUES (?,?)").bind(await digest(token),now+900),db.prepare("DELETE FROM attempts WHERE bucket=?").bind(ip)]);
    return journal(env,token,theme,today().slice(0,7));
  }
  const token=f.get("token")||"";
  if(token.length!==72) return gate(theme,"Enter your PIN to continue.",401);
  const hashed=await digest(token);
  const session=await db.prepare("UPDATE sessions SET expires=? WHERE digest=? AND expires>? RETURNING expires").bind(now+900,hashed,now).first();
  if(!session) return gate(theme,"Your session has expired. Enter your PIN to continue.",401);
  if(url.pathname==="/lock"){await db.prepare("DELETE FROM sessions WHERE digest=?").bind(hashed).run(); return gate(theme);}
  const id=f.get("id")||"",month=f.get("month")||today().slice(0,7);
  if(url.pathname==="/view")return journal(env,token,theme,month);
  if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id))return journal(env,token,theme,month,"Invalid entry.");
  if(url.pathname==="/save"){
    const work=(f.get("work")||"").trim(),date=f.get("date")||today(),status=f.get("status");
    if(!work||work.length>4000||!validDate(date)||!["todo","done"].includes(status))return journal(env,token,theme,month,"Check the description, date and status.");
    await db.prepare("INSERT INTO entries VALUES (?,?,?,?,?) ON CONFLICT(id) DO NOTHING").bind(id,date,Number(status==="done"),await encrypt(work,await cryptKey(env),id),Date.now()).run();
    return journal(env,token,theme,date.slice(0,7),"Entry saved.");
  }
  if(url.pathname==="/done"){
    await db.prepare("UPDATE entries SET done=1,work_date=? WHERE id=? AND done=0").bind(today(),id).run();
    return journal(env,token,theme,today().slice(0,7),"Marked done.");
  }
  if(url.pathname==="/confirm-remove"){
    const auth=hidden("token",token)+hidden("month",month)+hidden("theme",theme);
    return page(`<h2>Remove this entry?</h2><div class="row"><form method="post" action="/remove">${auth}${hidden("id",id)}<button>Confirm removal</button></form><form method="post" action="/view">${auth}<button class="quiet">Cancel</button></form></div>`,theme);
  }
  await db.prepare("DELETE FROM entries WHERE id=?").bind(id).run();
  return journal(env,token,theme,month,"Entry removed.");
}
export default {async fetch(req,env){try{return await handle(req,env);}catch{return page("Journal temporarily unavailable. Please try again.", "dark",503);}}};
