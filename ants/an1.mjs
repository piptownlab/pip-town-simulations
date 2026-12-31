import fs from "fs"; const r = JSON.parse(fs.readFileSync("raw_main.json"));
const ok = r.filter((x) => !x.failed), bad = r.filter((x) => x.failed);
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; }; const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const S = (name, f, set = ok) => { const a = set.map(f).filter((v) => v != null && !Number.isNaN(v)); console.log(name, "mean", mean(a).toFixed(3), "min", q(a, 0), "p10", q(a, 0.1), "med", q(a, 0.5), "p90", q(a, 0.9), "max", q(a, 0.999)); };
console.log("ok", ok.length, "failed", bad.length, [...new Set(bad.map((x) => x.failed))].map((k) => k + ":" + bad.filter((x) => x.failed === k).length).join(" "));
console.log("failed days lasted", bad.map((x) => x.days).sort((a, b) => a - b).join(","));
S("ants", (x) => x.ants); S("pantry", (x) => x.pantry); S("open", (x) => x.open); S("open/ant", (x) => x.open / x.ants); S("minPantry10_30", (x) => x.minPantry10_30); S("hungerBy30", (x) => x.hungerBy30); console.log("ok with early hunger deaths", ok.filter((x) => x.hungerBy30 > 0).length);
S("top20share", (x) => x.top20share); S("under1", (x) => x.under1); S("medRate", (x) => x.medRate); S("p90", (x) => x.p90Rate); S("p10", (x) => x.p10Rate); S("idle share", (x) => x.share[0]); S("dig share", (x) => x.share[4]); S("forage share", (x) => x.share[3]);
S("piles150", (x) => x.piles150); S("top1", (x) => x.top1); S("top3", (x) => x.top3); S("foodCells", (x) => x.foodCells); S("mound", (x) => x.mound); S("dOut", (x) => x.dOut); S("dAge", (x) => x.dAge); S("born", (x) => x.born);
// cells per ant at days 30/45/60/90
for (const d of [6, 9, 12, 18]) S("open/ant day " + d * 5, (x) => x.series[d - 1][2] / x.series[d - 1][0]);
for (const d of [6, 9, 12, 18]) S("ants day " + d * 5, (x) => x.series[d - 1][0]);
// first eight fates
const f = ok.flatMap((x) => x.first8.map((y) => y.life)); const cnt = {}; for (const l of f) cnt[l.dead || "alive"] = (cnt[l.dead || "alive"] || 0) + 1; console.log("first8 fates", cnt);
