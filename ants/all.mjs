import { runAll } from "./pool.mjs"; import fs from "fs";
const jobs = []; for (let s = 1; s <= 300; s++) jobs.push({ kind: "colony", tag: "main", seed: s, track: true });
const t0 = Date.now(); const r = await runAll(jobs, 4, "main"); fs.writeFileSync("raw_main.json", JSON.stringify(r)); console.log("main done", (Date.now() - t0) / 1000, "failed", r.filter((x) => x.failed).length);
await import("./e2.mjs");
