import { run } from "./sim.mjs";
const first = (tap, N = 35) => { const r = run({ N, tap, rec: 5, T: 900 }); let out = null, tmin = null;
  for (const [t, x, v] of r.frames) { if (t < tap.t) continue; const m = Math.min(...v); if (tmin === null && m < 0.5 * 14 ) tmin = t; const i = v.findIndex((q) => q < 1); if (i >= 0) { out = [t, (N - i) % N]; break; } }
  return { firstStop: out, firstHalfSpeedAt: tmin }; };
console.log("hard tap", first({ car: 0, t: 60, dur: 3, dec: 3 }));
console.log("soft tap", first({ car: 0, t: 60, dur: 1, dec: 0.5 }));
const r = run({ N: 20, rec: 5, T: 300 }); for (const [t, x, v] of r.frames) if ([60, 63, 70, 80, 100, 150].includes(t)) console.log(t, (Math.min(...v) * 2.237).toFixed(1), (Math.max(...v) * 2.237).toFixed(1));
