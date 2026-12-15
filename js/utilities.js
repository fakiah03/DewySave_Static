const $ = (s) => document.querySelector(s),
  all = (s) => Array.from(document.querySelectorAll(s)),
  dlg = $("dialog");
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const uid = () => crypto.randomUUID(),
  sum = (a) => a.reduce((s, x) => s + x, 0),
  unique = (a) => [...new Set(a)];
const localNow = () => new Date(Date.now() + 8 * 3600000),
  iso = (d) => d.toISOString().slice(0, 10),
  today = () => iso(localNow()),
  shift = (d, n) => iso(new Date(+new Date(d) + 86400000 * n)),
  days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
const month = (d = today(), offset = 0) => {
  let a = new Date(d.slice(0, 7) + "-01");
  a.setUTCMonth(a.getUTCMonth() + offset);
  return iso(a);
};
const dateLabel = (
  d,
  opts = { day: "numeric", month: "short", year: "numeric" },
) => new Date(d).toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });
const decimal = (n) => (n / 100).toFixed(2),
  sen = (s) => Math.round(Number(s) * 100);
const money = (n, hide = db.hidden) =>
  hide
    ? "••••"
    : db.currency +
      " " +
      (n / 100).toLocaleString("en-MY", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
const icon = (name, size = 19) =>
  `<i data-lucide="${name}" style="width:${size}px;height:${size}px"></i>`;
const icons = () => lucide.createIcons();
const btn = (text, action, cls = "", ico = "", attr = "") =>
  `<button type="button" class="${cls}" data-action="${esc(action)}" ${attr}>${ico ? icon(ico) : ""}${text}</button>`;
const ib = (label, action, ico, cls = "") =>
  btn(
    "",
    action,
    "icon " + cls,
    ico,
    `title="${esc(label)}" aria-label="${esc(label)}"`,
  );
const field = (label, name, value = "", type = "text", extra = "required") =>
  `<label>${label}<input type="${type}" name="${name}" value="${esc(value)}" ${extra} maxlength="100"></label>`;
const amount = (label, name, value = "", min = "0.01") =>
  field(
    label + " (" + db.currency + ")",
    name,
    value,
    "number",
    `min="${min}" step=".01" max="999999999.99" required`,
  );
const select = (label, name, list, value) =>
  `<label>${label}<select name="${name}">${Object.entries(list)
    .map(
      ([v, t]) =>
        `<option value="${esc(v)}" ${v === value ? "selected" : ""}>${esc(t)}</option>`,
    )
    .join("")}</select></label>`;
const opts = (a) => Object.fromEntries(a.map((n) => [n, n]));
const percent = (v, t) => Math.min(100, Math.floor((v * 100) / t));
const bar = (p, c = "var(--blue)") =>
  `<div class="bar" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}"><span style="width:${p}%;background:${c}"></span></div>`;
let submitHandler, toastTimer;
function modal(title, html, save = "", handler = null) {
  submitHandler = handler;
  dlg.innerHTML = `<form><div class="row"><h2 id="dialogTitle">${esc(title)}</h2>${ib("Close", "close", "x")}</div>${html}<div role="alert" class="error"></div>${save ? `<button class="primary wide">${save}</button>` : ""}</form>`;
  icons();
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
function toast(msg, pose = "") {
  let t = $("#toast");
  clearTimeout(toastTimer);
  t.innerHTML = (pose ? sticker(pose) : "") + esc(msg);
  t.className = "show";
  toastTimer = setTimeout(() => (t.className = ""), 3900);
}
function confirmAction(title, msg, callback, label = "Confirm") {
  modal(title, `<p>${esc(msg)}</p>`, label, callback);
}
function check(ok, msg = "Invalid data. Check the fields and try again.") {
  if (!ok) throw Error(msg);
}
dlg.onsubmit = (e) => {
  e.preventDefault();
  let fn = submitHandler;
  if (!fn) return;
  try {
    submitHandler = null;
    fn(Object.fromEntries(new FormData(e.target)));
  } catch (err) {
    submitHandler = fn;
    $(".error").textContent = err.message;
  }
};
function download(name, data, type) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = "DewySave-" + today() + name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
