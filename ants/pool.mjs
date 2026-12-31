// run a list of jobs on 4 processes, collect JSON lines
import { spawn } from "child_process"; import fs from "fs";
export function runAll(jobs, par = 4, label = "") { return new Promise((res) => { const out = new Array(jobs.length); let i = 0, live = 0, done = 0;
  const next = () => { while (live < par && i < jobs.length) { const k = i++; live++; let buf = ""; const p = spawn(process.execPath, ["worker.mjs", JSON.stringify(jobs[k])]); p.stdout.on("data", (d) => buf += d); p.stderr.on("data", (d) => process.stderr.write(d));
      p.on("close", () => { try { out[k] = JSON.parse(buf); } catch (e) { out[k] = { error: buf.slice(0, 200), job: jobs[k] }; } live--; done++; if (done % 20 === 0) fs.writeFileSync("progress.txt", `${label} ${done}/${jobs.length}\n`); if (done === jobs.length) res(out); else next(); }); } }; next(); }); }
