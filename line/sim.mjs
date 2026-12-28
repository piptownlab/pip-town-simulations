// Pip Town birth numbers. Every town ends after some total number of Pips. Every Pip knows only its own birth number n and guesses about the total N.
import fs from "fs";
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const TOWNS = 10000, NUMS = [10, 100, 1000, 10000, 100000];
const worlds = {
  mixed: (u) => Math.round(10 * Math.pow(100000, u)),            // every size from 10 to 1,000,000 equally likely on a times-ten scale
  smallCommon: (u) => Math.round(1 / (1 / 10 - u * (1 / 10 - 1 / 1e6))), // towns ten times bigger are ten times rarer
  allBig: (u) => Math.round(100000 * Math.pow(10, u)),           // only towns of 100,000 to 1,000,000
};
function world(name, seed) { const r = rng(seed); const sizes = []; for (let t = 0; t < TOWNS; t++) sizes.push(worlds[name](r()));
  let pips = 0, right20 = 0, rightHalf = 0, wrongEarly = 0, wrong = 0; const byNum = {}; for (const k of NUMS) byNum[k] = { asked: 0, right: 0 }; const cum = []; let founderRight = 0;
  sizes.forEach((N, t) => { for (let n = 1; n <= N; n++) { pips++; const ok = N < 20 * n; if (ok) right20++; else { wrong++; if (n <= N / 20) wrongEarly++; } if (N >= (4 * n) / 3 && N <= 4 * n) rightHalf++; const b = byNum[n]; if (b) { b.asked++; if (ok) b.right++; } if (n === 1 && ok) founderRight++; }
    if (t < 400) cum.push([pips, right20]); });
  const out = { towns: TOWNS, pips, right20: right20 / pips, rightHalf: rightHalf / pips, wrongAllEarly: wrongEarly === wrong, founderRight, byNum: {} }; for (const k of NUMS) out.byNum[k] = { asked: byNum[k].asked, right: byNum[k].right, share: byNum[k].asked ? byNum[k].right / byNum[k].asked : null };
  return { out, sizes, cum }; }
const R = { rules: { towns: TOWNS, factor: 20 } }, S = {};
for (const w of Object.keys(worlds)) { const x = world(w, 11); R[w] = x.out; S[w + "Sizes"] = x.sizes.slice(0, 120); if (w === "mixed") { S.cum = x.cum; const i = x.sizes.findIndex((N) => N >= 100); R.tally = { number: 100, guess: 2000, townTotal: x.sizes[i], right: x.sizes[i] < 2000 }; R.mixed.biggest = Math.max(...x.sizes); R.mixed.under2000 = x.sizes.filter((N) => N < 2000).length; } }
// growing towns: start with 10 Pips, each generation is g times bigger than the last, the town ends after a random 5 to 30 generations
R.growth = {}; for (const g of [1.1, 1.5, 2]) { const r = rng(5); let last = 0, last3 = 0; for (let t = 0; t < TOWNS; t++) { const G = 5 + ((r() * 26) | 0); const gen = []; let tot = 0; for (let i = 0; i < G; i++) { const c = Math.round(10 * Math.pow(g, i)); gen.push(c); tot += c; } last += gen[G - 1] / tot; last3 += (gen[G - 1] + gen[G - 2] + gen[G - 3]) / tot; } R.growth[g] = { last: last / TOWNS, last3: last3 / TOWNS }; }
// the same rule with the cited count of people born so far (Population Reference Bureau, 2022): arithmetic, not simulation
const born = 117; R.people = { bornBn: born, under95Bn: born * 20, halfLowBn: Math.round((born * 4) / 3), halfHighBn: born * 4, moreLowBn: Math.round(born / 3), moreHighBn: born * 3 };
fs.writeFileSync("results.json", JSON.stringify(R, null, 1)); fs.writeFileSync("series.json", JSON.stringify(S));
console.log(JSON.stringify(R, (k, v) => (typeof v === "number" ? +v.toFixed(4) : v)));
