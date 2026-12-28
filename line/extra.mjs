// run AFTER sim.mjs: other multipliers for the same guess in the mixed world (same seeded towns; counted per town: Pips with N < k*n are those with n > N/k)
import fs from "fs";
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const R = JSON.parse(fs.readFileSync("results.json")); const r = rng(11); const sizes = []; for (let t = 0; t < 10000; t++) sizes.push(Math.round(10 * Math.pow(100000, r())));
R.factor = {}; for (const k of [2, 10, 20, 100]) { let right = 0, pips = 0; for (const N of sizes) { pips += N; right += N - Math.floor(N / k); } R.factor[k] = right / pips; }
fs.writeFileSync("results.json", JSON.stringify(R, null, 1)); console.log(R.factor, R.mixed.right20);
// if a Pip with number 100 knew the mix of towns in the first world: the total that 95 in 100 of their towns stay under
{ const R2 = JSON.parse(fs.readFileSync("results.json")); const big = sizes.filter((N) => N >= 100).sort((a, b) => a - b); R2.knowing = { towns: big.length, p95: big[Math.floor(big.length * 0.95)], p50: big[Math.floor(big.length * 0.5)] }; fs.writeFileSync("results.json", JSON.stringify(R2, null, 1)); console.log(R2.knowing); }
