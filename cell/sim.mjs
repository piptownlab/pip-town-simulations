// Pip Town: "Can One Brain Cell Learn Anything?"  Seeded.
// Nell is one cell. She looks at a berry (how big, how red, both 0..1), adds them up with two dials and a bias, and says GOOD if the total is above zero.
// When she is wrong, each dial is nudged toward the right answer (the classic perceptron rule). Nothing else.
import fs from "fs";
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; }; const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const LR = 0.1;
// task A: a berry is good if size + redness is above 1. Berries closer than `gap` to the border don't grow in this patch.
const berryA = (r, gapW) => { for (;;) { const x = r(), y = r(), d = x + y - 1; if (Math.abs(d) >= gapW) return [x, y, d > 0 ? 1 : -1]; } };
// task X: good if it is big or red, but not both
const XG = 0.12; // no berries this close to the middle on either scale, so the four kinds are clearly apart
const berryX = (r) => { for (;;) { const x = r(), y = r(); if (Math.abs(x - 0.5) < XG || Math.abs(y - 0.5) < XG) continue; return [x, y, (x > 0.5) !== (y > 0.5) ? 1 : -1]; } };
function cell(seed, berry, n, { flip = 0, keep = 0 } = {}) { const r = rng(seed); let w1 = r() - 0.5, w2 = r() - 0.5, b = r() - 0.5; let mistakes = 0, last = 0; const log = keep ? { pts: [], line: [], cum: [] } : null; const okv = new Uint8Array(n);
  for (let i = 1; i <= n; i++) { let [x, y, t] = berry(r); const truth = t; if (flip && r() < flip) t = -t; const say = w1 * x + w2 * y + b > 0 ? 1 : -1; okv[i - 1] = say === truth ? 1 : 0; if (say !== t) { mistakes++; last = i; w1 += LR * t * x; w2 += LR * t * y; b += LR * t; }
    if (log && i <= keep) { log.pts.push([+x.toFixed(3), +y.toFixed(3), t, say === t ? 1 : 0]); log.line.push([+w1.toFixed(3), +w2.toFixed(3), +b.toFixed(3)]); log.cum.push(mistakes); } }
  const tail = (k) => { let s = 0; for (let i = n - k; i < n; i++) s += okv[i]; return s / k; }; return { mistakes, last, w: [w1, w2, b], log, tail, okv }; }
const R = { rule: { nudge: LR, gap: 0.05 } }, S = {};
// ---- Nell's first patch ----
{ let pick = null; for (let seed = 1; seed < 500 && !pick; seed++) { const c = cell(seed, (r) => berryA(r, 0.05), 2000, {}); if (c.last >= 60 && c.last <= 140 && c.mistakes >= 12 && c.mistakes <= 22) pick = seed; }
  const c = cell(pick, (r) => berryA(r, 0.05), 2000, { keep: 300 }); const first20 = 20 - c.log.pts.slice(0, 20).reduce((s, p) => s + p[3], 0);
  R.nell = { seed: pick, mistakes: c.mistakes, lastMistakeAt: c.last, wrongInFirst20: first20, mistakesBy50: c.log.cum[49], dials: c.w.map((v) => +v.toFixed(2)) }; S.nell = c.log; }
// ---- 1,000 cells, same patch ----
{ const m = [], l = []; for (let s = 0; s < 1000; s++) { const c = cell(1000 + s, (r) => berryA(r, 0.05), 5000, {}); m.push(c.mistakes); l.push(c.last); }
  R.thousand = { cells: 1000, berriesEach: 5000, mistakes: { min: Math.min(...m), median: med(m), max: Math.max(...m) }, lastMistake: { min: Math.min(...l), median: med(l), max: Math.max(...l) }, perfectAfter1000: l.filter((v) => v <= 1000).length }; S.lastMistake = l.slice(0, 300); }
