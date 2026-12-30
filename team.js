/* TFXS partners 2027, the team page. Reads everything in one call (/admin/space), writes with the same routes as the first admin page. */
(() => {
"use strict";
const { at, $, $$, CALM, esc, money, num, many, day, fmt, brokerName, call, toast, say, country, mark, people, PERIODS, period, STEPS, count, inside, path, columns, watch, bar } = KIT;
const K = k => BRAND.store + "_" + k, DIRECT = "__UNLINKED__", few = innerWidth < 820 ? 8 : 15;
const view = { period: "month", brand: BRAND.store, broker: "", step: "ear", by: "broker", q: "", shown: few, pq: "", pshown: 12 }; let S = null, token = null;
STEPS.vis = { ...STEPS.vis, title: "Visits from partner links", from: "from partner links" }; STEPS.ear = { ...STEPS.ear, name: "Revenue", title: "Revenue", none: "No revenue" };
const n = v => parseFloat(v) || 0, cents = v => Math.round(v * 100) / 100, sum = (l, f) => cents(l.reduce((s, x) => s + f(x), 0));
const quiet = f => async (...a) => { try { return await f(...a); } catch (e) { if (e !== 0) throw e; } };
const api = async (p, o = {}) => { const d = await call(p, { ...o, token }); if (d.status === 401) { leave(); throw 0; } return d; };
function leave() { ["jwt", "affiliate_id", "is_admin", "settings"].forEach(k => localStorage.removeItem(K(k))); localStorage.removeItem("affiliate_id"); localStorage.removeItem("is_admin"); location.replace("/login"); }
$("#logout").onclick = leave;
function ask({ title, html, ok }) { const d = $("#yes"); $("#yesTitle").textContent = title; $("#yesText").innerHTML = html; $("#yesOk span").textContent = ok; return new Promise(done => { let v = null; $("#yesOk").onclick = () => { v = Object.fromEntries($$("input,textarea", d).map(i => [i.name, i.value.trim()])); d.close(); }; $("#yesNo").onclick = () => d.close(); d.onclose = () => done(v); d.showModal(); ($("input,textarea", d) || $("#yesNo")).focus(); }); }

async function boot() {
  let c = null; token = localStorage.getItem(K("jwt")); try { c = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); } catch { /* no session */ }
  if (!c || c.exp * 1000 < Date.now()) return leave(); if (!c.is_admin) return location.replace("/space");
  if (c.exp * 1000 - Date.now() < 7 * 864e5) call("/api/auth/refresh", { method: "POST", token }).then(d => { if (d.ok && d.token) { token = d.token; localStorage.setItem(K("jwt"), d.token); } });
  const d = await load(); if (!d.ok) { $("#loadSay").innerHTML = `${esc(d.error)} <button class="link" type="button">Try again</button>`; $("#loadSay button").onclick = () => location.reload(); return; }
  $("#viewLoad").hidden = true; $("#viewSpace").hidden = $("#tabs").hidden = $("#who").hidden = false; document.body.classList.add("in"); $("#whoMark").innerHTML = mark(c.afp); bar();
  filters(); draw(); tools(); watch($("#viewSpace")); const h = location.hash.slice(1); if (h) document.getElementById(h)?.scrollIntoView({ behavior: "instant" });
}
async function load() {
  const d = await api("/admin/space"); if (!d.ok) return d; const x = d.data, of = new Map();
  /* revenue is what the broker network pays us, the cost is what the partner earns: same rule as the server */
  x.events.forEach(e => { e.t = Date.parse(at(e.occurred_at)); e.cost = e.event_type === "commission" && e.affiliate_code && e.affiliate_code !== DIRECT ? n(e.commission_amount) : 0; e.own = e.commission_amount; e.commission_amount = n(e.raw_commission) || n(e.commission_amount); e.user_id ||= "no ID"; if (!of.has(e.user_id) || of.get(e.user_id).code === DIRECT) of.set(e.user_id, { code: e.affiliate_code || DIRECT, brand: e.brand }); });
  x.clicks = x.clicks && x.clicks.map(c => ({ ...c, t: Date.parse(c.day), b: c.broker }));
  const cut = Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth());
  x.partners.forEach(p => {
    const ev = x.events.filter(e => e.affiliate_code === p.afp), pay = x.payouts.filter(q => q.code === p.afp && !q.mine);
    Object.assign(p, { name: p.display_name || p.email, state: p.status || "approved", ps: people(ev), earned: sum(ev, e => e.cost), young: sum(ev.filter(e => e.t >= cut), e => e.cost), paid: sum(pay.filter(q => q.status === "paid"), q => n(q.amount)), asked: sum(pay.filter(q => ["pending", "approved"].includes(q.status)), q => n(q.amount)), seen: sum((x.clicks || []).filter(c => c.code === p.afp), c => c.n) });
    p.rev = sum(ev.filter(e => e.event_type === "commission"), e => e.commission_amount); p.owed = Math.max(0, cents(p.earned - p.paid - p.asked));
  });
  S = { ...x, of, all: people(x.events), who: new Map(x.partners.map(p => [p.afp, p])) }; return d;
}
const draw = () => { head(); todo(); goal(); business(); team(); pays(); clients(); };
const again = async () => { const d = await load(); if (d.ok) draw(); else toast(d.error); };
/* one write, then the page is read again from the server */
const write = async (p, method, body, done) => { const d = await api(p, { method, body }); if (!d.ok) { toast(d.error); return false; } toast(done); await again(); return true; };
const nameOf = c => !c || c === DIRECT ? "Direct" : S.who.get(c)?.name || c;

