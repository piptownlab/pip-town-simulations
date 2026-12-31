import fs from "fs"; const r = JSON.parse(fs.readFileSync("raw_main.json"));
for (const x of r) { if (x.failed) continue; const f8 = x.first8.map((y) => y.life); const hung = f8.filter((l) => l.dead === "hunger").length; if (hung < 3 || hung > 6) continue; if (x.ants < 480) continue;
  const surv = f8.filter((l) => l.dead !== "hunger" && l.diedDay > 60 && l.digs >= 4 && l.feeds >= 15 && l.crumbs >= 40);
  if (!surv.length) continue; console.log("seed", x.seed, "ants", x.ants, "hungerBy30", x.hungerBy30, "piles", x.piles150, "top1", x.top1, "open", x.open, "| first8:", x.first8.map((y) => `#${y.id}:${y.life.dead}@${y.life.diedDay} c${y.life.crumbs} g${y.life.digs} f${y.life.feeds} h${y.life.hauls} z${y.life.lazy}`).join("  ")); }
