import { run } from "./world.mjs"; import fs from "fs";
const T = 100, Y = 200; const R = { rules: { apples: 1200, need: 3, start: 10, towns: T, years: Y } }, S = {};
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
function stats(o) { const m = [], mn = [], mx = [], fd = [], ws = []; let ext = 0; for (let k = 0; k < T; k++) { const s = run({ ...o, years: Y, seed: 100 + k }); const t = s.ns.slice(100); m.push(mean(t)); mn.push(Math.min(...t)); mx.push(Math.max(...t)); fd.push(mean(s.fed.slice(100))); ws.push(mean(s.wasted.slice(100)) / (o.A ?? 1200)); if (s.ns[Y] === 0) ext++; }
  return { spring: mean(m), low: mean(mn), high: mean(mx), winter: mean(fd), wasted: mean(ws), died: ext }; }
const st = run({ L: 1, years: 40, seed: 3 }); S.story = st.ns; S.storyFed = st.fed; R.base = { ...stats({ L: 1 }), first: st.ns.slice(0, 8), doubling20: 10 * 2 ** 20 };
R.trees = {}; S.trees = {}; for (const A of [600, 1200, 2400]) { R.trees[A] = stats({ L: 1, A }); S.trees[A] = run({ L: 1, A, years: 40, seed: 5 }).ns; }
const hi = run({ L: 1, N0: 2000, years: 40, seed: 4 }); S.from2000 = hi.ns; R.from2000 = { y1: hi.ns[1], y5: hi.ns[5], fedY1: hi.fed[0] };
R.family = {}; for (const L of [1, 2, 3, 5, 8, 12]) R.family[L] = stats({ L });
for (const L of [5, 12]) { const s = run({ L, years: 60, seed: 3 }); S["fam" + L] = s.ns; S["fam" + L + "fed"] = s.fed; R["fam" + L + "story"] = { peak: Math.max(...s.ns.slice(0, 8)), after: s.ns[s.ns.indexOf(Math.max(...s.ns.slice(0, 8))) + 1], fedAfter: s.fed[s.ns.indexOf(Math.max(...s.ns.slice(0, 8)))] }; }
R.queue = {}; for (const L of [1, 5, 12]) { const s = run({ L, mode: "queue", years: 60 }); R.queue[L] = { spring: s.ns[60], winter: s.fed[59], wasted: s.wasted[59] / 1200 }; S["queue" + L] = s.ns; S["queue" + L + "fed"] = s.fed; }
fs.writeFileSync("results.json", JSON.stringify(R, null, 1)); fs.writeFileSync("series.json", JSON.stringify(S));
console.log(JSON.stringify(R, (k, v) => (typeof v === "number" ? +v.toFixed(3) : v), 0)); console.log(S.fam5.slice(0, 20).join(","), "|", S.fam12.slice(0, 20).join(","), "|", S.fam12fed.slice(0, 12).join(","), "|", S.from2000.slice(0, 8).join(","));
