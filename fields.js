/* Our own list and calendar, on every page. The real <select> and <input type="date"> stay on the page and keep the value: only what opens is ours, so forms, saved answers and the browser's autofill work as before. */
(() => {
"use strict";
const { $, $$, esc, fmt, CALM } = KIT, OWN = "select,input[type=date]", FINE = matchMedia("(pointer:fine)"), SMALL = matchMedia("(max-width:600px)"), DAY = 864e5;
const iso = t => new Date(t).toISOString().slice(0, 10), utc = d => Date.parse(d + "T00:00:00Z"), two = n => String(n).padStart(2, "0"), plain = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const good = v => /^\d{4}-\d{2}-\d{2}$/.test(v || ""), own = x => x?.matches?.(OWN) && !x.disabled;
let box = null, el = null, keys = null;

/* what a date field shows: the date written our way, over the real field */
const native = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
function dress(i) {
  if (i._b) return; const had = document.activeElement === i, w = document.createElement("em"), b = document.createElement("b"); w.className = "dt"; b.setAttribute("aria-hidden", "true"); i.before(w); w.append(i, b); i._b = b;
  const show = () => { const v = native.get.call(i); b.textContent = v ? fmt(v, { day: "numeric", month: "short", year: "numeric" }) : "Pick a date"; b.classList.toggle("nil", !v); };
  Object.defineProperty(i, "value", { configurable: true, get: () => native.get.call(i), set: v => { native.set.call(i, v); show(); } });
  i.addEventListener("input", show); i.addEventListener("change", show); i.form?.addEventListener("reset", () => setTimeout(show)); show(); if (had) i.focus();
}
const look = r => { if (r.matches?.("input[type=date]")) dress(r); r.querySelectorAll?.("input[type=date]").forEach(dress); };
look(document); new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(look))).observe(document.body, { childList: true, subtree: true });

