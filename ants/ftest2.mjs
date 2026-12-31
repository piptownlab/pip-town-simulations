import { Colony, DAY } from "./colony.mjs";
const avg = (f, n = 16) => { let s = 0; for (let i = 1; i <= n; i++) s += f(i); return s / n; };
const cfg = JSON.parse(process.argv[2] || "{}");
for (const scent of [true, false]) { console.log("scent", scent, "one big apple near:", avg((s) => new Colony(s, { mode: "forage", n: 30, scent, apples: [[62, 24, 5000]], ...cfg }).run(2).stat.delivered / 2).toFixed(0), "far:", avg((s) => new Colony(s, { mode: "forage", n: 30, scent, apples: [[20, 11, 5000]], ...cfg }).run(2).stat.delivered / 2).toFixed(0), "world 5/day:", avg((s) => new Colony(s, { mode: "forage", n: 30, scent, ...cfg }).run(10).stat.delivered / 10).toFixed(0)); }
