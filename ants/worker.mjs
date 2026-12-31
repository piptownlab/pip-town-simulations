// runs one job, prints one JSON line. usage: node worker.mjs '<job json>'
import { Colony, DAY, ST } from "./colony.mjs";
const job = JSON.parse(process.argv[2]);
const acts = (a) => a.crumbs + a.digs + a.feeds + a.hauls;
function colony({ seed, cfg = {}, days = 90, removeTop, track }) {
  const c = new Colony(seed, cfg); const all = new Map(); const keep = (a) => all.set(a.id, a); c.onDeath = keep;
  const marks = {}; const mark = (name) => { const m = new Map(); for (const a of c.ants) m.set(a.id, acts(a)); for (const [id, a] of all) if (!m.has(id)) m.set(id, acts(a)); marks[name] = m; };
  let removed = null; const first8 = [];
  for (let d = 0; d < days; d++) {
    if (removeTop && d === removeTop.day) { const el = c.ants.filter((a) => c.t - a.born >= 10 * DAY).map((a) => [acts(a) / ((c.t - a.born) / DAY), a]).sort((x, y) => y[0] - x[0]); const k = Math.round(el.length * removeTop.share); const pick = removeTop.bottom ? el.slice(-k) : el.slice(0, k); removed = { n: k, of: el.length, rateRemoved: pick.reduce((s, x) => s + x[0], 0) / k, rateRest: el.filter((x) => !pick.includes(x)).reduce((s, x) => s + x[0], 0) / (el.length - k), restIds: el.filter((x) => !pick.includes(x)).map((x) => x[1].id) }; for (const [, a] of pick) c.kill(a, "event"); }
    if ([50, 55, 60, 61, 62, 65, 70, 75].includes(d)) mark("d" + d);
    c.run(d + 1);
    if (track) for (const a of c.ants) if (a.id <= 8) (first8[a.id] = first8[a.id] || []).push([...a.jt].map((v) => Math.round(v)));
    if (c.failed && c.ants.length === 0) break;
  }
  for (const a of c.ants) keep(a);
  const L = c.daily[c.daily.length - 1] || {}; const tot = c.jobTicks.reduce((a, b) => a + b, 0) || 1;
  // work spread: ants that lived at least 20 days
  const rates = [...all.values()].filter((a) => ((a.diedAt ?? c.t) - a.born) >= 20 * DAY && a.dead !== "event").map((a) => acts(a) / (((a.diedAt ?? c.t) - a.born) / DAY)).sort((x, y) => y - x);
  const sum = rates.reduce((s, v) => s + v, 0) || 1, k20 = Math.round(rates.length * 0.2);
  const piles = c.huskPiles(), hs = piles.reduce((s, p) => s + p.n, 0) || 1;
  let foodCells = 0; for (let i = 0; i < c.food.length; i++) if (c.food[i]) foodCells++;
  const out = { seed, failed: c.failed, days: c.daily.length, ants: L.ants, pantry: L.pantry, open: L.open, dAge: L.dAge, dHunger: L.dHunger, dOut: L.dOut, born: L.born, delivered: L.delivered, mound: c.stat.dug,
    firstWorkerDay: c.daily.findIndex((x) => x.ants > 0) + 1, minPantry10_30: Math.min(...c.daily.slice(9, 30).map((x) => x.pantry)), hungerBy30: (c.daily[29] || L).dHunger,
    share: [...c.jobTicks].map((v) => +(v / tot).toFixed(4)), nRates: rates.length, top20share: +(rates.slice(0, k20).reduce((s, v) => s + v, 0) / sum).toFixed(4), under1: +(rates.filter((v) => v < 1).length / (rates.length || 1)).toFixed(4), medRate: rates[rates.length >> 1], p90Rate: rates[Math.round(rates.length * 0.1)], p10Rate: rates[Math.round(rates.length * 0.9)],
    piles150: piles.filter((p) => p.n >= 150).length, top1: +(piles[0]?.n / hs).toFixed(3), top3: +(piles.slice(0, 3).reduce((s, p) => s + p.n, 0) / hs).toFixed(3), husks: hs, foodCells,
    series: job.series ? c.daily.map((d) => [d.ants, d.pantry, d.open, d.delivered, d.brood, d.jobs, d.out, d.dAge + d.dHunger + d.dOut]) : c.daily.filter((d) => d.day % 5 === 0).map((d) => [d.ants, d.pantry, d.open, d.delivered]) };
  if (removed) { const rate = (m0, m1, ids, dd) => { let s = 0, n = 0; for (const id of ids) { if (marks[m1].has(id) && marks[m0].has(id)) { s += marks[m1].get(id) - marks[m0].get(id); n++; } } return n ? s / n / dd : null; };
    out.removed = { ...removed, restIds: undefined, restBefore: rate("d55", "d60", removed.restIds, 5), restAfter2: rate("d60", "d62", removed.restIds, 2), restAfter: rate("d65", "d70", removed.restIds, 5), deliv55_60: c.daily[59].delivered - c.daily[54].delivered, deliv60_62: c.daily[61].delivered - c.daily[59].delivered, deliv65_70: c.daily[69].delivered - c.daily[64].delivered, ants60: c.daily[59].ants, ants61: c.daily[60].ants, ants70: c.daily[69].ants }; }
  else if (c.daily.length >= 70) out.ctl = { deliv55_60: c.daily[59].delivered - c.daily[54].delivered, deliv60_62: c.daily[61].delivered - c.daily[59].delivered, deliv65_70: c.daily[69].delivered - c.daily[64].delivered };
  if (track) out.first8 = first8.map((days, id) => days && { id, days: days.length, final: days[days.length - 1], life: [...all.values()].filter((a) => a.id === id).map((a) => ({ dead: a.dead, diedDay: a.diedAt ? +(a.diedAt / DAY).toFixed(1) : null, bornDay: +(a.born / DAY).toFixed(1), crumbs: a.crumbs, digs: a.digs, feeds: a.feeds, hauls: a.hauls, lazy: +a.lazy.toFixed(2), where: a.where }))[0] }).filter(Boolean);
  return out;
}
function forage({ seed, cfg, days }) { const c = new Colony(seed, { mode: "forage", ...cfg }); c.run(days); return { seed, perDay: c.stat.delivered / days, firstHome: c.firstHome ?? null, left: c.apples.map((a) => a.n) }; }
function tidy({ seed, cfg, marks }) { const c = new Colony(seed, { mode: "tidy", ...cfg }); const out = []; for (const d of marks) { c.run(d); const p = c.huskPiles(); out.push([d, p.length, p.filter((x) => x.n >= 10).length, p[0].n, p.slice(0, 3).reduce((s, x) => s + x.n, 0)]); } return { seed, out }; }
const r = job.kind === "colony" ? colony(job) : job.kind === "forage" ? forage(job) : tidy(job);
process.stdout.write(JSON.stringify({ tag: job.tag, ...r }) + "\n");
