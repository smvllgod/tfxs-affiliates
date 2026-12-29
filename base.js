/* Shared by the public page and the partner space: small tools, the pixel mark, the charts. Text from the server or a person always goes through esc(). */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement; root.classList.add("js");
const CALM = matchMedia("(prefers-reduced-motion:reduce)").matches;
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const clean = m => String(m || "").replace(/\s+[—–]\s+/g, ", ");
const mix = (a, b, t) => a + (b - a) * t, hash = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const money = v => (v < 0 ? "-$" : "$") + Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
const num = v => v.toLocaleString("en-US"), many = (n, one, more = one + "s") => `${num(n)} ${n === 1 ? one : more}`;
/* some dates of the server carry no time zone: they are UTC */
const at = d => typeof d === "string" && /T[\d:.]+$/.test(d) ? d + "Z" : d;
const D = { timeZone: "UTC" }, fmt = (d, o) => new Date(at(d)).toLocaleDateString("en-GB", { ...D, ...o });
const day = d => d && !isNaN(new Date(at(d))) ? fmt(d, { day: "numeric", month: "short", year: "numeric" }) : "";
const help = text => `https://t.me/${BRAND.help.tg}?text=${encodeURIComponent(text)}`;
const brokerName = b => BRAND.brokers[b] || b || "";

