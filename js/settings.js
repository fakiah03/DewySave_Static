function settings() {
  return `<div class="grid"><form class="panel" id="prefs"><h2>Profile & preferences</h2>${field("Display name", "name", db.name)}<fieldset><legend>Profile avatar</legend>${poses
    .slice(0, 10)
    .map(
      (p) =>
        `<label><input type="radio" name="avatar" aria-label="${p}" value="${p}" ${p === db.avatar ? "checked" : ""}><span>${sticker(p)}</span></label>`,
    )
    .join("")}</fieldset>
 ${select("Currency", "currency", opts(currencies), db.currency)}<small>Changes the currency label only. Amounts are not converted.</small>${amount("Monthly saving target", "target", decimal(db.target))}
 ${Object.entries({
   anim: "Mascot animations",
   sound: "Sound effects",
   hidden: "Hide balance",
   remind: "In-app savings reminders",
 })
   .map(
     ([k, v]) =>
       `<label class="row">${v}<input type="checkbox" name="${k}" ${db[k] ? "checked" : ""}></label>`,
   )
   .join("")}
 <button class="primary wide">Save changes</button></form>
 <section class="panel"><h2>Your data</h2><p>Data is stored locally in this browser on this site. Clearing browser storage may erase your records. Keep a backup in a safe place.</p><div class="stack">${btn("Export JSON backup", "backup", "soft", "download")}${btn("Import JSON backup", "import", "soft", "upload")}<input hidden type="file" accept=".json" id="file">${btn("Export CSV", "csv", "soft", "sheet")}${btn("Reset all data", "reset", "danger", "trash-2")}</div>
 <h2>Explore DewySave</h2><p>Demo mode uses a separate set of example records.</p>${btn(demo ? "Leave demo" : "Try demo mode", "demo", "primary", "play")}</section></div>`;
}
function preferences(e) {
  e.preventDefault();
  let v = Object.fromEntries(new FormData(e.target));
  commit(
    (d) => {
      d.name = v.name.trim();
      d.currency = v.currency;
      d.target = sen(v.target);
      d.avatar = v.avatar;
      for (let k of ["anim", "sound", "hidden", "remind"]) d[k] = !!v[k];
      d.welcome = false;
    },
    "Preferences saved",
    "approve",
  );
}
async function importFile(file) {
  if (!file) return;
  const originalKey = key(),
    previousRaw = rawSaved;
  try {
    let data = validate(JSON.parse(await file.text()));
    if (originalKey !== key() || previousRaw !== rawSaved) return;
    confirmAction(
      "Replace current records?",
      `This backup contains ${data.goals.length} goals and ${data.tx.length} transactions. It will replace your current data.`,
      () => {
        filters = {};
        commit((d) => Object.assign(d, data), "Backup imported", "approve");
      },
      "Import backup",
    );
  } catch {
    toast("Invalid backup. Your records are unchanged.", "thinking");
  }
}
function sample() {
  let d = basic();
  d.welcome = false;
  for (let [i, name] of [
    "New Laptop",
    "Trip to Thailand",
    "Emergency Fund",
  ].entries()) {
    let g = {
      ...makeGoal(name, [450000, 280000, 600000][i]),
      start: month(today(), -5),
      end: shift(today(), [95, 55, 180][i]),
      icon: ["laptop", "plane", "umbrella"][i],
      color: colors[i],
    };
    d.goals.push(g);
    for (let j = 5; j >= 0; j--)
      d.tx.push(deposit(g.id, (6 - j + i) * 7000, month(today(), -j)));
  }
  for (let j = 4; j >= 0; j--)
    d.tx.push(deposit("general", 5000, shift(today(), -j)));
  for (let j = 4; j > 0; j--)
    d.tx.push({
      ...deposit(d.goals[0].id, 2000 * j, month(today(), -j), "Shopping"),
      type: "Withdrawal",
    });
  return validate(d);
}
let intro = {};
function onboarding(step = 2) {
  const titles = [
    "",
    "",
    "What should I call you?",
    "What are you saving for?",
    "How much would you like to save?",
    "Let’s start your savings journey together!",
  ];
  modal(
    titles[step],
    `<div class="center">${sticker(["", "", "love", "thinking", "idea", "happy"][step], "thumb")}<p>Step ${step} of 5</p></div>${step === 2 ? field("Display name", "name", db.name) : step === 3 ? field("Goal name", "goal") : step === 4 ? amount("Target amount", "target") : "<p>" + esc(intro.goal) + " · " + money(sen(intro.target), false) + "</p>"}${btn("Skip setup", "skip", "plain")}`,
    step === 5 ? "Create my goal" : "Continue",
    (v) => {
      check(
        Object.values(v).every((s) => s.trim()),
        "Please fill in the field.",
      );
      Object.assign(intro, v);
      if (step < 5) onboarding(step + 1);
      else
        commit(
          (d) => {
            d.name = intro.name.trim();
            d.goals.push(makeGoal(intro.goal.trim(), sen(intro.target)));
            d.welcome = false;
          },
          "Your first goal is ready!",
          "happy",
          "spark",
        );
    },
  );
}
