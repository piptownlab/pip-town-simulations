import { run, many } from "./town.mjs";
const f = (x) => x.toFixed(3);
const show = (l, a) => console.log(l, "shov", f(a.shovShare), "none", f(a.none), "one", f(a.one), "all", f(a.all), "avg", f(a.avg), "cnt", a.cnt.map((c) => Math.round(c)).join("/"), "fairTowns", a.ends.filter((c) => c[2] > 800).length);
for (const F of [0, 100, 200, 300, 400, 500, 700, 1000]) { const rest = 1000 - F; show("fair start " + F, many({ start: [rest / 2, rest / 2, F], days: 20, rounds: 1, kinds: [0, 1, 2], gens: 600 }, 20, 300)); }
for (const days of [2, 3, 5, 10]) show("all fair days=" + days, many({ start: [0, 0, 1000], days, rounds: 1, kinds: [0, 1, 2], gens: 600 }, 20, 300));
for (const size of [3, 5, 10]) show("all fair size=" + size, many({ start: [0, 0, 1000], days: 20, size, rounds: 1, kinds: [0, 1, 2], gens: 600 }, 20, 300));
