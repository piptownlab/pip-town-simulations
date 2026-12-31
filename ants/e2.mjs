import { runAll } from "./pool.mjs"; import fs from "fs";
const N = 24, jobs = [];
for (let s = 1; s <= N; s++) {
  jobs.push({ kind: "colony", tag: "removeTop", seed: s, removeTop: { day: 60, share: 0.2 } });
  jobs.push({ kind: "colony", tag: "removeBottom", seed: s, removeTop: { day: 60, share: 0.2, bottom: true } });
  jobs.push({ kind: "colony", tag: "same", seed: s, cfg: { sigma: 0, lazySigma: 0 } });
  jobs.push({ kind: "colony", tag: "noCluster", seed: s, cfg: { cluster: false } });
  jobs.push({ kind: "colony", tag: "noScent60", seed: s, days: 120, series: true, cfg: { events: [{ t: 60 * 500, type: "noScent" }] } });
  jobs.push({ kind: "colony", tag: "noScent0", seed: s, cfg: { scent: false } });
  jobs.push({ kind: "colony", tag: "noQueen60", seed: s, days: 150, series: true, cfg: { events: [{ t: 60 * 500, type: "killQueen" }] } });
  jobs.push({ kind: "colony", tag: "ctl120", seed: s, days: 150, series: true });
  jobs.push({ kind: "colony", tag: "drought10", seed: s, days: 120, series: true, cfg: { events: [{ t: 60 * 500, type: "noApples" }, { t: 70 * 500, type: "apples" }] } });
  jobs.push({ kind: "colony", tag: "drought5", seed: s, days: 120, series: true, cfg: { events: [{ t: 60 * 500, type: "noApples" }, { t: 65 * 500, type: "apples" }] } });
}
for (let s = 1; s <= 200; s++) jobs.push({ kind: "forage", tag: "oneAnt", seed: s, days: 20, cfg: { n: 1, scent: false, apples: [[62, 24, 80]] } });
for (let s = 1; s <= 40; s++) { for (const scent of [true, false]) for (const n of [30]) { jobs.push({ kind: "forage", tag: `one_${scent ? "trail" : "notrail"}`, seed: s, days: 4, cfg: { n, scent, apples: [[62, 24, 5000]] } }); jobs.push({ kind: "forage", tag: `far_${scent ? "trail" : "notrail"}`, seed: s, days: 4, cfg: { n, scent, apples: [[20, 11, 5000]] } }); jobs.push({ kind: "forage", tag: `world_${scent ? "trail" : "notrail"}`, seed: s, days: 10, cfg: { n, scent } }); }
  jobs.push({ kind: "forage", tag: "nearfar", seed: s, days: 1, cfg: { n: 30, apples: [[62, 24, 400], [20, 11, 400]] } });
  jobs.push({ kind: "tidy", tag: "tidy", seed: s, cfg: { n: 25, husks: 250 }, marks: [0, 1, 2, 4, 8, 15, 30, 60] });
  jobs.push({ kind: "tidy", tag: "tidyOff", seed: s, cfg: { n: 25, husks: 250, cluster: false }, marks: [0, 30] }); }
const t0 = Date.now(); const r = await runAll(jobs, 4, "e2"); fs.writeFileSync("raw_e2.json", JSON.stringify(r)); console.log("done", r.length, (Date.now() - t0) / 1000, "s", "errors", r.filter((x) => x.error).length);
