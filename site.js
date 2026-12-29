/* TFXS partners 2027, public page */
(() => {
"use strict";
const { $, $$, esc, call, say, mark, people, period, path, columns, STEPS, sample, robot, countries, help } = KIT;
const chan = $("#chan"), fChan = $("#fChan");
/* t.me/name, https://t.me/name, @name and plain names all give the same channel */
const handle = v => String(v).trim().replace(/^(https?:\/\/)?(www\.)?(t(elegram)?\.me)\//i, "").replace(/^@+/, "").replace(/[/?#].*$/, "").trim();
function name(v) { const h = handle(v), n = h || "Your channel"; $("#phName").textContent = $("#jName").textContent = n; $("#phName2").textContent = h || "your channel"; $("#phMark").innerHTML = $("#jMark").innerHTML = mark(h || "your channel"); }
chan.oninput = () => { name(chan.value); fChan.value = handle(chan.value) ? "@" + handle(chan.value) : ""; };
fChan.oninput = () => { name(fChan.value); chan.value = handle(fChan.value); }; name("");
const toForm = e => { e.preventDefault(); $("#join").scrollIntoView(); (fChan.value ? $("#fSize input") : fChan).focus({ preventScroll: true }); };
$("#try").onsubmit = toForm;
/* already logged in: the way back to their space */
try { const t = localStorage.getItem(BRAND.store + "_jwt"), c = t && JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); if (c && c.exp * 1000 > Date.now()) { $("#goLogin").textContent = "My space"; $("#goLogin").href = "/space"; } } catch {}
/* the robot stands in the post and is wider than the phone */
robot($("#bot"), "/img/ultimate.webp", { box: (W, H) => ({ w: W * .84, x: W * .08, y: H * .1 }) });

/* the sample space */
const ps = people(sample(34, 7, 11)), pr = period("y1"); let k = "reg";
const show = m => { k = m; path($("#sPath"), ps, pr, k, show); $("#sTitle").textContent = `${STEPS[k].title}, month by month`; $("#sCols").classList.remove("still"); columns($("#sCols"), ps, pr, k); };
new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); show(k); } }, { rootMargin: "0px 0px -12% 0px" }).observe($("#sPath"));
show(k); /* drawn at once so nothing below moves, played again when it comes into view */

/* the application */
$("#fSize").innerHTML = ["Under 1,000", "1,000 to 5,000", "5,000 to 20,000", "20,000 to 100,000", "Over 100,000"].map((t, i) => `<label><input type="radio" name="size" value="${t}">${t}</label>`).join("");
$("#fCountry").insertAdjacentHTML("beforeend", countries().map(c => `<option>${esc(c)}</option>`).join(""));
$("#joinForm").onsubmit = async e => {
  e.preventDefault(); const v = id => $(id).value.trim(), box = $("#joinSay"), size = $("[name=size]:checked")?.value, stop = (id, t) => { say(box, t); $(id).focus(); };
  if (!handle(v("#fChan"))) return stop("#fChan", "Write the name of your channel.");
  if (!size) return stop("#fSize input", "Tell us how many members your channel has.");
  if (!v("#fName")) return stop("#fName", "Write your name.");
  if (handle(v("#fTg")).length < 3) return stop("#fTg", "Write your own Telegram username, so we can reach you.");
  if (!v("#fCountry")) return stop("#fCountry", "Choose your country.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v("#fMail"))) return stop("#fMail", "Check your email address.");
  if ($("#fPass").value.length < 8) return stop("#fPass", "Your password needs 8 characters or more.");
  if (!$("#fRule").checked) return stop("#fRule", "Tick the box about real results and risk.");
  const raw = v("#fChan"), isSite = /^https?:\/\//i.test(raw) && !/t(elegram)?\.me\//i.test(raw), where = isSite ? raw : `https://t.me/${handle(raw)}`, go = $("#joinGo"); say(box); go.disabled = true; go.classList.add("busy");
  const d = await call("/api/auth/register", { method: "POST", body: { email: v("#fMail"), password: $("#fPass").value, display_name: v("#fName"), country: v("#fCountry"), telegram: "@" + handle(v("#fTg")), website: where.slice(0, 255), application_reason: [`Channel: ${where}`, `Members: ${size}`, v("#fWhy")].filter(Boolean).join("\n") } });
  go.disabled = false; go.classList.remove("busy");
  if (!d.ok) return say(box, d.status === 409 ? 'This email already has a partner account. <a href="/login">Log in</a>' : esc(d.error));
  $("#joinForm").hidden = true; $("#sentMark").innerHTML = mark(handle(raw)); $("#sentHelp").href = help(`Hey John, I just applied to become a partner. My channel is ${where}`); $("#sent").hidden = false; $("#sent").focus();
};
if (location.hash.length > 1) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
})();
