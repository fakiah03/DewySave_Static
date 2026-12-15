const types = ["Deposit", "Withdrawal", "Transfer"];
const deposit = (goal, amount, date = today(), category = "Savings") => ({
  id: uid(),
  type: "Deposit",
  goal,
  amount,
  date,
  category,
  notes: "",
  to: "",
});
const goalOptions = (allGoals = false) => ({
  general: "General Savings",
  ...Object.fromEntries(
    db.goals.filter((g) => allGoals || !g.archived).map((g) => [g.id, g.name]),
  ),
});
const txBy = (id) => db.tx.find((t) => t.id === id);
function transaction(type = "Deposit", goal = "general", id) {
  let t = txBy(id) || { ...deposit(goal, 0), type };
  modal(
    id
      ? "Edit transaction"
      : type === "Withdrawal"
        ? "Withdraw money"
        : "Add money",
    `${select("Type", "type", opts(types), t.type)}${amount("Amount", "amount", t.amount ? decimal(t.amount) : "")}${select("Savings goal", "goal", goalOptions(!!id), t.goal)}<small id="available"></small><div id="destination"></div>
 ${field("Transaction date", "date", t.date, "date", 'required min="1900-01-01" max="' + today() + '"')}${field("Category", "category", t.category)}${field("Notes", "notes", t.notes, "text", "")}
 ${t.cell ? "<small>Changing the amount or type will unlink this challenge cell.</small>" : ""}${id ? btn("Delete transaction", "delete:" + id, "danger", "trash-2") : ""}`,
    "Save transaction",
    (v) => {
      let item = { ...t, ...v, amount: sen(v.amount), to: v.to || "" };
      if (item.type === "Transfer")
        check(
          item.to && item.to !== item.goal,
          "Create or select a different goal for the transfer.",
        );
      if (t.cell && (item.type !== "Deposit" || item.amount !== t.amount))
        delete item.cell;
      let d = structuredClone(db);
      if (id) d.tx[d.tx.findIndex((x) => x.id === id)] = item;
      else d.tx.push(item);
      validate(d);
      let target = item.to || item.goal;
      let r =
        item.type === "Withdrawal"
          ? ["surprised", ""]
          : reaction(d, target, balance(target));
      commit(
        (next) => (next.tx = d.tx),
        id
          ? "Transaction updated"
          : item.type === "Withdrawal"
            ? "Withdrawal recorded. Take it one step at a time."
            : item.type + " recorded",
        ...r,
      );
    },
  );
  function update() {
    let from = $("dialog [name=goal]").value,
      options = goalOptions(!!id);
    delete options[from];
    $("#available").textContent = "Available · " + money(balance(from));
    $("#destination").innerHTML =
      $("dialog [name=type]").value === "Transfer"
        ? Object.keys(options).length
          ? select("To goal", "to", options, t.to)
          : "Create a savings goal before transferring."
        : "";
  }
  $("dialog [name=type]").onchange = $("dialog [name=goal]").onchange = update;
  update();
}
function deleteTx(id) {
  let t = txBy(id);
  confirmAction(
    t.cell ? "Undo challenge deposit?" : "Delete transaction?",
    `Remove this ${money(t.amount)} ${t.type.toLowerCase()} and recalculate balances?`,
    () =>
      commit(
        (d) => (d.tx = d.tx.filter((x) => x.id !== id)),
        "Transaction removed",
      ),
    "Remove",
  );
}
function txList(list) {
  return (
    list
      .map(
        (t) =>
          `<button class="tx row" data-action="edit:${t.id}"><span class="tile ${t.type}">${icon(["plus", "minus", "repeat-2"][types.indexOf(t.type)])}</span><span class="grow"><b>${esc(goalName(t.goal) + (t.to ? " → " + goalName(t.to) : ""))}</b><small>${dateLabel(t.date)} · ${esc(t.category)}</small></span><span><b>${t.type === "Deposit" ? "+" : t.type === "Withdrawal" ? "−" : ""}${money(t.amount)}</b><small>${t.type}</small></span></button>`,
      )
      .join("") || '<p class="empty">No transactions here yet.</p>'
  );
}
let filters = {};
function transactions() {
  let f = filters;
  return `<section class="panel"><div class="actions">${btn("Add transaction", "add", "primary", "plus")}${btn("Export CSV", "csv", "soft", "download")}${btn("Clear filters", "clear", "plain")}</div>
 <form id="filters" class="filters">${field("Search", "q", f.q, "search", "")}${select("Goal", "goal", { "": "All goals", ...goalOptions(true) }, f.goal)}${select("Type", "type", { "": "All types", ...opts(types) }, f.type)}${field("From", "from", f.from, "date", "")}${field("Until", "until", f.until, "date", "")}${select("Sort", "sort", opts(["Newest", "Oldest", "Highest", "Lowest"]), f.sort)}</form><div id="results"></div></section>`;
}
function filtered() {
  let f = filters,
    a = db.tx.filter(
      (t) =>
        (!f.type || f.type === t.type) &&
        (!f.goal || [t.goal, t.to].includes(f.goal)) &&
        (!f.from || t.date >= f.from) &&
        (!f.until || t.date <= f.until) &&
        [
          goalName(t.goal),
          t.to && goalName(t.to),
          t.category,
          t.notes,
          t.type,
          decimal(t.amount),
          t.date,
        ]
          .join(" ")
          .toLowerCase()
          .includes((f.q || "").toLowerCase()),
    );
  return f.sort === "Highest"
    ? a.sort((x, y) => y.amount - x.amount)
    : f.sort === "Lowest"
      ? a.sort((x, y) => x.amount - y.amount)
      : f.sort === "Oldest"
        ? a
        : a.reverse();
}
function refreshList() {
  filters = Object.fromEntries(new FormData($("#filters")));
  $("#results").innerHTML =
    filters.from > filters.until && filters.until
      ? "<p>Check your date range.</p>"
      : txList(filtered());
  icons();
}
function csv() {
  let rows = [
    [
      "Date",
      "Type",
      "Amount",
      "Currency",
      "Goal",
      "Destination",
      "Category",
      "Notes",
    ],
    ...(page === "transactions" ? filtered() : db.tx).map((t) => [
      t.date,
      t.type,
      decimal(t.amount),
      db.currency,
      goalName(t.goal),
      t.to && goalName(t.to),
      t.category,
      t.notes,
    ]),
  ];
  const quote = (v) =>
    '"' + (/^[\s=+@-]/.test(v) ? "'" : "") + v.replaceAll('"', '""') + '"';
  download(
    ".csv",
    "\uFEFF" + rows.map((r) => r.map(quote).join(",")).join("\r\n"),
    "text/csv",
  );
}
