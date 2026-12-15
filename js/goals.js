const goalBy = (id) => db.goals.find((g) => g.id === id);
const active = () =>
  db.goals
    .filter((g) => !g.archived && balance(g.id) < g.target)
    .sort((a, b) => a.end.localeCompare(b.end));
const due = () => active().filter((g) => days(today(), g.end) <= 7);
function makeGoal(name, target) {
  return {
    name,
    target,
    id: uid(),
    icon: "piggy-bank",
    start: today(),
    end: shift(today(), 90),
    category: "Personal",
    priority: "Medium",
    notes: "",
    color: colors[0],
    archived: false,
  };
}
function goalForm(id) {
  let g = goalBy(id) || makeGoal("", 0);
  modal(
    id ? "Edit goal" : "New savings goal",
    `${field("Goal name", "name", g.name)}<div class="pair">${amount("Target", "target", g.target ? decimal(g.target) : "")}${id ? "" : amount("Initial savings", "initial", "0", "0")}${field("Start date", "start", g.start, "date", 'required min="1900-01-01" max="9998-12-31"')}${field("Target date", "end", g.end, "date", 'required min="1900-01-01" max="9998-12-31"')}${field("Category", "category", g.category)}${select("Priority", "priority", opts(["High", "Medium", "Low"]), g.priority)}</div>
 <fieldset><legend>Icon</legend>${symbols.map((n) => `<label title="${n}"><input aria-label="${n}" type="radio" name="icon" value="${n}" ${n === g.icon ? "checked" : ""}><span>${icon(n)}</span></label>`).join("")}</fieldset>
 <fieldset><legend>Accent</legend>${colors.map((n, i) => `<label><input type="radio" name="color" value="${n}" aria-label="${["Blue", "Yellow", "Pink", "Green", "Morning breeze", "Buttercup"][i]}" ${n === g.color ? "checked" : ""}><span style="background:${n}"></span></label>`).join("")}</fieldset>
 ${field("Notes", "notes", g.notes, "text", "")}`,
    id ? "Save changes" : "Create goal",
    (v) => {
      let { initial, ...fields } = v;
      let updated = {
        ...g,
        ...fields,
        name: v.name.trim(),
        target: sen(v.target),
      };
      check(v.start <= v.end, "Target date must follow the start date.");
      check(
        !sen(initial) || v.start <= today(),
        "Initial savings need a start date of today or earlier.",
      );
      commit(
        (d) => {
          d.welcome = false;
          if (id)
            Object.assign(
              d.goals.find((x) => x.id === id),
              updated,
            );
          else d.goals.push(updated);
          if (sen(initial))
            d.tx.push(deposit(g.id, sen(initial), v.start, "Initial savings"));
        },
        id ? "Goal updated" : "Goal created",
        sen(initial) >= updated.target ? "celebration" : "happy",
        sen(initial) ? "coins" : "spark",
      );
    },
  );
}
function jar(p) {
  return `<div class="jar" aria-hidden="true"><div style="height:${p}%"></div><span>♡</span></div>`;
}
function goalCard(g, compact = false) {
  let v = balance(g.id),
    p = percent(v, g.target),
    left = Math.max(0, g.target - v),
    n = days(today(), g.end),
    count = days(g.start > today() ? g.start : today(), g.end) + 1;
  let pace = (k) =>
    money(Math.min(left, Math.ceil((left * k) / Math.max(1, count))));
  return `<article class="goal ${compact ? "mini" : "panel"}"><div class="row"><span class="tile" style="background:${g.color}88">${icon(g.icon, 24)}</span><div class="grow"><h3>${esc(g.name)}</h3><small>${p === 100 ? "Completed" : n < 0 ? "Overdue by " + -n + " days" : n === 0 ? "Due today" : n + " days left"}</small></div>${compact ? ib("View details", "details:" + g.id, "chevron-right") : jar(p)}</div>
 <div class="row"><b>${money(v)} <small>/ ${money(g.target)}</small></b><b>${p}%</b></div>${bar(p, g.color)}
 ${
   compact
     ? ""
     : `<p>${money(left)} remaining · ${dateLabel(g.end)}</p>${left && n >= 0 ? `<div class="paces">${["Daily", "Weekly", "Monthly"].map((s, i) => `<div><small>${s}</small><b>${pace([1, 7, 30][i])}</b></div>`).join("")}</div>` : ""}
 <div class="actions">${!g.archived ? btn("Add Money", "add:" + g.id, "primary", "plus") : ""}${btn("View Details", "details:" + g.id, "soft")}${ib("Edit", "goal:" + g.id, "pencil")}${ib("Delete", "delGoal:" + g.id, "trash-2")}${p === 100 ? btn(g.archived ? "Restore" : "Archive", "archive:" + g.id, "soft") : ""}</div>`
 }</article>`;
}
function details(id) {
  let g = goalBy(id);
  modal(
    g.name,
    goalCard(g).replace(btn("View Details", "details:" + id, "soft"), "") +
      `<p>${esc(g.category)} · ${g.priority} priority · Started ${dateLabel(g.start)}</p><p>${esc(g.notes)}</p>` +
      txList(db.tx.filter((t) => t.goal === id || t.to === id).reverse()),
  );
}
function deleteGoal(id) {
  confirmAction(
    "Delete goal?",
    "Its history and savings will move to General Savings. Transfers to or from General Savings will be removed.",
    () =>
      commit((d) => {
        d.goals = d.goals.filter((g) => g.id !== id);
        d.tx = d.tx.filter((t) => {
          if (t.goal === id) t.goal = "general";
          if (t.to === id) t.to = "general";
          return t.to !== t.goal;
        });
      }, "Goal deleted"),
    "Delete goal",
  );
}
function emptyGoals() {
  return `<div class="empty">${sticker("saving")}<h3>What are you saving for?</h3><p>Create your first goal and watch it grow.</p>${btn("New Goal", "goal", "soft", "plus")}</div>`;
}
function goals() {
  return `<div class="row panel"><div><h3>General Savings</h3><strong>${money(balance("general"))}</strong></div>${btn("New Goal", "goal", "primary", "plus")}</div><div class="grid">${
    db.goals
      .filter((g) => !g.archived)
      .map((g) => goalCard(g))
      .join("") || '<section class="panel">' + emptyGoals() + "</section>"
  }</div>${
    db.goals.some((g) => g.archived)
      ? '<h2>Archived</h2><div class="grid">' +
        db.goals
          .filter((g) => g.archived)
          .map((g) => goalCard(g))
          .join("") +
        "</div>"
      : ""
  }`;
}
