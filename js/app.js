let page = "dashboard";
function render() {
  charts.forEach((c) => c.destroy());
  charts = [];
  document.body.classList.toggle("still", !db.anim);
  $("aside").innerHTML = sidebar();
  $("main").innerHTML = unavailable
    ? `<section class="panel"><h1>Storage unavailable</h1><p>Check browser storage permissions or restore a valid backup. Existing records have been left untouched.</p><input hidden type="file" id="file">${btn("Restore backup", "import", "primary")}${btn("Reset", "reset", "danger")}</section>`
    : header() + pages[page][2]();
  if ($("#filters")) {
    $("#filters").oninput = refreshList;
    $("#filters").onsubmit = (e) => e.preventDefault();
    refreshList();
  }
  if ($("#prefs")) $("#prefs").onsubmit = preferences;
  icons();
  drawCharts();
}
function go(k) {
  dlg.close();
  page = k;
  render();
  window.scrollTo(0, 0);
  $("h1").tabIndex = -1;
  $("h1").focus({ preventScroll: true });
}
function alerts() {
  modal(
    "Notifications",
    db.remind
      ? (db.tx.some((t) => t.date === today() && t.type === "Deposit")
          ? "<p>You saved today. Well done!</p>"
          : "<p>Ready to put a little aside today?</p>" +
            btn("Add Money", "add", "primary", "plus")) +
          "<h3>Upcoming deadlines</h3>" +
          deadlines()
      : "<p>Reminders are turned off in Settings.</p>",
  );
}
const actions = {
  nav: go,
  more: () =>
    modal(
      "Menu",
      "<nav>" +
        Object.keys(pages)
          .map((k) => navItem(k))
          .join("") +
        "</nav>",
    ),
  close: () => dlg.close(),
  hide: () =>
    commit((d) => (d.hidden = !d.hidden), "Balance visibility updated"),
  alerts,
  start: () => onboarding(),
  skip: () => commit((d) => (d.welcome = false), "Welcome to DewySave!"),
  motivate,
  goal: goalForm,
  details,
  delGoal: deleteGoal,
  archive: (id) =>
    commit((d) => {
      let g = d.goals.find((x) => x.id === id);
      g.archived = !g.archived;
    }, "Archive updated"),
  add: (id) => transaction("Deposit", id),
  withdraw: () => transaction("Withdrawal"),
  edit: (id) => transaction(undefined, undefined, id),
  delete: deleteTx,
  clear: () => {
    filters = {};
    render();
  },
  csv,
  custom,
  cell,
  calendar: () => {
    calMonth = month();
    go("analytics");
    $(".calendar").scrollIntoView();
  },
  prev: () => {
    if (calMonth > "1900-01-01") {
      calMonth = month(calMonth, -1);
      render();
    }
  },
  next: () => {
    if (calMonth < "9998-12-01") {
      calMonth = month(calMonth, 1);
      render();
    }
  },
  day,
  range: changeRange,
  backup: () =>
    download(".json", JSON.stringify(db, null, 2), "application/json"),
  import: () => $("#file").click(),
  demo: () => {
    demo = !demo;
    filters = {};
    chosen = "seven";
    period = "This Month";
    calMonth = month();
    loadData();
    if (demo && !rawSaved) award();
    go("dashboard");
  },
  reset: () =>
    confirmAction(
      "Reset all data?",
      `Delete all records, badges and preferences in ${demo ? "demo" : "personal"} mode? This cannot be undone.`,
      () => {
        filters = {};
        chosen = "seven";
        period = "This Month";
        commit((d) => Object.assign(d, basic()), "Data reset", "", "", true);
        go("dashboard");
      },
      "Reset all data",
    ),
};
document.addEventListener("click", (e) => {
  let b = e.target.closest("[data-action]");
  if (!b) return;
  let [action, ...args] = b.dataset.action.split(":");
  try {
    actions[action](...args);
  } catch (err) {
    if (dlg.open) $(".error").textContent = err.message;
    else toast(err.message);
  }
});
document.addEventListener("change", (e) => {
  let el = e.target;
  if (el.id === "file") {
    importFile(el.files[0]);
    el.value = "";
  }
  if (el.name === "plan") {
    chosen = el.value;
    render();
  }
  if (el.name === "span") {
    span = +el.value;
    render();
  }
  if (el.name === "period") {
    if (el.value === "Custom Date Range") {
      el.value = period;
      changeRange();
    } else {
      period = el.value;
      calMonth = month();
      render();
    }
  }
});
let currentDay = today();
setInterval(() => {
  if (currentDay !== today() && !dlg.open) {
    currentDay = today();
    render();
  }
}, 30000);
loadData();
render();
