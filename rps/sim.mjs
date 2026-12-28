// Pip Town: "rock paper scissors". Runs every experiment and writes results.json. Seeded: same numbers every run.
import fs from 'fs';
import { rng, coin, habit, trick, reader, careful, always, match, result, up, down } from './players.mjs';
import { town } from './town.mjs';
const out = { made: 'node sim.mjs', note: 'win/lose are per 100 throws; matchWin = share of matches won outright (more wins than the other Pip)' };
const P = { coin, habit: habit(), trick, reader, careful: careful(), rock: always(0), paper: always(1), scissors: always(2) };
const pct = x => Math.round(x * 1000) / 10;
function duel(seed, A, B, T, N) { const r = rng(seed); let w = 0, l = 0, mw = 0, ml = 0; for (let i = 0; i < N; i++) { const [x, y] = match(r, A, B, T); w += x; l += y; if (x > y) mw++; else if (y > x) ml++; } return { win: pct(w / N / T), lose: pct(l / N / T), tie: pct(1 - (w + l) / N / T), matchWin: pct(mw / N), matchLose: pct(ml / N), matchDraw: pct(1 - (mw + ml) / N) }; }
// first to K wins (ties are thrown again)
function firstTo(seed, A, B, K, N) { const r = rng(seed); let aw = 0, throws = 0; for (let i = 0; i < N; i++) { const a = A(), b = B(); let ma = a.first(r), mb = b.first(r), wa = 0, wb = 0; for (;;) { throws++; const res = result(ma, mb); if (res === 1) wa++; else if (res === -1) wb++; if (wa === K || wb === K) break; const na = a.next(r, ma, mb, res), nb = b.next(r, mb, ma, -res); ma = na; mb = nb; } if (wa === K) aw++; } return { win: pct(aw / N), throws: Math.round(throws / N * 10) / 10 }; }

// 1. every style against every style, 50-throw matches, 20,000 matches each
out.matrix = { T: 50, matches: 20000, rows: {} };
let s = 100;
for (const a of Object.keys(P)) { out.matrix.rows[a] = {}; for (const b of Object.keys(P)) out.matrix.rows[a][b] = duel(s++, P[a], P[b], 50, 20000); }

// 2. short formats people really play, against a habit Pip
out.formats = {};
for (const a of ['coin', 'paper', 'trick', 'reader', 'careful']) { out.formats[a] = {}; for (const K of [1, 2, 3, 5, 10]) out.formats[a]['firstTo' + K] = firstTo(s++, P[a], P.habit, K, 40000); }
// opening throw only: what beats a habit Pip's first throw
out.opening = {}; for (const a of ['rock', 'paper', 'scissors']) out.opening[a] = out.formats[a === 'paper' ? 'paper' : a]?.firstTo1 || firstTo(s++, P[a], P.habit, 1, 40000);
out.opening.rock = firstTo(s++, P.rock, P.habit, 1, 40000); out.opening.scissors = firstTo(s++, P.scissors, P.habit, 1, 40000);

// 3. the dial: how strong does the habit have to be? (1/3 = no habit)
out.dial = {};
for (const h of [1 / 3, 0.36, 0.4, 0.45, 0.5, 0.6, 0.7]) {
  const H = habit(h, h), key = h.toFixed(2);
  // napkin: after a win or loss the trick wins with chance h, ties (1-h)/2, loses (1-h)/2; after a tie it is thirds
  const d = (2 / 3) / (1 - (1 + h) / 2 + 2 / 3) ; // share of throws that follow a decided throw... solved from d = d*(1+h)/2 + (1-d)*2/3
  const pw = d * h + (1 - d) / 3, pl = d * (1 - h) / 2 + (1 - d) / 3;
  out.dial[key] = { trick: duel(s++, trick, H, 50, 20000), reader: duel(s++, reader, H, 50, 20000), trickFirstTo2: firstTo(s++, trick, H, 2, 40000), trickFirstTo5: firstTo(s++, trick, H, 5, 40000), napkinWin: pct(pw), napkinLose: pct(pl) };
}

// 4. how fast does the Reader learn? net wins per 100 throws, in blocks of 25 throws, 300-throw matches
function curve(seed, A, B, T, N, blk) { const r = rng(seed), net = new Array(T / blk).fill(0); for (let i = 0; i < N; i++) { const log = match(r, A, B, T, true)[3]; log.forEach(([x, y], t) => { net[Math.floor(t / blk)] += result(x, y); }); } return net.map(v => pct(v / N / blk)); }
out.learning = { block: 25, readerVsHabit: curve(s++, reader, P.habit, 300, 6000, 25), readerVsTrick: curve(s++, reader, trick, 300, 6000, 25), carefulVsHabit: curve(s++, P.careful, P.habit, 300, 6000, 25), carefulVsReader: curve(s++, P.careful, reader, 300, 6000, 25) };
out.long = { readerVsHabit300: duel(s++, reader, P.habit, 300, 4000), carefulVsHabit300: duel(s++, P.careful, P.habit, 300, 4000), trickVsHabit300: duel(s++, trick, P.habit, 300, 4000) };

