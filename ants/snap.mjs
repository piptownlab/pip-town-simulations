// dump one moment of a colony for look development: node snap.mjs seed day out.json
import { Colony, DAY, SW, SH, UW, UH } from "./colony.mjs"; import fs from "fs";
const [seed, day, out] = [+process.argv[2], +process.argv[3], process.argv[4]];
const c = new Colony(seed); c.run(day);
const open = [], food = [], husk = [], scent = [];
for (let i = 0; i < UW * UH; i++) { if (c.open[i]) open.push([i % UW, (i / UW) | 0, c.dugAt[i]]); if (c.food[i]) food.push([i % UW, (i / UW) | 0, c.food[i]]); }
for (let i = 0; i < SW * SH; i++) { if (c.husk[i]) husk.push([i % SW, (i / SW) | 0, c.husk[i]]); if (c.scent[i] > 0.05) scent.push([i % SW, (i / SW) | 0, +c.scent[i].toFixed(2)]); }
fs.writeFileSync(out, JSON.stringify({ seed, day, open, food, husk, scent, queen: [c.queen.x, c.queen.y], brood: c.brood.length, apples: c.apples.filter((a) => a.n > 0).map((a) => [+a.x.toFixed(1), +a.y.toFixed(1), a.n]), ants: c.ants.map((a) => [a.id, a.where, +a.x.toFixed(1), +a.y.toFixed(1), a.st, a.carry, +(a.h || 0).toFixed(2)]), mound: c.stat.dug, pantry: c.pantry }));
console.log("ants", c.ants.length, "open", open.length, "food cells", food.length, "husk cells", husk.length, "scent cells", scent.length);
