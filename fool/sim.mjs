// Pip Town: "How Easily Can You Fool Yourself?"  Seeded. Sage's lucky hat does NOTHING: every throw at the ring toss hits with chance 0.5, hat or no hat.
// A study = n throws with the hat and n without. "Convincing" = the hat's lead is so big that pure luck gives it only about 1 time in 20 (one-sided z > 1.645).
import fs from "fs";
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const Z = 1.645; const z = (h, m, n1, n2) => { const p = (h + m) / (n1 + n2); const se = Math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2)); return se === 0 ? 0 : (h / n1 - m / n2) / se; };
const N = 100, STUDIES = 10000, LOOKS = { from: 20, step: 10, to: 200 }, MEASURES = 10, EXCUSES = 5; // excuses: Sage may throw out up to 5 throws in every 100 on each side (hat misses blamed on the wind, no-hat hits called flukes)
const throws = (r, n, p) => { const a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = r() < p ? 1 : 0; return a; };
const sum = (a, n) => { let s = 0; for (let i = 0; i < n; i++) s += a[i]; return s; };
// one study with any mix of tricks. returns true if Sage ends up "convinced"
function study(r, { peek = false, measures = 1, excuses = 0, n = N, pHat = 0.5, looks = LOOKS }) {
  const max = peek ? looks.to : n; const H = [], M = []; for (let k = 0; k < measures; k++) { H.push(throws(r, max, k === 0 ? pHat : 0.5)); M.push(throws(r, max, 0.5)); }
  const check = (nn) => { for (let k = 0; k < measures; k++) { let h = sum(H[k], nn), m = sum(M[k], nn); if (z(h, m, nn, nn) > Z) return true; if (excuses) { const ex = Math.floor(nn * excuses / N); const dropH = Math.min(ex, nn - h), dropM = Math.min(ex, m); if (z(h, m - dropM, nn - dropH, nn - dropM) > Z) return true; } } return false; };
  if (!peek) return check(n); for (let nn = looks.from; nn <= looks.to; nn += looks.step) if (check(nn)) return nn; return false; }
const R = { rule: { hit: 0.5, throwsEach: N, convincing: "about 1 in 20 by luck", looks: LOOKS, measures: MEASURES, excuses: EXCUSES, studies: STUDIES } }, S = {};
function batch(name, seed, opt) { const r = rng(seed); let w = 0; let f = ""; for (let i = 0; i < STUDIES; i++) { const ok = !!study(r, opt); if (ok) w++; if (i < 1000) f += ok ? "3" : "0"; } R[name] = { wins: w, per100: +(w / STUDIES * 100).toFixed(1), first1000: (f.match(/3/g) || []).length }; S[name] = f; return R[name]; }
batch("honest", 11, {}); batch("peek", 12, { peek: true }); batch("measures", 13, { measures: MEASURES }); batch("excuses", 14, { excuses: EXCUSES }); batch("all", 15, { peek: true, measures: MEASURES, excuses: EXCUSES });
// how the three habits stack, one at a time
batch("peekMeasures", 16, { peek: true, measures: MEASURES });
// dial: how many measures
R.measuresDial = {}; for (const k of [1, 2, 3, 5, 10, 20]) { const r = rng(100 + k); let w = 0; for (let i = 0; i < STUDIES; i++) if (study(r, { measures: k })) w++; R.measuresDial[k] = +(w / STUDIES * 100).toFixed(1); }
// dial: how often Sage looks (stop the first time it looks convincing), always up to 200 throws each
R.peekDial = {}; for (const step of [180, 90, 45, 20, 10, 5, 1]) { const r = rng(200 + step); let w = 0; const looks = { from: 20, step, to: 200 }; for (let i = 0; i < STUDIES; i++) if (study(r, { peek: true, looks })) w++; R.peekDial[step] = { looks: Math.floor(180 / step) + 1, per100: +(w / STUDIES * 100).toFixed(1) }; }
// the drawer: 1,000 Sages each run 20 honest studies and only talk about the ones that worked
{ const r = rng(31); let any = 0, tot = 0; const per = []; for (let s = 0; s < 1000; s++) { let w = 0; for (let i = 0; i < 20; i++) if (study(r, {})) w++; if (w > 0) any++; tot += w; per.push(w); } R.drawer = { sages: 1000, studiesEach: 20, withAtLeastOne: any, avgWins: +(tot / 1000).toFixed(2) }; S.drawer = per.map((w) => (w > 0 ? "3" : "0")).join(""); }
// the fix: every "convincing" result from the all-tricks study gets repeated once, honestly, by the plan written in advance
{ const r = rng(41); let wins = 0, held = 0; for (let i = 0; i < STUDIES; i++) if (study(r, { peek: true, measures: MEASURES, excuses: EXCUSES })) { wins++; if (study(r, {})) held++; } R.repeat = { firstWins: wins, heldUp: held, heldPer100OfAll: +(held / STUDIES * 100).toFixed(1), heldPer100OfWins: +(held / wins * 100).toFixed(1) }; }
// the cost: a hat that REALLY works a little (hit chance 0.55 instead of 0.5). How often does the honest test notice?
R.real = {}; for (const n of [100, 400, 1000, 2000]) { const r = rng(500 + n); let w = 0; for (let i = 0; i < STUDIES; i++) if (study(r, { n, pHat: 0.55 })) w++; R.real[n] = +(w / STUDIES * 100).toFixed(1); }
// Sage's own story: honest answer at 100 throws is "nothing"; peeking finds a convincing moment; by 200 throws it is nothing again
{ let pick = null; for (let seed = 1; seed < 20000 && !pick; seed++) { const r = rng(seed); const H = throws(r, 200, 0.5), M = throws(r, 200, 0.5); const zs = []; let h = 0, m = 0; for (let i = 0; i < 200; i++) { h += H[i]; m += M[i]; zs.push(z(h, m, i + 1, i + 1)); }
    const at = (n) => zs[n - 1]; let stop = 0; for (let nn = 20; nn <= 200; nn += 10) if (at(nn) > Z) { stop = nn; break; }
    if (stop >= 120 && stop <= 160 && at(100) < 0.6 && at(100) > -0.3 && at(200) < 0.5 && at(60) < 1.2) { const ch = [], cm = []; h = 0; m = 0; for (let i = 0; i < 200; i++) { h += H[i]; m += M[i]; ch.push(h); cm.push(m); } pick = { seed, stop, hatAt100: ch[99], noAt100: cm[99], hatAtStop: ch[stop - 1], noAtStop: cm[stop - 1], hatAt200: ch[199], noAt200: cm[199] }; S.story = { hat: ch, no: cm, z: zs.map((v) => +v.toFixed(3)), H: Array.from(H).join(""), M: Array.from(M).join("") }; } }
  R.story = pick; }
// luck's own lead needed to look convincing at 100 throws each
{ let need = 0; for (let d = 0; d <= 50; d++) if (z(50 + d / 2, 50 - d / 2, 100, 100) > Z) { need = d; break; } R.rule.leadNeededAt100 = need; }
fs.writeFileSync(new URL("./results.json", import.meta.url), JSON.stringify(R, null, 1)); fs.writeFileSync(new URL("./series.json", import.meta.url), JSON.stringify(S)); console.log(JSON.stringify(R, null, 1));