/* ───────── this month, and the money at the network ───────── */
function head() {
  const d = new Date(), Y = d.getUTCFullYear(), M = d.getUTCMonth(), a = Date.UTC(Y, M), z = Date.UTC(Y, M + 1), p = Date.UTC(Y, M - 1), same = p + (Date.now() - a), mine = S.events.filter(e => e.brand === BRAND.store), rev = (l, f, t) => sum(l.filter(e => e.event_type === "commission" && inside(e.t, f, t)), e => e.commission_amount), c = k => mine.filter(e => e.event_type === k && inside(e.t, a, z)).length, other = rev(S.events, a, z) - rev(mine, a, z), last = rev(mine, p, Math.min(same, a));
  $("#month").innerHTML = `<b>${fmt(a, { month: "long" })}</b>`; $("#monthCash").textContent = money(rev(mine, a, z));
  $("#monthSay").textContent = `${many(c("registration"), "new client")}, ${many(c("ftd"), "deposit")}, ${num(c("qualified_cpa"))} qualified. ${fmt(p, { month: "long" })} was at ${money(last)} on the same day.${other ? ` RFFX adds ${money(other)}.` : ""}`;
  const b = S.balance; $("#desk").innerHTML = `<p class="pl-t">Waiting for you at WWA</p><p class="big-n">${money(b.admin_balance)}</p><p class="pl-s">Both brands. You already withdrew ${money(b.admin_withdrawn)}.</p><div class="pl-go"><button class="btn btn-s" type="button" id="took"><span>I made a withdrawal</span></button></div>`;
  $("#took").onclick = quiet(async () => {
    const today = new Date(Date.now() + 4 * 36e5).toISOString().slice(0, 10), v = await ask({ title: "Write down your withdrawal", html: `<p>This only updates your numbers here. No money moves.</p><label class="fld"><span>Amount in dollars</span><input name="amount" inputmode="decimal" value="${b.admin_balance > 0 ? b.admin_balance : ""}"></label><label class="fld"><span>Date</span><input name="date" type="date" max="${today}" value="${today}"></label>`, ok: "Save it" });
    if (!v) return; const amount = parseFloat(v.amount.replace(/[$,\s]/g, "")); if (!(amount > 0)) return toast("Write the amount in dollars"); await write("/admin/self-withdrawal", "POST", { amount, payment_method: "CellXpert Withdrawal", payout_date: v.date }, "Saved");
  });
}

/* ───────── what waits for you ───────── */
const waiting = () => S.payouts.filter(p => !p.mine && ["pending", "approved"].includes(p.status));
function todo() {
  const L = [], el = $("#todo"), w = waiting(); S.partners.filter(p => p.state === "pending").forEach(p => L.push([`${p.name} wants to join`, day(p.created_at), "Read it", () => sheet(p)])); S.partners.filter(p => p.kyc_status === "pending").forEach(p => L.push([`${p.name} sent an ID`, "Check it before the first payment", "Check it", () => idCheck(p)]));
  if (w.length) L.push([`${many(w.length, "payment")} to send`, money(sum(w, p => n(p.amount))), "See", () => $("#payments").scrollIntoView({ behavior: CALM ? "auto" : "smooth" })]);
  el.hidden = !L.length; if (!L.length) return;
  el.innerHTML = `<h2>Waiting for you</h2><ol>${L.map((x, i) => `<li><i aria-hidden="true"></i><p><b>${esc(x[0])}</b><span>${esc(x[1])}</span></p><button type="button" class="link" data-i="${i}">${x[2]}</button></li>`).join("")}</ol>`; $$("[data-i]", el).forEach(b => b.onclick = L[b.dataset.i][3]);
}

