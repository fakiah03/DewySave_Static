let calMonth = month();
function calendar(start = "1900-01-01", end = "9999-01-01") {
  let count = days(calMonth, month(calMonth, 1)),
    offset = (new Date(calMonth).getUTCDay() + 6) % 7;
  let items = Array.from({ length: count }, (_, i) => {
    let date = shift(calMonth, i),
      records = db.tx.filter((t) => t.date === date),
      n = total(records),
      deposits = records.filter((t) => t.type === "Deposit"),
      out = records.some((t) => t.type === "Withdrawal"),
      deadline = active().some((g) => g.end === date);
    return { date, n, deposits: total(deposits), out, deadline };
  });
  let max = Math.max(1, ...items.map((x) => x.deposits));
  return `<section class="panel calendar"><div class="row"><h2>Savings calendar</h2><div class="actions">${ib("Previous month", "prev", "chevron-left")}<b>${dateLabel(calMonth, { month: "long", year: "numeric" })}</b>${ib("Next month", "next", "chevron-right")}</div></div><div class="week">${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((n) => "<b>" + n + "</b>").join("")}${"<span></span>".repeat(offset)}
 ${items.map(({ date, n, deposits, out, deadline }, i) => `<button data-action="day:${date}" class="${date === today() ? "today" : ""}" style="background:${deposits ? "rgba(127,168,214," + (0.2 + (0.7 * deposits) / max) + ")" : "var(--white)"};opacity:${date < start || date > end ? 0.52 : 1}"><b>${i + 1}${out ? " <i>−</i>" : ""}${deadline ? " ★" : ""}</b><small>${deposits || out ? (db.hidden ? "•••" : decimal(n)) : ""}</small></button>`).join("")}</div><small>Blue intensity shows deposits · − Withdrawal · ★ Goal deadline · Daily net in ${db.currency}</small></section>`;
}
function day(date) {
  modal(
    dateLabel(date),
    active()
      .filter((g) => g.end === date)
      .map((g) => "<p>Due · " + esc(g.name) + "</p>")
      .join("") + txList(db.tx.filter((t) => t.date === date)),
  );
}
