import { run, many } from "./town.mjs"; import fs from "fs";
const T = 100; const R = { rules: { n: 1000, B: 6, C: 4, gens: 300, towns: T, mornings: 4 } }, S = {};
const pick = (a) => ({ shov: a.shovShare, none: a.none, one: a.one, all: a.all, avg: a.avg, cnt: a.cnt, oneOfCleared: a.one / (1 - a.none) });
// story town: 999 shovellers and one sitter
const st = run({ start: [1, 999, 0], seed: 7 }); S.story = st.series.map((x) => x.cnt[0]); S.storyOne = st.series.map((x) => x.one); S.storyAvg = st.series.map((x) => x.avg);
R.story = { halfAt: S.story.findIndex((v) => v >= 450), g20: S.story[20], g50: S.story[50], end: S.story[300], first: st.series[0], last100: pick(many({ start: [1, 999, 0], seed: 7 }, 1)) };
const lo = run({ start: [900, 100, 0], seed: 8 }); S.fromFew = lo.series.map((x) => x.cnt[0]);
R.basic = pick(many({ start: [1, 999, 0] }, T)); R.basicEnds = (() => { const e = many({ start: [1, 999, 0] }, T).ends.map((c) => c[0]); return { min: Math.min(...e), max: Math.max(...e) }; })();
R.fromFew = pick(many({ start: [900, 100, 0] }, T));
R.cost = {}; for (const C of [1, 2, 3, 4, 5, 5.5, 6.5]) R.cost[C] = pick(many({ start: [500, 500, 0], C }, T));
R.size = {}; for (const size of [2, 3, 5, 10, 20]) R.size[size] = pick(many({ start: [500, 500, 0], size }, T));
const FO = { days: 20, rounds: 1, kinds: [0, 1, 2], gens: 600 };
R.fair = {}; for (const F of [100, 300, 500, 700, 1000]) { const rest = 1000 - F; R.fair[F] = pick(many({ ...FO, start: [rest / 2, rest / 2, F] }, T, 300)); }
R.fairDays = {}; for (const days of [2, 3, 5, 10, 20]) R.fairDays[days] = pick(many({ ...FO, days, start: [0, 0, 1000] }, T, 300));
R.fairSize = {}; for (const size of [3, 5]) R.fairSize[size] = pick(many({ ...FO, size, start: [0, 0, 1000] }, T, 300));
const f3 = run({ ...FO, start: [350, 350, 300], seed: 11 }); S.fair300 = f3.series.map((x) => x.cnt); const f10 = run({ ...FO, start: [0, 0, 1000], seed: 12 }); S.fair1000 = f10.series.map((x) => x.cnt); S.fair1000all = f10.series.map((x) => x.all);
R.fair300goneAt = S.fair300.findIndex((c) => c[2] < 20);
fs.writeFileSync("results.json", JSON.stringify(R, null, 1)); fs.writeFileSync("series.json", JSON.stringify(S));
console.log(JSON.stringify(R, (k, v) => (typeof v === "number" ? +v.toFixed(3) : v)));
