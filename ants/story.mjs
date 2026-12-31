import { Colony, DAY, ST } from "./colony.mjs";
const seed = +(process.argv[2] || 140), who = +(process.argv[3] || 7);
const c = new Colony(seed); let prev = null; const names = ["idle", "eat", "nurse", "forage", "dig", "trash"]; let dot = null;
c.onDeath = (a) => { if (a.id <= 8) console.log(`   death #${a.id} ${a.dead} day ${(a.diedAt / DAY).toFixed(2)} where ${a.where} x ${a.x.toFixed(0)} y ${a.y.toFixed(0)}`); };
let pc = null;
for (let d = 0; d < 90; d++) { c.run(d + 1); const a = c.ants.find((x) => x.id === who); const D = c.daily[d];
  let line = `d${d + 1} ants ${D.ants} brood ${D.brood} pantry ${D.pantry} open ${D.open} out ${D.out} apples ${D.apples} hungerDeaths ${D.dHunger} born ${D.born}`;
  if (a) { const jt = [...a.jt]; const dj = prev ? jt.map((v, i) => v - prev[i]) : jt; prev = jt; const cur = [a.crumbs, a.digs, a.feeds, a.hauls]; const dc = pc ? cur.map((v, i) => v - pc[i]) : cur; pc = cur; line += ` | DOT ${dj.map((v, i) => v > 25 ? names[i] + Math.round(v / 5) + "%" : "").filter(Boolean).join(" ")} +crumbs ${dc[0]} +digs ${dc[1]} +feeds ${dc[2]} +hauls ${dc[3]} hungerT ${(a.hungerT / DAY).toFixed(1)}`; dot = a; }
  if (d < 35 || d % 3 === 0 || (a && d > 60)) console.log(line); }
console.log(c.ascii(15, 90, 50)); console.log(c.asciiS()); console.log(JSON.stringify(c.huskPiles().slice(0, 4)));
