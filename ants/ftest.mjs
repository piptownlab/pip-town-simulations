import { Colony, DAY } from "./colony.mjs";
const avg = (f, n = 20) => { let s = 0; for (let i = 1; i <= n; i++) s += f(i); return s / n; };
for (const n of [30]) for (const scent of [true, false]) for (const apd of [5, 1, 0.4]) console.log("n", n, "scent", scent, "applesPerDay", apd, "crumbs/day", avg((s) => new Colony(s, { mode: "forage", n, scent, applesPerDay: apd }).run(10).stat.delivered / 10).toFixed(0));
for (const evap of [0.0005, 0.002, 0.006, 0.02, 0.06, 0.2]) console.log("evap", evap, avg((s) => new Colony(s, { mode: "forage", n: 30, evap, applesPerDay: 5 }).run(10).stat.delivered / 10).toFixed(0));
// one ant alone
const ts = []; for (let s = 1; s <= 200; s++) { const c = new Colony(s, { mode: "forage", n: 1, scent: false, apples: [[62, 24, 80]] }); c.run(20); ts.push(c.firstHome ?? 1e9); } ts.sort((a, b) => a - b); console.log("one ant first crumb home, ticks: median", ts[100], "p10", ts[20], "p90", ts[180]);
// near vs far
let near = 0, tot = 0; for (let s = 1; s <= 50; s++) { const c = new Colony(s, { mode: "forage", n: 30, apples: [[62, 24, 400], [20, 11, 400]] }); c.run(1); near += 400 - c.apples[0].n; tot += 800 - c.apples[0].n - c.apples[1].n; } console.log("near share day 1", (near / tot).toFixed(3), tot / 50);
const c = new Colony(3, { mode: "tidy", n: 25, husks: 250 }); for (let d = 0; d <= 30; d++) { if ([0, 1, 2, 4, 8, 15, 30].includes(d)) { const p = c.huskPiles(); const car = c.ants.filter((a) => a.carry).length; console.log("tidy day", d, "piles", p.length, "piles>=10", p.filter((x) => x.n >= 10).length, "biggest", p.slice(0, 5).map((x) => x.n).join(","), "carried", car); } c.run(d + 1); }