// 5. the fair: 1,024 Pips, knockout, 10 rounds, each match first to 5 wins. Otis is the only odd one out; the rest are habit Pips.
out.fair = { entrants: 1024, rounds: 10, firstTo: 5, runs: 20000 };
for (const a of ['coin', 'paper', 'trick', 'reader', 'careful']) { const r = rng(s++); let champ = 0, rounds = 0; for (let i = 0; i < 20000; i++) { let k = 0; for (; k < 10; k++) { const A = P[a](), B = P.habit(); let ma = A.first(r), mb = B.first(r), wa = 0, wb = 0; for (;;) { const res = result(ma, mb); if (res === 1) wa++; else if (res === -1) wb++; if (wa === 5 || wb === 5) break; const na = A.next(r, ma, mb, res), nb = B.next(r, mb, ma, -res); ma = na; mb = nb; } if (wb === 5) break; } rounds += k; if (k === 10) champ++; } out.fair[a] = { champion: pct(champ / 20000), oneIn: champ ? Math.round(20000 / champ) : null, roundsWon: Math.round(rounds / 20000 * 100) / 100 }; }

// 6. the town copies. Styles spread when they score better (see town.mjs).
const styles = { habit: P.habit, trick, reader, careful: P.careful, coin };
const half = (hist, i, n) => hist.findIndex(h => h[i] >= n);
// 6a. one trick user in a habit town, 100 towns
{ const wk50 = [], wk99 = [], took = []; let story = null; for (let t = 0; t < 100; t++) { const o = town(1000 + t, styles, { habit: 999, trick: 1 }, { weeks: 120 }); const a = half(o.hist, 1, 500), b = half(o.hist, 1, 990); took.push(a >= 0); if (a >= 0) { wk50.push(a); wk99.push(b); } if (t === 0) story = o; }
  const mean = a => Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10;
  out.townTrick = { towns: 100, tookOver: took.filter(Boolean).length, weekHalf: mean(wk50), weekAll: mean(wk99.filter(x => x >= 0)), story: { seed: 1000, trickCount: story.hist.map(h => h[1]), trickAvg: story.avg.map(a => a[1] == null ? null : Math.round(a[1] * 1000) / 10), habitAvg: story.avg.map(a => a[0] == null ? null : Math.round(a[0] * 1000) / 10) } }; }
// 6b. one Reader in a town where everyone uses the trick
{ const wk50 = [], took = []; let story = null; for (let t = 0; t < 100; t++) { const o = town(2000 + t, styles, { trick: 999, reader: 1 }, { weeks: 80 }); const a = half(o.hist, 2, 500); took.push(a >= 0); if (a >= 0) wk50.push(a); if (t === 0) story = o; }
  out.townReader = { towns: 100, tookOver: took.filter(Boolean).length, weekHalf: Math.round(wk50.reduce((x, y) => x + y, 0) / wk50.length * 10) / 10, story: { seed: 2000, readerCount: story.hist.map(h => h[2]), trickAvg: story.avg.map(a => a[1] == null ? null : Math.round(a[1] * 1000) / 10), readerAvg: story.avg.map(a => a[2] == null ? null : Math.round(a[2] * 1000) / 10) } }; }
// 6c. everything allowed: start from the habit town plus one trick user; each week 2 Pips in 1,000 try a random style. 400 weeks, 60 towns.
{ const fin = [0, 0, 0, 0, 0], peak = [0, 0, 0, 0, 0], peakWk = [0, 0, 0, 0, 0]; let story = null; const T = 60;
  for (let t = 0; t < T; t++) { const o = town(3000 + t, styles, { habit: 999, trick: 1 }, { weeks: 400, spark: 0.002 }); const last = o.hist.slice(-100); for (let i = 0; i < 5; i++) { fin[i] += last.reduce((x, h) => x + h[i], 0) / last.length / T; let m = 0, mw = 0; o.hist.forEach((h, w) => { if (h[i] > m) { m = h[i]; mw = w; } }); peak[i] += m / T; peakWk[i] += mw / T; } if (t === 0) story = o; }
  out.townAll = { towns: T, weeks: 400, sparkPerPipPerWeek: 0.002, names: Object.keys(styles), last100WeeksAvg: fin.map(x => Math.round(x)), peakAvg: peak.map(x => Math.round(x)), peakWeekAvg: peakWk.map(x => Math.round(x)), story: { seed: 3000, every5: story.hist.filter((_, w) => w % 5 === 0) } }; }

// 7. what does the final town look like from outside? careful vs careful: how often is each one actually using a read, and how predictable is it
{ const r = rng(s++); let used = 0, tot = 0; const cnt = [0, 0, 0]; let rep = 0, dec = 0;
  for (let i = 0; i < 4000; i++) { const log = match(r, P.careful, P.careful, 50, true)[3]; log.forEach(([x, y], t) => { cnt[x]++; if (t > 0) { const [px, py] = log[t - 1]; const res = result(px, py); if (res === 1) { dec++; if (x === px) rep++; } } }); }
  out.finalTown = { carefulVsCareful: out.matrix.rows.careful.careful, throwShare: cnt.map(c => pct(c / (4000 * 50))), repeatAfterWin: pct(rep / dec) };
  // trick used against a careful Pip, and against a coin
  out.finalTown.trickVsCareful = out.matrix.rows.trick.careful; out.finalTown.trickVsCoin = out.matrix.rows.trick.coin; }
fs.writeFileSync(new URL('./results.json', import.meta.url), JSON.stringify(out, null, 1));
console.log('done');