/* ───────── open, place, close ───────── */
const title = x => { const s = x.closest("label")?.querySelector("span"); return s ? [...s.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join("").trim() || s.textContent : x.getAttribute("aria-label") || ""; };
function open(x, seed = "") {
  shut(); el = x; box = document.createElement("div"); box.className = "pop"; const small = SMALL.matches; box.classList.toggle("phone-pop", small); const name = esc(title(x));
  box.innerHTML = `<div class="pop-in ${x.type === "date" ? "cal" : "lst"}" role="dialog" aria-label="${name}">${small ? `<div class="pop-h"><b>${name}</b><button class="x" type="button" aria-label="Close"></button></div>` : ""}<div class="pop-b"></div></div>`;
  const home = $$("dialog[open]").pop() || document.body; home.append(box); if (box.showPopover) { box.setAttribute("popover", "manual"); box.showPopover(); }
  box.onclick = e => { if (e.target === box || e.target.closest(".x")) { e.preventDefault(); shut(true); } }; box.onkeydown = e => { e.stopPropagation(); if (e.key === "Escape") { e.preventDefault(); shut(true); } else if (e.key === "Tab") shut(true); else keys?.(e); };
  el.classList.add("is-up"); const ready = (x.type === "date" ? calendar : list)(seed); place(); ready?.(); if (!CALM) box.classList.add("go");
}
function shut(back) { if (!box) return; const b = box, x = el; box = el = keys = null; x.classList.remove("is-up"); b.remove(); if (back && FINE.matches && x.isConnected) x.focus({ preventScroll: true }); }
function place() {
  if (!box) return; if (!box.isConnected || !el.isConnected) return shut(); const p = box.firstElementChild, v = window.visualViewport;
  if (box.classList.contains("phone-pop")) { if (v) { box.style.top = v.offsetTop + "px"; box.style.height = v.height + "px"; } return; }
  const r = el.getBoundingClientRect(), W = document.documentElement.clientWidth, H = innerHeight; if (r.bottom < 0 || r.top > H) return shut();
  p.style.minWidth = p.classList.contains("lst") ? Math.max(200, r.width) + "px" : ""; p.style.maxHeight = ""; const h = Math.min(p.offsetHeight, 420), under = H - r.bottom - 16, over = r.top - 16, up = box._up ??= under < h && over > under;
  p.style.maxHeight = Math.max(160, Math.min(420, up ? over : under)) + "px"; p.classList.toggle("above", up); const ph = p.offsetHeight; p.style.top = Math.max(8, Math.min(H - ph - 8, up ? r.top - ph - 6 : r.bottom + 6)) + "px"; p.style.left = Math.max(8, Math.min(W - p.offsetWidth - 8, r.left)) + "px";
}
addEventListener("scroll", e => { if (box && !box.contains(e.target)) place(); }, { passive: true, capture: true }); addEventListener("resize", place); window.visualViewport?.addEventListener("resize", place);
document.addEventListener("cancel", e => { if (box) { e.preventDefault(); shut(true); } }, true); document.addEventListener("close", () => shut(), true); addEventListener("popstate", () => shut());
/* the page hears the same events as with the device's own list */
const tell = x => ["input", "change"].forEach(t => x.dispatchEvent(new Event(t, { bubbles: true })));

/* the real field lets the click through (see style.css), so the click lands on what is around it */
function hit(e) {
  if (own(e.target)) return e.target; const c = e.target.closest?.("label")?.control; if (c) return own(c) ? c : null;
  return [...(e.target.querySelectorAll?.(OWN) || [])].find(x => { const r = x.getBoundingClientRect(); return own(x) && r.width && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; });
}
document.addEventListener("click", e => { if (box?.contains(e.target)) return; const x = hit(e); if (x) { e.preventDefault(); open(x); } }, true);
document.addEventListener("keydown", e => {
  if (box || !own(e.target) || e.ctrlKey || e.metaKey || e.key === "Tab" || e.key === "Escape") return; const go = [" ", "Enter", "ArrowDown", "ArrowUp"].includes(e.key), one = e.key.length === 1 && e.key !== " ";
  if (go || one) { e.preventDefault(); open(e.target, one && e.target.type !== "date" ? e.key : ""); } else if (e.target.type === "date") e.preventDefault();
}, true);

/* ───────── the list ───────── */
function list(seed) {
  const x = el, b = $(".pop-b", box), all = [...x.options].map((o, i) => ({ i, t: o.textContent, off: o.disabled || o.hidden })).filter(o => !o.off), long = all.length > 12; let on = 0, l = all, said = "", late;
  b.innerHTML = `${long ? `<label class="pop-q"><span class="sr">Search the list</span><input type="text" placeholder="Search" autocomplete="off" autocapitalize="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="popList"></label>` : ""}<ul id="popList" role="listbox" tabindex="-1"></ul><p class="pop-0" role="status" hidden>Nothing with these letters.</p>`;
  const ul = $("ul", b), q = $("input", b), face = q || ul;
  const at = (n, far) => { on = Math.max(0, Math.min(l.length - 1, n)); $$("li", ul).forEach((li, i) => li.classList.toggle("on", i === on)); const li = ul.children[on]; if (li) { face.setAttribute("aria-activedescendant", li.id); const a = li.offsetTop, z = a + li.offsetHeight; if (far) ul.scrollTop = a - ul.clientHeight / 2 + li.offsetHeight / 2; else if (a < ul.scrollTop) ul.scrollTop = a; else if (z > ul.scrollTop + ul.clientHeight) ul.scrollTop = z - ul.clientHeight; } else face.removeAttribute("aria-activedescendant"); };
  const draw = () => { ul.innerHTML = l.map(o => `<li id="popO${o.i}" role="option" data-i="${o.i}" aria-selected="${o.i === x.selectedIndex}">${esc(o.t)}</li>`).join(""); $(".pop-0", b).hidden = !!l.length; };
  const take = i => { const moved = x.selectedIndex !== i; x.selectedIndex = i; shut(true); if (moved) tell(x); };
  const sift = () => { const w = plain(q.value), s = o => plain(o.t).startsWith(w) ? 0 : plain(o.t).split(/[\s(-]+/).some(p => p.startsWith(w)) ? 1 : 2; l = w ? all.filter(o => plain(o.t).includes(w)).sort((m, n) => s(m) - s(n)) : all; draw(); place(); at(w ? 0 : Math.max(0, l.findIndex(o => o.i === x.selectedIndex)), true); };
  const spell = c => { clearTimeout(late); said += plain(c) || " "; late = setTimeout(() => said = "", 700); const f = l.findIndex(o => plain(o.t).startsWith(said)); if (f >= 0) at(f); };
  ul.onclick = e => { const li = e.target.closest("li"); if (li) take(+li.dataset.i); }; ul.onpointermove = e => { const li = e.target.closest("li"); if (li && e.pointerType === "mouse" && !li.classList.contains("on")) { $$(".on", ul).forEach(o => o.classList.remove("on")); li.classList.add("on"); on = [...ul.children].indexOf(li); } };
  keys = e => { const step = { ArrowDown: 1, ArrowUp: -1, PageDown: 8, PageUp: -8 }[e.key]; if (step) { e.preventDefault(); at(on + step); } else if (!q && (e.key === "Home" || e.key === "End")) { e.preventDefault(); at(e.key === "End" ? l.length : 0); } else if (e.key === "Enter" || (!q && e.key === " ")) { e.preventDefault(); if (l[on]) take(l[on].i); } else if (!q && e.key.length === 1) spell(e.key); };
  if (q) { q.oninput = sift; q.value = seed; sift(); if (FINE.matches) q.focus({ preventScroll: true }); else ul.focus({ preventScroll: true }); } else { draw(); ul.focus({ preventScroll: true }); if (seed) spell(seed); }
  return () => { if (!seed) at(Math.max(0, l.findIndex(o => o.i === x.selectedIndex)), true); };
}

/* ───────── the calendar ───────── */
function calendar() {
  const x = el, b = $(".pop-b", box), lo = good(x.min) ? x.min : "0001-01-01", hi = good(x.max) ? x.max : "9999-12-31", now = good(x.max) && Math.abs(utc(x.max) - utc(iso(Date.now()))) <= DAY ? x.max : iso(Date.now()), f = x.form?.elements, A = f?.since, Z = f?.until, pair = A?.type === "date" && Z?.type === "date";
  const keep = d => d < lo ? lo : d > hi ? hi : d; let cur = keep(good(x.value) ? x.value : pair && x === A && good(Z.value) ? Z.value : now), months = false;
  const shift = (d, n) => { const t = new Date(utc(d)), day = t.getUTCDate(); t.setUTCDate(1); t.setUTCMonth(t.getUTCMonth() + n); const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate(); t.setUTCDate(Math.min(day, last)); return iso(t); };
  const take = d => { const moved = x.value !== d; x.value = d; const next = pair && x === A ? Z : null; shut(!next); if (moved) tell(x); if (next?.isConnected) open(next); };
  const go = (d, focus = true) => { cur = keep(d); draw(focus); };
  const draw = focus => {
    const Y = +cur.slice(0, 4), M = +cur.slice(5, 7) - 1, first = Date.UTC(Y, M, 1), len = new Date(Date.UTC(Y, M + 1, 0)).getUTCDate(), skip = (new Date(first).getUTCDay() + 6) % 7, s = pair && good(A.value) ? A.value : x.value, e = pair && good(Z.value) ? Z.value : x.value, [p, q] = s <= e ? [s, e] : [e, s];
    const past = months ? `${Y - 1}-12-31` < lo : iso(first - DAY) < lo, future = months ? `${Y + 1}-01-01` > hi : iso(Date.UTC(Y, M + 1, 1)) > hi;
    const cells = months ? Array.from({ length: 12 }, (_, m) => { const k = `${Y}-${two(m + 1)}`, off = k > hi.slice(0, 7) || k < lo.slice(0, 7); return `<button type="button" data-m="${k}" tabindex="-1"${off ? " disabled" : ""}${k === now.slice(0, 7) ? ' class="now"' : ""} aria-pressed="${k === (x.value || "").slice(0, 7)}" aria-label="${fmt(k + "-01", { month: "long", year: "numeric" })}">${fmt(k + "-01", { month: "short" })}</button>`; }).join("")
      : Array.from({ length: 42 }, (_, i) => { const n = i - skip + 1; if (n < 1 || n > len) return "<i></i>"; const d = `${Y}-${two(M + 1)}-${two(n)}`, c = [d === now && "now", pair && d > p && d < q && "mid", pair && p !== q && d === p && "from", pair && p !== q && d === q && "to"].filter(Boolean).join(" "); return `<button type="button" data-d="${d}" tabindex="-1"${d < lo || d > hi ? " disabled" : ""}${c ? ` class="${c}"` : ""} aria-pressed="${d === x.value || (pair && (d === A.value || d === Z.value))}" aria-label="${fmt(d, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}">${n}</button>`; }).join("");
    b.innerHTML = `<div class="cal-h"><button type="button" data-go="-1"${past ? " disabled" : ""} aria-label="${months ? "Year before" : "Month before"}"></button><button type="button" class="cal-t" aria-expanded="${months}" aria-label="${months ? "Back to the days" : "Pick another month"}, ${fmt(cur, { month: "long", year: "numeric" })}">${months ? Y : `${fmt(cur, { month: "long" })} <span>${Y}</span>`}</button><button type="button" data-go="1"${future ? " disabled" : ""} aria-label="${months ? "Year after" : "Month after"}"></button></div>${months ? "" : `<div class="cal-w" aria-hidden="true">${["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map(w => `<span>${w}</span>`).join("")}</div>`}<div class="${months ? "cal-m" : "cal-d"}">${cells}</div>${now >= lo && now <= hi ? `<button type="button" class="link cal-n">Today</button>` : ""}`;
    const t = $(months ? `[data-m="${cur.slice(0, 7)}"]` : `[data-d="${cur}"]`, b); if (t) { t.tabIndex = 0; if (focus) t.focus({ preventScroll: true }); }
  };
  b.onclick = e => { const c = e.target.closest("button"); if (!c) return; if (c.dataset.d) take(c.dataset.d); else if (c.dataset.m) { months = false; go(shift(cur, (+c.dataset.m.slice(5) - +cur.slice(5, 7)))); } else if (c.dataset.go) { const g = c.dataset.go; go(shift(cur, g * (months ? 12 : 1)), false); const k = $(`[data-go="${g}"]`, b); (k.disabled ? $(".cal-t", b) : k).focus({ preventScroll: true }); } else if (c.classList.contains("cal-t")) { months = !months; draw(true); } else if (c.classList.contains("cal-n")) take(now); };
  keys = e => {
    const k = e.key, a = document.activeElement; if (!a?.dataset?.d && !a?.dataset?.m) return; const wd = (new Date(utc(cur)).getUTCDay() + 6) % 7;
    const d = months ? { ArrowLeft: shift(cur, -1), ArrowRight: shift(cur, 1), ArrowUp: shift(cur, -3), ArrowDown: shift(cur, 3), PageUp: shift(cur, -12), PageDown: shift(cur, 12) }[k] : { ArrowLeft: iso(utc(cur) - DAY), ArrowRight: iso(utc(cur) + DAY), ArrowUp: iso(utc(cur) - 7 * DAY), ArrowDown: iso(utc(cur) + 7 * DAY), PageUp: shift(cur, e.shiftKey ? -12 : -1), PageDown: shift(cur, e.shiftKey ? 12 : 1), Home: iso(utc(cur) - wd * DAY), End: iso(utc(cur) + (6 - wd) * DAY) }[k];
    if (d) { e.preventDefault(); go(d); }
  };
  draw(true);
}
})();
