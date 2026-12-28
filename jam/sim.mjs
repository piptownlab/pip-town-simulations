// Pip Town traffic: cars on a one-lane ring road, Intelligent Driver Model (Treiber et al. 2000) + reaction delay.
// Deterministic. One driver taps the brakes once; we measure what the road does afterwards.
import fs from "fs";
export const P0 = { L: 1000, v0: 30, T: 1.5, a: 0.7, b: 1.7, s0: 2, len: 5, tau: 0.6, dt: 0.1 };
export function run({ N, P = {}, tap = { car: 0, t: 60, dur: 3, dec: 3 }, T = 900, smooth = 0, smart = false, Tsmooth = 3.0, rec = 0, seed = 1 }) {
  const p = { ...P0, ...P }; const dt = p.dt, D = Math.round(p.tau / dt);
  let x = Array.from({ length: N }, (_, i) => (i * p.L) / N), v = new Array(N).fill(0);
  // smooth drivers: evenly spread, keep a bigger time gap and brake/accelerate gently
  const isS = new Array(N).fill(false); const ns = Math.round(smooth * N);
  for (let k = 0; k < ns; k++) isS[Math.floor(((k + 0.5) * N) / ns)] = true;
  if (tap && isS[tap.car]) isS[tap.car] = false;
  // start at equilibrium speed for this density
  const gap0 = p.L / N - p.len; let ve = 0;
  for (let it = 0; it < 60000; it++) { const g = p.s0 + ve * p.T; const acc = p.a * (1 - (ve / p.v0) ** 4 - (g / gap0) ** 2); ve = Math.max(0, ve + acc * 0.01); }
  v.fill(ve);
  const hist = []; const frames = []; let stops = 0, minV = 1e9, sumV = 0, n = 0, lastMin = 0, jamCars = 0, wave = [];
  const steps = Math.round(T / dt); const stopped = new Array(N).fill(false);
  for (let s = 0; s < steps; s++) {
    const t = s * dt; hist.push({ x: x.slice(), v: v.slice() }); if (hist.length > D + 1) hist.shift();
    const h0 = hist[0], h1 = hist[hist.length - 1]; const acc = new Array(N);
    for (let i = 0; i < N; i++) {
      const sm = smart && isS[i]; const h = sm ? h1 : h0;
      const j = (i + 1) % N; let gap = h.x[j] - h.x[i]; if (gap < 0) gap += p.L; gap = ((gap % p.L) + p.L) % p.L - p.len; if (gap < 0.1) gap = 0.1;
      const Th = isS[i] && !sm ? Tsmooth : p.T, aa = isS[i] && !sm ? p.a * 0.8 : p.a;
      const j2 = (i + 2) % N; const dv = sm ? h.v[i] - Math.min(h.v[j], h.v[j2]) : h.v[i] - h.v[j]; const ss = p.s0 + Math.max(0, h.v[i] * Th + (h.v[i] * dv) / (2 * Math.sqrt(aa * p.b)));
      acc[i] = aa * (1 - (h.v[i] / p.v0) ** 4 - (ss / gap) ** 2);
      if (acc[i] < -8) acc[i] = -8;
    }
    if (tap && t >= tap.t && t < tap.t + tap.dur) acc[tap.car] = Math.min(acc[tap.car], -tap.dec);
    for (let i = 0; i < N; i++) { v[i] = Math.max(0, v[i] + acc[i] * dt); x[i] += v[i] * dt; }
    // no passing safety
    for (let i = 0; i < N; i++) { const j = (i + 1) % N; let gap = x[j] - x[i]; gap = ((gap % p.L) + p.L) % p.L; if (gap < p.len + 0.3 && N > 1) { v[i] = Math.min(v[i], v[j]); } }
    if (t >= T - 120) { for (let i = 0; i < N; i++) { sumV += v[i]; n++; if (v[i] < minV) minV = v[i]; } }
    if (t > (tap ? tap.t + tap.dur : 0)) for (let i = 0; i < N; i++) { const st = v[i] < 1; if (st && !stopped[i]) stops++; stopped[i] = st; }
    if (rec && s % rec === 0) frames.push([+t.toFixed(1), x.map((q) => +(((q % p.L) + p.L) % p.L).toFixed(1)), v.map((q) => +q.toFixed(1))]);
    if (s % 10 === 0) { let mi = 0; for (let i = 1; i < N; i++) if (v[i] < v[mi]) mi = i; wave.push([t, ((x[mi] % p.L) + p.L) % p.L, v[mi]]); }
  }
  lastMin = minV; const meanV = sumV / n;
  return { N, density: (N / p.L) * 1000, ve: ve * 3.6, meanKmh: meanV * 3.6, minKmh: lastMin * 3.6, stops, jam: lastMin < 0.5 * meanV || lastMin * 3.6 < 15, flowPerHour: (meanV * N) / p.L * 3600, frames, wave };
}
if (process.argv[1].endsWith("sim.mjs")) {
  const R = {}; const slim = (r) => ({ density: r.density, startKmh: +r.ve.toFixed(1), endMeanKmh: +r.meanKmh.toFixed(1), endMinKmh: +r.minKmh.toFixed(1), stops: r.stops, jam: r.jam, flowPerHour: Math.round(r.flowPerHour) });
  R.density = {}; for (const N of [10, 15, 20, 25, 30, 35, 40, 45, 50, 60]) { R.density[N] = { tap: slim(run({ N })), noTap: slim(run({ N, tap: null })) }; }
  R.tapSize = {}; for (const dec of [0.5, 1, 2, 3, 5]) for (const dur of [1, 3]) R.tapSize[`${dec}_${dur}`] = slim(run({ N: 35, tap: { car: 0, t: 60, dur, dec } }));
  R.headway = {}; for (const T of [1.0, 1.5, 2.0, 2.5, 3.0]) R.headway[T] = slim(run({ N: 30, P: { T } }));
  R.reaction = {}; for (const tau of [0, 0.3, 0.6, 0.9, 1.2]) R.reaction[tau] = slim(run({ N: 35, P: { tau } }));
  R.smooth = {}; for (const f of [0, 0.05, 0.1, 0.2, 0.3, 0.5]) R.smooth[f] = slim(run({ N: 35, smooth: f }));
  R.smart = {}; for (const f of [0, 0.05, 0.1, 0.2, 0.3, 0.5, 1]) R.smart[f] = slim(run({ N: 35, smooth: f, smart: true }));
  R.fewer = {}; for (const N of [35, 32, 30, 28, 26, 25, 24, 22]) R.fewer[N] = slim(run({ N }));
  // wave speed at N=35
  const r = run({ N: 35, T: 900 }); const w = r.wave.filter((q) => q[0] > 600 && q[2] < 3); let d = 0, tt = 0;
  for (let i = 1; i < w.length; i++) { let dx = w[i][1] - w[i - 1][1]; if (dx > 500) dx -= 1000; if (dx < -500) dx += 1000; if (Math.abs(dx) < 60) { d += dx; tt += w[i][0] - w[i - 1][0]; } }
  R.waveKmh = +((d / tt) * 3.6).toFixed(1);
  fs.writeFileSync(new URL("./results.json", import.meta.url), JSON.stringify(R, null, 1));
  for (const k of Object.keys(R)) { console.log("==", k); if (typeof R[k] === "object") for (const q of Object.keys(R[k])) console.log(q, JSON.stringify(R[k][q])); else console.log(R[k]); }
}
