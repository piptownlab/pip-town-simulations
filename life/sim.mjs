// Pip Town pond. 1,000 spots of loose parts. Clumps form by accident and fall apart. Very rarely a clump can copy itself. Copies sometimes come out wrong.
import fs from "fs";
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const W = 40, H = 25, N = W * H;
const RULES = { spots: N, fullAt: 700, clumpChance: 1 / 500, clumpFallApart: 0.2, copierInClumps: 1 / 5000, copyChance: 0.1, fallApart: 0.02, mistake: 1 / 100 };
const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
function poisson(r, lam) { const L = Math.exp(-lam); let k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1; }
// a pond. cell: null | {c, d, kind, fam}  (c = 0 for a plain clump)
function Pond(seed, o = {}) { const r = rng(seed); const P = { ...RULES, ...o }; const g = new Array(N).fill(null); let day = 0, nextKind = 1, nextFam = 1; const st = { pop: 0, clumps: 0, formed: 0, fams: {} , kinds: 1 }; const occ = new Set();
  const put = (i, x) => { g[i] = x; occ.add(i); if (x.c > 0) { st.pop++; st.fams[x.fam] = (st.fams[x.fam] ?? 0) + 1; } else st.clumps++; };
  const kill = (i) => { const x = g[i]; occ.delete(i); if (x.c > 0) { st.pop--; st.fams[x.fam]--; } else st.clumps--; g[i] = null; };
  const step = () => { day++; const ev = [];
    const k = poisson(r, (N - st.pop - st.clumps) * P.clumpChance);
    for (let j = 0; j < k; j++) { const i = (r() * N) | 0; if (g[i]) continue; if (P.copierInClumps > 0 && r() < P.copierInClumps) { const fam = nextFam++; put(i, { c: P.copyChance, d: P.fallApart, kind: 0, fam }); st.formed++; ev.push({ t: "born", fam, i }); } else put(i, { c: 0, d: P.clumpFallApart }); }
    const idx = Array.from(occ);
    for (const i of idx) { const x = g[i]; if (!x) continue; if (r() < x.d) { kill(i); continue; }
      if (x.c > 0 && r() < x.c) { const dx = ((r() * 3) | 0) - 1, dy = ((r() * 3) | 0) - 1; if (!dx && !dy) continue; const j = ((i % W + dx + W) % W) + ((((i / W) | 0) + dy + H) % H) * W; const y = g[j]; if (y && y.c > 0) continue; if (y) kill(j);
        let nc = x.c, nd = x.d, kind = x.kind; if (P.mistake > 0 && r() < P.mistake) { nc = Math.min(0.9, x.c * Math.exp(gauss(r) * 0.25 - 0.12)); nd = Math.max(0.002, x.d * Math.exp(gauss(r) * 0.25 + 0.06)); kind = nextKind++; st.kinds++; }
        put(j, { c: nc, d: nd, kind, fam: x.fam }); } }
    return ev; };
  return { g, st, step, get day() { return day; }, seedFull() { for (let i = 0; i < N; i++) { if (g[i]) kill(i); put(i, { c: P.copyChance, d: P.fallApart, kind: 0, fam: 0 }); } } }; }
const colour = (x) => !x ? "." : x.c === 0 ? "0" : x.kind === 0 ? "6" : x.c < 0.1 ? "5" : x.c < 0.25 ? "3" : x.c < 0.5 ? "4" : "2";
const frame = (p) => p.g.map(colour).join("");
const med = (a) => { const b = [...a].sort((x, y) => x - y); return b[(b.length / 2) | 0]; };
const R = { rules: RULES }, S = {};
// ---- 1. a pond where nothing can copy: 10,000 days
{ const p = Pond(3, { copierInClumps: 0 }); let mx = 0, sum = 0; const fr = []; for (let d = 1; d <= 10000; d++) { p.step(); mx = Math.max(mx, p.st.clumps); sum += p.st.clumps; if (d <= 600 && d % 10 === 0) fr.push(frame(p)); } R.nocopy = { days: 10000, maxClumps: mx, avgClumps: sum / 10000, endClumps: p.st.clumps }; S.nocopyFrames = fr; }
// ---- 2. 1,000 ponds with the copier rule (no mistakes): when does the first copier form, does its family last, how long to fill the pond
{ const first = [], fill = [], total = [], falseStarts = []; let firstDied = 0, never = 0;
  for (let s = 0; s < 1000; s++) { const p = Pond(1000 + s, { mistake: 0 }); if (s % 100 === 0) console.error('pond', s); let f = -1, fam1 = -1, died1 = false, startOK = -1, lastZero = 0, done = -1;
    while (p.day < 60000) { const ev = p.step(); for (const e of ev) { if (f < 0) { f = p.day; fam1 = e.fam; } }
      if (f >= 0 && !died1 && p.st.fams[fam1] === 0 && p.st.pop < 700) died1 = true; if (p.st.pop === 0) lastZero = p.day; if (p.st.pop >= 700) { done = p.day; break; } }
    if (done < 0) { never++; continue; } first.push(f); if (died1) firstDied++; total.push(done); fill.push(done - lastZero); falseStarts.push(p.st.formed - 1); }
  R.ponds = { ponds: 1000, never, firstMedian: med(first), firstMin: Math.min(...first), firstMax: Math.max(...first), firstFamilyDied: firstDied, fillMedian: med(fill), fillMin: Math.min(...fill), fillMax: Math.max(...fill), totalMedian: med(total), falseStartsAvg: falseStarts.reduce((a, b) => a + b, 0) / falseStarts.length };
  S.firstDays = first.slice(0, 200); }
