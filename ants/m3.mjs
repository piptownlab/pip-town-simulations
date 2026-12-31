import { Colony, DAY } from "./colony.mjs";
const n = +(process.argv[2] || 12), cfg = JSON.parse(process.argv[3] || "{}"); let ok = 0; const out = [];
for (let seed = 1; seed <= n; seed++) { const c = new Colony(seed, cfg); c.run(90); const d = c.daily[c.daily.length - 1]; if (!c.failed) ok++; out.push(`${seed}:${c.failed ? "X" + c.daily.length : d.ants}/p${d.pantry}/h${d.dHunger}/o${d.dOut}`); }
console.log(JSON.stringify(cfg), "ok", ok, "/", n, out.join(" "));
