// run AFTER sim.mjs: adds single-town series used on screen
import { run } from "./town.mjs"; import fs from "fs";
const S = JSON.parse(fs.readFileSync("series.json")), R = JSON.parse(fs.readFileSync("results.json"));
const c = run({ start: [500, 500, 0], C: 6.5, seed: 21 }); S.cost65 = c.series.map((x) => x.cnt[1]); S.cost65cleared = c.series.map((x) => 1 - x.none);
R.cost65story = { g20: S.cost65[20], g50: S.cost65[50], end: S.cost65[300] };
fs.writeFileSync("series.json", JSON.stringify(S)); fs.writeFileSync("results.json", JSON.stringify(R, null, 1)); console.log(R.cost65story, S.fair300[42], S.fair1000[600]);
// does an all-fair town last? 40 towns, 1,500 generations
{ const FO = { days: 20, rounds: 1, kinds: [0, 1, 2], start: [0, 0, 1000] }; const T = 40; const a = { g300: 0, g600: 0, g1500: 0 }; let early = 0, k = 0;
  for (let t = 0; t < T; t++) { const s = run({ ...FO, gens: 1500, seed: 1000 + t }).series; for (const g of [300, 600, 1500]) if (s[g].cnt[2] > 300) a["g" + g]++; for (let g = 0; g <= 50; g++) { early += s[g].all; k++; } }
  let five = 0; for (let t = 0; t < T; t++) { const s = run({ ...FO, size: 5, gens: 600, seed: 3000 + t }).series; if (s[600].cnt[2] > 300) five++; }
  const R2 = JSON.parse(fs.readFileSync("results.json")); R2.fairLast = { towns: T, ...a, sharedEarly: early / k, fiveStillFair: five }; const st = S.fair1000; R2.fairLast.storyHalfAt = st.findIndex((c) => c[2] < 500); R2.fairLast.storyGoneAt = st.findIndex((c) => c[2] < 50);
  fs.writeFileSync("results.json", JSON.stringify(R2, null, 1)); console.log(R2.fairLast); }
