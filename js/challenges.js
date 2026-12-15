function challenges(d) {
  return [
    ["seven", "7-Day Savings Challenge", 7, 0],
    ["thirty", "30-Day Savings Challenge", 30, 0],
    ["year", "52-Week Savings Challenge", 52, 0],
    ["one", "RM1 Daily Challenge", 30, 100],
    ["five", "RM5 Daily Challenge", 30, 500],
    ["grand", "RM1,000 Savings Challenge", 40, 2500],
  ]
    .map(([id, name, count, amount]) => ({
      id,
      name: name.replace("RM", d.currency),
      count,
      amount,
    }))
    .concat(d.custom);
}
const cellAmount = (c, i) => c.amount || 100 * (i + 1);
const cells = (c) => db.tx.filter((t) => t.cell?.startsWith(c.id + ":"));
const done = (c) => cells(c).length;
let chosen = "seven";
function challengePage() {
  let plans = challenges(db),
    c = plans.find((x) => x.id === chosen) || plans[0],
    filled = cells(c),
    values = Array.from({ length: c.count }, (_, i) => cellAmount(c, i));
  return `<section class="panel"><div class="actions">${select("Choose a challenge", "plan", Object.fromEntries(plans.map((x) => [x.id, x.name])), c.id)}${btn("Custom Savings Challenge", "custom", "primary", "plus")}</div><div class="row"><div><h2>${esc(c.name)}</h2><p>${filled.length} / ${c.count} completed · ${money(total(filled))} of ${money(sum(values))}</p></div>${sticker("approve", "thumb")}</div>${bar(percent(filled.length, c.count))}
 <p>Select an amount to save. Select a ticked cell to undo its deposit.</p>
 <div class="cells">${values
   .map((v, i) => {
     let hit = filled.find((t) => t.cell === c.id + ":" + i);
     return btn(
       `<small>${c.id === "year" ? "Week" : c.id === "grand" || db.custom.includes(c) ? "Cell" : "Day"} ${i + 1}</small>${hit ? "✓ " : ""}${db.currency} ${v / 100}`,
       "cell:" + c.id + ":" + i,
       hit ? "filled" : "soft",
     );
   })
   .join("")}</div></section>`;
}
function cell(id, i) {
  let c = challenges(db).find((c) => c.id === id),
    key = id + ":" + i,
    t = db.tx.find((t) => t.cell === key),
    n = cellAmount(c, +i);
  if (t) return deleteTx(t.id);
  modal(
    "Save " + money(n, false) + "?",
    `<p>${esc(c.name)} · Cell ${+i + 1}</p>${select("Savings goal", "goal", goalOptions())}`,
    "Confirm deposit",
    (v) => {
      let item = { ...deposit(v.goal, n, today(), c.name), cell: key },
        d = structuredClone(db);
      d.tx.push(item);
      check(!db.tx.some((t) => t.cell === key), "Already saved.");
      commit(
        (next) => next.tx.push(item),
        "Challenge deposit recorded",
        ...reaction(d, v.goal, balance(v.goal)),
      );
    },
  );
}
function custom() {
  modal(
    "Custom Savings Challenge",
    field("Challenge name", "name") +
      amount("Amount per cell", "amount") +
      field(
        "Number of cells",
        "count",
        10,
        "number",
        'required min="1" max="366" step="1"',
      ),
    "Create challenge",
    (v) => {
      let c = { ...v, id: uid(), amount: sen(v.amount), count: +v.count };
      chosen = c.id;
      commit((d) => d.custom.push(c), "Challenge created");
    },
  );
}
