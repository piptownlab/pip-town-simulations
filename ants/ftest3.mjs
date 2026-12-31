import { Colony, DAY } from "./colony.mjs";
const avg = (f, n = 16) => { let s = 0; for (let i = 1; i <= n; i++) s += f(i); return s / n; };
for (const [ac, apd] of [[20, 12], [80, 3], [5000, 0]]) for (const evap of [0, 0.0003, 0.001, 0.003, 0.006, 0.02, 0.06, 0.2, 1]) console.log("crumbs", ac, "perDay", apd, "evap", evap, avg((s) => new Colony(s, { mode: "forage", n: 30, evap, appleCrumbs: ac, applesPerDay: apd, ...(apd ? {} : { apples: [[62, 24, 5000]] }) }).run(6).stat.delivered / 6).toFixed(0));
