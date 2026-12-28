import { run } from "./world.mjs";
for (const need of [3, 4]) for (const L of [1, 2, 3, 4, 5, 6, 8, 12]) { const s = run({ L, need, years: 200, seed: 3 }); const t = s.ns.slice(100); let ext = 0, mins = [], maxs = [];
  for (let k = 0; k < 100; k++) { const x = run({ L, need, years: 200, seed: 100 + k }).ns; if (x[200] === 0) ext++; const tt = x.slice(100); mins.push(Math.min(...tt)); maxs.push(Math.max(...tt)); }
  console.log("need", need, "L", L, s.ns.slice(0, 26).join(","), "| mean", Math.round(t.reduce((a, b) => a + b) / t.length), "ext", ext, "avgMin", Math.round(mins.reduce((a, b) => a + b) / 100), "avgMax", Math.round(maxs.reduce((a, b) => a + b) / 100), "fedmean", Math.round(s.fed.slice(100).reduce((a, b) => a + b) / 100)); }