console.error('part3');
// ---- 3. the story pond, with mistakes. Dot = the first copier whose family lasts.
{ let seed = 0; let pick = null; for (seed = 1; seed < 400 && !pick; seed++) { const p = Pond(seed); let f = -1, fams = []; while (p.day < 6000) { const ev = p.step(); for (const e of ev) fams.push({ fam: e.fam, day: p.day }); if (p.st.pop >= 700) break; } if (p.st.pop >= 700 && fams.length === 2 && fams[0].day > 1500 && fams[0].day < 3200 && p.st.fams[fams[0].fam] === 0 && fams[1].day - fams[0].day > 150) pick = { seed, fams, full: p.day }; }
  const p = Pond(pick.seed); const st = { seed: pick.seed, falseStartDay: pick.fams[0].day, dotDay: pick.fams[1].day }; const dotFam = pick.fams[1].fam, ffam = pick.fams[0].fam;
  const waitF = [], fillF = [], evoF = [], popSeries = [], evo = []; let falseMax = 0, falseEnd = -1;
  const ENDD = 40000; let origGone = -1, d10 = -1, d100 = -1, d900 = -1;
  while (p.day < ENDD) { p.step(); const d = p.day;
    if (d < st.dotDay - 40) { if (d % 25 === 0) waitF.push(frame(p)); if (p.st.fams[ffam] > falseMax) falseMax = p.st.fams[ffam]; if (falseEnd < 0 && d > st.falseStartDay && !p.st.fams[ffam]) falseEnd = d; }
    else if (d900 < 0 || d < d900 + 30) { fillF.push(frame(p)); popSeries.push(p.st.pop); if (d10 < 0 && p.st.pop >= 10) d10 = d; if (d100 < 0 && p.st.pop >= 100) d100 = d; if (d900 < 0 && p.st.pop >= 700) d900 = d; }
    if (d900 > 0 && d >= d900 && (d - d900) % 100 === 0) { let sc = 0, sd = 0, n = 0, orig = 0, best = 0; const kinds = new Set(); for (const x of p.g) if (x && x.c > 0) { n++; sc += x.c; sd += x.d; if (x.kind === 0) orig++; kinds.add(x.kind); if (x.c > best) best = x.c; }
      evo.push({ day: d, pop: n, avgC: sc / n, avgLife: n / sd, orig, kinds: kinds.size, best, dotFam: p.st.fams[dotFam] ?? 0 }); if (origGone < 0 && orig === 0) origGone = d; if ((d - d900) % 400 === 0) evoF.push(frame(p)); } }
  const last = evo[evo.length - 1]; const at = (dd) => evo.find((e) => e.day >= d900 + dd);
  R.story = { ...st, falseStartMax: falseMax, falseStartGone: falseEnd, falseStartLasted: falseEnd - st.falseStartDay, day10: d10, day100: d100, dayFull: d900, fillDays: d900 - st.dotDay, endDay: ENDD, origGoneDay: origGone, origGoneAfterFull: origGone - d900, kindsEver: p.st.kinds, end: last, after2000: at(2000), after10000: at(10000), startCopy: RULES.copyChance, startLife: 1 / RULES.fallApart, familiesFormed: p.st.formed, allDot: last.dotFam === last.pop };
  S.waitFrames = waitF; S.fillFrames = fillF; S.evoFrames = evoF; S.pop = popSeries; S.evoC = evo.map((e) => e.avgC); S.evoLife = evo.map((e) => e.avgLife); S.evoOrig = evo.map((e) => e.orig); S.evoDays = evo.map((e) => e.day); }
console.error('part4');
// ---- 4. change one number: how often copies come out wrong. 10 ponds each, started full of the original copier, 20,000 days
{ R.mistakes = {}; for (const [name, mu] of [["never", 0], ["1 in 1,000", 0.001], ["1 in 100", 0.01], ["1 in 10", 0.1], ["1 in 2", 0.5], ["every copy", 1]]) { let sc = 0, sl = 0, sp = 0, dead = 0; for (let s = 0; s < 6; s++) { const p = Pond(500 + s, { mistake: mu, copierInClumps: 0 }); p.seedFull(); for (let d = 0; d < 15000; d++) { p.step(); if (p.st.pop === 0) break; } let c = 0, dd = 0, n = 0; for (const x of p.g) if (x && x.c > 0) { n++; c += x.c; dd += x.d; } if (n === 0) { dead++; continue; } sc += c / n; sl += n / dd; sp += n; } const k = 6 - dead; R.mistakes[name] = { mu, ponds: 6, days: 15000, deadPonds: dead, avgC: k ? sc / k : 0, avgLife: k ? sl / k : 0, avgPop: k ? sp / k : 0 }; } }
fs.writeFileSync("results.json", JSON.stringify(R, null, 1)); fs.writeFileSync("series.json", JSON.stringify(S));
console.log(JSON.stringify(R, (k, v) => (typeof v === "number" ? +v.toFixed(4) : v)));