// ---- the gap dial: how close can good and bad berries be? ----
R.gapDial = {}; for (const g of [0.2, 0.1, 0.05, 0.02, 0.01]) { const m = [], l = []; for (let s = 0; s < 300; s++) { const c = cell(3000 + s, (r) => berryA(r, g), 100000, {}); m.push(c.mistakes); l.push(c.last); } R.gapDial[g] = { cells: 300, medianMistakes: med(m), medianLastMistake: med(l), maxLastMistake: Math.max(...l) }; }
// ---- lying labels: 1 berry in 10 is called the wrong thing ----
{ const a = []; for (let s = 0; s < 300; s++) { const c = cell(5000 + s, (r) => berryA(r, 0.05), 5000, { flip: 0.1 }); a.push(c.tail(1000)); } R.noisy = { cells: 300, flip: 0.1, rightPer100: { min: +(Math.min(...a) * 100).toFixed(1), median: +(med(a) * 100).toFixed(1), max: +(Math.max(...a) * 100).toFixed(1) } }; }
// ---- the job one cell can't do ----
{ const c = cell(R.nell.seed, berryX, 10000, { keep: 10000 }); const acc = []; for (let i = 100; i <= 10000; i += 25) { let s = 0; for (let j = i - 100; j < i; j++) s += c.okv[j]; acc.push(s); }
  R.nellX = { berries: 10000, mistakes: c.mistakes, rightInLast1000: Math.round(c.tail(1000) * 1000), rightPer100Overall: +((1 - c.mistakes / 10000) * 100).toFixed(1) };
  S.nellX = { pts: c.log.pts.slice(0, 400), line: c.log.line.filter((_, i) => i % 25 === 24), acc, cum: c.log.cum.filter((_, i) => i % 25 === 24) };
  const a = []; for (let s = 0; s < 1000; s++) a.push(cell(7000 + s, berryX, 10000, {}).tail(1000)); R.thousandX = { cells: 1000, rightPer100: { min: +(Math.min(...a) * 100).toFixed(1), median: +(med(a) * 100).toFixed(1), max: +(Math.max(...a) * 100).toFixed(1) }, above75: a.filter((v) => v > 0.75).length };
  // the best any single straight line can do, by brute force on 20,000 berries
  const r = rng(99), B = []; for (let i = 0; i < 20000; i++) B.push(berryX(r)); let best = 0; for (let ai = 0; ai < 180; ai++) { const th = (ai / 180) * Math.PI, cx = Math.cos(th), cy = Math.sin(th); for (let ci = -60; ci <= 60; ci++) { const c0 = ci / 40; let ok = 0; for (const [x, y, t] of B) if ((cx * x + cy * y - c0 > 0 ? 1 : -1) === t) ok++; best = Math.max(best, ok, 20000 - ok); } } R.bestLineX = +(best / 200).toFixed(1); }
// ---- a team: helpers in the middle, one cell at the end. Smooth cells, each nudged by its share of the blame (backpropagation). ----
function team(seed, H, n, keep) { const r = rng(seed); const W = [], V = []; for (let h = 0; h < H; h++) { W.push([(r() - 0.5) * 4, (r() - 0.5) * 4, (r() - 0.5) * 2]); V.push((r() - 0.5) * 2); } let vb = (r() - 0.5); const lr = 0.1; const hid = new Array(H);
  const out = (x, y) => { let s = vb; for (let h = 0; h < H; h++) { hid[h] = Math.tanh(W[h][0] * (x - 0.5) * 4 + W[h][1] * (y - 0.5) * 4 + W[h][2]); s += V[h] * hid[h]; } return 1 / (1 + Math.exp(-s)); };
  const tr = rng(424242); const test = []; for (let i = 0; i < 2000; i++) test.push(berryX(tr)); const acc = () => { let ok = 0; for (const [x, y, t] of test) if ((out(x, y) > 0.5 ? 1 : -1) === t) ok++; return ok / 2000; };
  const curve = [], maps = []; const map = () => { let f = ""; for (let j = 0; j < 25; j++) for (let i = 0; i < 40; i++) f += out((i + 0.5) / 40, 1 - (j + 0.5) / 25) > 0.5 ? "3" : "0"; return f; };
  for (let i = 1; i <= n; i++) { const [x, y, t] = berryX(r); const o = out(x, y), d = o - (t > 0 ? 1 : 0); for (let h = 0; h < H; h++) { const g = d * V[h] * (1 - hid[h] * hid[h]); V[h] -= lr * d * hid[h]; W[h][0] -= lr * g * (x - 0.5) * 4; W[h][1] -= lr * g * (y - 0.5) * 4; W[h][2] -= lr * g; } vb -= lr * d;
    if (keep && i % 250 === 0) { curve.push(+(acc() * 100).toFixed(1)); maps.push(map()); } }
  return { acc: acc(), curve, maps }; }
R.teams = {}; for (const H of [1, 2, 3, 4, 8]) { const a = []; for (let s = 0; s < 200; s++) a.push(team(9000 + s, H, 30000, false).acc); R.teams[H] = { teams: 200, berriesEach: 30000, medianRightPer100: +(med(a) * 100).toFixed(1), minRightPer100: +(Math.min(...a) * 100).toFixed(1), solved: a.filter((v) => v >= 0.99).length }; }
{ let pick = null; for (let s = 1; s < 200 && !pick; s++) { const t = team(s, 3, 30000, true); if (t.acc >= 0.995 && t.curve[0] < 78 && t.curve[3] < 90) pick = s; } const t = team(pick, 3, 30000, true); R.nellTeam = { seed: pick, helpers: 3, rightPer100: +(t.acc * 100).toFixed(1), at1000: t.curve[3], at5000: t.curve[19], at30000: t.curve[119], first100At: (t.curve.findIndex((v) => v >= 100) + 1) * 250 }; S.team = { curve: t.curve, maps: t.maps }; }
{ let f = ""; for (let j = 0; j < 25; j++) for (let i = 0; i < 40; i++) { const x = (i + 0.5) / 40, y = 1 - (j + 0.5) / 25; f += (x > 0.5) !== (y > 0.5) ? "3" : "0"; } S.truthX = f; }
fs.writeFileSync(new URL("./results.json", import.meta.url), JSON.stringify(R, null, 1)); fs.writeFileSync(new URL("./series.json", import.meta.url), JSON.stringify(S)); console.log(JSON.stringify(R, null, 1));
