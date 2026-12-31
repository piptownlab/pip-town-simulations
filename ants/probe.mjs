import { Colony, DAY } from "./colony.mjs";
const seed = +(process.argv[2] || 1), days = +(process.argv[3] || 90);
const t0 = Date.now(); const c = new Colony(seed, JSON.parse(process.argv[4] || "{}")); c.run(days);
for (const d of c.daily) if (d.day % 5 === 0 || d.day < 16) console.log(`d${d.day} ants ${d.ants} brood ${d.brood} pantry ${d.pantry} open ${d.open} jobs[i,e,n,f,d,t] ${d.jobs.join(",")} out ${d.out} deliv ${d.delivered} deaths a/h/o ${d.dAge}/${d.dHunger}/${d.dOut} husk ${d.nestHusk} apples ${d.apples}`);
console.log(c.ascii(0,100,50)); console.log(c.asciiS()); console.log("failed:", c.failed, "piles:", JSON.stringify(c.huskPiles().slice(0, 6)), "ms", Date.now() - t0, "trips", c.stat.trips, c.stat.tripsOk);
const tot = c.jobTicks.reduce((a, b) => a + b, 0); console.log("time share idle/eat/nurse/forage/dig/trash", [...c.jobTicks].map((v) => (v / tot * 100).toFixed(1)).join(" "));
