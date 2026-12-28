// Pip Town genes. 1,000 grown Pips per generation. Every Pip carries two copies of one instruction, one from each parent. A parent hands one of its two copies to each child.
// Fair instruction: a parent with two different copies hands over either one, 50/50. Pushy instruction: it gets handed over more often than half the time.
import fs from "fs";
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const N = 1000;
// surv[g] = chance a newborn with g copies of the new instruction grows up. push = chance a one-copy parent hands the new instruction to a child.
function town(seed, { push, surv, start, gens }) { const r = rng(seed); let pop = new Uint8Array(N); for (let i = 0; i < start; i++) pop[i] = 1; // start Pips carry one copy each
  const out = { carriers: [], two: [], copies: [], lost: [], frames: [] }; const rec = (lost) => { let c = 0, t = 0, k = 0; for (const g of pop) { if (g) c++; if (g === 2) t++; k += g; } out.carriers.push(c); out.two.push(t); out.copies.push(k); out.lost.push(lost); };
  rec(0); out.frames.push(Array.from(pop).join(""));
  for (let g = 1; g <= gens; g++) { const next = new Uint8Array(N); let n = 0, births = 0; const give = (p) => (p === 0 ? 0 : p === 2 ? 1 : r() < push ? 1 : 0);
    while (n < N && births < 50 * N) { births++; const a = pop[(r() * N) | 0], b = pop[(r() * N) | 0]; const kid = give(a) + give(b); if (r() < surv[kid]) next[n++] = kid; }
    if (n < N) { out.collapsed = g; break; } pop = next; rec(births - N); if (g <= 300) out.frames.push(Array.from(pop).join("")); }
  return out; }
const R = { pips: N }, S = {}; const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length; const lastAvg = (a, k = 20) => avg(a.slice(-k));
const KINDS = {
  helpful: { push: 0.5, surv: [0.9, 0.95, 1.0], note: "fair; each copy makes a Pip a bit more likely to grow up" },
  harmful: { push: 0.5, surv: [1.0, 0.95, 0.4], note: "fair; hurts the Pip, badly with two copies" },
  pushy: { push: 0.9, surv: [1.0, 0.95, 0.4], note: "same harm, but handed over 9 times in 10" },
  deadly: { push: 0.9, surv: [1.0, 1.0, 0.0], note: "handed over 9 times in 10; a Pip with two copies never grows up" } };
R.kinds = KINDS;
// ---- 1. story towns: 20 Pips start with one copy, 150 generations
for (const k of Object.keys(KINDS)) { const t = town(11, { ...KINDS[k], start: 20, gens: 150 }); const gone = t.carriers.findIndex((c) => c === 0), all = t.carriers.findIndex((c) => c === N);
  R[k] = { start: 20, gens: 150, goneAt: gone, everyoneAt: all, endCarriers: Math.round(lastAvg(t.carriers)), endTwo: Math.round(lastAvg(t.two)), endLostPer1000: Math.round(lastAvg(t.lost)), lostAtStart: t.lost[1], at10: t.carriers[10], at20: t.carriers[20], at30: t.carriers[30], at50: t.carriers[50], peakLost: Math.max(...t.lost) };
  S[k] = { carriers: t.carriers, two: t.two, lost: t.lost, frames: t.frames.slice(0, 151) }; }
// ---- 2. one Pip to start (Hitch), 1,000 towns each: how often does the instruction take hold (still there after 100 generations)?
R.single = {}; for (const k of ["harmful", "pushy", "helpful"]) { let hold = 0; for (let s = 0; s < 1000; s++) { const t = town(2000 + s, { ...KINDS[k], start: 1, gens: 100 }); if (t.carriers[t.carriers.length - 1] > 0) hold++; } R.single[k] = { towns: 1000, tookHold: hold }; }
// Hitch's town: the first seed where one pushy copy takes hold
{ let s = 1; let t; for (; s < 200; s++) { t = town(s, { ...KINDS.pushy, start: 1, gens: 150 }); if (t.carriers[150] > 0) break; } R.hitch = { seed: s, at5: t.carriers[5], at10: t.carriers[10], at20: t.carriers[20], at40: t.carriers[40], everyoneAt: t.carriers.findIndex((c) => c === N), endCarriers: Math.round(lastAvg(t.carriers)), endLostPer1000: Math.round(lastAvg(t.lost)), endTwo: Math.round(lastAvg(t.two)), halfAt: t.carriers.findIndex((c) => c >= 500) }; S.hitch = { carriers: t.carriers, two: t.two, lost: t.lost, frames: t.frames.slice(0, 151) }; }
// ---- 3. the dial: how often the deadly instruction is handed over. 10 towns each, 20 carriers to start, 300 generations
R.dial = {}; for (const push of [0.5, 0.6, 0.7, 0.8, 0.9, 0.95, 1.0]) { const c = [], l = []; let collapsed = 0; for (let s = 0; s < 10; s++) { const t = town(700 + s, { push, surv: KINDS.deadly.surv, start: 20, gens: 300 }); if (t.collapsed) { collapsed++; continue; } c.push(lastAvg(t.carriers)); l.push(lastAvg(t.lost)); } R.dial[push] = { towns: 10, collapsed, carriers: c.length ? Math.round(avg(c)) : null, lostPer1000: l.length ? Math.round(avg(l)) : null }; }
// what collapse looks like: push = 1.0, one town
{ const t = town(700, { push: 1.0, surv: KINDS.deadly.surv, start: 20, gens: 300 }); R.collapse = { collapsedAt: t.collapsed ?? null, carriers: t.carriers.filter((_, i) => i % 5 === 0) }; S.collapse = { carriers: t.carriers, lost: t.lost, frames: t.frames }; }
fs.writeFileSync("results.json", JSON.stringify(R, null, 1)); fs.writeFileSync("series.json", JSON.stringify(S));
console.log(JSON.stringify(R, (k, v) => (typeof v === "number" ? +v.toFixed(3) : v)));
