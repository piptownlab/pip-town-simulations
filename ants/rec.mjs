// Record windows of one run for the animation. Positions are the real simulated positions.
// node rec.mjs '<json: {seed, cfg, days, out, windows:[{name,t0,t1,every,surf,under}]}>'
import { Colony, DAY, SW, SH, UW, UH, ST } from "./colony.mjs"; import fs from "fs";
const job = JSON.parse(process.argv[2]);
export function record(job) {
  const c = new Colony(job.seed, job.cfg || {}); c.rec = { dig: [], ev: [], t0: 1e18, t1: -1, every: 1, frames: [] };
  const wins = job.windows.map((w) => ({ ...w, frames: [] })); const end = Math.max(...wins.map((w) => w.t1), (job.days || 0) * DAY);
  const deaths = []; c.onDeath = (a) => deaths.push([a.diedAt, a.id, a.dead, a.where, Math.round(a.x * 10), Math.round(a.y * 10)]);
  if (job.pre) job.pre(c);
  const frame = (w) => {
    const A = []; for (const a of c.ants) { if (w.surf === false && a.where === 1) continue; if (w.under === false && a.where === 0) continue; A.push(a.id, a.where, Math.round(a.x * 10), Math.round(a.y * 10), a.st, a.carry, a.where === 1 ? (Math.cos(a.h) >= 0 ? 1 : 0) : 0); }
    const fr = { t: c.t, a: A, n: c.ants.length, p: c.pantry };
    let e = 0, l = 0, pu = 0; for (const b of c.brood) { if (b.stage === 0) e++; else if (b.stage === 1) l++; else if (b.stage === 2) pu++; } fr.b = [e, l, pu]; fr.q = c.queen.alive ? 1 : 0;
    if (w.under !== false && (w.frames.length % (w.foodEvery || 1) === 0)) { const f = []; for (let i = 0; i < UW * UH; i++) if (c.food[i]) f.push(i % UW, (i / UW) | 0, c.food[i]); fr.f = f; const h = []; for (let i = 0; i < UW * UH; i++) if (c.uhusk[i]) h.push(i % UW, (i / UW) | 0, c.uhusk[i]); fr.uh = h; }
    if (w.surf !== false && (w.frames.length % (w.scentEvery || 1) === 0)) { const s = []; for (let i = 0; i < SW * SH; i++) if (c.scent[i] > 0.2) s.push(i % SW, (i / SW) | 0, Math.min(40, Math.round(c.scent[i] * 5))); fr.s = s; const h = []; for (let i = 0; i < SW * SH; i++) if (c.husk[i]) h.push(i % SW, (i / SW) | 0, c.husk[i]); fr.h = h; fr.ap = c.apples.filter((a) => a.n > 0).flatMap((a) => [a.id, Math.round(a.x * 10), Math.round(a.y * 10), a.n, a.born]); }
    w.frames.push(fr);
  };
  const init = []; for (let i = 0; i < UW * UH; i++) if (c.open[i]) init.push([i % UW, (i / UW) | 0, 0]);
  const track = []; const tr = () => { if (!job.track) return; const a = c.ants.find((q) => q.id === job.track); if (a) track.push(c.t, a.where, Math.round(a.x * 10), Math.round(a.y * 10), a.st, a.carry); };
  let removed = null; const acts = (a) => a.crumbs + a.digs + a.feeds + a.hauls;
  while (c.t < end) { tr(); if (job.removeTop && c.t === job.removeTop.day * DAY) { const el = c.ants.filter((a) => c.t - a.born >= 10 * DAY).map((a) => [acts(a) / ((c.t - a.born) / DAY), a]).sort((x, y) => y[0] - x[0]); const k = Math.round(el.length * job.removeTop.share); const pick = job.removeTop.bottom ? el.slice(-k) : el.slice(0, k); removed = { ids: pick.map((x) => x[1].id), rates: el.map((x) => [x[1].id, +x[0].toFixed(2)]) }; for (const [, a] of pick) c.kill(a, "event"); c.ants = c.ants.filter((a) => !a.dead); } for (const w of wins) if (c.t >= w.t0 && c.t < w.t1 && (c.t - w.t0) % w.every === 0) frame(w); c.step(); }
  const daily = c.daily.map((d) => [d.ants, d.pantry, d.open, d.delivered, d.brood, d.out, d.dAge + d.dHunger + d.dOut, d.mound, ...d.jobs]);
  return { seed: job.seed, removed, track, dig: init.concat(c.rec.dig.map((d) => [d[1], d[2], d[0]])), ev: c.rec.ev, deaths, daily, wins: Object.fromEntries(wins.map((w) => [w.name, { t0: w.t0, t1: w.t1, every: w.every, frames: w.frames }])), queen: [c.queen.x, c.queen.y] };
}
if (process.argv[1].endsWith("rec.mjs")) { const r = record(job); if (job.noTrack) r.track = []; if (job.noEv) r.ev = []; fs.writeFileSync(job.out, JSON.stringify(r)); console.log("wrote", job.out, (fs.statSync(job.out).size / 1e6).toFixed(1), "MB", Object.entries(r.wins).map(([k, w]) => k + ":" + w.frames.length).join(" ")); }