/* ───────── the goal of the year: both brands, filled by the same revenue lines as the rest. The plan is written here, month by month ───────── */
const GOAL = { year: 2027, plan: [4, 5, 11, 15, 19, 23, 28, 32, 35, 38, 40, 50].map(k => k * 1e3) };
function goal() {
  const { year: Y, plan } = GOAL, total = sum(plan, x => x), now = Date.now(), at0 = i => Date.UTC(Y, i), got = plan.map((_, i) => sum(S.events.filter(e => e.event_type === "commission" && inside(e.t, at0(i), at0(i + 1))), e => e.commission_amount)), sofar = sum(got, x => x), m = now < at0(0) ? -1 : now >= at0(12) ? 12 : new Date(now).getUTCMonth();
  const due = m < 0 ? 0 : m > 11 ? total : cents(sum(plan.slice(0, m), x => x) + Math.round(plan[m] * (now - at0(m)) / (at0(m + 1) - at0(m)))), gap = cents(sofar - due), paid = S.all.filter(p => p.earn > 0), each = paid.length ? sum(paid, p => p.earn) / paid.length : 0, name = i => fmt(at0(i), { month: "long" }), need = v => each ? `, about ${many(Math.ceil(v / each), "qualified client")}` : "";
  const left = m >= 0 && m < 12 ? cents(plan[m] - got[m]) : 0, round = v => money(Math.round(v)), pace = m < 0 || !due ? "" : sofar >= total ? "The goal is reached." : m > 11 ? `The year closed ${round(total - sofar)} under the goal.` : `The plan had ${round(due)} by today. You are ${Math.abs(gap) < 1 ? "right on it" : `${round(Math.abs(gap))} ${gap < 0 ? "behind" : "ahead"}`}.`;
  const next = m < 0 ? `It starts on 1 January. The first month aims at ${money(plan[0])}${need(plan[0])}.` : m > 11 ? "" : left > 0 ? `${name(m)} still needs ${round(left)}${need(left)}.` : `${name(m)} did its part: ${money(got[m])} for ${money(plan[m])}.`, max = Math.max(...plan, ...got), k = v => (Math.round(v / 100) / 10) + "K";
  $("#goal").innerHTML = `<div class="aim-top"><div><h2 class="slam" id="aimT"><b>${Y} goal</b></h2><p class="huge">${round(sofar)}</p><p class="aim-of">of ${money(total)}, both brands</p></div><div class="aim-say">${pace ? `<p>${pace}</p>` : ""}${next ? `<p>${next}</p>` : ""}</div></div>
  <div class="aim-bar" role="img" aria-label="${Math.floor(sofar / total * 100)}% of the goal"><i style="--v:${Math.min(1, Math.max(0, sofar / total))}"></i>${m >= 0 && m < 12 ? `<u style="--v:${due / total}"></u>` : ""}</div>
  <ol class="aim-year">${plan.map((p, i) => `<li${i === m ? ' class="now12" aria-current="date"' : ""}><span class="sr">${name(i)}: ${money(got[i])} for a goal of ${money(p)}</span><div class="twr" aria-hidden="true" style="--p:${p / max};--v:${Math.max(0, got[i]) / max}">${got[i] > 0 ? `<b>${k(got[i])}</b>` : ""}<i></i><em></em></div><p aria-hidden="true">${fmt(at0(i), { month: "short" })}<small>$${k(p)}</small></p></li>`).join("")}</ol>
  <p class="aim-key" aria-hidden="true"><span><i></i>Earned</span><span><i class="stay"></i>Planned</span>${m >= 0 && m < 12 ? `<span><i class="line"></i>The plan today</span>` : ""}</p>`; watch($("#goal"));
}

