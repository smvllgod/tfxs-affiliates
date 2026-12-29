/* TFXS partners 2027, the reports page: one statement per month, or for any dates. Same call and same rules as the team page (/admin/space), it only reads. */
(() => {
"use strict";
const { at, $, $$, esc, money, num, many, day, fmt, brokerName, call, toast, country, mark, people, inside, showTip, hideTip, watch, bar } = KIT;
const K = k => BRAND.store + "_" + k, DIRECT = "__UNLINKED__", DAY = 864e5, few = innerWidth < 820 ? 10 : 25, n = v => parseFloat(v) || 0, cents = v => Math.round(v * 100) / 100, sum = (l, f) => cents(l.reduce((s, x) => s + f(x), 0)), iso = t => new Date(t).toISOString().slice(0, 10);
const now = new Date(), Y = now.getUTCFullYear(), M = now.getUTCMonth(), END = Date.UTC(Y, M, now.getUTCDate() + 1), WHEN = { month: "By month", year: "This year", all: "All time", dates: "Dates" };
const V = { when: "month", a: Date.UTC(Y, M), b: Date.UTC(Y, M + 1), brand: BRAND.store, broker: "", who: "", tab: "clients", sort: "new", q: "", shown: few }; let S = null, D = null, token = null;
const api = async p => { const d = await call(p, { token }); if (d.status === 401) { leave(); throw 0; } return d; };
function leave() { ["jwt", "affiliate_id", "is_admin", "settings"].forEach(k => localStorage.removeItem(K(k))); localStorage.removeItem("affiliate_id"); localStorage.removeItem("is_admin"); location.replace("/login"); }
$("#logout").onclick = leave;

async function boot() {
  let c = null; token = localStorage.getItem(K("jwt")); try { c = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); } catch { /* no session */ }
  if (!c || c.exp * 1000 < Date.now()) return leave(); if (!c.is_admin) return location.replace("/space#results");
  const d = await load(); if (!d.ok) { $("#loadSay").innerHTML = `${esc(d.error)} <button class="link" type="button">Try again</button>`; $("#loadSay button").onclick = () => location.reload(); return; }
  $("#viewLoad").hidden = true; $("#viewSpace").hidden = $("#tabs").hidden = $("#who").hidden = false; document.body.classList.add("in"); $("#whoMark").innerHTML = mark(c.afp); bar();
  fromUrl(); filters(); draw(); watch($("#viewSpace"));
}
async function load() {
  const d = await api("/admin/space?full=1"); if (!d.ok) return d; const x = d.data, of = new Map();
  /* revenue is what the broker network pays us, the cost is what the partner earns: same rule as the team page */
  x.events.forEach(e => {
    e.t = Date.parse(at(e.occurred_at)); e.user_id = String(e.user_id || "no ID"); e.cost = e.event_type === "commission" && e.affiliate_code && e.affiliate_code !== DIRECT ? n(e.commission_amount) : 0; e.commission_amount = n(e.raw_commission) || n(e.commission_amount);
    const o = of.get(e.user_id) || { code: DIRECT, brand: e.brand }; if (o.code === DIRECT && e.affiliate_code) o.code = e.affiliate_code; for (const k of ["account_id", "net_deposits", "deposit_count", "position_count"]) if (e[k] !== null && e[k] !== undefined && (e.event_type === "registration" || o[k] === undefined)) o[k] = e[k]; of.set(e.user_id, o);
  });
  x.events = x.events.filter(e => !isNaN(e.t)); x.payouts.forEach(p => { p.t = Date.parse(at(p.date || p.processed_at || p.requested_at)); p.amount = n(p.amount); });
  const first = new Date(Math.min(Date.UTC(Y, M), ...x.events.map(e => e.t))), months = []; for (let i = Date.UTC(first.getUTCFullYear(), first.getUTCMonth()); i <= Date.UTC(Y, M); i = next(i)) months.push(i);
  S = { ...x, of, months, first: months[0], who: new Map(x.partners.map(p => [p.afp, p.display_name || p.email])) }; return d;
}
const next = t => { const d = new Date(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1); }, nameOf = c => !c || c === DIRECT ? "Direct" : S.who.get(c) || c, codeOf = id => S.of.get(id)?.code || DIRECT;

/* ───────── which period, kept in the address ───────── */
function set(when, a, b) { V.when = when; [V.a, V.b] = when === "year" ? [Date.UTC(Y, 0), END] : when === "all" ? [S.first, END] : [a, b]; V.shown = few; }
function fromUrl() {
  const q = new URLSearchParams(location.search), p = q.get("p") || "", m = p.match(/^(\d{4})-(\d\d)$/), r = p.match(/^(\d{4}-\d\d-\d\d)_(\d{4}-\d\d-\d\d)$/); if (TABS[q.get("show")]) V.tab = q.get("show");
  if (p === "year" || p === "all") set(p); else if (m && S.months.includes(Date.UTC(m[1], m[2] - 1))) set("month", Date.UTC(m[1], m[2] - 1), Date.UTC(m[1], m[2])); else if (r && Date.parse(r[1]) <= Date.parse(r[2])) set("dates", Date.parse(r[1]), Date.parse(r[2]) + DAY);
}
const toUrl = () => history.replaceState(null, "", `/reports?p=${V.when === "month" ? iso(V.a).slice(0, 7) : V.when === "dates" ? `${iso(V.a)}_${iso(V.b - DAY)}` : V.when}${V.tab === "clients" ? "" : "&show=" + V.tab}`);
const title = () => V.when === "month" ? fmt(V.a, { month: "long", ...(new Date(V.a).getUTCFullYear() !== Y && { year: "numeric" }) }) : V.when === "year" ? String(Y) : V.when === "all" ? "All time" : iso(V.a) === iso(V.b - DAY) ? day(iso(V.a)) : `${day(iso(V.a))} to ${day(iso(V.b - DAY))}`;
const pick = (el, name, l, on, go) => { el.innerHTML = Object.entries(l).map(([k, t]) => `<label><input type="radio" name="${name}" value="${k}"${k === on ? " checked" : ""}>${t}</label>`).join(""); el.onchange = e => go(e.target.value); };
function filters() {
  pick($("#pWhen"), "when", WHEN, V.when, v => { if (v === "dates") { $("#dates").hidden = false; $("#dates [name=since]").focus(); return; } set(v, Date.UTC(Y, M), Date.UTC(Y, M + 1)); draw(); });
  const f = $("#dates"); f.onsubmit = e => { e.preventDefault(); const a = Date.parse(f.since.value), b = Date.parse(f.until.value); if (!(a <= b)) return toast("The first day comes after the last one"); set("dates", a, b + DAY); draw(); };
  const opt = (l, all) => (all ? `<option value="">${all}</option>` : "") + l.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join(""), on = (id, k) => { $(id).value = V[k]; $(id).onchange = e => { V[k] = e.target.value; V.shown = few; draw(); }; };
  const brands = [...new Set(S.events.map(e => e.brand))].sort((a, b) => (b === BRAND.store) - (a === BRAND.store)); $("#pBrand").innerHTML = opt(brands.map(b => [b, String(b).toUpperCase()])) + `<option value="">Both brands</option>`; $("#pBrand").closest("label").hidden = brands.length < 2; if (!brands.includes(V.brand)) V.brand = ""; on("#pBrand", "brand");
  $("#pBroker").innerHTML = opt([...new Set(S.events.map(e => e.broker).filter(Boolean))].sort().map(b => [b, brokerName(b)]), "All brokers"); on("#pBroker", "broker");
  $("#pWho").innerHTML = opt([...new Set([...S.of.values()].map(o => o.code))].map(c => [c, nameOf(c)]).sort((a, b) => (b[0] === DIRECT) - (a[0] === DIRECT) || a[1].localeCompare(b[1])), "Everyone"); on("#pWho", "who");
  pick($("#pTab"), "tab", Object.fromEntries(Object.entries(TABS).map(([k, t]) => [k, t.name])), V.tab, v => { V.tab = v; V.q = $("#q").value = ""; V.shown = few; toUrl(); list(); });
  $("#q").oninput = e => { V.q = e.target.value; V.shown = few; list(); }; $("#pSort").onchange = e => { V.sort = e.target.value; V.shown = few; list(); };
}

/* ───────── everything the page shows comes from here ───────── */
function count(ev, a, b) {
  const x = ev.filter(e => inside(e.t, a, b)), c = x.filter(e => e.event_type === "commission"), rev = sum(c, e => e.commission_amount), cost = sum(c, e => e.cost);
  return { rev, cost, kept: cents(rev - cost), lines: c };
}
function work() {
  const ev = S.events.filter(e => (!V.brand || e.brand === V.brand) && (!V.broker || e.broker === V.broker) && (!V.who || codeOf(e.user_id) === V.who)), ps = people(ev), c = count(ev, V.a, V.b), of = k => ps.filter(p => inside(p[k], V.a, V.b));
  D = { ev, ps, ...c, reg: of("reg"), dep: of("dep"), qua: of("qua"), seen: ps.filter(p => [p.reg, p.dep, p.qua, ...p.pay.map(x => x.t)].some(t => inside(t, V.a, V.b))), pays: S.payouts.filter(p => inside(p.t, V.a, V.b) && (!V.who || p.code === V.who)) };
}
function draw() {
  work(); toUrl(); $("#name").innerHTML = `<b>${esc(title())}</b>`; document.title = `TFXS Partners | ${title()}`; const w = $(`#pWhen [value=${V.when}]`); if (w) w.checked = true;
  const f = $("#dates"); f.hidden = V.when !== "dates"; f.since.value = iso(V.a); f.until.value = iso(V.b - DAY); f.since.max = f.until.max = iso(END - DAY);
  $("#rev").textContent = money(D.rev); $("#revSay").textContent = `${D.rev ? `The network pays this for your clients. ${money(D.cost)} goes to your partners, ${money(D.kept)} stays with you.` : "No client was paid by the network in this period."}${V.when === "month" && V.a === Date.UTC(Y, M) ? " The month is still open." : ""}`;
  const paid = D.pays.filter(p => p.status === "paid"), out = sum(paid.filter(p => !p.mine), p => p.amount), own = sum(paid.filter(p => p.mine), p => p.amount);
  $("#sent").innerHTML = `<p class="pl-t">What went out</p><dl><div><dt>To your partners</dt><dd>${money(out)}</dd></div>${V.who ? "" : `<div><dt>Withdrawn by you</dt><dd>${money(own)}</dd></div>`}</dl><button class="link" type="button">See these payments</button>`;
  $("#sent button").onclick = () => { $("#pTab [value=payments]").click(); $("#lines").scrollIntoView(); };
  strip(); facts(); list();
}

/* ───────── the months ───────── */
const tiny = v => Math.abs(v) >= 1e4 ? `$${Math.round(v / 1e3)}K` : Math.abs(v) >= 1e3 ? `$${(v / 1e3).toFixed(1).replace(".0", "")}K` : money(Math.round(v));
function strip() {
  const l = S.months.slice(-12).map(a => ({ a, b: next(a), ...count(D.ev, a, next(a)) })), top = Math.max(...l.map(x => x.rev), 1), el = $("#months"); el.style.setProperty("--n", l.length);
  el.innerHTML = l.map(x => { const on = V.when === "month" ? x.a === V.a : x.a < V.b && x.b > V.a; return `<button type="button" data-a="${x.a}" aria-pressed="${V.when === "month" && on}"${on ? ' class="on"' : ""} aria-label="${esc(fmt(x.a, { month: "long", year: "numeric" }))}, ${money(x.rev)}"><b>${tiny(x.rev)}</b><i style="--h:${Math.max(0, x.rev / top).toFixed(3)}"><u style="--c:${x.rev > 0 ? Math.min(1, x.cost / x.rev).toFixed(3) : 0}"></u></i><span>${fmt(x.a, { month: "short" })}</span></button>`; }).join("");
  $$("button", el).forEach((b, i) => { b.onclick = () => { set("month", l[i].a, l[i].b); draw(); $(`#months [data-a="${l[i].a}"]`).focus({ preventScroll: true }); }; b.onpointerenter = () => { const r = b.getBoundingClientRect(), i2 = $("i", b).getBoundingClientRect(), x = l[i]; showTip(`<b>${fmt(x.a, { month: "long", year: "numeric" })}</b><span>${money(x.rev)} from the network</span><span>${money(x.cost)} for your partners</span><span>${money(x.kept)} for you</span>`, r.left + r.width / 2, i2.top); }; b.onpointerleave = hideTip; });
  if (el.scrollWidth > el.clientWidth) { const b = $(".on", el); if (b) el.scrollLeft = b.offsetLeft - el.clientWidth / 2; }
}
const FACTS = () => [["Registered", num(D.reg.length)], ["Deposited", num(D.dep.length)], ["Qualified", num(D.qua.length)], ["First deposits", money(sum(D.dep, p => p.dep$))], ["Per qualified client", D.qua.length ? money(Math.round(D.rev / D.qua.length)) : "$0"], ["For you", money(D.kept)]];
const split = f => { const m = new Map(); D.lines.forEach(e => { const k = f(e), o = m.get(k) || { rev: 0, cost: 0 }; o.rev += e.commission_amount; o.cost += e.cost; m.set(k, o); }); return [...m].sort((a, b) => b[1].rev - a[1].rev); };
function facts() {
  $("#facts").innerHTML = FACTS().map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("");
  const put = (id, l) => { const max = Math.max(...l.map(x => x[1].rev), 1), cut = l.length > 7 ? [...l.slice(0, 6), [`${l.length - 6} others`, { rev: l.slice(6).reduce((s, x) => s + x[1].rev, 0) }]] : l; $(id).innerHTML = cut.length ? cut.map(([k, v]) => `<li><span>${esc(k)}</span><i style="--v:${Math.max(0, v.rev / max)}"></i><b>${money(cents(v.rev))}</b></li>`).join("") : `<li class="none">No revenue in this period.</li>`; };
  put("#byWho", split(e => nameOf(codeOf(e.user_id)))); put("#byBroker", split(e => brokerName(e.broker) || "Unknown"));
}

/* ───────── the lines: four tables, each one can be downloaded and printed ───────── */
const METHOD = { trc20: "USDT, TRC20", bep20: "USDT, BEP20", btc: "Bitcoin", cellxpert: "WWA withdrawal", regularisation: "Correction" }, method = v => { const s = String(v || "").toLowerCase(); return Object.entries(METHOD).find(([k]) => s.includes(k))?.[1] || v || ""; }, STATE = { pending: "Asked", approved: "To send", paid: "Paid", rejected: "Refused" };
const label = p => p.name || "Client " + p.id, place = p => country(p.country) === "Unknown" ? "" : country(p.country), has = v => v !== null && v !== undefined && v !== "";
const when = t => t ? `<span${inside(t, V.a, V.b) ? "" : ' class="far"'}>${day(iso(t))}</span>` : "", whoCell = id => `${esc(nameOf(codeOf(id)))}${!V.brand && S.of.get(id)?.brand !== BRAND.store ? `<small>${esc(String(S.of.get(id)?.brand).toUpperCase())}</small>` : ""}`;
const inPeriod = p => sum(p.pay.filter(x => inside(x.t, V.a, V.b)), x => x.a), SORT = { new: ["Newest first", (a, b) => last(b) - last(a)], rev: ["Revenue", (a, b) => inPeriod(b) - inPeriod(a)], dep: ["First deposit", (a, b) => b.dep$ - a.dep$], net: ["Net deposit", (a, b) => n(S.of.get(b.id)?.net_deposits) - n(S.of.get(a.id)?.net_deposits)] }, last = p => Math.max(...[p.reg, p.dep, p.qua, ...p.pay.map(x => x.t)].filter(t => inside(t, V.a, V.b)), 0);
/* cells: [title, html, text for the file, class, total] */
const TABS = {
  clients: { name: "Clients", none: "No client did anything in this period.", say: "Everyone who registered, deposited, qualified or was paid for in this period. Net deposit and trades are the last numbers the broker sent.",
    rows: () => D.seen.slice().sort(SORT[V.sort][1]), find: p => [p.name, p.id, S.of.get(p.id)?.account_id, place(p), brokerName(p.broker), nameOf(codeOf(p.id))],
    cols: [["Client", p => `<b>${esc(label(p))}</b><small>${esc([p.name && p.id, S.of.get(p.id)?.account_id].filter(Boolean).filter((x, i, l) => l.indexOf(x) === i).join(", "))}</small>`, p => p.name], ["From", p => whoCell(p.id), p => nameOf(codeOf(p.id))], ["Broker", p => `${esc(brokerName(p.broker))}${place(p) ? `<small>${esc(place(p))}</small>` : ""}`, p => brokerName(p.broker)],
      ["Registered", p => when(p.reg), p => p.reg ? iso(p.reg) : ""], ["Deposited", p => when(p.dep), p => p.dep ? iso(p.dep) : ""], ["Qualified", p => when(p.qua), p => p.qua ? iso(p.qua) : ""],
      ["First deposit", p => p.dep$ ? money(p.dep$) : "", p => p.dep$ || "", "r", l => money(sum(l, p => p.dep$))], ["Net deposit", p => { const v = S.of.get(p.id)?.net_deposits; return has(v) && (n(v) || p.dep) ? money(cents(n(v))) : ""; }, p => S.of.get(p.id)?.net_deposits ?? "", "r", l => money(sum(l, p => n(S.of.get(p.id)?.net_deposits)))], ["Trades", p => { const v = n(S.of.get(p.id)?.position_count); return v ? num(v) : ""; }, p => S.of.get(p.id)?.position_count ?? "", "r"], ["Revenue", p => { const v = inPeriod(p); return v ? `<b>${money(v)}</b>` : ""; }, p => inPeriod(p) || "", "r", l => money(sum(l, inPeriod))]],
    more: [["Client ID", p => p.id], ["Account", p => S.of.get(p.id)?.account_id], ["Country", p => place(p)], ["Brand", p => S.of.get(p.id)?.brand], ["Deposits made", p => S.of.get(p.id)?.deposit_count]] },
  money: { name: "Money", none: "The network paid for nobody in this period.", say: "One line for each amount the network pays. A negative line is an amount it took back.",
    rows: () => D.lines.slice().sort((a, b) => b.t - a.t), find: e => [e.customer_name, e.user_id, nameOf(codeOf(e.user_id)), brokerName(e.broker)],
    cols: [["Date", e => day(iso(e.t)), e => iso(e.t)], ["Client", e => `<b>${esc(e.customer_name || "Client " + e.user_id)}</b>${e.customer_name ? `<small>${esc(e.user_id)}</small>` : ""}`, e => e.customer_name], ["From", e => whoCell(e.user_id), e => nameOf(codeOf(e.user_id))], ["Broker", e => esc(brokerName(e.broker)), e => brokerName(e.broker)], ["Network pays", e => money(cents(e.commission_amount)), e => cents(e.commission_amount), "r", l => money(sum(l, e => e.commission_amount))], ["Partner gets", e => e.cost ? money(cents(e.cost)) : "", e => cents(e.cost), "r", l => money(sum(l, e => e.cost))], ["For you", e => `<b>${money(cents(e.commission_amount - e.cost))}</b>`, e => cents(e.commission_amount - e.cost), "r", l => money(sum(l, e => e.commission_amount - e.cost))]],
    more: [["Client ID", e => e.user_id], ["Brand", e => e.brand]] },
  payments: { name: "Payments", none: "No payment in this period.", say: "What you sent to partners, and your own withdrawals from WWA. Payments cover both brands and every broker.",
    rows: () => D.pays.slice().sort((a, b) => b.t - a.t), find: p => [p.mine ? "You" : nameOf(p.code), p.code, p.wallet, p.note, method(p.method), STATE[p.status]],
    cols: [["Date", p => day(iso(p.t)), p => iso(p.t)], ["To", p => p.mine ? "<b>You</b><small>Withdrawal from WWA</small>" : `<b>${esc(nameOf(p.code))}</b><small>${esc(p.code)}</small>`, p => p.mine ? "You" : nameOf(p.code)], ["How", p => `${esc(method(p.method))}${!p.mine && p.wallet ? `<small class="mono">${esc(p.wallet)}</small>` : ""}`, p => method(p.method)], ["Note", p => esc(p.note), p => p.note], ["Status", p => STATE[p.status] || esc(p.status), p => STATE[p.status] || p.status], ["Amount", p => `<b${p.status === "rejected" ? ' class="cut-out"' : ""}>${money(p.amount)}</b>`, p => p.amount, "r", l => money(sum(l.filter(p => p.status === "paid"), p => p.amount))], ["", p => p.status === "paid" ? `<button class="link" type="button" data-slip="${esc(p.id)}">Print</button>` : "", null, "r"]],
    more: [["Code", p => p.code], ["Address", p => p.mine ? "" : p.wallet]], total: "Paid" },
  days: { name: "Days", none: "Nothing happened in this period.", say: "The days without anything are left out.",
    rows: () => { const by = V.b - V.a > 95 * DAY, m = new Map(), of = t => { const d = new Date(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), by ? 1 : d.getUTCDate()); }, add = (t, k, v) => { const a = of(t), o = m.get(a) || { t: a, by, reg: 0, dep: 0, qua: 0, rev: 0, cost: 0 }; o[k] += v; m.set(a, o); }; for (const k of ["reg", "dep", "qua"]) D[k].forEach(p => add(p[k], k, 1)); D.lines.forEach(e => { add(e.t, "rev", e.commission_amount); add(e.t, "cost", e.cost); }); return [...m.values()].sort((a, b) => b.t - a.t); }, find: r => [name(r)],
    cols: [["Date", r => `<b>${name(r)}</b>`, r => iso(r.t)], ...[["Registered", "reg"], ["Deposited", "dep"], ["Qualified", "qua"]].map(([t, k]) => [t, r => r[k] ? num(r[k]) : "", r => r[k], "r", l => num(l.reduce((s, r) => s + r[k], 0))]), ["Network pays", r => r.rev ? money(cents(r.rev)) : "", r => cents(r.rev), "r", l => money(sum(l, r => r.rev))], ["Partners get", r => r.cost ? money(cents(r.cost)) : "", r => cents(r.cost), "r", l => money(sum(l, r => r.cost))], ["For you", r => r.rev || r.cost ? `<b>${money(cents(r.rev - r.cost))}</b>` : "", r => cents(r.rev - r.cost), "r", l => money(sum(l, r => r.rev - r.cost))]], more: [] },
};
const name = r => r.by ? fmt(r.t, { month: "long", year: "numeric" }) : fmt(r.t, { weekday: "short", day: "numeric", month: "short" });
const found = () => { const T = TABS[V.tab], q = V.q.toLowerCase().trim(); return T.rows().filter(r => !q || T.find(r).some(v => String(v || "").toLowerCase().includes(q))); };
const table = (T, l, all) => `<table class="tbl ppl book"><thead><tr>${T.cols.map(c => `<th${c[3] ? ' class="r"' : ""}>${c[0] || '<span class="sr">Print</span>'}</th>`).join("")}</tr></thead><tbody>${l.map(r => `<tr>${T.cols.map((c, i) => `<td${c[3] ? ' class="r"' : ""}${i && c[0] ? ` data-l="${c[0]}"` : ""}>${c[1](r)}</td>`).join("")}</tr>`).join("")}</tbody><tfoot><tr>${T.cols.map((c, i) => `<td${c[3] ? ' class="r"' : ""}${i && c[0] ? ` data-l="${c[0]}"` : ""}>${i ? c[4] ? c[4](all) : "" : `${T.total || "Total"}`}</td>`).join("")}</tr></tfoot></table>`;
function list() {
  const T = TABS[V.tab], l = found(), el = $("#list"); $("#pSort").closest("label").hidden = V.tab !== "clients"; $("#pSort").innerHTML = Object.entries(SORT).map(([k, x]) => `<option value="${k}"${k === V.sort ? " selected" : ""}>${x[0]}</option>`).join(""); $("#q").closest("label").hidden = V.tab === "days"; $("#csv").hidden = $("#print").hidden = !l.length; $("#linesSay").textContent = T.say;
  if (!l.length) { el.innerHTML = `<p class="none">${V.q ? `Nothing matches “${esc(V.q)}”.` : T.none}</p>`; return; }
  el.innerHTML = `${table(T, l.slice(0, V.shown), l)}${l.length > V.shown ? `<button class="btn btn-s more" type="button" id="more"><span>Show ${num(Math.min(50, l.length - V.shown))} more</span></button><p class="fine note">The total counts all ${num(l.length)} lines.</p>` : ""}`;
  if ($("#more")) $("#more").onclick = () => { V.shown += 50; list(); }; $$("[data-slip]", el).forEach(b => b.onclick = () => slip(S.payouts.find(p => String(p.id) === b.dataset.slip)));
}
const file = () => `${BRAND.store}-${V.tab}-${V.when === "all" ? "all-time" : V.when === "month" ? iso(V.a).slice(0, 7) : V.when === "year" ? Y : `${iso(V.a)}-to-${iso(V.b - DAY)}`}`;
$("#csv").onclick = () => {
  const T = TABS[V.tab], C = [...T.cols.filter(c => c[2]).map(c => [c[0], c[2]]), ...T.more], c = v => { let s = String(v ?? ""); if (/^[=+@\t\r]/.test(s) || /^-(?!\d+(\.\d+)?$)/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const t = [C.map(x => x[0]), ...found().map(r => C.map(x => x[1](r)))].map(r => r.map(c).join(",")).join("\r\n"), a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + t], { type: "text/csv" })); a.download = file() + ".csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3);
};

