const sticker = (p, cls = "") =>
  `<img class="sticker ${cls}" src="assets/mascot/${p}.webp" alt="Dewy">`;
const messages = () => [
  "Every little coin counts!",
  `You’re doing amazing, ${db.name}!`,
  "Small steps, big dreams!",
  "Let’s save a little today!",
  "Your future self will thank you!",
  "One coin closer to your goal!",
];
const idle = () =>
  due().length && db.remind
    ? "reminder"
    : db.tx.length && days(db.tx.at(-1).date, today()) >= 3
      ? "sleepy"
      : "default";
let idleTimer,
  previous = 0;
function motivate() {
  previous = (previous + 1 + Math.floor(Math.random() * 5)) % 6;
  react(
    ["love", "laughing", "approve", "happy", "idea", "saving"][previous],
    "spark",
    messages()[previous],
  );
}
function react(pose, effect, msg) {
  clearTimeout(idleTimer);
  let face = $(".buddy"),
    words = $("#words");
  if (face) {
    face.innerHTML = sticker(pose, "bounce");
    if (words)
      words.textContent =
        msg ||
        {
          surprised: "It’s okay to take what you need.",
          happy: "Every little coin counts!",
          celebration: "You did it! Goal reached!",
          laughing: "Halfway there! Keep going!",
          "level-up": "You earned a new sticker!",
          approve: "So close! Keep going!",
        }[pose] ||
        messages()[0];
    idleTimer = setTimeout(() => {
      if (face.isConnected) {
        face.innerHTML = sticker(idle());
        if (words) words.textContent = greetingBubble();
      }
    }, 5000);
  }
  if (
    effect &&
    db.anim &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    $("#effects").innerHTML = Array.from(
      { length: effect === "confetti" ? 55 : 16 },
      (_, i) =>
        `<b class="${effect}" style="left:${Math.random() * 98}%;animation-delay:${Math.random() * 0.65}s;color:${colors[i % 6]}">${effect === "coins" ? "$" : effect === "spark" ? "✦" : "▰"}</b>`,
    ).join("");
  }
  if (db.sound && window.AudioContext) {
    let ctx = new AudioContext(),
      o = ctx.createOscillator(),
      v = ctx.createGain();
    o.connect(v).connect(ctx.destination);
    v.gain.value = 0.06;
    v.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.36);
    o.frequency.value = 660;
    o.frequency.setValueAtTime(880, ctx.currentTime + 0.12);
    o.start();
    o.stop(ctx.currentTime + 0.4);
    o.onended = () => ctx.close();
  }
}
function reaction(d, id, before) {
  let g = d.goals.find((x) => x.id === id);
  if (!g) return ["happy", "coins"];
  let p = percent(balances(d.tx)[id] || 0, g.target),
    old = percent(before, g.target);
  for (let [threshold, pose, effect] of [
    [100, "celebration", "confetti"],
    [75, "approve", "spark"],
    [50, "laughing", "spark"],
    [25, "happy", "coins"],
  ])
    if (old < threshold && p >= threshold) return [pose, effect];
  return ["happy", "coins"];
}