async function call(path, { method = "GET", body, token } = {}) {
  const h = {}; if (body) h["Content-Type"] = "application/json"; if (token) h.Authorization = "Bearer " + token;
  let r; try { r = await fetch(BRAND.api + path, { method, headers: h, body: body && JSON.stringify(body) }); } catch { return { ok: false, offline: true, error: "The server did not answer. Try again in a moment." }; }
  const d = await r.json().catch(() => ({ ok: false })); d.status = r.status;
  if (!d.ok) { d.code = d.error; d.error = clean(d.message || d.error) || "The server did not answer. Try again in a moment."; }
  return d;
}
let toastT; const toastEl = $("#toast"); /* kept here: a window that is redrawn takes it off the page */
function toast(msg) { const t = toastEl; ($$("dialog[open]").pop() || document.body).append(t); t.textContent = msg; void t.offsetWidth; t.classList.add("live", "on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 3000); }
async function copy(text, done = "Copied") { try { await navigator.clipboard.writeText(text); toast(done); return true; } catch { toast("Select the text and copy it"); return false; } }
const say = (el, html, good) => { el.hidden = !html; el.innerHTML = html || ""; el.classList.toggle("good", !!good); if (html) el.scrollIntoView({ block: "nearest", behavior: CALM ? "auto" : "smooth" }); };

/* countries: the server holds codes, full names, XX or nothing */
const names = new Intl.DisplayNames(["en"], { type: "region" });
function country(c) { const s = String(c || "").trim(); if (!s || /^(xx|unknown|null)$/i.test(s)) return "Unknown"; if (/^[a-z]{2}$/i.test(s)) { try { return names.of(s.toUpperCase()); } catch { return "Unknown"; } } return s; }
const CODES = "AF AL DZ AD AO AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI KH CM CA CV CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GT GN GW GY HT HN HK HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MR MU MX MD MC MN ME MA MZ MM NA NP NL NZ NI NE NG MK NO OM PK PS PA PG PY PE PH PL PT QA RO RU RW SA SN RS SC SL SG SK SI SO ZA KR SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM UG UA AE GB US UY UZ VU VE VN YE ZM ZW";
const countries = () => CODES.split(" ").map(c => names.of(c)).sort((a, b) => a.localeCompare(b, "en"));

/* a mark made of 7 x 7 pixels, always the same for the same name */
const PAIRS = [["#0A090B", "#FF4D2E"], ["#FF4D2E", "#0A090B"], ["#F2A928", "#0A090B"], ["#0A090B", "#F2A928"], ["#FF4D2E", "#fff"], ["#0A090B", "#F4F2EF"]];
function mark(name) {
  let h = 2166136261; for (const c of String(name || "?").toLowerCase()) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
  const [bg, fg] = PAIRS[h % PAIRS.length]; let r = "", n = 0;
  for (let y = 0; y < 7; y++) for (let x = 0; x < 4; x++) if (hash((h % 99991) + y * 7 + x * 131) > .47) { n++; r += `<rect x="${x + 1}" y="${y + 1}" width="1.04" height="1.04"/>`; if (x < 3) r += `<rect x="${7 - x}" y="${y + 1}" width="1.04" height="1.04"/>`; }
  return `<svg viewBox="0 0 9 9" aria-hidden="true" shape-rendering="crispEdges"><rect width="9" height="9" fill="${bg}"/><g fill="${fg}">${r}</g></svg>`;
}

/* ───────── clients: one line per person, made from the events of the server ───────── */
function people(events) {
  const m = new Map();
  for (const e of events) {
    if (e.status === "rejected") continue; const id = String(e.user_id || "").trim(); if (!id) continue;
    const p = m.get(id) || { id, name: "", country: "", broker: "", dep$: 0, pay: [] }; m.set(id, p);
    const t = Date.parse(at(e.occurred_at)); if (isNaN(t)) continue;
    p.name ||= e.customer_name || ""; p.broker ||= e.broker || ""; if (country(p.country) === "Unknown") p.country = e.country || p.country;
    const first = k => { p[k] = p[k] ? Math.min(p[k], t) : t; };
    if (e.event_type === "registration") first("reg");
    else if (e.event_type === "ftd") { first("dep"); p.dep$ = Math.max(p.dep$, parseFloat(e.deposit_amount) || 0); }
    else if (e.event_type === "qualified_cpa") first("qua");
    else if (e.event_type === "commission" && (!e.status || e.status === "approved")) { const a = parseFloat(e.commission_amount) || 0; if (a) p.pay.push({ t, a }); }
  }
  return [...m.values()].filter(p => p.reg || p.dep || p.qua || p.pay.length).map(p => ({ ...p, step: p.qua ? 3 : p.dep ? 2 : 1, earn: p.pay.reduce((s, x) => s + x.a, 0), since: p.reg || p.dep || p.qua || p.pay[0].t }));
}

/* ───────── periods and their columns ───────── */
const DAY = 864e5, ymd = t => { const d = new Date(t); return [d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()]; };
const PERIODS = { month: "This month", d90: "90 days", y1: "12 months", all: "All time" };
function period(key, first, now = Date.now()) {
  const [Y, M, d] = ymd(now), end = Date.UTC(Y, M, d + 1), cols = [];
  if (key === "month") for (let i = 1; i <= d; i++) cols.push({ a: Date.UTC(Y, M, i), b: Date.UTC(Y, M, i + 1), l: String(i), t: fmt(Date.UTC(Y, M, i), { day: "numeric", month: "long" }) });
  else if (key === "d90") for (let i = 12; i >= 0; i--) { const a = end - (i + 1) * 7 * DAY; cols.push({ a, b: a + 7 * DAY, l: fmt(a, { day: "numeric", month: "short" }), t: `Week of ${fmt(a, { day: "numeric", month: "long" })}` }); }
  else {
    const f = first ? ymd(first) : [Y, M], span = key === "y1" ? 11 : Math.max(5, (Y - f[0]) * 12 + M - f[1]), by = span > 23 ? 3 : 1, start = by === 3 ? M - span - (((M - span) % 3) + 3) % 3 : M - span;
    for (let i = start; i <= M; i += by) { const a = Date.UTC(Y, i), y = fmt(a, { year: "numeric" }), q = Math.floor(ymd(a)[1] / 3) + 1; cols.push({ a, b: Date.UTC(Y, i + by), l: by === 3 ? `Q${q}` : fmt(a, { month: "short" }), y, t: by === 3 ? `Q${q} ${y}` : fmt(a, { month: "long", year: "numeric" }) }); }
  }
  return { key, cols, from: cols[0].a, to: end, unit: key === "month" ? "day" : key === "d90" ? "week" : cols[1] && cols[1].b - cols[1].a > 40 * DAY ? "quarter" : "month" };
}

/* what each step counts: always the date the step happened */
const STEPS = {
  vis: { name: "Visits", title: "Visits from your link", none: "No visit", from: "from your link" },
  reg: { name: "Registered", title: "Registered clients", none: "No registration" },
  dep: { name: "Deposited", title: "Clients who made their first deposit", none: "No deposit" },
  qua: { name: "Qualified", title: "Qualified clients", none: "No qualified client" },
  ear: { name: "Earned", title: "Your earnings", none: "No earnings", cash: true },
};
const inside = (t, a, b) => t && t >= a && t < b;
const count = (ps, k, a, b) => k === "vis" ? (ps.visits || []).reduce((s, v) => s + (inside(v.t, a, b) ? v.n : 0), 0) : k === "ear" ? ps.reduce((s, p) => s + p.pay.reduce((z, x) => z + (inside(x.t, a, b) ? x.a : 0), 0), 0) : ps.filter(p => inside(p[k], a, b)).length;

/* ───────── one tooltip for every chart ───────── */
const tip = document.createElement("div"); tip.className = "tip"; tip.setAttribute("role", "status"); document.body.append(tip);
function showTip(html, x, y) { tip.innerHTML = html; tip.classList.add("on"); const w = tip.offsetWidth, h = tip.offsetHeight; tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, x - w / 2)) + "px"; tip.style.top = (y - h - 14 < 8 ? y + 22 : y - h - 14) + "px"; }
const hideTip = () => tip.classList.remove("on"); addEventListener("scroll", hideTip, { passive: true });

