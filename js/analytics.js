let charts = [],
  period = "This Month",
  customRange = [month(), today()],
  span = 6;
function range() {
  let end = today(),
    start = {
      "This Week": shift(end, -((localNow().getUTCDay() + 6) % 7)),
      "This Month": month(),
      "Last 3 Months": month(end, -2),
      "This Year": end.slice(0, 4) + "-01-01",
      "All Time": db.tx[0]?.date || end,
    }[period];
  return start ? [start, end] : customRange;
}
function plot(id, type, labels, sets) {
  let el = $("#" + id);
  if (!el || db.hidden) return;
  let ring = type === "doughnut";
  Chart.defaults.font.family = "Nunito, sans-serif";
  Chart.defaults.color = "#18365D";
  charts.push(
    new Chart(el, {
      type,
      data: { labels, datasets: sets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation:
          db.anim && !matchMedia("(prefers-reduced-motion: reduce)").matches
            ? { duration: 450 }
            : false,
        interaction: { mode: ring ? "nearest" : "index", intersect: false },
        plugins: {
          legend: {
            display: type !== "line",
            position: "bottom",
            labels: {
              usePointStyle: true,
              boxHeight: 8,
              padding: 16,
              font: { size: 13, weight: 700 },
            },
          },
          tooltip: {
            callbacks: {
              label: (c) =>
                c.dataset.label + " " + money(Math.round(c.raw * 100)),
            },
          },
        },
        scales: ring
          ? {}
          : {
              x: {
                grid: { display: false },
                ticks: { maxTicksLimit: 7, maxRotation: 0 },
              },
              y: {
                beginAtZero: true,
                suggestedMax: sets.every((s) => s.data.every((n) => !n))
                  ? 100
                  : undefined,
                border: { display: false },
                grid: { color: "#A8C6E744" },
                ticks: {
                  maxTicksLimit: 6,
                  callback: (v) =>
                    db.currency +
                    " " +
                    v.toLocaleString("en", { notation: "compact" }),
                },
              },
            },
      },
    }),
  );
}
const canvas = (id, title) =>
  `<div class="plot">${db.hidden ? "<p>Balances hidden</p>" : `<canvas role="img" aria-label="${title}" id="${id}"></canvas>`}</div>`;
