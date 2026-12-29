/* TFXS partners 2027, the partner space. Same server and same saved session as the admin pages. */
(() => {
"use strict";
const { $, $$, CALM, esc, money, num, many, day, fmt, help, brokerName, call, toast, say, country, mark, people, PERIODS, period, STEPS, path, columns, rows, watch, bar } = KIT;
const K = k => BRAND.store + "_" + k, HOUR = 36e5;
const me = { token: null, afp: "", name: "" }; let S = {}, view = { period: "y1", broker: "", step: "reg", shown: innerWidth < 820 ? 8 : 20, q: "", deal: 0 };
const api = async (p, o = {}) => { const d = await call(p, { ...o, token: me.token }); if (d.status === 401) { leave("Your session has ended. Log in again."); throw 0; } return d; };
const quiet = f => async (...a) => { try { return await f(...a); } catch (e) { if (e !== 0) throw e; } };
const john = (t, m) => `<a class="link" href="${esc(help(m))}" target="_blank" rel="noopener">${t}</a>`;
function ask({ title, html, ok }) { const d = $("#yes"); $("#yesTitle").textContent = title; $("#yesText").innerHTML = html; $("#yesOk span").textContent = ok; return new Promise(done => { let v = false; $("#yesOk").onclick = () => { v = true; d.close(); }; $("#yesNo").onclick = () => d.close(); d.onclose = () => done(v); d.showModal(); $("#yesNo").focus(); }); }
function screen(n) { for (const v of ["Login", "Space", "Load"]) $("#view" + v).hidden = v !== n; const i = n === "Space"; $("#tabs").hidden = $("#who").hidden = !i; document.body.classList.toggle("in", i); bar(); }

/* ───────── log in ───────── */
const FORMS = { login: "#fLogin", forgot: "#fForgot", reset: "#fReset" };
function form(n) { for (const k in FORMS) $(FORMS[k]).hidden = k !== n; $$(".gate .say").forEach(s => say(s)); $(".gate h1").classList.toggle("small", n !== "login"); }
$$("[data-go]").forEach(b => b.onclick = () => form(b.dataset.go));
function openLogin(msg) {
  screen("Login"); form("login"); if (msg) say($("#fLogin .say"), esc(msg));
  if (!$("#fall").childElementCount) $("#fall").innerHTML = Array.from({ length: 64 }, (_, i) => `<i style="--x:${i % 8};--y:${Math.floor(i / 8)};--d:${(i * 37) % 64 * 22}ms"${[0, 1, 2, 8, 9, 16, 24].includes(i) ? ' class="no"' : i % 7 === 3 ? ' class="g"' : i % 5 === 1 ? ' class="b"' : ""}></i>`).join("");
}
const busy = (f, on) => { const b = $("[type=submit]", f); b.disabled = on; b.classList.toggle("busy", on); };
function submit(sel, go) { const f = $(sel); f.onsubmit = async e => { e.preventDefault(); const box = $(".say", f); say(box); busy(f, true); try { await go(box); } finally { busy(f, false); } }; }
submit("#fLogin", async box => {
  const identifier = $("#lId").value.trim(), password = $("#lPass").value; if (!identifier || !password) return say(box, "Write your email and your password.");
  const d = await call("/api/auth/login", { method: "POST", body: { identifier, password } });
  if (!d.ok) return say(box, d.code === "pending" ? "We are still reading your application. You get an email as soon as your space is open." : d.code === "rejected" ? `Your application was not accepted. ${john("Write to John", "Hey John, my partner application was not accepted. Can we talk about it?")}` : d.status === 401 ? "The email or the password is not right." : esc(d.error));
  $("#lPass").value = ""; localStorage.setItem(K("jwt"), d.token); localStorage.setItem(K("affiliate_id"), d.afp); localStorage.setItem("affiliate_id", d.afp);
  if (d.is_admin) { localStorage.setItem(K("is_admin"), "true"); localStorage.setItem("is_admin", "true"); return location.assign("/dashboard"); }
  localStorage.removeItem(K("is_admin")); localStorage.removeItem("is_admin"); boot();
});
submit("#fForgot", async box => { const email = $("#gMail").value.trim(); if (!/.@.+\../.test(email)) return say(box, "Check your email address."); const d = await call("/api/auth/forgot-password", { method: "POST", body: { email } }); d.ok ? say(box, "If this email has a partner account, the link is on its way. It works for one hour.", true) : say(box, esc(d.error)); });
submit("#fReset", async box => {
  const a = $("#rPass").value, q = new URLSearchParams(location.search); if (a.length < 8) return say(box, "Your password needs 8 characters or more."); if (a !== $("#rPass2").value) return say(box, "The two passwords are different.");
  const d = await call("/api/auth/reset-password", { method: "POST", body: { email: q.get("email"), token: q.get("reset"), new_password: a } }); if (!d.ok) return say(box, esc(d.error));
  history.replaceState(null, "", "/login"); form("login"); say($("#fLogin .say"), "Your new password is saved. Log in with it.", true);
});
function leave(msg) { ["jwt", "affiliate_id", "is_admin", "settings"].forEach(k => localStorage.removeItem(K(k))); localStorage.removeItem("affiliate_id"); localStorage.removeItem("is_admin"); me.token = null; S = {}; $$("dialog[open]").forEach(d => d.close()); ["#path", "#cols", "#rows", "#list", "#money", "#account", "#links", "#todo", "#numTables"].forEach(s => { $(s).innerHTML = ""; }); openLogin(typeof msg === "string" ? msg : ""); scrollTo({ top: 0, behavior: "instant" }); }
$("#logout").onclick = () => leave();

/* ───────── load ───────── */
const claims = t => { try { return JSON.parse(decodeURIComponent(escape(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))))); } catch { return null; } };
async function boot() {
  const q = new URLSearchParams(location.search); if (q.get("reset") && q.get("email")) { screen("Login"); openLogin(); return form("reset"); }
  const t = localStorage.getItem(K("jwt")), c = t && claims(t); if (!c || c.exp * 1000 < Date.now()) return t ? leave("Your session has ended. Log in again.") : openLogin();
  if (c.is_admin) return location.replace(location.pathname === "/settings" ? "/admin-settings" : "/dashboard");
  me.token = t; me.afp = c.afp; screen("Load");
  if (c.exp * 1000 - Date.now() < 7 * 24 * HOUR) call("/api/auth/refresh", { method: "POST", token: t }).then(d => { if (d.ok && d.token && me.token === t) { me.token = d.token; localStorage.setItem(K("jwt"), d.token); } });
  try { await load(); } catch (e) { if (e !== 0) throw e; }
}
async function load() {
  const [acc, rep, bal, his, deals, con, set, kyc, vis] = await Promise.all(["/me", "/api/reports", "/api/payout/balance", "/api/payout/history", "/api/deals", "/api/my-contracts", "/api/settings", "/api/kyc/status", "/api/clicks"].map(p => api(p)));
  if (!acc.ok || !rep.ok || !bal.ok) { $("#loadSay").innerHTML = `${esc((!acc.ok ? acc : !rep.ok ? rep : bal).error)} <button class="link" type="button">Try again</button>`; $("#loadSay button").onclick = () => location.reload(); return; }
  S = { acc: acc.data, ps: people(rep.data.events || []), bal: bal.data, his: his.data || [], deals: (deals.data || []).filter(d => d.is_active !== false), con: con.data || [], set: set.data || {}, kyc: kyc.data, linkErr: !deals.ok || !con.ok, setErr: !set.ok };
  /* a server without the count yet: the visits are left out, the rest works */
  S.vis = vis.ok && BRAND.short ? (vis.data || []).map(v => ({ t: Date.parse(v.day), b: v.broker, n: +v.n || 0 })).filter(v => v.t) : null;
  S.kycState = S.acc.kyc_status === "approved" || S.kyc?.status === "approved" ? "approved" : S.kyc?.status || S.acc.kyc_status || "none"; me.name = S.set.display_name || S.acc.display_name || "";
  screen("Space"); head(); links(); todo(); filters(); results(); clients(); cash(); account();
  const h = { "/settings": "account", "/deals": "main", "/reports": "results" }[location.pathname] || location.hash.slice(1); if (h && h !== "main") document.getElementById(h)?.scrollIntoView({ behavior: "instant" });
}

