// Pip Town snow shovelling. A clear path is worth B berries to every Pip on the street. Clearing it costs C in total, split between whoever shovels.
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; const t = a[i]; a[i] = a[j]; a[j] = t; } };
// kinds: 0 = never shovels, 1 = always shovels, 2 = fair (shovels on day one, then only if enough of the street shovelled yesterday)
// o: {n pop, size street size, B, C, gens, rounds (new streets per generation), days (mornings on the same street), start [never, always, fair], mut, kinds allowed, seed}
export function run(o) {
  const { n = 1000, size = 2, B = 6, C = 4, gens = 300, rounds = 4, days = 1, mut = 0.005, kinds = [0, 1], seed = 1 } = o; const r = rng(seed);
  let pop = []; o.start.forEach((c, k) => { for (let i = 0; i < c; i++) pop.push(k); });
  const idx = pop.map((_, i) => i); const series = []; const need = Math.ceil((size - 1) / 2); let last = null;
  for (let g = 0; g <= gens; g++) {
    const pay = new Float64Array(n); let st = 0, none = 0, one = 0, all = 0, shov = 0, slots = 0, tot = 0;
    for (let rd = 0; rd < rounds; rd++) { shuffle(idx, r);
      for (let s = 0; s + size <= n; s += size) { let prev = -1;
        for (let d = 0; d < days; d++) { let k = 0; const act = [];
          for (let j = 0; j < size; j++) { const t = pop[idx[s + j]]; let a = t === 1 ? 1 : t === 0 ? 0 : d === 0 ? 1 : (prevAct(prev, j) >= need ? 1 : 0); act.push(a); k += a; }
          function prevAct(p, j) { return p.k - p.act[j]; }
          for (let j = 0; j < size; j++) { const v = k > 0 ? B - (act[j] ? C / k : 0) : 0; pay[idx[s + j]] += v; tot += v; }
          st++; if (k === 0) none++; else if (k === 1) one++; if (k === size) all++; shov += k; slots += size; prev = { k, act }; } } }
    const cnt = [0, 0, 0]; for (const t of pop) cnt[t]++;
    last = { cnt, none: none / st, one: one / st, all: all / st, shovShare: shov / slots, avg: tot / slots };
    series.push(last); if (g === gens) break;
    const per = rounds * days; const w = new Float64Array(n); let sum = 0; for (let i = 0; i < n; i++) { sum += Math.max(0.01, 3 + pay[i] / per); w[i] = sum; }
    const nx = new Array(n); for (let i = 0; i < n; i++) { const x = r() * sum; let lo = 0, hi = n - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (w[m] < x) lo = m + 1; else hi = m; } let t = pop[lo]; if (r() < mut) t = kinds[(r() * kinds.length) | 0]; nx[i] = t; }
    pop = nx; }
  return { series, last };
}
/** average over the last `tail` generations of `towns` towns */
export function many(o, towns = 100, tail = 100) { const a = { none: 0, one: 0, all: 0, shovShare: 0, avg: 0, cnt: [0, 0, 0] }; let k = 0; const ends = [];
  for (let t = 0; t < towns; t++) { const s = run({ ...o, seed: (o.seed ?? 1) * 1000 + t }).series; ends.push(s[s.length - 1].cnt);
    for (const x of s.slice(-tail)) { k++; for (const f of ["none", "one", "all", "shovShare", "avg"]) a[f] += x[f]; x.cnt.forEach((c, i) => (a.cnt[i] += c)); } }
  for (const f of ["none", "one", "all", "shovShare", "avg"]) a[f] /= k; a.cnt = a.cnt.map((c) => c / k); a.ends = ends; return a; }
