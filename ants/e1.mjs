import { runAll } from "./pool.mjs"; import fs from "fs";
const n = +(process.argv[2] || 300); const jobs = []; for (let s = 1; s <= n; s++) jobs.push({ kind: "colony", tag: "main", seed: s, track: true });
const t0 = Date.now(); const r = await runAll(jobs, 4, "main"); fs.writeFileSync("raw_main.json", JSON.stringify(r)); console.log("done", r.length, (Date.now() - t0) / 1000, "s", "failed", r.filter((x) => x.failed).length);
