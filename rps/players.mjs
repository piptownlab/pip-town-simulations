// Pip Town, rock paper scissors. Our own model. Moves: 0 rock, 1 paper, 2 scissors.
// up(x) beats x. down(x) is beaten by x.
export const up = x => (x + 1) % 3, down = x => (x + 2) % 3;
export const result = (a, b) => (a === b ? 0 : a === up(b) ? 1 : -1); // from a's side
export function rng(seed) { let s = seed >>> 0; return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pick3 = (r, p0, p1) => { const u = r(); return u < p0 ? 0 : u < p0 + p1 ? 1 : 2; };

// Each maker returns a fresh player: {first(r), next(r, myLast, oppLast, res)}; res is from my side.
export const coin = () => ({ name: 'coin', first: r => pick3(r, 1 / 3, 1 / 3), next: r => pick3(r, 1 / 3, 1 / 3) });

// Habit Pip: opens with rock a little more often; after a win tends to repeat; after a loss tends to switch
// to the thing that would have beaten what just beat it (= the thing its own throw beats). Ties: no habit.
// ws / ls are the chances of following each habit (1/3 = no habit at all).
export const habit = (ws = 0.5, ls = 0.5, rock = 0.36) => () => ({
  name: 'habit', first: r => pick3(r, rock, (1 - rock) * 0.52),
  next: (r, me, opp, res) => {
    if (res === 1) { const u = r(); return u < ws ? me : u < ws + (1 - ws) / 2 ? up(me) : down(me); }
    if (res === -1) { const u = r(); return u < ls ? down(me) : u < ls + (1 - ls) / 2 ? me : up(me); }
    return pick3(r, 1 / 3, 1 / 3);
  },
});
// The Trick (the rule from the news stories): opens paper. If I won, they will switch to what beats my throw's
// beater... which is beaten by the thing they just threw, so throw what they just threw. If I lost, they will repeat, so beat it.
export const trick = () => ({ name: 'trick', first: () => 1, next: (r, me, opp, res) => res === 1 ? opp : res === -1 ? up(opp) : pick3(r, 1 / 3, 1 / 3) });
// Always the same throw.
export const always = m => () => ({ name: 'always', first: () => m, next: () => m });
// Reader: knows no trick. Keeps a tally of what this opponent threw next after each (their last, my last) pair,
// and throws whatever would have scored best against that tally. No tally yet = random.
export const reader = () => {
  const c = new Float64Array(27);
  let pm = -1, po = -1;
  return {
    name: 'reader', first: r => pick3(r, 1 / 3, 1 / 3),
    next(r, me, opp) {
      if (pm >= 0) c[(po * 3 + pm) * 3 + opp]++;
      pm = me; po = opp;
      const k = (opp * 3 + me) * 3, n = [c[k], c[k + 1], c[k + 2]];
      if (n[0] + n[1] + n[2] === 0) return pick3(r, 1 / 3, 1 / 3);
      // value of throwing m = (times they threw what m beats) - (times they threw what beats m)
      let best = [], bv = -1e9;
      for (let m = 0; m < 3; m++) { const v = n[down(m)] - n[up(m)]; if (v > bv + 1e-9) { bv = v; best = [m]; } else if (Math.abs(v - bv) < 1e-9) best.push(m); }
      return best[Math.floor(r() * best.length)];
    },
  };
};
// Careful Reader: makes the same read every throw, but only USES it while the read has been paying
// (net score of its last `win` reads above `need`). Otherwise it flips the three-sided coin.
export const careful = (win = 20, need = 2) => () => {
  const R = reader(); let read = -1; const hist = [];
  return {
    name: 'careful', first: r => pick3(r, 1 / 3, 1 / 3),
    next(r, me, opp) {
      if (read >= 0) { hist.push(result(read, opp)); if (hist.length > win) hist.shift(); }
      read = R.next(r, me, opp);
      const s = hist.reduce((a, b) => a + b, 0);
      return hist.length >= 6 && s >= need ? read : pick3(r, 1 / 3, 1 / 3);
    },
  };
};
// One match of T throws. Returns [winsA, winsB, ties, per-throw results from A's side].
export function match(r, A, B, T, keep = false) {
  const a = A(), b = B(); let ma = a.first(r), mb = b.first(r), wa = 0, wb = 0, ti = 0; const log = keep ? [] : null;
  for (let t = 0; t < T; t++) {
    const res = result(ma, mb); if (res === 1) wa++; else if (res === -1) wb++; else ti++;
    if (log) log.push([ma, mb]);
    const na = a.next(r, ma, mb, res), nb = b.next(r, mb, ma, -res); ma = na; mb = nb;
  }
  return [wa, wb, ti, log];
}