/* ───────── hello, and the link ───────── */
function head() {
  const first = me.name.trim().split(/\s+/)[0]; $("#whoMark").innerHTML = $("#myMark").innerHTML = mark(S.acc.afp);
  $("#hi").innerHTML = `<b>Hey</b> <b style="--i:1">${esc(first || "partner")}</b>`; const n = new Date(), a = Date.UTC(n.getUTCFullYear(), n.getUTCMonth()), c = k => S.ps.filter(p => p[k] >= a).length, r = c("reg"), q = c("qua");
  $("#hiSay").textContent = !S.ps.length ? "Share your link. Your first client shows up here." : r || q ? `This month: ${many(r, "new client")}, ${num(q)} qualified.` : "No new client yet this month."; watch($("#viewSpace"));
}
const locked = d => S.con.some(c => c.status !== "signed" && c.require_before_links && (c.deal_ids || []).map(String).includes(String(d.id)));
/* same rule as the first version of the site: {AFP} is replaced, otherwise afp= is added */
function link(d) { const u = d.broker_link || "", a = encodeURIComponent(S.acc.afp); if (!u) return ""; if (/\{AFP\}|\[afp\]|=AFP(&|$)/i.test(u)) return u.replace(/\{AFP\}|\[afp\]/gi, a).replace(/=AFP(&|$)/, `=${a}$1`); return u + (u.includes("?") ? "&" : "?") + "afp=" + a; }
/* the link they share: ours, short and counted. Without it, the broker's own. */
const mine = d => !d.broker_link ? "" : BRAND.short ? `${BRAND.short}${S.acc.afp.replace(BRAND.code + "-", "").toLowerCase()}/${d.broker.toLowerCase().replace(/[^a-z0-9]/g, "")}` : link(d);
function links() {
  const el = $("#links"), ds = S.deals; if (S.linkErr) { el.innerHTML = `<p class="pl-t">Your links did not load</p><button class="btn" type="button"><span>Try again</span></button>`; $("button", el).onclick = () => location.reload(); return; }
  if (!ds.length) { el.innerHTML = `<p class="pl-t">Your link</p><p class="pl-s">No broker is open on your account yet.</p><a class="btn" href="${esc(help(`Hey John, my partner code is ${S.acc.afp}. Can you open a broker for me?`))}" target="_blank" rel="noopener"><span>Ask John</span></a>`; return; }
  const i = Math.min(view.deal, ds.length - 1), d = ds[i], u = mine(d), lock = locked(d), twice = ds.filter(x => x.broker === d.broker).length > 1;
  el.innerHTML = `<p class="pl-t">Your link</p><div class="pl-tabs" role="group" aria-label="Broker">${ds.map((x, n) => `<button type="button" aria-pressed="${n === i}" data-n="${n}">${esc(brokerName(x.broker))}${twice && x.broker === d.broker ? " " + (ds.filter((y, z) => z <= n && y.broker === x.broker).length) : ""}</button>`).join("")}</div>
  ${lock ? `<p class="pl-s">Sign your agreement and this link opens.</p><button class="btn" type="button" data-sign><span>Read and sign</span></button>` : u ? `<p class="pl-url" id="myUrl">${esc(u.replace(/^https?:\/\//, ""))}</p><div class="pl-go"><button class="btn" type="button" data-copy="${esc(u)}" data-done="Link copied"><span>Copy my link</span></button><button class="link" type="button" data-grid>What I earn</button></div>` : `<p class="pl-s">This link is being prepared.</p>`}`;
  $$("[data-n]", el).forEach(b => b.onclick = () => { view.deal = +b.dataset.n; links(); $(`[data-n="${view.deal}"]`, el).focus(); });
  const g = $("[data-grid]", el), s = $("[data-sign]", el); if (g) g.onclick = () => grid(d); if (s) s.onclick = () => paper(S.con.find(c => c.status !== "signed" && (c.deal_ids || []).map(String).includes(String(d.id))));
}
function grid(d) {
  const t = d.tiers || [], el = $("#grid"), n = v => Math.round(parseFloat(v)), cond = [...new Set(t.map(x => x.trigger_condition).concat(d.trigger_condition).filter(Boolean).map(x => String(x).toLowerCase().trim()))];
  el.innerHTML = `<button class="x" type="button" data-close aria-label="Close"></button><h2 id="gridTitle">What you earn with ${esc(brokerName(d.broker))}</h2><p>One amount per client, set by their first deposit.</p>
  <table class="tbl"><thead><tr><th>First deposit</th><th class="r">You earn</th></tr></thead><tbody>${t.map(x => `<tr><td>${x.tier_max ? `${money(n(x.tier_min))} to ${money(n(x.tier_max))}` : `${money(n(x.tier_min))} and more`}</td><td class="r"><b>${money(parseFloat(x.commission) || 0)}</b></td></tr>`).join("")}</tbody></table>
  <p class="fine">${cond.length ? `A client is qualified after trading ${esc(cond.join(" or "))}. ` : ""}The amount can be cancelled if the broker refuses the client.</p>`;
  $("[data-close]", el).onclick = () => el.close(); el.showModal();
}

/* ───────── what is left to do before the first payment ───────── */
const wallet = () => S.set.wallet_address && S.set.payment_method, toSign = () => S.con.find(c => c.status !== "signed");
function todo() {
  const el = $("#todo"), k = S.kycState, c = toSign(), L = [];
  if (S.con.length) L.push([!c, "Agreement", c ? "Sign it to open your links" : "Signed", "Read and sign", () => paper(c)]);
  L.push([k === "approved", "Your ID", { approved: "Checked", pending: "We are checking it", rejected: "Send it again" }[k] || "Needed before your first payment", k === "pending" ? "" : k === "rejected" ? "See why" : "Send my ID", () => jump("#idBox")]);
  if (!S.setErr) L.push([!!wallet(), "Where we pay you", wallet() ? "Saved" : "Add your wallet", "Add it", () => jump("#payBox")]);
  el.hidden = L.every(x => x[0]); if (el.hidden) return; let first = true;
  el.innerHTML = `<h2>Get ready to be paid</h2><ol>${L.map(([done, t, s, b], i) => { const main = !done && b && first; if (main) first = false; return `<li class="${done ? "done" : ""}"><i aria-hidden="true"></i><p><b>${t}</b><span>${s}</span></p>${!done && b ? `<button type="button" class="${main ? "btn btn-s" : "link"}" data-i="${i}"><span>${b}</span></button>` : ""}</li>`; }).join("")}</ol>`;
  $$("[data-i]", el).forEach(x => x.onclick = L[x.dataset.i][4]);
}
const jump = s => { const b = $(s); b.scrollIntoView({ block: "center", behavior: CALM ? "auto" : "smooth" }); $("input,select,button", b)?.focus({ preventScroll: true }); };

/* ───────── results ───────── */
function filters() {
  $("#pPeriod").innerHTML = Object.entries(PERIODS).map(([k, t]) => `<label><input type="radio" name="period" value="${k}"${k === view.period ? " checked" : ""}>${t}</label>`).join(""); $("#pPeriod").onchange = e => { view.period = e.target.value; results(); };
  const bs = [...new Set([...S.ps.map(p => p.broker), ...(S.vis || []).map(v => v.b)].filter(Boolean))].sort(); $("#pBrokerBox").hidden = bs.length < 2; $("#pBroker").innerHTML = `<option value="">All brokers</option>` + bs.map(b => `<option value="${esc(b)}">${esc(brokerName(b))}</option>`).join(""); $("#pBroker").value = view.broker; $("#pBroker").onchange = e => { view.broker = e.target.value; results(); };
}
function results() {
  const ps = S.ps.filter(p => !view.broker || p.broker === view.broker), vis = S.vis && S.vis.filter(v => !view.broker || v.b === view.broker), days = [...ps.map(p => p.since), ...(vis || []).map(v => v.t)]; if (vis) ps.visits = vis; const first = days.length ? Math.min(...days) : 0, pr = period(view.period, first), k = view.step, st = STEPS[k];
  path($("#path"), ps, pr, k, m => { view.step = m; results(); $(`#path [data-m=${m}]`).focus({ preventScroll: true }); }, `<div class="slab"><a class="link" href="#money">See your money</a></div>`);
  if (st === STEPS.vis && !S.vis) { view.step = "reg"; return results(); }
  $("#pathKey").hidden = !$("#path .pile i"); $("#colTitle").textContent = `${st.title} by ${pr.unit}`; $("#rowTitle").textContent = st.cash ? "Your earnings by country" : k === "vis" ? "Visits by broker" : `${st.name} by country`; $("#cols").classList.remove("still");
  const c = columns($("#cols"), ps, pr, k), r = rows($("#rows"), ps, pr, k), T = (h, l) => `<table class="tbl"><thead><tr><th>${h}</th><th class="r">${st.name}</th></tr></thead><tbody>${l.map(([a, b]) => `<tr><td>${esc(a)}</td><td class="r">${b}</td></tr>`).join("")}</tbody></table>`;
  $("#numTables").innerHTML = T(pr.unit[0].toUpperCase() + pr.unit.slice(1), c.rows) + T(k === "vis" ? "Broker" : "Country", r);
}

/* ───────── clients ───────── */
const LAST = { 1: ["Registered", "reg"], 2: ["Deposited", "dep"], 3: ["Qualified", "qua"] };
const found = () => { const q = view.q.toLowerCase().trim(); return S.ps.filter(p => !q || [p.name, p.id, country(p.country), brokerName(p.broker)].some(v => String(v).toLowerCase().includes(q))).sort((a, b) => (b.qua || b.dep || b.since) - (a.qua || a.dep || a.since)); };
function clients() {
  const l = found(), el = $("#list"); $("#q").closest("label").hidden = $("#csv").hidden = !S.ps.length;
  if (!l.length) { el.innerHTML = S.ps.length ? `<p class="none">Nobody matches “${esc(view.q)}”.</p>` : `<p class="none">Nobody yet. A client appears here as soon as they register with your link.</p>`; return; }
  el.innerHTML = `<table class="tbl ppl"><thead><tr><th>Client</th><th>Broker</th><th>Country</th><th>Registered</th><th>Step</th><th class="r">First deposit</th><th class="r">You earned</th></tr></thead><tbody>${l.slice(0, view.shown).map(p => `<tr><td><b>${esc(p.name || "Client " + p.id)}</b>${p.name ? `<small>${esc(p.id)}</small>` : ""}</td><td data-l="Broker">${esc(brokerName(p.broker))}</td><td data-l="Country">${esc(country(p.country) === "Unknown" ? "" : country(p.country))}</td><td data-l="Since">${day(p.reg)}</td><td class="st"><span class="dots" aria-hidden="true">${[1, 2, 3].map(i => `<i${i <= p.step ? ' class="on"' : ""}></i>`).join("")}</span>${LAST[p.step][0]}<small>${day(p[LAST[p.step][1]] || p.since)}</small></td><td class="r" data-l="Deposit">${p.dep$ ? money(p.dep$) : ""}</td><td class="r" data-l="Earned">${p.earn ? `<b>${money(p.earn)}</b>` : ""}</td></tr>`).join("")}</tbody></table>${l.length > view.shown ? `<button class="btn btn-s" type="button" id="more"><span>Show ${num(Math.min(20, l.length - view.shown))} more</span></button>` : ""}`;
  if ($("#more")) $("#more").onclick = () => { view.shown += 20; clients(); };
}
$("#q").oninput = e => { view.q = e.target.value; view.shown = innerWidth < 820 ? 8 : 20; clients(); };
$("#csv").onclick = () => {
  const c = v => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; }, d = t => t ? new Date(t).toISOString().slice(0, 10) : "";
  const t = [["Client ID", "Name", "Broker", "Country", "Registered", "Deposited", "Qualified", "First deposit", "You earned"], ...found().map(p => [p.id, p.name, brokerName(p.broker), country(p.country), d(p.reg), d(p.dep), d(p.qua), p.dep$ || "", p.earn || ""])].map(r => r.map(c).join(",")).join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + t], { type: "text/csv" })); a.download = `${S.acc.afp}-clients-${d(Date.now())}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3);
};

/* ───────── money: the same calendar as the server (a payment day, then 3 days to ask) ───────── */
function calendar(schedule, now = Date.now()) {
  const same = String(schedule || "").startsWith("sm_"), s = String(schedule || "1,15").replace(/^sm_/, ""), n = new Date(now), y = n.getUTCFullYear(), m = n.getUTCMonth(), d = n.getUTCDate(), today = Date.UTC(y, m, d), D = 864e5;
  if (s === "daily") return { open: true, next: today, same, text: "any day" };
  let days = [], text; const nth = v => v + (v % 10 === 1 && v !== 11 ? "st" : v % 10 === 2 && v !== 12 ? "nd" : v % 10 === 3 && v !== 13 ? "rd" : "th");
  if (s === "weekly") { const mon = today - ((n.getUTCDay() + 6) % 7) * D; days = [mon, mon + 7 * D]; text = "every Monday"; }
  else { const l = s === "biweekly" ? [1, 15] : s.startsWith("end_of_month") ? [parseInt(s.split("_").pop()) || 26] : s.split(",").map(Number).filter(v => v > 0); for (const k of [-1, 0, 1]) for (const v of l) days.push(Date.UTC(y, m + k, v)); days.sort((a, b) => a - b); text = "on the " + l.map(nth).join(" and the "); }
  const cur = days.find(p => today >= p && today < p + 3 * D); return { open: cur !== undefined, until: cur && cur + 2 * D, next: days.find(p => p > today), same, text };
}
const METHODS = { trc20: ["USDT, TRC20", /^T[1-9A-HJ-NP-Za-km-z]{33}$/, "It starts with T and has 34 characters."], bep20: ["USDT, BEP20", /^0x[0-9a-fA-F]{40}$/, "It starts with 0x and has 42 characters."], btc: ["Bitcoin", /^(bc1[a-z0-9]{25,87}|[13][1-9A-HJ-NP-Za-km-z]{25,34})$/, "It starts with bc1, 1 or 3."] };
const methodKey = v => { const s = String(v || "").toLowerCase(); return s.includes("trc") ? "trc20" : s.includes("bep") ? "bep20" : s.includes("btc") ? "btc" : ""; }, methodName = v => METHODS[methodKey(v)]?.[0] || v || "";
const auto = () => S.set.auto_payout_enabled === "true", lockedAuto = () => S.set.auto_payout_locked === "true";
function payState() {
  const b = S.bal, c = calendar(b.schedule), when = fmt(c.next, { day: "numeric", month: "long" }), go = (t, s) => ({ t, act: [s, null] });
  if (b.has_pending_request) return { t: "Your request is with us. You get an email when it is paid." };
  if (b.available < 100) return { t: `You can ask for a payment from $100. ${b.current_month_earnings > 0 && !c.same ? `This month's ${money(b.current_month_earnings)} opens next month.` : ""}` };
  if (S.kycState !== "approved") return S.kycState === "pending" ? { t: "We are checking your ID. Then you can ask for your payment." } : go("Send your ID once, and you can ask for your payment.", "#idBox");
  if (!wallet()) return go("Tell us where to pay you first.", "#payBox");
  if (auto()) return { t: `You are paid automatically. Next payment day: ${when}.` };
  if (lockedAuto()) return { t: "Your payments are handled by our team." };
  if (!c.open) return { t: `Payments open ${c.text} of the month, for 3 days. Next: ${when}.`.replace("every Monday of the month", "every Monday") };
  return { can: true, t: c.until ? `Open until ${fmt(c.until, { day: "numeric", month: "long" })}.` : "Open today." };
}
const STATE = { pending: "Waiting", approved: "Approved", paid: "Paid", rejected: "Refused" };
function cash() {
  const b = S.bal, st = payState(), el = $("#money"), wait = b.same_month ? 0 : Math.max(0, b.current_month_earnings), parts = [["This month", wait, "p1", "Opens next month"], ["Available", b.available, "p2", "Ready for your next request"], ["On its way", b.pending, "p3", "Request being paid"], ["Paid", b.total_paid, "p4", "Already sent to you"]], sum = parts.reduce((s, x) => s + x[1], 0);
  el.innerHTML = `<div class="cash-now"><h2>Available now</h2><p class="huge">${money(b.available)}</p><p class="cash-say">${esc(st.t)}</p>${st.act ? `<button class="btn btn-l" type="button" id="payGo"><span>${st.act[0] === "#idBox" ? "Send my ID" : "Add my wallet"}</span></button>` : `<button class="btn btn-l" type="button" id="payAsk"${st.can ? "" : " disabled"}><span>Ask for my payment</span></button>`}</div>
  <div class="cash-all"><h3>Everything you earned: ${money(b.total_earned)}</h3>${sum ? `<div class="split" aria-hidden="true">${parts.filter(x => x[1] > 0).map(x => `<i class="${x[2]}" style="flex:${x[1]}"></i>`).join("")}</div>` : ""}<ul class="parts">${parts.map(x => `<li><i class="${x[2]}"></i><b>${x[0]}</b><span>${x[3]}</span><em>${money(x[1])}</em></li>`).join("")}</ul></div>
  <div class="cash-his"><h3>Your payments</h3>${S.his.length ? `<table class="tbl"><thead><tr><th>Asked on</th><th>Sent to</th><th>Status</th><th class="r">Amount</th></tr></thead><tbody>${S.his.map(h => `<tr><td>${day(h.requested_at || h.created_at)}</td><td data-l="To">${esc(methodName(h.payment_method))} <small>${esc(short(h.wallet_address))}</small></td><td data-l="Status"><span class="tag ${esc(h.status)}">${STATE[h.status] || esc(h.status)}</span></td><td class="r"><b>${money(parseFloat(h.amount) || 0)}</b></td></tr>`).join("")}</tbody></table>` : `<p class="none">No payment yet.</p>`}</div>`;
  if (st.act) $("#payGo").onclick = () => jump(st.act[0]); else $("#payAsk").onclick = quiet(askPay);
}
const short = w => { const s = String(w || ""); return s.length > 14 ? s.slice(0, 6) + "…" + s.slice(-6) : s; };
async function askPay() {
  const b = S.bal, w = S.set.wallet_address; if (!await ask({ title: `Ask for ${money(b.available)}?`, html: `<p>We send it in ${esc(methodName(S.set.payment_method))} to this address:</p><p class="addr">${esc(w)}</p><p>Check it. A transfer to a wrong address cannot come back.</p>`, ok: "Ask for my payment" })) return;
  const x = $("#payAsk"); x.disabled = true; x.classList.add("busy"); const d = await api("/api/payout/request", { method: "POST", body: { amount: b.available, payment_method: S.set.payment_method, wallet_address: w } });
  if (!d.ok) { toast(d.error); return cash(); } toast("Your request is sent"); const [n, h] = await Promise.all([api("/api/payout/balance"), api("/api/payout/history")]); if (n.ok) S.bal = n.data; if (h.ok) S.his = h.data; cash();
}

/* ───────── account ───────── */
const DOCS = { passport: "Passport", national_id: "ID card", drivers_license: "Driving licence" };
function account() {
  const el = $("#account"), k = S.kycState, mk = methodKey(S.set.payment_method) || "trc20"; let pics = [];
  el.innerHTML = `<h2 class="slam"><b>Your account</b></h2><div class="acct-grid">
  <form id="payBox" novalidate><h3>Where we pay you</h3>${S.setErr ? `<p>Your settings did not load. Reload the page.</p>` : `<div class="pick" role="group" aria-label="Payment method">${Object.entries(METHODS).map(([m, v]) => `<label><input type="radio" name="method" value="${m}"${m === mk ? " checked" : ""}>${v[0]}</label>`).join("")}</div><label class="fld"><span>Your address</span><input id="wal" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(S.set.wallet_address || "")}"><small id="walSay"></small></label>${lockedAuto() ? "" : `<label class="tick"><input type="checkbox" id="autoPay"${auto() ? " checked" : ""}><span>Pay me automatically on each payment day, from $100.</span></label>`}<div class="say" role="alert" hidden></div><button class="btn btn-s" type="submit"><span>Save</span></button>`}</form>
  <form id="idBox" novalidate><h3>Your ID</h3>${k === "approved" ? `<p class="good-line">Checked. You are ready to be paid.</p>` : k === "pending" ? `<p>We received your documents${S.kyc?.submitted_at ? " on " + day(S.kyc.submitted_at) : ""}. You get an email when they are checked.</p>` : `${k === "rejected" ? `<div class="say">We could not accept your last documents.${S.kyc?.admin_note ? " " + esc(S.kyc.admin_note) : ""}</div>` : `<p>We check it once, before your first payment.</p>`}<div class="pick" role="group" aria-label="Document">${Object.entries(DOCS).map(([v, t], i) => `<label><input type="radio" name="doc" value="${v}"${i ? "" : " checked"}>${t}</label>`).join("")}</div><label class="drop"><input id="pics" type="file" accept="image/*" multiple><b>Add your photos</b><span>Up to 3. All four corners visible.</span></label><div class="pics" id="picList"></div><div class="say" role="alert" hidden></div><button class="btn btn-s" type="submit"><span>Send my ID</span></button>`}</form>
  <div id="conBox"><h3>Your agreements</h3>${S.con.length ? `<ul class="cons">${S.con.map(c => `<li><p><b>${esc(c.title || "Agreement")}</b><span>${c.status === "signed" ? "Signed " + day(c.signed_at) : "To sign"}</span></p><button class="link" type="button" data-c="${esc(c.id)}">${c.status === "signed" ? "Read" : "Read and sign"}</button></li>`).join("")}</ul>` : `<p>Nothing to sign for now.</p>`}</div>
  <form id="passBox" novalidate><h3>Your password</h3><input class="sr" type="text" autocomplete="username" value="${esc(S.acc.email)}" tabindex="-1" aria-hidden="true"><label class="fld"><span>Password now</span><input id="p0" type="password" autocomplete="current-password"></label><label class="fld"><span>New password <small>8 characters or more</small></span><input id="p1" type="password" autocomplete="new-password"></label><div class="say" role="alert" hidden></div><button class="btn btn-s" type="submit"><span>Change it</span></button></form></div>
  <dl class="facts"><div><dt>Email</dt><dd>${esc(S.acc.email)}</dd></div><div><dt>Partner code</dt><dd>${esc(S.acc.afp)}</dd></div><div><dt>Partner since</dt><dd>${day(S.acc.created_at)}</dd></div></dl>`;
  watch(el); $$("[data-c]", el).forEach(b => b.onclick = () => paper(S.con.find(c => String(c.id) === b.dataset.c)));
  const sub = (id, fn) => { const f = $(id); if (!$("[type=submit]", f)) return; f.onsubmit = quiet(async e => { e.preventDefault(); const box = $("[role=alert]", f); say(box); busy(f, true); try { await fn(box); } finally { busy(f, false); } }); };
  if (!S.setErr) {
    const hint = () => { const m = $("[name=method]:checked").value, v = $("#wal").value.trim(), good = METHODS[m][1].test(v); $("#walSay").textContent = v && good ? "This address looks right." : METHODS[m][2]; $("#walSay").className = v ? good ? "ok" : "bad" : ""; }; hint(); $("#wal").oninput = hint; $$("[name=method]").forEach(r => r.onchange = hint);
    sub("#payBox", async box => {
      const m = $("[name=method]:checked").value, v = $("#wal").value.trim(); if (!METHODS[m][1].test(v)) return say(box, `This is not a ${esc(METHODS[m][0])} address. ${METHODS[m][2]}`);
      const cur = await api("/api/settings"); if (!cur.ok) return say(box, esc(cur.error)); const o = cur.data || {}, on = $("#autoPay") ? $("#autoPay").checked : undefined; /* the server replaces the whole line: what is already saved goes back with it */
      const d = await api("/api/settings", { method: "PUT", body: { affiliate_id: S.acc.afp, display_name: o.display_name || S.acc.display_name || null, avatar_seed: o.avatar_seed, phone: o.phone, address_street: o.address_street, address_city: o.address_city, address_state: o.address_state, address_zip: o.address_zip, address_country: o.address_country, payment_method: m, wallet_address: v, ...(on === undefined ? {} : { auto_payout_enabled: on }) } });
      if (!d.ok) return say(box, esc(d.error)); S.set = { ...o, ...d.data }; toast("Saved"); todo(); cash();
    });
  }
  if ($("#pics")) {
    const draw = () => { $("#picList").innerHTML = pics.map((p, i) => `<span><img src="${p}" alt="Photo ${i + 1}"><button type="button" class="x" data-x="${i}" aria-label="Remove photo ${i + 1}"></button></span>`).join(""); $$("[data-x]").forEach(b => b.onclick = () => { pics.splice(+b.dataset.x, 1); draw(); }); };
    $("#pics").onchange = async e => { const box = $("#idBox [role=alert]"); say(box); for (const f of [...e.target.files]) { if (pics.length >= 3) { say(box, "3 photos are enough."); break; } try { pics.push(await shrink(f)); } catch { say(box, "This photo cannot be read here. Use a JPG or a PNG."); } } e.target.value = ""; draw(); };
    sub("#idBox", async box => { if (!pics.length) return say(box, "Add at least one photo of your document."); const d = await api("/api/kyc/submit", { method: "POST", body: { document_type: $("[name=doc]:checked").value, images: pics } }); if (!d.ok) return say(box, esc(d.error)); S.kycState = "pending"; S.kyc = { status: "pending", submitted_at: new Date().toISOString() }; toast("Received"); todo(); cash(); account(); });
  }
  sub("#passBox", async box => { const a = $("#p0").value, n = $("#p1").value; if (!a) return say(box, "Write the password you use now."); if (n.length < 8) return say(box, "Your new password needs 8 characters or more."); const d = await call("/api/auth/password", { method: "PATCH", token: me.token, body: { current_password: a, new_password: n } }); /* here a 401 is a wrong password, unless the session itself is over */
    if (!d.ok) return d.status === 401 && /required/i.test(d.code) ? leave("Your session has ended. Log in again.") : say(box, d.status === 401 ? "The password you use now is not right." : esc(d.error)); $("#passBox").reset(); toast("Your password is changed"); });
}
async function shrink(f) { const im = await createImageBitmap(f, { imageOrientation: "from-image" }), k = Math.min(1, 1800 / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", .86); }

/* ───────── an agreement: read it, then sign on the black plate ───────── */
const paper = quiet(async c => {
  if (!c) return; const el = $("#paper"), d = await api(`/api/my-contracts/${encodeURIComponent(c.id)}`); if (!d.ok) return toast(d.error); const x = d.data, signed = x.status === "signed", html = x.rendered_content || `<div style="white-space:pre-wrap">${esc(x.contracts?.content || "")}</div>`;
  el.innerHTML = `<button class="x" type="button" data-close aria-label="Close"></button><h2 id="paperTitle">${esc(x.contracts?.title || "Agreement")}</h2><iframe sandbox title="Text of the agreement"></iframe>${signed ? `<p>Signed ${day(x.signed_at)}.</p>` : `<div class="sign"><div><b>Sign here</b><button class="link" type="button" id="sigNo">Clear</button></div><canvas id="sig" width="900" height="260" aria-label="Draw your signature"></canvas><label class="tick"><input type="checkbox" id="sigOk"><span>I read this agreement and I accept it.</span></label><div class="say" role="alert" hidden></div><button class="btn" type="button" id="sigGo"><span>Sign the agreement</span></button></div>`}`;
  $("iframe", el).srcdoc = `<!DOCTYPE html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: https:; style-src 'unsafe-inline'"><style>html{background:#17151A}body{margin:0;padding:26px;font:15px/1.7 Georgia,serif;color:#EDEAE6;overflow-wrap:anywhere}img{max-width:100%}</style>${html}`;
  $("[data-close]", el).onclick = () => el.close(); el.showModal(); if (signed) return;
  /* white ink on a clear background: that is what the saved agreement and the admin page expect */
  const cv = $("#sig"), g = cv.getContext("2d"); let ink = 0, last = null; g.strokeStyle = "#ffffff"; g.lineWidth = 5; g.lineCap = g.lineJoin = "round"; const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); last = at(e); }; cv.onpointermove = e => { if (!last) return; const p = at(e); g.beginPath(); g.moveTo(...last); g.lineTo(...p); g.stroke(); ink += Math.hypot(p[0] - last[0], p[1] - last[1]); last = p; }; cv.onpointerup = cv.onpointercancel = () => { last = null; };
  $("#sigNo").onclick = () => { g.clearRect(0, 0, cv.width, cv.height); ink = 0; };
  $("#sigGo").onclick = quiet(async () => {
    const box = $("[role=alert]", el), b = $("#sigGo"); if (ink < 120) return say(box, "Draw your signature on the black plate."); if (!$("#sigOk").checked) return say(box, "Tick the box to accept the agreement."); say(box); b.disabled = true; b.classList.add("busy");
    const s = document.createElement("canvas"); s.width = 450; s.height = 130; s.getContext("2d").drawImage(cv, 0, 0, 450, 130); const r = await api(`/api/contracts/${encodeURIComponent(c.id)}/sign`, { method: "POST", body: { signature_data_url: s.toDataURL("image/png") } });
    if (!r.ok) { b.disabled = false; b.classList.remove("busy"); return say(box, esc(r.error)); } c.status = "signed"; c.signed_at = new Date().toISOString(); el.close(); toast("Signed. Your links are open"); links(); todo(); account();
  });
});

window.SPACE = { calendar }; boot();
})();
