// Pip Town orchard. Every autumn the trees drop A apples. A Pip needs NEED apples to get through winter; a Pip that makes it has L children in spring.
// Apples that land on a Pip with fewer than NEED are wasted (that Pip does not make it).
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// mode 'grab': every apple goes to a random Pip. mode 'queue': Pips line up and each takes exactly NEED apples while they last.
export function year(N, A, L, mode, r, need = 3) { if (N <= 0) return { next: 0, fed: 0, wasted: A };
  if (mode === "queue") { const fed = Math.min(N, Math.floor(A / need)); return { next: fed * (1 + L), fed, wasted: A - fed * need }; }
  const got = new Int32Array(N); for (let i = 0; i < A; i++) got[(r() * N) | 0]++; let fed = 0, lost = 0;
  for (let i = 0; i < N; i++) { if (got[i] >= need) fed++; else lost += got[i]; }
  return { next: fed * (1 + L), fed, wasted: lost }; }
export function run({ N0 = 10, A = 1200, L = 1, mode = "grab", years = 100, seed = 1, need = 3 }) { const r = rng(seed); const ns = [N0], fed = [], wasted = []; let N = N0;
  for (let y = 0; y < years; y++) { const s = year(N, A, L, mode, r, need); N = s.next; ns.push(N); fed.push(s.fed); wasted.push(s.wasted); }
  return { ns, fed, wasted }; }