/* ───────── business ───────── */
const pickOne = (el, name, list, now, go) => { el.innerHTML = list.map(([k, t]) => `<label><input type="radio" name="${name}" value="${k}"${k === now ? " checked" : ""}>${t}</label>`).join(""); el.onchange = e => go(e.target.value); };
function filters() {
  pickOne($("#pPeriod"), "period", Object.entries(PERIODS), view.period, v => { view.period = v; business(); }); pickOne($("#pBy"), "by", [["broker", "Broker"], ["country", "Country"], ["partner", "Partner"]], view.by, v => { view.by = v; business(); });
  const brands = [...new Set(S.events.map(e => e.brand))].sort((a, b) => (b === BRAND.store) - (a === BRAND.store)); $("#pBrand").innerHTML = brands.map(b => `<option value="${esc(b)}">${esc(String(b).toUpperCase())}</option>`).join("") + `<option value="">Both brands</option>`; $("#pBrand").value = view.brand; $("#pBrand").onchange = e => { view.brand = e.target.value; business(); };
  const bs = [...new Set(S.events.map(e => e.broker).filter(Boolean))].sort(); $("#pBroker").innerHTML = `<option value="">All brokers</option>` + bs.map(b => `<option value="${esc(b)}">${esc(brokerName(b))}</option>`).join(""); $("#pBroker").onchange = e => { view.broker = e.target.value; business(); };
}
function business() {
  const ev = S.events.filter(e => (!view.brand || e.brand === view.brand) && (!view.broker || e.broker === view.broker)), ps = people(ev), vis = S.clicks && view.brand !== "rffx" ? S.clicks.filter(c => !view.broker || c.b === view.broker) : null, days = ps.map(p => p.since); if (vis) ps.visits = vis; else if (view.step === "vis") view.step = "reg";
  const pr = period(view.period, days.length ? Math.min(...days) : 0), k = view.step, st = STEPS[k]; path($("#path"), ps, pr, k, m => { view.step = m; business(); $(`#path [data-m=${m}]`).focus({ preventScroll: true }); });
  const rev = count(ps, "ear", pr.from, pr.to), cost = sum(ev.filter(e => inside(e.t, pr.from, pr.to)), e => e.cost), q = count(ps, "qua", pr.from, pr.to), put = sum(ps.filter(p => inside(p.dep, pr.from, pr.to)), p => p.dep$);
  $("#facts").innerHTML = [["You keep", money(cents(rev - cost)), "Revenue, minus your partners"], ["For your partners", money(cost), "What they earned on it"], ["Per qualified client", q ? money(Math.round(rev / q)) : "$0", "Revenue on average"], ["First deposits", money(put), "Placed at the brokers"]].map(([t, v, s]) => `<div><dt>${t}</dt><dd>${v}</dd><small>${s}</small></div>`).join("");
  $("#pathKey").hidden = !$("#path .pile i"); $("#colTitle").textContent = `${st.title} by ${pr.unit}`; $("#rowTitle").textContent = st.name; $("#cols").classList.remove("still"); const c = columns($("#cols"), ps, pr, k), r = split(ps, pr, k), T = (h, l) => `<table class="tbl"><thead><tr><th>${h}</th><th class="r">${st.name}</th></tr></thead><tbody>${l.map(([a, b]) => `<tr><td>${esc(a)}</td><td class="r">${b}</td></tr>`).join("")}</tbody></table>`;
  $("#numTables").innerHTML = T(pr.unit[0].toUpperCase() + pr.unit.slice(1), c.rows) + T(view.by[0].toUpperCase() + view.by.slice(1), r);
}
function split(ps, pr, k) {
  const m = new Map(), add = (key, v) => v && m.set(key, (m.get(key) || 0) + v), cash = STEPS[k].cash, show = v => cash ? money(cents(v)) : num(v);
  if (k === "vis") (ps.visits || []).forEach(v => inside(v.t, pr.from, pr.to) && add(view.by === "partner" ? nameOf(v.code) : view.by === "broker" ? brokerName(v.b) : "Unknown", v.n)); else for (const p of ps) add(view.by === "partner" ? nameOf(S.of.get(p.id)?.code) : view.by === "broker" ? brokerName(p.broker) || "Unknown" : country(p.country), count([p], k, pr.from, pr.to));
  const all = [...m].sort((a, b) => (a[0] === "Unknown") - (b[0] === "Unknown") || b[1] - a[1]), list = all.length > 8 ? [...all.slice(0, 7), ["Others", all.slice(7).reduce((s, x) => s + x[1], 0)]] : all, max = Math.max(...list.map(x => x[1]), 1);
  $("#rows").innerHTML = list.length ? list.map(([c, v]) => `<li><span>${esc(c)}</span><i style="--v:${Math.max(0, v / max)}"></i><b>${show(v)}</b></li>`).join("") : `<li class="none">${STEPS[k].none} in this period.</li>`; return all.map(([c, v]) => [c, show(v)]);
}

