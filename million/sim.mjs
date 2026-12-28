// Pip Town meadow. One Pip. Each day every Pip has a chance to split in two (and, in some runs, a chance to die). No limit on room.
import fs from "fs";
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
// how many of n Pips do something that has chance p today: exact coin flips for small n, the bell-curve shortcut for big n
function binom(r, n, p) { if (p <= 0 || n <= 0) return 0; if (n < 2000) { let k = 0; for (let i = 0; i < n; i++) if (r() < p) k++; return k; } return Math.max(0, Math.min(n, Math.round(n * p + gauss(r) * Math.sqrt(n * p * (1 - p))))); }
function run(seed, split, die, target, maxDays = 20000) { const r = rng(seed); let n = 1; const pop = [1]; const hit = {}; const marks = [2, 10, 100, 1000, 10000, 100000, 500000, 1000000, 1e9].filter((m) => m <= target);
  for (let d = 1; d <= maxDays; d++) { const dead = binom(r, n, die); const born = binom(r, n - dead, split); n = n - dead + born; pop.push(n); for (const m of marks) if (hit[m] == null && n >= m) hit[m] = d; if (n === 0) return { dead: d, pop, hit }; if (n >= target) return { days: d, pop, hit }; }
  return { timeout: true, pop, hit }; }
const med = (a) => { const b = [...a].sort((x, y) => x - y); return b[(b.length / 2) | 0]; }; const mm = (a) => ({ min: Math.min(...a), median: med(a), max: Math.max(...a) });
const R = { rules: { split: 0.1 } }, S = {};
// ---- 1. Uno: one Pip, split chance 1 in 10 a day, no deaths, run to a billion
{ const u = run(4, 0.1, 0, 1e9); const h = u.hit; R.uno = { seed: 4, hit: h, dayBefore: u.pop[h[1000000] - 1], weekBefore: u.pop[h[1000000] - 7], atHalfTime: u.pop[Math.round(h[1000000] / 2)], halfTimeDay: Math.round(h[1000000] / 2), firstSplitDay: h[2], millionToBillionDays: h[1e9] - h[1000000], thousandToMillionDays: h[1000000] - h[1000], halfToFullDays: h[1000000] - h[500000], doublingDays: Math.log(2) / Math.log(1.1), doublingsToMillion: Math.log2(1e6), napkinDays: Math.log(1e6) / Math.log(1.1), popAtBillionDay: u.pop[h[1e9]] };
  S.uno = u.pop.slice(0, h[1000000] + 1); S.unoB = u.pop.slice(h[1000000], h[1e9] + 1); }
// ---- 2. 1,000 meadows with the same rule: how much does luck matter, and when?
{ const to10 = [], toM = [], tail = [], mid = []; for (let s = 0; s < 1000; s++) { const x = run(100 + s, 0.1, 0, 1e6); to10.push(x.hit[10]); toM.push(x.days); tail.push(x.days - x.hit[1000]); mid.push(x.hit[1000] - x.hit[10]); }
  let sx = 0, sy = 0, sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < 1000; i++) { sx += to10[i]; sy += toM[i]; sxy += to10[i] * toM[i]; sxx += to10[i] ** 2; syy += toM[i] ** 2; } const corr = (1000 * sxy - sx * sy) / Math.sqrt((1000 * sxx - sx * sx) * (1000 * syy - sy * sy));
  R.meadows = { meadows: 1000, toTen: mm(to10), toMillion: mm(toM), thousandToMillion: mm(tail), tenToThousand: mm(mid), corrTenVsMillion: corr, spreadToTen: Math.max(...to10) - Math.min(...to10), spreadToMillion: Math.max(...toM) - Math.min(...toM), spreadThousandToMillion: Math.max(...tail) - Math.min(...tail) };
  S.toTen = to10.slice(0, 300); S.toMillion = toM.slice(0, 300); }
// ---- 3. change the split chance a little: Pips on the day the 1-in-10 meadow typically reaches a million (median of 200 meadows each)
{ const T = R.meadows.toMillion.median; R.rates = { day: T }; for (const s of [0.05, 0.09, 0.1, 0.11, 0.12, 0.2]) { const at = [], days = []; for (let k = 0; k < 200; k++) { const r = rng(7000 + k + Math.round(s * 1000) * 1000); let n = 1; let dM = null; for (let d = 1; d <= 400; d++) { n += binom(r, n, s); if (dM == null && n >= 1e6) dM = d; if (d === T) at.push(n); if (dM != null && d >= T) break; } days.push(dM ?? 400); } R.rates[s] = { atDay: med(at), daysToMillion: med(days) }; } }
// ---- 4. add deaths: split 1 in 10, die some chance a day. 1,000 founders each
{ R.deaths = {}; for (const die of [0, 0.02, 0.05, 0.08, 0.1]) { let out = 0, alive = 0; const days = []; for (let s = 0; s < 1000; s++) { const x = run(50000 + s + Math.round(die * 1000) * 2000, 0.1, die, 1e6, 6000); if (x.dead) out++; else if (x.days) days.push(x.days); else alive++; } R.deaths[die] = { founders: 1000, diedOut: out, reachedMillion: days.length, stillSmallAfter6000Days: alive, daysToMillion: days.length ? mm(days) : null }; }
  const u = run(4, 0.1, 0.05, 1e6); R.unoWithDeaths = u.dead ? { diedOutDay: u.dead, peak: Math.max(...u.pop) } : { days: u.days }; S.unoD = u.pop.slice(0, 400); }
fs.writeFileSync("results.json", JSON.stringify(R, null, 1)); fs.writeFileSync("series.json", JSON.stringify(S));
console.log(JSON.stringify(R, (k, v) => (typeof v === "number" ? +v.toFixed(3) : v)));