/* ───────── the path: one cube is one client ───────── */
function path(el, ps, pr, sel, pick, cta = "") {
  const pick3 = k => ps.filter(p => inside(p[k], pr.from, pr.to)).sort((a, b) => b.step - a.step || a.since - b.since), L = { reg: pick3("reg"), dep: pick3("dep"), qua: pick3("qua") }, next = { reg: "dep", dep: "qua" };
  const max = Math.max(L.reg.length, L.dep.length, L.qua.length), per = Math.max(1, Math.ceil(max / 220)), size = max <= 9 ? 46 : max <= 24 ? 34 : max <= 60 ? 25 : max / per <= 130 ? 18 : 14, cash = count(ps, "ear", pr.from, pr.to), paid = ps.filter(p => p.pay.some(x => inside(x.t, pr.from, pr.to))).length;
  const rate = (n, of, w) => of && n <= of ? `${Math.round(n / of * 100)}% of ${w}` : "";
  const sub = { reg: per > 1 ? `One cube is ${per} clients` : "One cube is one client", dep: rate(L.dep.length, L.reg.length, "registered"), qua: rate(L.qua.length, L.dep.length, "deposited"), ear: paid ? `From ${many(paid, "client")}` : "" };
  const seen = ps.visits ? count(ps, "vis", pr.from, pr.to) : 0, sp = ps.visits ? pr.cols.map(c => count(ps, "vis", c.a, c.b)) : [], hi = Math.max(...sp, 1);
  el.style.setProperty("--s", size + "px");
  el.innerHTML = (ps.visits ? `<div class="step visits${sel === "vis" ? " on" : ""}" data-k="vis"><button type="button" data-m="vis" aria-pressed="${sel === "vis"}"><b>${num(seen)}</b><span>${seen === 1 ? "Visit" : "Visits"} ${STEPS.vis.from}</span><small>One person counts once a day. Counted since ${day(BRAND.since)}.</small></button><div class="spark" aria-hidden="true">${sp.map(v => `<i style="--v:${v / hi}"${v ? "" : ' class="nil"'}></i>`).join("")}</div></div>` : "") + ["reg", "dep", "qua", "ear"].map(k => {
    const list = L[k], cubes = list ? list.filter((_, i) => i % per === 0).map((p, i) => `<i data-p="${esc(p.id)}"${next[k] && !p[next[k]] ? ' class="stay"' : ""} style="--d:${Math.min(i * 14, 900)}ms"></i>`).join("") : "";
    return `<div class="step${k === sel ? " on" : ""}${k === "ear" ? " gold" : ""}" data-k="${k}"><button type="button" data-m="${k}" aria-pressed="${k === sel}"><b>${k === "ear" ? money(cash) : num(list.length)}</b><span>${STEPS[k].name}</span><small>${sub[k]}</small></button>${list ? `<div class="pile" aria-hidden="true">${cubes}</div>` : stairs(ps, pr) + cta}</div>`;
  }).join("");
  $$("[data-m]", el).forEach(b => b.onclick = () => pick(b.dataset.m));
  const by = new Map(ps.map(p => [p.id, p]));
  const over = e => {
    const c = e.target.closest("[data-p]"); $$(".pile .hit", el).forEach(x => x.classList.remove("hit")); if (!c) return hideTip(); const p = by.get(c.dataset.p), r = c.getBoundingClientRect();
    $$(".pile i", el).forEach(x => { if (x.dataset.p === p.id) x.classList.add("hit"); });
    showTip(`<b>${esc(p.name || "Client " + p.id)}</b><span>${esc([brokerName(p.broker), country(p.country) === "Unknown" ? "" : country(p.country)].filter(Boolean).join(", "))}</span><span>${p.step === 3 ? "Qualified " + day(p.qua) : p.step === 2 ? "Deposited " + day(p.dep) : "Registered " + day(p.reg)}</span>${p.earn ? `<span>${money(p.earn)} for you</span>` : ""}`, r.left + r.width / 2, r.top);
  };
  el.onpointermove = over; el.onpointerdown = over; el.onpointerleave = () => { hideTip(); $$(".hit", el).forEach(x => x.classList.remove("hit")); };
}

