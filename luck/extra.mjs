// run after sim.mjs: 20 more crowds of a million Pips, to see how far off the prediction usually is
import fs from "fs";
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const R = JSON.parse(fs.readFileSync("results.json")); const r = rng(77); const off = [];
for (let t = 0; t < 20; t++) { let five = 0; for (let i = 0; i < 1e6; i++) { let h = 0; for (let k = 0; k < 10; k++) h += r() < 0.5 ? 1 : 0; if (h === 5) five++; } off.push(Math.abs(five - 246093.75)); }
R.millionAgain = { runs: 20, avgOff: off.reduce((a, b) => a + b, 0) / 20, maxOff: Math.max(...off), minOff: Math.min(...off) };
fs.writeFileSync("results.json", JSON.stringify(R, null, 1)); console.log(R.millionAgain);
