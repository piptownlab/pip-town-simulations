import { Colony, DAY } from "./colony.mjs";
const n = +(process.argv[2] || 12), cfg = JSON.parse(process.argv[3] || "{}"); const t0 = Date.now();
for (let seed = 1; seed <= n; seed++) { const c = new Colony(seed, cfg); const dead = []; c.onDeath = (a) => { if (a.id <= 8) dead.push(`#${a.id}:${a.dead}@d${(a.diedAt / DAY).toFixed(0)} c${a.crumbs} g${a.digs} f${a.feeds} h${a.hauls}`); }; c.run(90);
  const d = c.daily[c.daily.length - 1], tot = c.jobTicks.reduce((a, b) => a + b, 0); const piles = c.huskPiles().filter((p) => p.n > 150);
  console.log(seed, c.failed || "ok", "ants", d.ants, "pantry", d.pantry, "open", d.open, (d.open / d.ants).toFixed(2), "deaths", d.dAge, d.dHunger, d.dOut, "piles", piles.map((p) => p.n).join("/"), "share", [...c.jobTicks].map((v) => (v / tot * 100).toFixed(0)).join(" "), "first", c.daily.findIndex((x) => x.ants > 0) + 1, "|", dead.join(" ")); }
console.log("ms", Date.now() - t0);