/* the earnings adding up, period after period */
function stairs(ps, pr) {
  let sum = 0; const v = pr.cols.map(c => sum += count(ps, "ear", c.a, c.b)), top = Math.max(...v), n = v.length; if (top <= 0) return "";
  return `<svg class="stairs" viewBox="0 0 ${n * 10} 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60${v.map((x, i) => `V${(60 - Math.max(0, x) / top * 58).toFixed(1)}H${(i + 1) * 10}`).join("")}V60Z"/></svg>`;
}

/* ───────── columns over time ───────── */
const nice = v => { const p = 10 ** Math.floor(Math.log10(v)), n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; };
const columns = (el, ps, pr, k) => bars(el, pr.cols.map(c => count(ps, k, c.a, c.b)), pr, STEPS[k]);
function bars(el, vals, pr, S) {
  const show = v => S.cash ? money(v) : num(v), total = vals.reduce((a, b) => a + b, 0);
  const draw = () => {
    const W = el.clientWidth, H = W < 560 ? 230 : 290; if (!W) return; el._w = W; const top = Math.max(...vals, 0);
    if (!total && !top) { el.innerHTML = `<p class="none">${S.none} in this period.</p>`; return; }
    const max = Math.max(S.cash ? 100 : 4, top), raw = nice(max / 4), step = Math.max(S.cash ? 25 : 1, S.cash || raw >= 10 ? raw : Math.ceil(raw)), hi = Math.ceil(max / step) * step, low = Math.min(0, Math.floor(Math.min(...vals) / step) * step), l = S.cash ? (hi >= 10000 ? 52 : 58) : 34, b = pr.cols[0].y ? 46 : 28, t = 24, ph = H - b - t, y = v => t + (hi - v) / (hi - low) * ph, band = (W - l) / vals.length, bw = Math.min(24, Math.max(3, band - (band > 12 ? 6 : 2)));
    const lw = Math.max(...pr.cols.map(c => c.l.length)) * 8.2 + 8, every = Math.ceil(lw / band), axis = v => S.cash && hi >= 10000 ? `$${v / 1000}K` : show(v); let g = "", best = vals.indexOf(top), lastY = "";
    for (let v = low; v <= hi + 1e-9; v += step) g += `<line x1="${l}" x2="${W}" y1="${y(v)}" y2="${y(v)}" class="${v === 0 ? "zero" : "rule"}"/><text x="${l - 10}" y="${y(v) + 5}" text-anchor="end">${axis(v)}</text>`;
    vals.forEach((v, i) => {
      const x = l + band * i + (band - bw) / 2, c = pr.cols[i]; g += `<g class="col" data-i="${i}"><rect class="hit" x="${l + band * i}" y="${t - 20}" width="${band}" height="${ph + 20}"/>`;
      if (v > 0 && !S.cash && hi <= 14 && bw >= 9) { const u = ph / hi; for (let n = 0; n < v; n++) g += `<rect class="cube" style="--d:${i * 24 + n * 40}ms" x="${x}" y="${y(n + 1) + 1}" width="${bw}" height="${u - 2}"/><rect class="shine" x="${x}" y="${y(n + 1) + 1}" width="${bw}" height="${Math.max(2, (u - 2) * .2)}"/>`; }
      else if (v) g += `<rect class="cube" style="--d:${i * 24}ms" x="${x}" y="${Math.min(y(v), y(0))}" width="${bw}" height="${Math.max(2, Math.abs(y(v) - y(0)))}"/>`;
      if (i === best && v) g += `<text class="top" x="${Math.min(W - 24, Math.max(l + 20, x + bw / 2))}" y="${y(v) - 8}" text-anchor="middle">${show(v)}</text>`;
      if ((vals.length - 1 - i) % every === 0) g += `<text class="lab" x="${x + bw / 2}" y="${H - b + 21}" text-anchor="middle">${c.l}</text>`;
      if (c.y && c.y !== lastY) { g += `<text class="yr" x="${x + bw / 2}" y="${H - 5}" text-anchor="${i ? "middle" : "middle"}">${c.y}</text>`; lastY = c.y; }
      g += "</g>";
    });
    el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(S.title)} by ${pr.unit}, ${show(total)} in total">${g}</svg>`;
    el.onpointermove = el.onpointerdown = e => { const c = e.target.closest(".col"); $$(".col.hot", el).forEach(x => x !== c && x.classList.remove("hot")); if (!c) return hideTip(); c.classList.add("hot"); const i = +c.dataset.i, r = c.querySelector(".hit").getBoundingClientRect(), box = el.getBoundingClientRect(); showTip(`<b>${show(vals[i])}</b><span>${pr.cols[i].t}</span>`, r.left + r.width / 2, box.top + y(Math.max(vals[i], 0))); };
    el.onpointerleave = () => { hideTip(); $$(".col.hot", el).forEach(x => x.classList.remove("hot")); };
  };
  el._draw = draw; draw();
  if (!el._ro && window.ResizeObserver) { el._ro = new ResizeObserver(() => { if (el.clientWidth !== el._w) { el.classList.add("still"); el._draw(); } }); el._ro.observe(el); } else el.classList.remove("still");
  return { total, show, rows: vals.map((v, i) => [pr.cols[i].t, show(v)]) };
}