/* ───────── on paper: the browser prints it or saves it as a PDF ───────── */
function paper(html, name) { const t = document.title; $("#paper").innerHTML = `<header><img src="/img/logo.svg" alt="${BRAND.name}" width="112" height="46"><p>${esc(BRAND.site)}</p></header>${html}<footer>Made on ${day(iso(Date.now()))}</footer>`; document.body.classList.add("papering"); document.title = name; addEventListener("afterprint", () => { document.body.classList.remove("papering"); document.title = t; }, { once: true }); $("#paper img").decode().catch(() => {}).then(() => print()); }
$("#print").onclick = () => {
  const l = found(), T = TABS[V.tab], what = [V.brand ? V.brand.toUpperCase() : "Both brands", V.broker && brokerName(V.broker), V.who && nameOf(V.who), V.q && `Search: ${V.q}`].filter(Boolean).join(", ");
  paper(`<h1>${esc(title())}</h1><p>${esc(what)}</p><dl>${[["Revenue", money(D.rev)], ["For your partners", money(D.cost)], ...FACTS().reverse()].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl><h2>${T.name}</h2>${table(T, l, l)}`, file());
};
function slip(p) {
  const id = String(p.id).slice(0, 8).toUpperCase(), row = (a, b) => b ? `<div><dt>${a}</dt><dd>${b}</dd></div>` : "";
  paper(`<h1>Payment ${esc(id)}</h1><p class="sum">${money(p.amount)}</p><dl class="one">${row("From", p.mine ? "WWA" : `${esc(BRAND.name)}, The Forex Skyline`)}${row("To", p.mine ? `${esc(BRAND.name)}, The Forex Skyline` : `${esc(nameOf(p.code))}, ${esc(p.code)}`)}${row("For", p.mine ? "Commission withdrawal" : "Partner commission")}${row("Asked on", day(p.requested_at))}${row("Paid on", day(p.processed_at || p.date))}${row("How", esc(method(p.method)))}${row("Address", p.mine ? "" : `<span class="mono">${esc(p.wallet)}</span>`)}${row("Note", esc(p.note))}</dl>`, `${BRAND.store}-payment-${id}`);
}
boot().catch(e => { if (e !== 0) throw e; });
})();
