// The fair league: 1,000 Pips, each with a way of playing. Every week each Pip plays `games` matches of T throws
// against random Pips. Then each Pip looks at one other Pip; if that Pip scored better this week, it may copy
// that Pip's way of playing (the bigger the gap, the more likely). `spark` = chance per Pip per week of trying a random style.
import { rng, match } from './players.mjs';
export function town(seed, styles, start, { N = 1000, weeks = 200, T = 20, games = 2, k = 4, spark = 0, sparkStyles = null, inject = [] } = {}) {
  const r = rng(seed), names = Object.keys(styles), S = names.length;
  const who = new Int8Array(N); let i = 0;
  for (const [n, c] of Object.entries(start)) for (let j = 0; j < c; j++) who[i++] = names.indexOf(n);
  const hist = [], score = new Float64Array(N), played = new Int32Array(N), avg = [];
  const sp = (sparkStyles || names).map(n => names.indexOf(n));
  for (let w = 0; w < weeks; w++) {
    for (const [wk, n, c] of inject) if (wk === w) for (let j = 0; j < c; j++) who[Math.floor(r() * N)] = names.indexOf(n);
    const cnt = new Array(S).fill(0); for (let p = 0; p < N; p++) cnt[who[p]]++; hist.push(cnt);
    score.fill(0); played.fill(0);
    for (let p = 0; p < N; p++) for (let g = 0; g < games; g++) {
      let q = Math.floor(r() * (N - 1)); if (q >= p) q++;
      const [a, b] = match(r, styles[names[who[p]]], styles[names[who[q]]], T);
      score[p] += a - b; score[q] += b - a; played[p] += T; played[q] += T;
    }
    const sa = new Array(S).fill(0); for (let p = 0; p < N; p++) sa[who[p]] += score[p] / played[p];
    avg.push(sa.map((x, s) => cnt[s] ? x / cnt[s] : null));
    const nw = Int8Array.from(who);
    for (let p = 0; p < N; p++) {
      let q = Math.floor(r() * (N - 1)); if (q >= p) q++;
      const gap = score[q] / played[q] - score[p] / played[p];
      if (gap > 0 && r() < gap * k) nw[p] = who[q];
      if (spark && r() < spark) nw[p] = sp[Math.floor(r() * sp.length)];
    }
    who.set(nw);
  }
  return { names, hist, avg };
}
