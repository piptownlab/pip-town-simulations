// Pip Town field. 1,000 spots. Things appear by accident and vanish by accident. Kinds differ only in how often they appear, how long they last, and whether they make copies.
import fs from "fs";
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function poisson(r, lam) { if (lam > 30) { const g = Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); return Math.max(0, Math.round(lam + g * Math.sqrt(lam))); } const L = Math.exp(-lam); let k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1; }
const W = 40, H = 25, N = W * H, YEAR = 365;
// appear = tries per day over the whole field (each lands on a random spot and only sticks if the spot is free); vanish = chance per day; copy = chance per day of building a copy in a neighbouring spot (it can build over a spark or a puff, never over a stone or another copier)
const KINDS = { spark: { ch: "3", appear: 100, vanish: 0.9, copy: 0 }, puff: { ch: "7", appear: 2, vanish: 0.02, copy: 0 }, stone: { ch: "5", appear: 0.1, vanish: 0.0002, copy: 0 }, sprout: { ch: "6", appear: 0, vanish: 0.05, copy: 0.2 } };
function Field(seed, kinds) { const r = rng(seed); const g = new Array(N).fill(null); const occ = new Set(); let day = 0; const cnt = {}; for (const k in KINDS) cnt[k] = 0; const log = { firstStone: null };
  const put = (i, k, extra = {}) => { g[i] = { k, born: day, ...extra }; occ.add(i); cnt[k]++; return g[i]; }; const rm = (i) => { cnt[g[i].k]--; if (g[i].flint) log.flintGone = day; g[i] = null; occ.delete(i); };
  const step = () => { day++;
    for (const i of Array.from(occ)) { const x = g[i]; if (!x) continue; const K = x.K ?? KINDS[x.k]; if (r() < K.vanish) { rm(i); continue; } if (K.copy && r() < K.copy) { const dx = ((r() * 3) | 0) - 1, dy = ((r() * 3) | 0) - 1; if (!dx && !dy) continue; const j = ((i % W + dx + W) % W) + ((((i / W) | 0) + dy + H) % H) * W; const y = g[j]; if (y && (y.k === "stone" || y.k === "sprout")) continue; if (y) rm(j); put(j, x.k, x.K ? { K: x.K } : {}); } }
    for (const k of kinds) { const K = KINDS[k]; if (!K.appear) continue; const n = poisson(r, K.appear); for (let j = 0; j < n; j++) { const i = (r() * N) | 0; if (g[i]) continue; const x = put(i, k); if (k === "stone" && !log.firstStone) { log.firstStone = day; x.flint = true; log.flintSpot = i; } } } };
  return { g, cnt, log, step, put, get day() { return day; }, r }; }
const frame = (f) => f.g.map((x) => (x ? (x.flint ? "2" : KINDS[x.k].ch) : ".")).join("");
const R = { kinds: KINDS, spots: N }, S = {};
// ---- 1. each kind alone, 20,000 days: average count over the last 5,000 days, next to the napkin (tries per day x days it lasts)
R.alone = {}; for (const k of ["spark", "puff", "stone"]) { const f = Field(11, [k]); let sum = 0; for (let d = 1; d <= 30000; d++) { f.step(); if (d > 25000) sum += f.cnt[k]; } R.alone[k] = { avg: sum / 5000, napkin: KINDS[k].appear / KINDS[k].vanish, lasts: 1 / KINDS[k].vanish, perDay: KINDS[k].appear }; }
// ---- 2. the story field: all three kinds for 50 years, then one sprout is placed, then 50 more years
{ const f = Field(5, ["spark", "puff", "stone"]); const fr = [], days = [], c = { spark: [], puff: [], stone: [], sprout: [] }; const snap = () => { fr.push(frame(f)); days.push(f.day); for (const k in c) c[k].push(f.cnt[k]); };
  const D1 = 50 * YEAR; let cross = null; const first = [];
  while (f.day < D1) { f.step(); if (f.day <= 40) first.push(frame(f)); if (f.day % 50 === 0) snap(); if (!cross && f.cnt.stone > f.cnt.spark) cross = f.day; }
  R.story = { years: 50, day1: null, firstStoneDay: f.log.firstStone, stonesPassSparksDay: cross, at50: { ...f.cnt }, flintAliveAt50: f.log.flintGone == null };
  const i50 = fr.length; let tries = 0, placedDay = null; const takeF = [], takeC = [], takeStone = [];
  // place one sprout on a free spot; if its family dies out, place another (and count the tries)
  const place = () => { let i; do { i = (f.r() * N) | 0; } while (f.g[i]); f.put(i, "sprout"); tries++; placedDay = f.day; return i; };
  let spot = place(); const lost = [];
  while (f.day < 100 * YEAR) { f.step(); if (f.cnt.sprout === 0) { lost.push(f.day - placedDay); spot = place(); takeF.length = 0; takeC.length = 0; takeStone.length = 0; }
    if (f.day - placedDay <= 400) { takeF.push(frame(f)); takeC.push(f.cnt.sprout); takeStone.push(f.cnt.stone); } if (f.day % 50 === 0) snap(); }
  const oldest = Math.max(...f.g.filter((x) => x && x.k === "stone").map((x) => f.day - x.born)); const oldSprout = Math.max(...f.g.filter((x) => x && x.k === "sprout").map((x) => f.day - x.born));
  const d100 = takeC.findIndex((v) => v >= 100), d500 = takeC.findIndex((v) => v >= 500);
  R.sprout = { tries, lostAfterDays: lost, placedDay, at100: { ...f.cnt }, daysTo100: d100 + 1, daysTo500: d500 + 1, familyAgeDays: f.day - placedDay, oldestStoneDays: oldest, oldestSproutDays: oldSprout, flintGoneDay: f.log.flintGone ?? null, flintAgeAtEnd: f.log.flintGone ? f.log.flintGone - f.log.firstStone : f.day - f.log.firstStone, stoneMin: Math.min(...c.stone.slice(i50)), stoneAtPlace: R.story.at50.stone };
  S.first = first; S.frames = fr; S.days = days; S.c = c; S.i50 = i50; S.takeF = takeF.filter((_, i) => i % 2 === 0); S.takeC = takeC; }
// ---- 3. the line: copies per lifetime. 200 clean fields each, one sprout to start, 3,000 days
{ R.line = {}; for (const ratio of [0.5, 1, 1.5, 2, 3, 4, 8]) { let alive = 0, occ = 0; for (let s = 0; s < 200; s++) { const f = Field(9000 + s + ratio * 1000, []); const K = { vanish: 0.05, copy: 0.05 * ratio }; f.put((f.r() * N) | 0, "sprout", { K }); for (let d = 0; d < 3000 && f.cnt.sprout > 0; d++) f.step(); if (f.cnt.sprout > 0) { alive++; occ += f.cnt.sprout; } } R.line[ratio] = { fields: 200, alive, avgCount: alive ? occ / alive : 0 }; } }
fs.writeFileSync("results.json", JSON.stringify(R, null, 1)); fs.writeFileSync("series.json", JSON.stringify(S));
console.log(JSON.stringify(R, (k, v) => (typeof v === "number" ? +v.toFixed(4) : v)));
