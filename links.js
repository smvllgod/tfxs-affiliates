/* TFXS partners 2027, the links page: for one partner, every broker they can share, what it pays and the link to copy. It only reads (/admin/deals, /admin/affiliates). */
(() => {
"use strict";
const { $, $$, esc, money, many, brokerName, call, copy, mark, watch, bar } = KIT, K = k => BRAND.store + "_" + k, n = v => parseFloat(v) || 0, slug = b => String(b || "").toLowerCase().replace(/[^a-z0-9]/g, "");
let S = null, me = "", who = "", token = null;
const api = async p => { const d = await call(p, { token }); if (d.status === 401) { leave(); throw 0; } return d; };
function leave() { ["jwt", "affiliate_id", "is_admin", "settings"].forEach(k => localStorage.removeItem(K(k))); localStorage.removeItem("affiliate_id"); localStorage.removeItem("is_admin"); location.replace("/login"); }
$("#logout").onclick = leave;
async function boot() {
  let c = null; token = localStorage.getItem(K("jwt")); try { c = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); } catch { /* no session */ }
  if (!c || c.exp * 1000 < Date.now()) return leave(); if (!c.is_admin) return location.replace("/space"); me = c.afp;
  const [d, p] = await Promise.all([api("/admin/deals?limit=100"), mates()]), bad = [d, p].find(x => !x.ok); if (bad) { $("#loadSay").innerHTML = `${esc(bad.error)} <button class="link" type="button">Try again</button>`; $("#loadSay button").onclick = () => location.reload(); return; }
  S = { deals: d.data.filter(x => x.is_active).map(x => ({ ...x, given: x.assigned_affiliates || [], tiers: [...(x.tiers || [])].sort((a, b) => n(a.tier_min) - n(b.tier_min)) })), people: p.data.filter(x => !x.is_admin && (x.status || "approved") === "approved").map(x => ({ afp: x.afp, name: x.display_name || x.email })).sort((a, b) => a.name.localeCompare(b.name)) };
  $("#viewLoad").hidden = true; $("#viewSpace").hidden = $("#tabs").hidden = $("#who").hidden = false; document.body.classList.add("in"); $("#whoMark").innerHTML = mark(me); bar();
  const q = new URLSearchParams(location.search).get("for"); who = S.people.find(x => x.afp === q)?.afp || S.people[0]?.afp || me;
  $("#pFor").innerHTML = S.people.map(x => `<option value="${esc(x.afp)}">${esc(x.name)}</option>`).join("") + `<option value="${esc(me)}">Me</option>`; $("#pFor").value = who; $("#pFor").onchange = e => { who = e.target.value; history.replaceState(null, "", "/deals?for=" + encodeURIComponent(who)); draw(); };
  draw(); watch($("#viewSpace"));
}
async function mates() { let l = [], page = 1, d; do { d = await api(`/admin/affiliates?limit=100&page=${page++}`); if (!d.ok) return d; l.push(...d.data); } while (l.length < d.total && d.data.length); return { ok: true, data: l }; }

/* same choice as the short link itself: the offer given to this partner first, then the one open to everyone */
function theirs() {
  if (who === me) return S.deals; const l = [...S.deals.filter(d => d.given.includes(who)), ...S.deals.filter(d => !d.given.length)], seen = new Set(); return l.filter(d => !seen.has(slug(d.broker)) && seen.add(slug(d.broker)));
}
/* same rule as the partner space: {AFP} is replaced, otherwise afp= is added */
function full(d) { const u = d.broker_link || "", a = encodeURIComponent(who); if (!/^https:\/\//i.test(u)) return ""; if (/\{AFP\}|\[afp\]|=AFP(&|$)/i.test(u)) return u.replace(/\{AFP\}|\[afp\]/gi, a).replace(/=AFP(&|$)/, `=${a}$1`); return u + (u.includes("?") ? "&" : "?") + "afp=" + a; }
const link = d => !full(d) ? "" : BRAND.short && who !== me ? `${BRAND.short}${who.replace(BRAND.code + "-", "").toLowerCase()}/${slug(d.broker)}` : full(d);
const climb = d => { const top = Math.max(...d.tiers.map(t => n(t.commission)), 1); return d.tiers.length ? `<ol class="climb">${d.tiers.map((t, i) => `<li${i === d.tiers.length - 1 && i ? ' class="best"' : ""}><b>${money(n(t.commission))}</b><i style="--h:${(n(t.commission) / top).toFixed(3)}"></i><span>from ${money(n(t.tier_min))}</span></li>`).join("")}</ol>` : `<p class="none">No amount set yet.</p>`; };
function draw() {
  $("#forName").textContent = $("#pFor").selectedOptions[0]?.textContent || "";
  const l = theirs().slice().sort((a, b) => brokerName(a.broker).localeCompare(brokerName(b.broker))), ready = l.filter(link), open = new Set(l.map(d => slug(d.broker))), shut = [...new Map(S.deals.filter(d => !open.has(slug(d.broker))).map(d => [slug(d.broker), d.broker])).values()], first = who === me ? "you" : S.people.find(x => x.afp === who).name;
  $("#forMark").innerHTML = mark(who); $("#forSay").textContent = who === me ? `These links carry your own code, ${me}.` : `${many(ready.length, "broker")} to share. The code is ${who}.`;
  $("#all").hidden = ready.length < 2; $("#all").onclick = () => copy(ready.map(d => `${brokerName(d.broker)}${twice(l, d) ? ` (${d.title})` : ""}: ${link(d)}`).join("\n"), `${ready.length} links copied`);
  $("#offers").innerHTML = l.length ? `<ul class="offers">${l.map(d => { const u = link(d); return `<li><div class="of-id"><i>${mark(d.broker)}</i><div><h3>${esc(brokerName(d.broker))}</h3><p>${esc([d.trigger_condition && `Qualified after ${String(d.trigger_condition).toLowerCase()}`, twice(l, d) && `Offer “${d.title || d.broker}”`].filter(Boolean).join(". "))}</p></div></div>${climb(d)}<div class="of-url">${u ? `<p class="mono">${esc(u.replace(/^https?:\/\//, ""))}</p><button class="btn btn-s" type="button" data-u="${esc(u)}" aria-label="Copy the ${esc(brokerName(d.broker))} link"><span>Copy</span></button>` : `<p class="fine">This offer has no link yet.</p><a class="link" href="/admin-settings#deals">Add it</a>`}</div></li>`; }).join("")}</ul>` : `<p class="none">No broker is open for ${esc(first)}.</p>`;
  $$("[data-u]").forEach(b => b.onclick = () => copy(b.dataset.u, "Link copied")); $("#shut").hidden = !shut.length; $("#shut").innerHTML = `${esc(shut.map(brokerName).sort().join(", "))} ${shut.length === 1 ? "is" : "are"} not open for ${esc(first)}. <a class="link" href="/dashboard#partners">Open it from their page</a>`;
}
const twice = (l, d) => l.filter(x => slug(x.broker) === slug(d.broker)).length > 1;
boot().catch(e => { if (e !== 0) throw e; });
})();