/* ───────── where they come from ───────── */
function rows(el, ps, pr, k) {
  const m = new Map(); if (k === "vis") { for (const v of ps.visits || []) if (inside(v.t, pr.from, pr.to)) { const b = brokerName(v.b); m.set(b, (m.get(b) || 0) + v.n); } } else for (const p of ps) { const v = count([p], k, pr.from, pr.to); if (v) { const c = country(p.country); m.set(c, (m.get(c) || 0) + v); } }
  let list = [...m].sort((a, b) => (a[0] === "Unknown") - (b[0] === "Unknown") || b[1] - a[1]); const all = list; if (list.length > 7) list = [...list.slice(0, 6), ["Other countries", list.slice(6).reduce((s, x) => s + x[1], 0)]];
  const max = Math.max(...list.map(x => x[1]), 0), show = v => STEPS[k].cash ? money(v) : num(v);
  el.innerHTML = list.length ? list.map(([c, v]) => `<li><span>${esc(c)}</span><i style="--v:${Math.max(0, v / max)}"></i><b>${show(v)}</b></li>`).join("") : `<li class="none">${STEPS[k].none} in this period.</li>`;
  return all.map(([c, v]) => [c, show(v)]);
}

/* made-up clients, only for the sample on the public page and for the local preview */
function sample(n, seed, months, now = Date.now()) {
  const C = ["SG", "SG", "CA", "MY", "AE", "ID", "SG", "ZA", "CA", "KE"], B = ["PuPrime", "STARTRADER", "AxiTrader"], N = ["Sam", "Alex", "Noor", "Kim", "Robin", "Ari", "Jo", "Dana", "Lee", "Maya"], S = ["T.", "K.", "B.", "M.", "R.", "O.", "W."], ev = [], r = i => hash(seed * 977 + i * 13.7);
  for (let i = 0; i < n; i++) {
    const t0 = now - (1 - Math.pow(r(i), .72)) * months * 30 * DAY - DAY * .4, id = String(4100000 + Math.floor(r(i + 5000) * 899999)), dep = [500, 1000, 1000, 600, 2000, 500, 1500][Math.floor(r(i + 700) * 7)];
    const add = (event_type, t, o) => t < now && ev.push({ user_id: id, customer_name: `${N[i % 10]} ${S[i % 7]}`, country: C[Math.floor(r(i + 300) * 10)], broker: B[Math.floor(r(i + 900) * 3)], event_type, status: "approved", occurred_at: new Date(t).toISOString(), ...o });
    add("registration", t0); if (r(i + 100) < .62) { const t1 = t0 + DAY * (1 + r(i + 200) * 5); add("ftd", t1, { deposit_amount: dep }); if (r(i + 400) < .8) { const t2 = t1 + DAY * (2 + r(i + 600) * 9); add("qualified_cpa", t2); add("commission", t2, { commission_amount: dep >= 1000 ? 250 : 100 }); } }
  }
  return ev;
}

