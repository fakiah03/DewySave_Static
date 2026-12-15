const thresholds = [1, 1000, 10000, 50000, 100000, 500000, 1000000];
const badgeNames = [
  "First Coin",
  ...thresholds
    .slice(1)
    .map((n) => "First RM" + (n / 100).toLocaleString("en-US")),
  "7-Day Streak",
  "30-Day Streak",
  "First Goal Completed",
  "Challenge Master",
  "Consistent Saver",
];
function streaks(records = db.tx) {
  let dates = unique(
      records.filter((t) => t.type === "Deposit").map((t) => t.date),
    ),
    longest = 0,
    current = 0,
    last;
  for (let date of dates) {
    current = last && days(last, date) === 1 ? current + 1 : 1;
    longest = Math.max(current, longest);
    last = date;
  }
  return { current: last && days(last, today()) <= 1 ? current : 0, longest };
}
function award() {
  let { longest } = streaks(),
    b = balances(db.tx),
    months = unique(
      db.tx.filter((t) => t.type === "Deposit").map((t) => month(t.date)),
    );
  let flags = [
    ...thresholds.map((n) => total() >= n),
    longest >= 7,
    longest >= 30,
    db.goals.some((g) => b[g.id] >= g.target),
    challenges(db).some((c) => done(c) === c.count),
    months.some(
      (m) => months.includes(month(m, 1)) && months.includes(month(m, 2)),
    ),
  ];
  let earned = badgeNames.filter((n, i) => flags[i] && !db.badges.includes(n));
  db.badges.push(...earned);
  return earned;
}
const level = () => 1 + Math.floor(db.badges.length / 3);
function badges(list) {
  return `<div class="badges">${list
    .map((n) => {
      let i = badgeNames.indexOf(n),
        won = db.badges.includes(n);
      return `<div class="badge ${won ? "" : "locked"}" style="background:${colors[i % 6]}55">${sticker(["saving", "default", "happy", "love", "laughing", "celebration", "level-up", "approve", "reminder", "progress", "celebration", "idea"][i])}<b>${esc(n.replace("RM", db.currency))}</b><small>${won ? "✓ 50 XP" : icon("lock", 14) + " " + (i === 11 ? "Deposit 3 months in a row" : i === 10 ? "Finish a challenge" : i === 9 ? "Reach a goal" : i >= 7 ? "Save on consecutive days" : "Reach this balance")}</small></div>`;
    })
    .join("")}</div>`;
}
function achievements() {
  return `<section class="panel"><h2>Level ${level()} · ${db.badges.length * 50} XP</h2><p>${db.badges.length} of 12 stickers collected · 50 XP per sticker</p>${bar(db.badges.length === 12 ? 100 : ((db.badges.length % 3) * 100) / 3)}</section><section class="panel"><h2>Trophy collection</h2>${badges(badgeNames)}</section>`;
}
