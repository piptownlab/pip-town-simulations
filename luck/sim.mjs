// Pip Town coin flips. 1,000 Pips flip fair coins. Nothing is typed in by hand: every number in the video is read from results.json.
import fs from "fs";
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const N = 1000, R = {}, S = {};
const C = (n, k) => { let x = 1; for (let i = 1; i <= k; i++) x = (x * (n - k + i)) / i; return x; };
// ---- A. one town, ten flips each. Penny is Pip 0.
{ const r = rng(7); const heads = new Array(N).fill(0); const frames = [], hists = []; const seq = [];
  for (let k = 0; k < 10; k++) { let f = ""; for (let i = 0; i < N; i++) { const h = r() < 0.5 ? 1 : 0; heads[i] += h; f += h ? "3" : "0"; if (i === 0) seq.push(h); } frames.push(f); const hh = new Array(11).fill(0); heads.forEach((v) => hh[v]++); hists.push(hh); }
  const hist = hists[9]; R.ten = { pips: N, hist, exact: hist.map((_, k) => (C(10, k) / 1024) * N), five: hist[5], fourToSix: hist[4] + hist[5] + hist[6], zero: hist[0], ten: hist[10], pennySeq: seq, pennyHeads: seq.reduce((a, b) => a + b, 0), ways5: C(10, 5), waysAll: 1024, ways10: 1 };
  S.tenFrames = frames; S.tenHists = hists; S.tenHeads = heads; }
// ---- B. 200 towns of 1,000, ten flips each: how steady is the prediction, and who flips ten heads?
{ const r = rng(21); let fives = [], tens = 0, townsWithTen = 0, again = 0, zeros = 0;
  for (let t = 0; t < 200; t++) { let five = 0, ten = 0; for (let i = 0; i < N; i++) { let h = 0; for (let k = 0; k < 10; k++) h += r() < 0.5 ? 1 : 0; if (h === 5) five++; if (h === 0) zeros++; if (h === 10) { ten++; let g = 0; for (let k = 0; k < 10; k++) g += r() < 0.5 ? 1 : 0; again += g; } } fives.push(five); tens += ten; if (ten > 0) townsWithTen++; }
  R.towns = { towns: 200, fiveMin: Math.min(...fives), fiveMax: Math.max(...fives), fiveAvg: fives.reduce((a, b) => a + b, 0) / 200, tenHeadPips: tens, townsWithTen, tenHeadNextAvg: again / tens, zeroHeadPips: zeros }; S.fives = fives; }
// ---- C. the same 1,000 Pips keep flipping: 100 flips, then 10,000. Track share and count gap, streaks, and "tails is due".
{ const r = rng(33); const FL = 10000; const heads = new Array(N).fill(0); const marks = [10, 100, 1000, 10000]; const at = {}; const pennyShare = [], pennyGap = []; const samp = []; for (let e = 0; e <= 40; e++) samp.push(Math.round(Math.pow(10, 1 + (e / 40) * 3)));
  let after5 = 0, after5H = 0, after5T = 0, after5TH = 0; const run = new Array(N).fill(0), last = new Array(N).fill(-1), longest100 = new Array(N).fill(0);
  const hist100 = new Array(101).fill(0); const histK = []; const band = [], bandAt = []; 
  for (let k = 1; k <= FL; k++) { for (let i = 0; i < N; i++) { const h = r() < 0.5 ? 1 : 0;
      if (run[i] >= 5) { if (last[i] === 1) { after5++; after5H += h; } else { after5T++; after5TH += h; } }
      if (h === last[i]) run[i]++; else { run[i] = 1; last[i] = h; } if (k <= 100 && run[i] > longest100[i]) longest100[i] = run[i]; heads[i] += h; }
    if (k <= 100) { const hk = new Array(101).fill(0); heads.forEach((v) => hk[v]++); histK.push(hk); } if (k === 100) heads.forEach((v) => hist100[v]++);
    if (marks.includes(k)) { const sh = heads.map((v) => v / k); const gap = heads.map((v) => Math.abs(v - k / 2)); at[k] = { flips: k, minShare: Math.min(...sh), maxShare: Math.max(...sh), within1pt: sh.filter((s) => Math.abs(s - 0.5) <= 0.0100001).length, within5pt: sh.filter((s) => Math.abs(s - 0.5) <= 0.0500001).length, within10pt: sh.filter((s) => Math.abs(s - 0.5) <= 0.1000001).length, avgGapCount: gap.reduce((a, b) => a + b, 0) / N, maxGapCount: Math.max(...gap), pennyHeads: heads[0], exactlyHalf: heads.filter((v) => v * 2 === k).length }; }
    if (samp.includes(k)) { pennyShare.push([k, heads[0] / k]); pennyGap.push([k, heads[0] - k / 2]); const sh = heads.map((v) => v / k).sort((a, b) => a - b); band.push([k, sh[25], sh[975], sh[0], sh[N - 1]]); } }
  R.long = { at, hist100, in40to60: hist100.slice(40, 61).reduce((a, b) => a + b, 0), in45to55: hist100.slice(45, 56).reduce((a, b) => a + b, 0), exactly50: hist100[50], min100: hist100.findIndex((v) => v > 0), max100: 100 - [...hist100].reverse().findIndex((v) => v > 0),
    after5Heads: { times: after5, nextHeads: after5H, share: after5H / after5 }, after5Tails: { times: after5T, nextHeads: after5TH, share: after5TH / after5T },
    streak100: { avgLongest: longest100.reduce((a, b) => a + b, 0) / N, sixOrMore: longest100.filter((v) => v >= 6).length, fiveOrMore: longest100.filter((v) => v >= 5).length, eightOrMore: longest100.filter((v) => v >= 8).length, max: Math.max(...longest100), penny: longest100[0] } };
  S.pennyShare = pennyShare; S.pennyGap = pennyGap; S.band = band; S.hist100 = hist100; S.histK = histK; }
// ---- D. bigger crowds: a million Pips, ten flips each (counts only)
{ const r = rng(55); const hh = new Array(11).fill(0); for (let i = 0; i < 1e6; i++) { let h = 0; for (let k = 0; k < 10; k++) h += r() < 0.5 ? 1 : 0; hh[h]++; } R.million = { pips: 1e6, hist: hh, exact5: (C(10, 5) / 1024) * 1e6, five: hh[5], ten: hh[10], exact10: 1e6 / 1024, offBy5: Math.abs(hh[5] - (C(10, 5) / 1024) * 1e6) }; }
fs.writeFileSync("results.json", JSON.stringify(R, null, 1)); fs.writeFileSync("series.json", JSON.stringify(S));
const show = JSON.parse(JSON.stringify(R)); delete show.long.hist100; console.log(JSON.stringify(show, (k, v) => (typeof v === "number" ? +v.toFixed(4) : v)));