/* ───────── partners ───────── */
const STATE = { approved: "Open", pending: "Waiting", rejected: "Refused" }, rank = { pending: 0, approved: 1, rejected: 2 };
function team() {
  const q = view.pq.toLowerCase().trim(), l = S.partners.filter(p => !q || [p.name, p.email, p.afp, p.telegram].some(v => String(v || "").toLowerCase().includes(q))).sort((a, b) => rank[a.state] - rank[b.state] || b.rev - a.rev || b.ps.length - a.ps.length || b.seen - a.seen), el = $("#team");
  if (!l.length) { el.innerHTML = `<p class="none">${S.partners.length ? `Nobody matches “${esc(view.pq)}”.` : "No partner yet."}</p>`; return; }
  el.innerHTML = `<table class="tbl ppl mates"><thead><tr><th>Partner</th><th>Status</th>${S.clicks ? `<th class="r">Visits</th>` : ""}<th class="r">Registered</th><th class="r">Qualified</th><th class="r">Revenue</th><th class="r">They earned</th><th class="r">You owe</th></tr></thead><tbody>${l.slice(0, view.pshown).map(p => `<tr><td><button type="button" class="mate" data-a="${esc(p.afp)}"><i>${mark(p.afp)}</i><span><b>${esc(p.name)}</b><small>${esc(p.afp)}</small></span></button></td><td data-l="Status"><span class="tag ${esc(p.state)}">${STATE[p.state] || esc(p.state)}</span></td>${S.clicks ? `<td class="r" data-l="Visits">${num(p.seen)}</td>` : ""}<td class="r" data-l="Registered">${num(p.ps.filter(c => c.reg).length)}</td><td class="r" data-l="Qualified">${num(p.ps.filter(c => c.qua).length)}</td><td class="r" data-l="Revenue">${money(p.rev)}</td><td class="r" data-l="Earned">${money(p.earned)}</td><td class="r" data-l="Owed">${p.owed ? `<b>${money(p.owed)}</b>` : "$0"}</td></tr>`).join("")}</tbody></table>${l.length > view.pshown ? `<button class="btn btn-s more" type="button" id="pmore"><span>Show ${num(l.length - view.pshown)} more</span></button>` : ""}`;
  $$("[data-a]", el).forEach(b => b.onclick = () => sheet(S.who.get(b.dataset.a))); if ($("#pmore")) $("#pmore").onclick = () => { view.pshown = 1e4; team(); };
}
$("#pq").oninput = e => { view.pq = e.target.value; team(); };
const tiers = d => d.tiers.map(t => money(n(t.commission))).join(" / "), tg = v => { const s = String(v || "").trim().replace(/^(https?:\/\/)?t\.me\//i, "").replace(/^@/, ""); return /^[a-z]\w{3,31}$/i.test(s) ? s : ""; };
function sheet(p) {
  const el = $("#sheet"), t = tg(p.telegram), open = S.deals.filter(d => d.is_active), row = (a, b) => b ? `<div><dt>${a}</dt><dd>${b}</dd></div>` : "";
  el.innerHTML = `<button class="x" type="button" data-close aria-label="Close"></button><div class="mate"><i>${mark(p.afp)}</i><span><h2 id="sheetTitle">${esc(p.name)}</h2><small>${esc(p.afp)}, since ${day(p.created_at)}</small></span></div>
  ${p.state === "pending" ? `<div class="join-us"><p>${p.application_reason ? esc(p.application_reason) : "This person left no message."}</p><div class="yes-go"><button class="btn btn-s" type="button" id="yesJoin"><span>Accept</span></button><button class="link" type="button" id="noJoin">Refuse</button></div></div>` : ""}
  <dl class="duo">${row("Email", esc(p.email))}${row("Telegram", t ? `<a class="link" href="https://t.me/${t}" target="_blank" rel="noopener">@${t}</a>` : esc(p.telegram))}${row("Channel or site", esc(p.website))}${row("WhatsApp", esc(p.whatsapp))}${row("Country", p.country ? esc(country(p.country)) : "")}${row("ID", { approved: "Checked", pending: "To check", rejected: "Refused" }[p.kyc_status] || "Not sent")}${row("They earned", money(p.earned))}${row("Paid", money(p.paid))}${row("You owe", money(p.owed) + (p.young > 0 ? ` <small>${money(p.young)} from this month</small>` : ""))}</dl>
  ${p.state === "rejected" ? "" : `<h3>Brokers they can share</h3><div class="ticks">${open.map(d => { const free = !d.given.length; return `<label class="tick"><input type="checkbox" data-d="${esc(d.id)}"${free || d.given.includes(p.afp) ? " checked" : ""}${free ? " disabled" : ""}><span>${esc(brokerName(d.broker))} <small>${tiers(d) || "no amount set"}${free ? ", open to everyone" : ""}</small></span></label>`; }).join("") || `<p class="none">No broker is open.</p>`}</div>`}`;
  $("[data-close]", el).onclick = () => el.close(); if (!el.open) el.showModal(); el.scrollTop = 0;
  const go = (id, f) => { const b = $(id, el); if (b) b.onclick = quiet(f); }, after = ok => { if (ok) { const x = S.who.get(p.afp); x ? sheet(x) : el.close(); } };
  go("#yesJoin", async () => { if (await ask({ title: `Accept ${p.name}?`, html: "<p>Their space opens now and they get an email.</p>", ok: "Accept" })) after(await write(`/admin/affiliates/${encodeURIComponent(p.id)}/approve`, "PATCH", {}, "Accepted")); });
  go("#noJoin", async () => { const v = await ask({ title: `Refuse ${p.name}?`, html: `<p>They get an email.</p><label class="fld"><span>Reason <small>they read it</small></span><textarea name="reason" rows="3"></textarea></label>`, ok: "Refuse" }); if (v && await write(`/admin/affiliates/${encodeURIComponent(p.id)}/reject`, "PATCH", { reason: v.reason || undefined }, "Refused")) el.close(); });
  $$("[data-d]", el).forEach(b => b.onchange = quiet(async () => {
    const d = S.deals.find(x => String(x.id) === b.dataset.d); b.disabled = true;
    /* the server shows a deal given to nobody to every partner: the last one stays */
    if (!b.checked && d.given.length === 1) { b.checked = true; b.disabled = false; return toast("They are the last one on this deal. Without them it opens to everyone"); }
    const ok = b.checked ? await write(`/admin/deals/${encodeURIComponent(d.id)}/affiliates`, "POST", { affiliate_codes: [p.afp] }, `${brokerName(d.broker)} is open`) : await write(`/admin/deals/${encodeURIComponent(d.id)}/affiliates/${encodeURIComponent(p.afp)}`, "DELETE", undefined, `${brokerName(d.broker)} is closed`); ok ? after(true) : sheet(p);
  }));
}
const idCheck = quiet(async p => {
  const d = await api("/admin/kyc?status=pending&limit=100"); if (!d.ok) return toast(d.error); const k = (d.data || []).find(x => x.affiliate_id === p.afp), el = $("#sheet"); if (!k) return toast("These documents were already checked");
  const pics = (k.images || []).filter(x => /^data:image\/(png|jpe?g|webp|gif|heic);base64,[a-z0-9+/=\s]+$/i.test(x));
  el.innerHTML = `<button class="x" type="button" data-close aria-label="Close"></button><h2 id="sheetTitle">ID of ${esc(p.name)}</h2><p>${esc({ passport: "Passport", national_id: "ID card", drivers_license: "Driving licence" }[k.document_type] || k.document_type)}, sent ${day(k.submitted_at)}</p><div class="shots">${pics.map((x, i) => `<img src="${x}" alt="Document ${i + 1}">`).join("") || `<p class="none">These photos cannot be shown.</p>`}</div><div class="yes-go"><button class="btn btn-s" type="button" id="idYes"><span>It is good</span></button><button class="link" type="button" id="idNo">Refuse</button></div>`;
  $("[data-close]", el).onclick = () => el.close(); el.onclose = () => { el.innerHTML = ""; el.onclose = null; }; el.showModal(); const put = (status, admin_note, t) => write(`/admin/kyc/${encodeURIComponent(p.afp)}`, "PATCH", { status, admin_note }, t);
  $("#idYes").onclick = quiet(async () => { if (await put("approved", undefined, "Checked")) el.close(); }); $("#idNo").onclick = quiet(async () => { const v = await ask({ title: "Refuse this ID?", html: `<label class="fld"><span>What is wrong <small>they read it</small></span><textarea name="why" rows="3" placeholder="The photo is blurred"></textarea></label>`, ok: "Refuse" }); if (v && await put("rejected", v.why || undefined, "Refused")) el.close(); });
});

/* ───────── payments ───────── */
const PAY = { pending: "Asked", approved: "To send", paid: "Paid", rejected: "Refused" }, METHOD = { trc20: "USDT, TRC20", bep20: "USDT, BEP20", btc: "Bitcoin" }, method = v => { const s = String(v || "").toLowerCase(); return Object.entries(METHOD).find(([k]) => s.includes(k))?.[1] || v || ""; }, short = w => { const s = String(w || ""); return s.length > 14 ? s.slice(0, 6) + "…" + s.slice(-6) : s; };
function pays() {
  const w = waiting(), el = $("#payments"), total = sum(w, p => n(p.amount)), young = sum(S.partners, p => Math.min(p.owed, Math.max(0, p.young))), ready = cents(sum(S.partners, p => p.owed) - young), old = S.payouts.filter(p => !waiting().includes(p)).sort((a, b) => String(b.processed_at || b.requested_at).localeCompare(String(a.processed_at || a.requested_at))), T = (l, me) => `<table class="tbl"><thead><tr><th>Date</th><th>${me ? "How" : "Partner"}</th><th>Status</th><th class="r">Amount</th></tr></thead><tbody>${l.map(p => `<tr><td>${day(p.processed_at || p.requested_at)}</td><td>${me ? esc(p.method) : `${esc(nameOf(p.code))} <small>${esc(method(p.method))} ${esc(short(p.wallet))}</small>`}</td><td data-l="Status"><span class="tag ${esc(p.status)}">${PAY[p.status] || esc(p.status)}</span></td><td class="r"><b>${money(n(p.amount))}</b></td></tr>`).join("")}</tbody></table>`, his = old.filter(p => !p.mine), own = old.filter(p => p.mine);
  el.innerHTML = `<div class="cash-now"><h2>To send now</h2><p class="huge">${money(total)}</p><p class="cash-say">${w.length ? `${many(w.length, "payment")} waiting for you below.` : "Nobody is waiting for a payment."}</p></div>
  <div class="cash-all"><h3>Your partners</h3><ul class="parts">${[["Being paid", total, "p3", "Asked, not sent yet"], ["Ready", ready, "p2", "They can ask for it"], ["This month", young, "p1", "Opens next month"], ["Paid", sum(his.filter(p => p.status === "paid"), p => n(p.amount)), "p4", "Since the start"]].map(x => `<li><i class="${x[2]}"></i><b>${x[0]}</b><span>${x[3]}</span><em>${money(x[1])}</em></li>`).join("")}</ul></div>
  <div class="cash-his">${w.length ? `<ul class="due">${w.map(p => `<li><div><b>${money(n(p.amount))}</b><span>${esc(nameOf(p.code))}</span><small>${esc(method(p.method))}, asked ${day(p.requested_at)}</small></div><p class="addr">${esc(p.wallet || "No address")}</p><div class="yes-go">${p.wallet ? `<button class="link" type="button" data-copy="${esc(p.wallet)}" data-done="Address copied">Copy the address</button>` : ""}<button class="btn btn-s" type="button" data-paid="${esc(p.id)}"><span>I paid it</span></button><button class="link" type="button" data-no="${esc(p.id)}">Refuse</button></div></li>`).join("")}</ul>` : ""}<h3>Payments to partners</h3>${his.length ? T(his) : `<p class="none">No payment yet.</p>`}${own.length ? `<details class="nums-tbl"><summary>Your own withdrawals (${own.length})</summary>${T(own, true)}</details>` : ""}</div>`;
  const by = id => w.find(p => String(p.id) === id);
  $$("[data-paid]", el).forEach(b => b.onclick = quiet(async () => { const p = by(b.dataset.paid); if (await ask({ title: `You sent ${money(n(p.amount))}?`, html: `<p>To ${esc(nameOf(p.code))}, at this address:</p><p class="addr">${esc(p.wallet || "No address")}</p><p>Confirm once the transfer is done. They get an email.</p>`, ok: "Yes, it is sent" })) await write(`/admin/payouts/${encodeURIComponent(p.id)}/mark-paid`, "PATCH", {}, "Marked as paid"); }));
  $$("[data-no]", el).forEach(b => b.onclick = quiet(async () => { const p = by(b.dataset.no), v = await ask({ title: `Refuse ${money(n(p.amount))}?`, html: `<p>${esc(nameOf(p.code))} gets an email. The money goes back to their balance.</p><label class="fld"><span>Reason <small>they read it</small></span><textarea name="why" rows="3"></textarea></label>`, ok: "Refuse" }); if (v) await write(`/admin/payouts/${encodeURIComponent(p.id)}/cancel`, "PATCH", { admin_note: v.why || undefined }, "Refused"); }));
}

/* ───────── clients ───────── */
const LAST = { 1: ["Registered", "reg"], 2: ["Deposited", "dep"], 3: ["Qualified", "qua"] };
const found = () => { const q = view.q.toLowerCase().trim(); return S.all.filter(p => !q || [p.name, p.id, country(p.country), brokerName(p.broker), nameOf(S.of.get(p.id)?.code), S.of.get(p.id)?.brand].some(v => String(v || "").toLowerCase().includes(q))).sort((a, b) => (b.qua || b.dep || b.since) - (a.qua || a.dep || a.since)); };
function clients() {
  const l = found(), el = $("#list"); if (!l.length) { el.innerHTML = `<p class="none">${S.all.length ? `Nobody matches “${esc(view.q)}”.` : "No client yet."}</p>`; return; }
  el.innerHTML = `<table class="tbl ppl"><thead><tr><th>Client</th><th>From</th><th>Broker</th><th>Country</th><th>Step</th><th class="r">First deposit</th><th class="r">Revenue</th></tr></thead><tbody>${l.slice(0, view.shown).map(p => { const o = S.of.get(p.id); return `<tr><td><b>${esc(p.name || "Client " + p.id)}</b>${p.name ? `<small>${esc(p.id)}</small>` : ""}</td><td data-l="From">${esc(nameOf(o.code))}${o.brand !== BRAND.store ? `<small>${esc(String(o.brand).toUpperCase())}</small>` : ""}</td><td data-l="Broker">${esc(brokerName(p.broker))}</td><td data-l="Country">${country(p.country) === "Unknown" ? "" : esc(country(p.country))}</td><td class="st"><span class="dots" aria-hidden="true">${[1, 2, 3].map(i => `<i${i <= p.step ? ' class="on"' : ""}></i>`).join("")}</span>${LAST[p.step][0]}<small>${day(p[LAST[p.step][1]] || p.since)}</small></td><td class="r" data-l="Deposit">${p.dep$ ? money(p.dep$) : ""}</td><td class="r" data-l="Revenue">${p.earn ? `<b>${money(cents(p.earn))}</b>` : ""}</td></tr>`; }).join("")}</tbody></table>${l.length > view.shown ? `<button class="btn btn-s more" type="button" id="more"><span>Show ${num(Math.min(30, l.length - view.shown))} more</span></button>` : ""}`;
  if ($("#more")) $("#more").onclick = () => { view.shown += 30; clients(); };
}
$("#q").oninput = e => { view.q = e.target.value; view.shown = few; clients(); };
$("#csv").onclick = () => {
  const c = v => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; }, d = t => t ? new Date(t).toISOString().slice(0, 10) : "";
  const t = [["Client ID", "Name", "Brand", "Partner", "Broker", "Country", "Registered", "Deposited", "Qualified", "First deposit", "Revenue"], ...found().map(p => [p.id, p.name, S.of.get(p.id)?.brand, nameOf(S.of.get(p.id)?.code), brokerName(p.broker), country(p.country), d(p.reg), d(p.dep), d(p.qua), p.dep$ || "", p.earn ? cents(p.earn) : ""])].map(r => r.map(c).join(",")).join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + t], { type: "text/csv" })); a.download = `${BRAND.store}-clients-${d(Date.now())}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3);
};

/* ───────── the settings that change rarely keep their first pages ───────── */
const tools = () => { $("#toolList").innerHTML = [["Brokers and amounts", "Links, deals and what each one pays", "/admin-settings#deals"], ["Reports", "Every line, month by month", "/reports"], ["Ads", "What each campaign costs and brings", "/ads"], ["Links", "What each partner can share", "/deals"], ["Client lines", "Add, correct or move a client", "/admin-settings#conversions"], ["Agreements", "Texts and signatures", "/admin-settings#contracts"], ["Partner accounts", "Payment day and address", "/admin-settings#accounts"], ["Alerts", "Telegram, email and the others", "/admin-settings#notifications"], ["Connections", "Broker data and webhooks", "/admin-settings#integrations"], ["Admins", "Who can open this page", "/admin-settings#users"], ["History", "Every change, with its date", "/admin-settings#audit"]].map(([t, s, u]) => `<li><a href="${u}"><b>${t}</b><span>${s}</span></a></li>`).join(""); };
quiet(boot)();
})();
