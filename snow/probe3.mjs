import { run } from "./town.mjs";
const FO = { days: 20, rounds: 1, kinds: [0, 1, 2], start: [0, 0, 1000] };
for (const gens of [300, 600, 1500]) { let alive = 0; const T = 40; for (let t = 0; t < T; t++) { const s = run({ ...FO, gens, seed: 1000 + t }).series; if (s[gens].cnt[2] > 300) alive++; } console.log("gens", gens, "towns still mostly fair", alive, "of", T); }
const s = run({ ...FO, gens: 600, seed: 12 }).series; console.log([0, 50, 100, 150, 200, 300, 400, 500, 600].map((g) => s[g].cnt.join("/")).join("  "));
for (const mut of [0.001]) { let alive = 0; for (let t = 0; t < 40; t++) { const x = run({ ...FO, gens: 1500, mut, seed: 2000 + t }).series; if (x[1500].cnt[2] > 300) alive++; } console.log("mut", mut, alive); }