/* ───────── the robot arrives as cubes and becomes real ───────── */
function robot(cv, src, { cols = 84, box }) {
  const R = cols * 1.5 | 0, N = cols * R, g = cv.getContext("2d"), im = new Image(); let col, W, H, b, p = CALM ? 1 : 0, on = true, run = false; im.src = src;
  im.onload = () => { const c = document.createElement("canvas"); c.width = cols; c.height = R; const q = c.getContext("2d", { willReadFrequently: true }); q.imageSmoothingQuality = "high"; q.drawImage(im, 0, 0, cols, R); const d = q.getImageData(0, 0, cols, R).data; col = new Array(N).fill(null); for (let i = 0; i < N; i++) if (d[i * 4 + 3] > 120) col[i] = `rgb(${d[i * 4]},${d[i * 4 + 1]},${d[i * 4 + 2]})`; size(); wake(); };
  const size = () => { const d = Math.min(devicePixelRatio || 1, 1.5); W = cv.clientWidth; H = cv.clientHeight; if (!W) return; cv.width = Math.round(W * d); cv.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0); b = box(W, H); b.s = b.w / cols; draw(); };
  const draw = () => {
    g.clearRect(0, 0, W, H); if (p >= 1) return g.drawImage(im, b.x, b.y, b.w, b.w * 1.5);
    const band = 26, line = mix(R + band, -band, p); g.save(); g.beginPath(); g.rect(0, b.y + (line + band) * b.s, W, H); g.clip(); g.drawImage(im, b.x, b.y, b.w, b.w * 1.5); g.restore();
    for (let y = Math.max(0, Math.floor(line - band)); y < Math.min(R, Math.ceil(line + band)); y++) for (let x = 0; x < cols; x++) { const i = y * cols + x, c = col[i]; if (!c) continue; const e = Math.max(0, Math.min(1, (line + band - y) / (band * 2))), k = e * e, r1 = hash(i + 1), r2 = hash(i + 9001); if (r2 < k * .55) continue; g.fillStyle = r1 > .93 && e > .3 ? "#fff" : c; const s = b.s * (1.06 + k * .6 * r2); g.fillRect(b.x + x * b.s + (r1 - .5) * k * b.w * .5, b.y + y * b.s - r2 * k * b.w * .32, s, s); }
  };
  const tick = () => { p = Math.min(1, p + .0105); draw(); if (p < 1 && on) requestAnimationFrame(tick); else run = false; }, wake = () => { if (!run && col && on && p < 1) { run = true; requestAnimationFrame(tick); } };
  const fit = () => { if (col && (cv.clientWidth !== W || cv.clientHeight !== H)) size(); }; window.ResizeObserver ? new ResizeObserver(fit).observe(cv) : addEventListener("resize", fit);
  new IntersectionObserver(e => { on = e[e.length - 1].isIntersecting; wake(); }).observe(cv);
}

const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
const watch = (r = document) => $$(".slam", r).forEach(s => seen.observe(s)); watch();
const nav = $("#nav"), bar = () => nav.classList.toggle("solid", scrollY > 30); addEventListener("scroll", bar, { passive: true }); bar();
$$("dialog").forEach(d => { d.addEventListener("click", e => { if (e.target === d) d.close(); }); $$("[data-close]", d).forEach(b => b.onclick = () => d.close()); });
document.addEventListener("click", e => { const c = e.target.closest("[data-copy]"); if (c) copy(c.dataset.copy, c.dataset.done); });
window.KIT = { at, $, $$, CALM, esc, money, num, many, day, fmt, help, brokerName, call, toast, copy, say, country, countries, mark, people, PERIODS, period, STEPS, count, inside, path, columns, bars, showTip, hideTip, rows, sample, robot, watch, bar };
})();
