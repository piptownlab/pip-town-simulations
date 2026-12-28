import { run, many } from "./town.mjs";
const f = (x) => x.toFixed(3);
const show = (l, a) => console.log(l, "shov", f(a.shovShare), "none", f(a.none), "one", f(a.one), "all", f(a.all), "avg", f(a.avg), "cnt", a.cnt.map((c) => Math.round(c)).join("/"));
show("basic from all", many({ start: [0, 1000, 0] }, 20));
show("basic from 10%", many({ start: [900, 100, 0] }, 20));
for (const C of [1, 2, 3, 4, 5, 5.5, 6.5, 8]) show("C=" + C, many({ start: [500, 500, 0], C }, 20));
for (const size of [2, 3, 5, 10, 20]) show("size=" + size, many({ start: [500, 500, 0], size }, 20));
for (const days of [1, 2, 3, 5, 10, 20]) show("fair days=" + days, many({ start: [500, 500, 0], days, rounds: days > 4 ? 1 : 2, kinds: [0, 1, 2], gens: 600 }, 20, 300));
for (const size of [3, 5, 10]) show("fair size=" + size, many({ start: [500, 500, 0], days: 20, size, rounds: 1, kinds: [0, 1, 2], gens: 600 }, 20, 300));
