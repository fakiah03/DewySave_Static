const pages = {
  dashboard: ["Dashboard", "layout-dashboard", dashboard],
  goals: ["My Savings", "piggy-bank", goals],
  transactions: ["Transactions", "arrow-left-right", transactions],
  challenges: ["Savings Challenge", "calendar-check", challengePage],
  analytics: ["Analytics", "chart-column", analytics],
  achievements: ["Achievements", "trophy", achievements],
  settings: ["Settings", "settings", settings],
};
function navItem(k, short = false) {
  let [title, ico] = pages[k];
  return btn(
    short
      ? {
          dashboard: "Home",
          goals: "Savings",
          transactions: "Activity",
          analytics: "Stats",
        }[k] || title
      : title,
    "nav:" + k,
    page === k ? "selected" : "",
    ico,
    page === k ? 'aria-current="page"' : "",
  );
}
function sidebar() {
  return `<div class="brand">${sticker("default")}DewySave</div><nav>${Object.keys(
    pages,
  )
    .map((k) => navItem(k))
    .join("")}</nav>
 <div class="spacer"></div><div class="journal">${sticker("sleepy")}<b>Daily Motivation</b><div>${esc(messages()[+today().slice(-2) % 6])}</div></div>
 <button class="profile" data-action="nav:settings"><span>${sticker(db.avatar)}</span><div class="grow">${esc(db.name)}<small>Level ${level()} · ${db.badges.length * 50} XP</small></div>${icon("chevron-right", 16)}</button>
 <div class="bottom">${navItem("dashboard", true)}${navItem("goals", true)}${ib("Add Money", "add", "plus", "primary fab")}${navItem("transactions", true)}${btn("More", "more", "", "menu")}</div>`;
}
function header() {
  let h = localNow().getUTCHours(),
    home = page === "dashboard";
  return `${demo ? `<div class="demo row">Demo mode · Sample data ${btn("Exit demo", "demo", "soft")}</div>` : ""}
 <header class="row"><div><h1>${home ? `Good ${h < 12 ? "morning" : h < 18 ? "afternoon" : "evening"}, ${esc(db.name)}! <span class="sun">☀️</span>` : pages[page][0]}</h1>${home ? "<p>Let’s grow your savings together.</p>" : ""}</div>
 <div class="tools">${btn(dateLabel(today(), { weekday: "short", day: "numeric", month: "short", year: "numeric" }), "calendar", "date", "calendar-days")}${ib("Notifications", "alerts", "bell", db.remind && (due().length || !db.tx.some((t) => t.date === today() && t.type === "Deposit")) ? "dot" : "")}</div></header>`;
}
function greetingBubble() {
  return db.welcome
    ? "Hi! I’m Dewy, your little savings buddy!"
    : idle() === "sleepy"
      ? "Ready to save a little today?"
      : idle() === "reminder"
        ? "Let’s check your goal dates!"
        : messages()[0];
}
function hero() {
  let saved = total(db.tx.filter((t) => t.date >= month())),
    pct = percent(Math.max(0, saved), db.target);
  return `<section class="hero"><div class="sky"></div><div class="clouds"></div>
 <div class="overview"><div class="actions">Total Savings ${ib(db.hidden ? "Show balance" : "Hide balance", "hide", db.hidden ? "eye-off" : "eye")}</div><div class="balance @{money(total()).length>10?'long':''}">${money(total())}</div>
 <div class="row"><b>Monthly goal</b><b>${pct}%</b></div>${bar(pct, "var(--sun)")}<div class="caption">${money(saved)} of ${money(db.target)} saved this month</div>
 <div class="actions">${btn("Add Money", "add", "primary", "plus")}${btn("Withdraw", "withdraw", "white", "minus")}</div></div>
 <div class="scene"><div class="speech"><div id="words">${esc(greetingBubble())}</div>${db.welcome ? `<div>${btn("Get started", "start")}${btn("Skip", "skip")}</div>` : "<span>♡</span>"}</div>
 <div class="doodles" aria-hidden="true"><i class="coin">$</i><i class="coin">$</i><i class="coin">$</i><b>✦</b><b>✦</b><b>✦</b><b>✦</b><b>✦</b>
 <svg viewBox="0 0 200 100"><path d="M0 47 Q24 99 68 64 C122 19 75 7 73 43 S125 97 190 17" fill="none" stroke="#FFFEFC" stroke-width="3" stroke-dasharray="6 9" stroke-linecap="round"/></svg></div>
 ${btn(sticker(idle()), "motivate", "buddy", "", 'aria-label="Talk to Dewy"')}</div></section>`;
}
function summary() {
  let count = streaks().current;
  return `<div class="stats">${[
    ["Total Savings", money(total()), "wallet", "#A8C6E7"],
    [
      "Saved This Month",
      money(total(db.tx.filter((t) => t.date >= month()))),
      "piggy-bank",
      "#FFD8D2",
    ],
    ["Active Goals", active().length, "target", "#DCECC1"],
    [
      "Saving Streak",
      count + (count === 1 ? " day" : " days"),
      "flame",
      "#FFE08A",
    ],
  ]
    .map(
      ([label, value, ico, c]) =>
        `<article class="panel stat"><div style="--tint:${c}">${icon(ico, 29)}<i>✦</i></div><div><small>${label}</small><strong>${value}</strong></div></article>`,
    )
    .join("")}</div>`;
}
const heading = (title, ico, extra = "") =>
  `<div class="row heading"><h2>${icon(ico, 22)}${title}</h2>${extra}</div>`;
function deadlines() {
  return (
    active()
      .slice(0, 5)
      .map((g) =>
        btn(
          esc(g.name) +
            "<small>" +
            dateLabel(g.end) +
            (g.end < today() ? " · Overdue" : "") +
            "</small>",
          "details:" + g.id,
          "line row",
          "calendar-days",
        ),
      )
      .join("") || "<p>No deadlines yet.</p>"
  );
}
function dashboard() {
  return `${hero()}${summary()}<div class="grid dashboard">
 <section class="panel">${heading("My Savings Goals", "target", db.goals.length ? btn("View all", "nav:goals", "link") : "")}${
   db.goals.length
     ? db.goals
         .filter((g) => !g.archived)
         .slice(0, 3)
         .map((g) => goalCard(g, true))
         .join("") || "<p>All goals archived.</p>"
     : emptyGoals()
 }</section>
 <section class="panel">${heading("Monthly Savings Overview", "chart-column", select("", "span", { 3: "3 months", 6: "6 months", 12: "12 months" }, String(span)).replace("<select", '<select aria-label="Months"'))}${canvas("monthly", "Monthly deposits and withdrawals")}</section>
 <section class="panel">${heading("Recent Transactions", "arrow-left-right", btn("View all", "nav:transactions", "link"))}${txList(db.tx.slice(-4).reverse())}</section>
 <section class="panel">${heading("Upcoming Deadlines", "calendar-days", btn("Calendar", "calendar", "link"))}${deadlines()}</section>
 <section class="panel">${heading("Latest Achievements", "trophy", btn("View all", "nav:achievements", "link"))}${db.badges.length ? badges(db.badges.slice(-3).reverse()) : "<p>Make your first deposit to earn First Coin.</p>"}</section>
 <section class="panel motivation">${sticker("idea", "thumb")}<h2>Daily Motivation</h2><p>${esc(messages()[+today().slice(-2) % 6])}</p></section></div>`;
}
