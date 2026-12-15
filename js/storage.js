const poses =
  "default happy laughing love approve thinking idea sad sleepy surprised saving progress celebration reminder level-up".split(
    " ",
  );
const colors = [
  "#A8C6E7",
  "#FFE08A",
  "#FFD8D2",
  "#DCECC1",
  "#7FA8D6",
  "#FFF2B2",
];
const symbols =
  "laptop plane house car heart graduation-cap smartphone umbrella gift camera shopping-bag piggy-bank".split(
    " ",
  );
const currencies = ["RM", "USD", "SGD", "EUR", "GBP", "AUD"];
const basic = () => ({
  version: 1,
  name: "Fakiah",
  avatar: "love",
  currency: "RM",
  target: 100000,
  anim: true,
  sound: false,
  hidden: false,
  remind: true,
  welcome: true,
  goals: [],
  tx: [],
  custom: [],
  badges: [],
});
let demo = false,
  db = basic(),
  rawSaved = null,
  unavailable = false;
const key = () => (demo ? "dewysave.demo.v1" : "dewysave.v1");
const goalName = (id) =>
  db.goals.find((g) => g.id === id)?.name || "General Savings";
function balances(records) {
  let b = { general: 0 };
  for (let t of records) {
    let n = t.type === "Deposit" ? t.amount : -t.amount;
    b[t.goal] = (b[t.goal] || 0) + n;
    check(
      b[t.goal] >= 0,
      "Insufficient savings in this goal. Check later transactions too.",
    );
    if (t.type === "Transfer") b[t.to] = (b[t.to] || 0) + t.amount;
  }
  return b;
}
const balance = (id) => balances(db.tx)[id] || 0;
const net = (t) =>
  t.type === "Deposit" ? t.amount : t.type === "Withdrawal" ? -t.amount : 0;
const total = (a = db.tx) => sum(a.map(net));
function validate(d) {
  const str = (x) => typeof x === "string" && x.length <= 200,
    name = (x) => str(x) && x.trim(),
    cash = (x) => Number.isSafeInteger(x) && x > 0 && x <= 99999999999,
    date = (x) =>
      typeof x === "string" &&
      /^\d{4}-\d\d-\d\d$/.test(x) &&
      x >= "1900-01-01" &&
      x < "9999-01-01" &&
      iso(new Date(x)) === x;
  check(
    d.version === 1 &&
      name(d.name) &&
      poses.includes(d.avatar) &&
      currencies.includes(d.currency) &&
      cash(d.target),
  );
  for (let k of ["anim", "sound", "hidden", "remind", "welcome"])
    check(typeof d[k] === "boolean");
  for (let k of ["goals", "tx", "custom", "badges"]) check(Array.isArray(d[k]));
  let ids = new Set(["general"]),
    cells = new Set();
  function id(x) {
    check(typeof x === "string" && /^[a-f0-9-]{8,40}$/.test(x) && !ids.has(x));
    ids.add(x);
  }
  for (let g of d.goals) {
    id(g.id);
    check(
      name(g.name) &&
        cash(g.target) &&
        date(g.start) &&
        date(g.end) &&
        g.start <= g.end &&
        colors.includes(g.color) &&
        symbols.includes(g.icon) &&
        str(g.notes) &&
        str(g.category) &&
        ["High", "Medium", "Low"].includes(g.priority) &&
        typeof g.archived === "boolean",
      "Check goal fields and dates.",
    );
  }
  const goals = new Set(ids);
  for (let c of d.custom) {
    id(c.id);
    check(
      name(c.name) &&
        cash(c.amount) &&
        Number.isInteger(c.count) &&
        c.count >= 1 &&
        c.count <= 366,
    );
  }
  const plans = challenges(d);
  let gross = 0;
  for (let t of d.tx) {
    id(t.id);
    check(
      cash(t.amount) &&
        date(t.date) &&
        t.date <= today() &&
        str(t.notes) &&
        str(t.category) &&
        goals.has(t.goal) &&
        types.includes(t.type) &&
        (t.type === "Transfer"
          ? goals.has(t.to) && t.to !== t.goal
          : t.to === ""),
      "Check amount, date and goal selection.",
    );
    gross += t.amount;
    check(Number.isSafeInteger(gross));
    if (t.cell !== undefined) {
      let [k, i] = String(t.cell).split(":");
      let plan = plans.find((c) => c.id === k);
      check(
        t.cell === k + ":" + Number(i) &&
          Number.isInteger(+i) &&
          +i >= 0 &&
          +i < plan?.count &&
          t.amount === cellAmount(plan, +i) &&
          t.type === "Deposit" &&
          !cells.has(t.cell),
      );
      cells.add(t.cell);
    }
  }
  d.tx.sort((a, b) => a.date.localeCompare(b.date));
  let b = balances(d.tx);
  for (let g of d.goals)
    check(
      !g.archived || b[g.id] >= g.target,
      "Restore this goal from the archive before reducing its balance.",
    );
  check(
    d.badges.every((x) => badgeNames.includes(x)) &&
      unique(d.badges).length === d.badges.length,
  );
  return d;
}
function loadData() {
  try {
    rawSaved = localStorage.getItem(key());
    db = rawSaved ? validate(JSON.parse(rawSaved)) : demo ? sample() : basic();
    unavailable = false;
  } catch {
    unavailable = true;
    db = basic();
  }
}
function commit(change, msg = "Saved", pose = "", effect = "", reset = false) {
  let next = structuredClone(db);
  change(next);
  validate(next);
  if (next.tx.length) next.welcome = false;
  let prev = db;
  db = next;
  let unlocked = [];
  try {
    if (!reset) unlocked = award();
    check(
      localStorage.getItem(key()) === rawSaved,
      "Data changed in another tab. Refresh first.",
    );
    let raw = JSON.stringify(db);
    localStorage.setItem(key(), raw);
    rawSaved = raw;
    unavailable = false;
  } catch (e) {
    db = prev;
    throw e;
  }
  dlg.close();
  render();
  if (pose) react(pose, effect);
  toast(msg, pose);
  if (unlocked.length)
    setTimeout(
      () => {
        react("level-up", "confetti");
        toast(
          "Unlocked " +
            unlocked.join(", ") +
            " · +" +
            unlocked.length * 50 +
            " XP",
          "level-up",
        );
      },
      pose ? 2800 : 100,
    );
}