function monthsBetween(a, b) {
  let list = [];
  for (let m = month(a); m <= b; m = month(m, 1)) list.push(m);
  return list;
}
function monthlyChart(records, months) {
  plot(
    "monthly",
    "bar",
    months.map((m) =>
      dateLabel(m, {
        month: "short",
        ...(months.length > 12 ? { year: "2-digit" } : {}),
      }),
    ),
    types
      .slice(0, 2)
      .map((type, i) => ({
        label: type + "s",
        backgroundColor: i ? "#FFE08A" : "#7FA8D6",
        data: months.map(
          (m) =>
            sum(
              records
                .filter((t) => month(t.date) === m && t.type === type)
                .map((t) => t.amount),
            ) / 100,
        ),
        borderRadius: 6,
        maxBarThickness: 21,
      })),
  );
}
function analytics() {
  let [a, b] = range(),
    list = db.tx.filter((t) => t.date >= a && t.date <= b),
    n = days(a, b) + 1,
    avg = total(list) / n,
    streak = streaks(list),
    months = monthsBetween(a, b),
    values = months.map((m) => total(list.filter((t) => month(t.date) === m))),
    best = values.indexOf(Math.max(...values)),
    highest = list.reduce(
      (max, t) => (t.type === "Deposit" ? Math.max(max, t.amount) : max),
      0,
    );
  let delta =
    values.at(-1) -
    (values.at(-2) ??
      total(db.tx.filter((t) => month(t.date) === month(a, -1))));
  let stats = {
    "Average daily net": money(Math.round(avg)),
    "Best month":
      values[best] > 0
        ? dateLabel(months[best], { month: "short", year: "numeric" })
        : "—",
    "Highest deposit": money(highest),
    "Current streak": streak.current + " days",
    "Longest streak": streak.longest + " days",
    "Latest vs prior month": money(delta),
  };
  let insight = !list.length
    ? "Record a deposit to see your trends."
    : avg <= 0
      ? "Withdrawals match or exceed deposits in this period."
      : avg * 30 >= db.target
        ? "At this pace, 30 days of savings would meet your monthly target."
        : "At this pace, saving " +
          money(Math.ceil((db.target - avg * 30) / 30)) +
          " more per day would cover your monthly target in 30 days.";
  return `<section class="panel"><div class="row"><div>${select("Date range", "period", opts(["This Week", "This Month", "Last 3 Months", "This Year", "All Time", "Custom Date Range"]), period)}<p>${dateLabel(a)} – ${dateLabel(b)}</p>${period === "Custom Date Range" ? btn("Change dates", "range", "soft") : ""}</div>${sticker("progress", "thumb")}</div><b>${insight}</b></section>
 <div class="stats six">${Object.entries(stats)
   .map(
     ([k, v]) =>
       `<article class="panel"><small>${k}</small><h3>${v}</h3></article>`,
   )
   .join("")}</div>
 <div class="grid">${Object.entries({
   growth: "Savings growth",
   monthly: "Deposits & withdrawals",
   ring: "Savings distribution",
 })
   .map(
     ([id, label]) =>
       `<section class="panel"><h2>${label}</h2>${id === "ring" && !total(db.tx.filter((t) => t.date <= b)) ? "<p>No balance at period end.</p>" : canvas(id, label)}</section>`,
   )
   .join("")}
 <section class="panel"><h2>Estimated goal completion</h2><p>Based on each goal’s daily net change in this period.</p>${
   active()
     .map((g) => {
       let rate =
           sum(
             list.map((t) =>
               t.goal === g.id
                 ? t.type === "Deposit"
                   ? t.amount
                   : -t.amount
                 : t.to === g.id
                   ? t.amount
                   : 0,
             ),
           ) / n,
         wait = Math.ceil((g.target - balance(g.id)) / rate);
       return `<div class="line row">${esc(g.name)}<b>${rate > 0 && wait < 2900000 ? dateLabel(shift(today(), wait)) : "More savings needed"}</b></div>`;
     })
     .join("") || "No active goals."
 }</section></div>${calendar(a, b)}`;
}
function drawCharts() {
  if (page === "dashboard") {
    monthlyChart(db.tx, monthsBetween(month(today(), 1 - span), today()));
    return;
  }
  if (page !== "analytics" || db.hidden) return;
  let [a, b] = range(),
    records = db.tx.filter((t) => t.date <= b),
    list = records.filter((t) => t.date >= a);
  monthlyChart(list, monthsBetween(a, b));
  let dates = unique([a, ...list.map((t) => t.date), b]),
    i = 0,
    v = 0;
  let amounts = dates.map((d) => {
    while (i < records.length && records[i].date <= d) v += net(records[i++]);
    return v / 100;
  });
  plot(
    "growth",
    "line",
    dates.map((d) =>
      dateLabel(d, {
        day: "numeric",
        month: "short",
        ...(days(a, b) > 365 ? { year: "2-digit" } : {}),
      }),
    ),
    [
      {
        label: "Savings",
        data: amounts,
        tension: 0.2,
        fill: true,
        backgroundColor: "#A8C6E744",
        borderColor: "#7FA8D6",
      },
    ],
  );
  let entries = Object.entries(balances(records)).filter(([, n]) => n);
  plot(
    "ring",
    "doughnut",
    entries.map(([id]) => goalName(id)),
    [
      {
        label: "Balance",
        data: entries.map(([, v]) => v / 100),
        backgroundColor: colors,
      },
    ],
  );
}
function changeRange() {
  modal(
    "Custom date range",
    field(
      "From",
      "from",
      customRange[0],
      "date",
      'required min="1900-01-01" max="' + today() + '"',
    ) +
      field(
        "Until",
        "to",
        customRange[1],
        "date",
        'required max="' + today() + '"',
      ),
    "Apply",
    (v) => {
      check(v.from <= v.to, "Check the date range.");
      customRange = [v.from, v.to];
      period = "Custom Date Range";
      calMonth = month(v.to);
      dlg.close();
      render();
    },
  );
}
