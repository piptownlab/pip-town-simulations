// Pip Town ant colony simulation. One file, seeded, no dependencies.
// Every ant runs the same few rules. Nothing here plans the nest, the trails, the pantry or the dump.
//   node sim.mjs  runs the experiments and writes results.json
export const SW = 100, SH = 60, EX = 50, EY = 30;      // surface (seen from above), nest entrance
export const UW = 100, UH = 50;                          // underground (seen from the side)
export const DAY = 500;                                  // ticks in one day
export const TREES = [[62, 24], [27, 41], [84, 45], [20, 11]];

export const ST = { IDLE: 0, EAT: 1, NURSE_GET: 2, NURSE_GIVE: 3, OUT: 4, SEARCH: 5, RET_FOOD: 6, RET_EMPTY: 7, STORE: 8, DIG_WALK: 9, DIG_WORK: 10, DIG_CARRY: 11, DIG_DUMP: 12, TRASH_GET: 13, TRASH_CARRY: 14, TRASH_OUT: 15, TIDY: 16, HOME: 17, IN: 18 };
export const JOB = { idle: 0, eat: 1, nurse: 2, forage: 3, dig: 4, trash: 5 };
const JOB_OF = [0, 1, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0, 0];

export const rng = (seed) => { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

export const DEFAULTS = {
  // surface
  scent: true,            // rule: carrying food home leaves a trail, and unloaded ants follow trails
  evap: 0.006,            // share of a trail that fades each tick
  deposit: 1.0, explore: 0.5, senseMin: 0.05, wander: 0.35, patience: 350, hazard: 1 / 25000,
  applesPerDay: 5, appleCrumbs: 80, appleRotDays: 8, startApples: 2,
  // colony
  queenReserve: 40, firstClutch: 8, eggDays: 2, larvaFood: 4, pupaDays: 3, eggCapPerDay: 10,
  eatEvery: 2 * DAY, starveAfter: 5 * DAY, lifeMin: 45, lifeMax: 75,
  // jobs: each ant has her own tolerance for each problem
  thetaNurse: 2, thetaForage: 3, thetaTrash: 2, thetaDig: 3, sigma: 0.8, lazySigma: 0.7, agePoly: false,
  pantryK: 40,
  // digging
  digTicks: 12, digHere: 0.6, branch: 0.02, roomStart: 0.15, deeper: 0.5, shaftGap: 6,
  // sorting rule: put it down next to more of the same
  cluster: true,
  days: 90, events: [],
};

export class Colony {
  constructor(seed, cfg = {}) {
    this.c = { ...DEFAULTS, ...cfg }; this.R = rng(seed); this.seed = seed; this.t = 0;
    this.scent = new Float32Array(SW * SH); this.husk = new Uint16Array(SW * SH); this.apples = [];
    this.open = new Uint8Array(UW * UH); this.dugAt = new Int32Array(UW * UH).fill(-1); this.digScent = new Float32Array(UW * UH);
    this.food = new Uint8Array(UW * UH); this.uhusk = new Uint8Array(UW * UH);
    this.dEnt = new Int32Array(UW * UH); this.dQueen = new Int32Array(UW * UH); this.dFood = new Int32Array(UW * UH); this.dHusk = new Int32Array(UW * UH);
    this.occ = new Uint16Array(UW * UH);
    this.ants = []; this.brood = []; this.nextId = 1; this.mound = 0; this.nursesBusy = 0; this.pantry = 0; this.nestHusk = 0; this.surfHusk = 0;
    this.queen = { alive: true, reserve: this.c.queenReserve, credit: 0, laidToday: 0, unfed: 0, x: 50, y: 7 };
    this.stat = { delivered: 0, born: 0, diedAge: 0, diedHunger: 0, diedOutside: 0, eggs: 0, dug: 0, trips: 0, tripsOk: 0 };
    this.log = []; this.daily = []; this.failed = null; this.rec = null; this.jobTicks = new Float64Array(6);
    for (let y = 0; y <= 5; y++) this.dig(50, y, true);
    for (let y = 6; y <= 7; y++) for (let x = 49; x <= 51; x++) this.dig(x, y, true);
    this.fieldsDirty = true; this.foodDirty = true; this.huskDirty = true; this.refresh();
    const m = this.c.mode;
    if (m) { this.queen.alive = false; this.c.hazard = 0; this.c.lifeMin = this.c.lifeMax = 1e9; this.c.starveAfter = 1e12; this.c.eatEvery = 1e12;
      for (let i = 0; i < (this.c.n || 30); i++) { const a = this.addWorker(); if (m === "forage") { this.exit(a); a.st = ST.SEARCH; } else if (m === "tidy") { a.where = 1; a.x = 2 + this.R() * (SW - 4); a.y = 2 + this.R() * (SH - 4); a.h = this.R() * 6.283; a.st = ST.TIDY; } }
      if (m === "tidy") for (let i = 0; i < (this.c.husks || 300); i++) { const x = 3 + this.R() * (SW - 6), y = 3 + this.R() * (SH - 6); this.husk[this.si(x, y)]++; }
      if (m === "forage") for (const ap of this.c.apples || []) { const o = this.dropApple(0); o.x = ap[0]; o.y = ap[1]; o.n = ap[2]; }
      if (m !== "forage" || this.c.apples) this.noApples = true; }
    for (let i = 0; i < (m ? 0 : this.c.startApples); i++) this.dropApple();
    for (let i = 0; i < (m ? 0 : this.c.firstClutch); i++) this.layEgg();
  }
  // ---------- helpers
  ui(x, y) { return y * UW + x; }
  dig(x, y, init = false) { const i = this.ui(x, y); if (this.open[i]) return; this.open[i] = 1; this.dugAt[i] = init ? 0 : this.t; this.fieldsDirty = true; if (!init) this.stat.dug++; if (this.rec) this.rec.dig.push([this.t, x, y]); }
  bfs(out, srcTest) {
    out.fill(1e9); const q = new Int32Array(UW * UH); let h = 0, n = 0;
    for (let i = 0; i < UW * UH; i++) if (this.open[i] && srcTest(i)) { out[i] = 0; q[n++] = i; }
    while (h < n) { const i = q[h++], d = out[i] + 1, x = i % UW, y = (i / UW) | 0;
      if (x > 0 && this.open[i - 1] && out[i - 1] > d) { out[i - 1] = d; q[n++] = i - 1; }
      if (x < UW - 1 && this.open[i + 1] && out[i + 1] > d) { out[i + 1] = d; q[n++] = i + 1; }
      if (y > 0 && this.open[i - UW] && out[i - UW] > d) { out[i - UW] = d; q[n++] = i - UW; }
      if (y < UH - 1 && this.open[i + UW] && out[i + UW] > d) { out[i + UW] = d; q[n++] = i + UW; } }
    return n;
  }
  refresh() {
    if (this.fieldsDirty) { const e = this.ui(50, 0), qi = this.ui(this.queen.x, this.queen.y); this.bfs(this.dEnt, (i) => i === e); this.bfs(this.dQueen, (i) => i === qi); this.fieldsDirty = false; this.foodDirty = this.huskDirty = true; }
    if (this.foodDirty) { this.bfs(this.dFood, (i) => this.food[i] > 0); this.foodDirty = false; }
    if (this.huskDirty) { this.bfs(this.dHusk, (i) => this.uhusk[i] > 0); this.huskDirty = false; }
  }
  dropApple(tree) { const R = this.R, T = TREES[tree ?? Math.floor(R() * TREES.length)]; const a = R() * 6.283, r = 1 + R() * 4; const ap = { x: Math.max(2, Math.min(SW - 2, T[0] + Math.cos(a) * r)), y: Math.max(2, Math.min(SH - 2, T[1] + Math.sin(a) * r)), n: this.c.appleCrumbs, born: this.t, id: this.apples.length + (this.applesGone || 0) }; this.apples.push(ap); if (this.rec) this.rec.ev.push([this.t, "apple", +ap.x.toFixed(1), +ap.y.toFixed(1), ap.id]); return ap; }
  layEgg() { this.brood.push({ id: this.nextId++, stage: 0, t: this.t, fed: 0, lastFed: this.t, hungry: false }); this.stat.eggs++; }
  theta(base, lazy) { const R = this.R; const g = Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(6.283 * R()); return base * Math.exp(this.c.sigma * g) * lazy; }
  hatch(b) {
    const R = this.R, c = this.c; const g = Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(6.283 * R()); const lazy = Math.exp(c.lazySigma * g);
    const a = { id: b.id, born: this.t, life: (c.lifeMin + R() * (c.lifeMax - c.lifeMin)) * DAY, where: 0, x: this.queen.x, y: this.queen.y, h: 0, st: ST.IDLE, carry: 0, hungerT: c.eatEvery * 0.5 * R(), bump: 0, k: 0, lazy,
      thN: this.theta(c.thetaNurse, lazy), thF: this.theta(c.thetaForage, lazy), thT: this.theta(c.thetaTrash, lazy), thD: this.theta(c.thetaDig, lazy), tx: 0, ty: 0, jt: new Float64Array(6), crumbs: 0, digs: 0, feeds: 0, hauls: 0 };
    this.ants.push(a); this.stat.born++; if (this.rec) this.rec.ev.push([this.t, "born", a.id]); return a;
  }
  addWorker(o = {}) { const a = this.hatch({ id: this.nextId++ }); Object.assign(a, o); return a; }
  kill(a, why) { a.dead = why; a.diedAt = this.t; if (why === "age") this.stat.diedAge++; else if (why === "hunger") this.stat.diedHunger++; else if (why === "outside") this.stat.diedOutside++;
    if (a.where === 0) { this.uhusk[this.ui(a.x, a.y)]++; this.nestHusk++; this.huskDirty = true; }
    if (a.st === ST.NURSE_GET || a.st === ST.NURSE_GIVE) this.nursesBusy--;
    if (this.rec) this.rec.ev.push([this.t, "died", a.id, why, a.where, +a.x.toFixed(1), +a.y.toFixed(1)]); }
  // ---------- underground movement
  stepField(a, f) { const i = this.ui(a.x, a.y), d = f[i]; if (d >= 1e9) return false; let best = -1, bd = d, R = this.R, k = 0;
    const tryN = (j) => { if (this.open[j] && f[j] < bd) { bd = f[j]; best = j; k = 1; } else if (this.open[j] && f[j] === bd && best >= 0 && bd < d && R() < 1 / ++k) best = j; };
    if (a.x > 0) tryN(i - 1); if (a.x < UW - 1) tryN(i + 1); if (a.y > 0) tryN(i - UW); if (a.y < UH - 1) tryN(i + UW);
    if (best >= 0) { a.x = best % UW; a.y = (best / UW) | 0; } return true; }
  stepRandom(a, down = 1) { const R = this.R, i = this.ui(a.x, a.y); const opts = [];
    if (a.x > 0 && this.open[i - 1]) opts.push(i - 1, 1); if (a.x < UW - 1 && this.open[i + 1]) opts.push(i + 1, 1);
    if (a.y > 1 && this.open[i - UW]) opts.push(i - UW, 1 / down); if (a.y < UH - 1 && this.open[i + UW]) opts.push(i + UW, down);
    let tot = 0; for (let k = 1; k < opts.length; k += 2) tot += opts[k]; if (!tot) return; let r = R() * tot;
    for (let k = 0; k < opts.length; k += 2) { r -= opts[k + 1]; if (r <= 0) { a.x = opts[k] % UW; a.y = (opts[k] / UW) | 0; return; } } }
  near(grid, x, y, r = 1) { let s = 0; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && X < UW && Y >= 0 && Y < UH) s += grid[Y * UW + X]; } return s; }
  // ---------- surface
  si(x, y) { return (y | 0) * SW + (x | 0); }
  sniff(x, y) { return x < 0 || y < 0 || x >= SW || y >= SH ? 0 : this.scent[this.si(x, y)]; }
  moveS(a) { a.x += Math.cos(a.h); a.y += Math.sin(a.h); if (a.x < 1) { a.x = 1; a.h = Math.PI - a.h; } if (a.x > SW - 1) { a.x = SW - 1; a.h = Math.PI - a.h; } if (a.y < 1) { a.y = 1; a.h = -a.h; } if (a.y > SH - 1) { a.y = SH - 1; a.h = -a.h; } }
  huskNear(x, y, r = 2) { let s = 0; const X0 = x | 0, Y0 = y | 0; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const X = X0 + dx, Y = Y0 + dy; if (X >= 0 && X < SW && Y >= 0 && Y < SH) s += this.husk[Y * SW + X]; } return s; }
  surface(a) {
    const R = this.R, c = this.c, dx = EX - a.x, dy = EY - a.y, dE = Math.hypot(dx, dy);
    if (a.st === ST.SEARCH) {
      a.k++;
      let tgt = null, bd = 9; for (const ap of this.apples) { if (ap.n <= 0) continue; const d = Math.hypot(ap.x - a.x, ap.y - a.y); if (d < bd) { bd = d; tgt = ap; } }
      if (tgt && bd < 1.6) { tgt.n--; a.carry = 1; a.st = ST.RET_FOOD; a.h = Math.atan2(dy, dx); a.k = 0; if (tgt.n === 0 && this.rec) this.rec.ev.push([this.t, "appleGone", tgt.id]); return; }
      if (tgt && bd < 3.5) a.h = Math.atan2(tgt.y - a.y, tgt.x - a.x);
      else {
        let turned = false;
        if (c.scent) { const sl = this.sniff(a.x + 3 * Math.cos(a.h - 0.7), a.y + 3 * Math.sin(a.h - 0.7)), sc = this.sniff(a.x + 3 * Math.cos(a.h), a.y + 3 * Math.sin(a.h)), sr = this.sniff(a.x + 3 * Math.cos(a.h + 0.7), a.y + 3 * Math.sin(a.h + 0.7));
          const mx = Math.max(sl, sc, sr); if (mx > c.senseMin) { turned = true; a.onTrail = 1; if (sl === mx && sl > sc) a.h -= 0.5; else if (sr === mx && sr > sc) a.h += 0.5; a.h += (R() - 0.5) * 0.15; } }
        if (!turned) { a.h += (R() - 0.5) * 2 * c.wander; a.onTrail = 0; }
        if (dE < 2 && a.k > 10) a.h = Math.atan2(-dy, -dx) + (R() - 0.5);     // an unloaded ant that ends up at the door turns around
      }
      this.moveS(a);
      if (a.k > c.patience) { a.st = ST.RET_EMPTY; }
    } else if (a.st === ST.RET_FOOD || a.st === ST.RET_EMPTY || a.st === ST.HOME) {
      a.h = Math.atan2(dy, dx) + (R() - 0.5) * 0.5; this.moveS(a);
      if (a.st === ST.RET_FOOD && c.scent) { const i = this.si(a.x, a.y), S = this.scent, d = c.deposit; S[i] = Math.min(8, S[i] + d); if (a.x > 1 && a.x < SW - 2 && a.y > 1 && a.y < SH - 2) { S[i - 1] = Math.min(8, S[i - 1] + d * 0.4); S[i + 1] = Math.min(8, S[i + 1] + d * 0.4); S[i - SW] = Math.min(8, S[i - SW] + d * 0.4); S[i + SW] = Math.min(8, S[i + SW] + d * 0.4); } }
      if (dE < 1.6) this.enter(a);
    } else if (a.st === ST.DIG_DUMP) {
      if (a.k++ < a.tx) this.moveS(a); else { this.mound++; a.carry = 0; a.st = ST.HOME; }
    } else if (a.st === ST.TRASH_OUT) {
      a.k++; a.h += (R() - 0.5) * (a.k < 10 ? 0.15 : 0.6);
      if (c.cluster && a.k >= 10) { const hl = this.huskNear(a.x + 5 * Math.cos(a.h - 0.8), a.y + 5 * Math.sin(a.h - 0.8)), hc = this.huskNear(a.x + 5 * Math.cos(a.h), a.y + 5 * Math.sin(a.h)), hr = this.huskNear(a.x + 5 * Math.cos(a.h + 0.8), a.y + 5 * Math.sin(a.h + 0.8)); if (hl > hc && hl >= hr) a.h -= 0.5; else if (hr > hc) a.h += 0.5; }
      this.moveS(a);
      if (a.k > 12) { const h = this.huskNear(a.x, a.y); const p = c.cluster ? (h / (h + 3)) ** 2 : 0.04; if (R() < p || a.k > 60) { this.husk[this.si(a.x, a.y)]++; this.surfHusk++; a.carry = 0; a.st = ST.TIDY; a.k = 0; a.hauls++; if (this.rec) this.rec.ev.push([this.t, "husk", a.x | 0, a.y | 0, 1]); } }
    } else if (a.st === ST.TIDY) {
      a.k++; a.h += (R() - 0.5) * 0.9; this.moveS(a);
      if (c.cluster) { const i = this.si(a.x, a.y);
        if (!a.carry && this.husk[i] > 0) { const h = this.huskNear(a.x, a.y); if (R() < (4 / (4 + h)) ** 2) { this.husk[i]--; a.carry = 3; a.k2 = 0; if (this.rec) this.rec.ev.push([this.t, "husk", a.x | 0, a.y | 0, -1]); } }
        else if (a.carry === 3) { a.k2++; const h = this.huskNear(a.x, a.y); if (a.k2 > 3 && (R() < (h / (h + 3)) ** 2 || a.k2 > 80)) { this.husk[i]++; a.carry = 0; if (this.rec) this.rec.ev.push([this.t, "husk", a.x | 0, a.y | 0, 1]); } } }
      if (a.k > 50 && !a.carry && c.mode !== "tidy") a.st = ST.HOME;
    }
    if (a.st !== ST.DIG_DUMP && this.R() < c.hazard) { if (a.carry === 3) { this.husk[this.si(a.x, a.y)]++; } this.kill(a, "outside"); }
  }
  enter(a) { if (this.c.mode === "forage") { if (a.st === ST.RET_FOOD) { this.stat.delivered++; a.crumbs++; if (this.firstHome === undefined) this.firstHome = this.t; } a.carry = 0; a.st = ST.SEARCH; this.exit(a); return; }
    a.where = 0; a.x = 50; a.y = 0; if (a.st === ST.RET_FOOD) { a.st = ST.STORE; a.k = 0; this.stat.tripsOk++; } else { a.st = ST.IDLE; a.carry = 0; } }
  exit(a) { a.where = 1; a.x = EX + (this.R() - 0.5); a.y = EY + (this.R() - 0.5); a.h = this.R() * 6.283; a.k = 0;
    if (a.st === ST.TRASH_CARRY && this.c.cluster) {      // leaving with trash: head for wherever smells most like trash
      let tot = 0; const w = []; for (let d = 0; d < 12; d++) { const v = this.huskNear(EX + 11 * Math.cos(d * 0.5236), EY + 11 * Math.sin(d * 0.5236), 4); w.push(v * v); tot += v * v; }
      if (tot > 0) { let r = this.R() * (tot + 4); for (let d = 0; d < 12; d++) { r -= w[d]; if (r <= 0) { a.h = d * 0.5236 + (this.R() - 0.5) * 0.3; break; } } } }
    if (this.c.scent && a.st !== ST.DIG_CARRY && a.st !== ST.TRASH_CARRY) {      // at the door, an ant leaving to look for food sniffs all around and tends to take the strongest trail
      let tot = 0; const w = []; for (let d = 0; d < 12; d++) { const v = this.sniff(EX + 4 * Math.cos(d * 0.5236), EY + 4 * Math.sin(d * 0.5236)); const ww = v > this.c.senseMin ? v * v : 0; w.push(ww); tot += ww; }
      if (tot > 0 && this.R() < tot / (tot + this.c.explore)) { let r = this.R() * tot; for (let d = 0; d < 12; d++) { r -= w[d]; if (r <= 0) { a.h = d * 0.5236; break; } } } } }
  // ---------- one ant, one tick, underground
  under(a) {
    const R = this.R, c = this.c, i = this.ui(a.x, a.y);
    switch (a.st) {
      case ST.IDLE: {
        if ((this.t + a.id) % 10 === 0) this.decide(a);
        if (a.st === ST.IDLE && R() < (this.colRun(a.x, a.y) > 3 ? 0.7 : 0.08) && !(a.y <= 3 && R() < 0.8)) this.stepRandom(a, a.y <= 4 ? 4 : 1.3);
        break; }
      case ST.EAT: {
        if (this.food[i] > 0) { this.food[i]--; this.pantry--; this.foodDirty = true; a.hungerT = 0; this.uhusk[i]++; this.nestHusk++; this.huskDirty = true; a.st = ST.IDLE; }
        else if (!this.stepField(a, this.dFood)) a.st = ST.IDLE;
        break; }
      case ST.NURSE_GET: {
        if (this.food[i] > 0) { this.food[i]--; this.pantry--; this.foodDirty = true; a.carry = 1; a.st = ST.NURSE_GIVE; }
        else if (!this.stepField(a, this.dFood)) { a.st = ST.IDLE; this.nursesBusy--; }
        break; }
      case ST.NURSE_GIVE: {
        if (this.dQueen[i] <= 1) {
          const qh = this.queen.alive && this.queen.unfed > DAY; let b = null; if (!qh) for (const l of this.brood) if (l.stage === 1 && l.hungry && (!b || l.lastFed < b.lastFed)) b = l;
          if (b) { b.hungry = false; b.fed++; b.lastFed = this.t; a.feeds++; this.uhusk[i]++; this.nestHusk++; this.huskDirty = true; }
          else if (qh || (this.queen.alive && this.queen.laidToday + this.queen.credit < c.eggCapPerDay)) { if (this.queen.laidToday + this.queen.credit < c.eggCapPerDay) this.queen.credit++; this.queen.unfed = 0; a.feeds++; }
          else { this.food[i]++; this.pantry++; this.foodDirty = true; }
          a.carry = 0; a.st = ST.IDLE; this.nursesBusy--;
        } else this.stepField(a, this.dQueen);
        break; }
      case ST.OUT: case ST.DIG_CARRY: case ST.TRASH_CARRY: {
        if (a.y === 0 && a.x === 50) { this.exit(a);
          if (a.st === ST.OUT) { a.st = ST.SEARCH; this.stat.trips++; }
          else if (a.st === ST.DIG_CARRY) { a.st = ST.DIG_DUMP; a.tx = 2 + R() * 4; }
          else { a.st = ST.TRASH_OUT; }
        } else this.stepField(a, this.dEnt);
        break; }
      case ST.STORE: {
        a.k++; this.stepRandom(a, a.k < 14 ? 2.2 : 1);
        const j = this.ui(a.x, a.y), late = a.k > 200;      // after a long search she puts it down wherever she is
        if (a.k > 5 && a.y > 3 && this.food[j] < (late ? 99 : 6) && (late || this.colRun(a.x, a.y) <= 3)) { const f = this.near(this.food, a.x, a.y, 1); const p = c.cluster ? (f / (f + 4)) ** 2 : 0.03; if (R() < p || late || a.k > (this.pantry > 0 ? 120 : 25)) { this.food[j]++; this.pantry++; this.foodDirty = true; a.carry = 0; a.crumbs++; this.stat.delivered++; a.st = ST.IDLE; if (this.rec) this.rec.ev.push([this.t, "store", a.x, a.y, a.id]); } }
        break; }
      case ST.DIG_WALK: {
        a.k++; this.stepRandom(a, 1.6); if (a.k >= a.tx && this.pickDig(a, false)) break; if (a.k > a.tx + 40) { a.st = ST.IDLE; a.bump *= 0.3; }
        break; }
      case ST.DIG_WORK: {
        if (++a.k >= c.digTicks) { const j = this.ui(a.tx, a.ty); if (!this.open[j]) { this.dig(a.tx, a.ty); a.digs++; const ddx = a.tx - a.x, ddy = a.ty - a.y; const nx = a.tx + ddx, ny = a.ty + ddy; if (nx > 1 && nx < UW - 2 && ny > 2 && ny < UH - 1) this.digScent[this.ui(nx, ny)] += 1.5; a.carry = 2; a.st = ST.DIG_CARRY; a.bump *= 0.5; } else a.st = ST.IDLE; }
        break; }
      case ST.TRASH_GET: {
        if (this.uhusk[i] > 0) { this.uhusk[i]--; this.nestHusk--; this.huskDirty = true; a.carry = 3; a.st = ST.TRASH_CARRY; }
        else if (!this.stepField(a, this.dHusk)) a.st = ST.IDLE;
        break; }
    }
  }
  // Digging. A shaft goes straight down from a dead end. A room is a low, wide space (never more than 3 cells tall).
  // An ant in a room widens it. An ant walking a shaft may, rarely, start a new room off its side; an ant on a room floor may, rarely, start a new shaft.
  colRun(x, y) { let run = 1; for (let yy = y - 1; yy >= 0 && this.open[yy * UW + x]; yy--) run++; for (let yy = y + 1; yy < UH && this.open[yy * UW + x]; yy++) run++; return run; }
  pickDig(a, room) {
    const R = this.R, c = this.c, opts = []; let tot = 0; const O = (x, y) => x >= 0 && x < UW && y >= 0 && y < UH && this.open[y * UW + x];
    const ok = (x, y) => x >= 3 && x <= UW - 4 && y >= 5 && y <= UH - 3 && !O(x, y);
    const inRoom = this.colRun(a.x, a.y) <= 3;
    if (room) { if (!inRoom) return false;
      for (const [dx, dy, w0] of [[-1, 0, 1], [1, 0, 1], [0, 1, 0.3], [0, -1, 0.3]]) { const x = a.x + dx, y = a.y + dy; if (!ok(x, y)) continue;
        let top = y, bot = y; while (O(x, top - 1)) top--; while (O(x, bot + 1)) bot++; if (bot - top + 1 > 3) continue;
        // keep two rows of soil between this room and anything above or below it
        if (O(x, top - 2) || O(x, bot + 2) || O(x - 1, top - 2) || O(x + 1, top - 2) || O(x - 1, bot + 2) || O(x + 1, bot + 2)) continue;
        if (dx && (O(x + dx, y) || O(x + dx, y - 1) || O(x + dx, y + 1)) ) continue;       // do not break into another space sideways
        opts.push(x, y, w0); tot += w0; }
    } else {
      const x = a.x, y = a.y + 1;
      if (ok(x, y) && !O(x - 1, y) && !O(x + 1, y) && !O(x, y + 1) && !O(x - 1, y + 1) && !O(x + 1, y + 1) && !O(x, y + 2)) {
        const deadEnd = !inRoom && !O(a.x - 1, a.y) && !O(a.x + 1, a.y); let far = true; for (let xx = -c.shaftGap; xx <= c.shaftGap && far; xx++) for (let yy = 1; yy <= 4; yy++) if (xx && O(a.x + xx, a.y + yy)) { far = false; break; } const w = !far ? 0 : deadEnd ? c.deeper : inRoom ? c.branch : 0; if (w) { opts.push(x, y, w); tot += w; } }
      if (!inRoom) for (const dx of [-1, 1]) { const x2 = a.x + dx; if (!ok(x2, a.y)) continue; let clear = true; for (let yy = -3; yy <= 3 && clear; yy++) for (let xx = 1; xx <= 3; xx++) if (O(a.x + dx * xx, a.y + yy)) { clear = false; break; } if (clear) { opts.push(x2, a.y, c.roomStart); tot += c.roomStart; } }
    }
    if (tot <= 0 || (!room && R() > tot)) return false; let r = R() * tot;
    for (let k = 0; k < opts.length; k += 3) { r -= opts[k + 2]; if (r <= 0) { a.tx = opts[k]; a.ty = opts[k + 1]; a.st = ST.DIG_WORK; a.k = 0; return true; } }
    return false;
  }
  ageMul(a, outside) { if (!this.c.agePoly) return 1; const u = Math.min(1, (this.t - a.born) / (60 * DAY)); return outside ? 2.2 - 1.8 * u : 0.4 + 1.8 * u; }
  decide(a) {
    const R = this.R, c = this.c, i = this.ui(a.x, a.y);
    if (a.hungerT > c.eatEvery && this.dFood[i] < 1e9) { a.st = ST.EAT; return; }
    const T = (s, th) => s <= 0 ? 0 : (s * s) / (s * s + th * th);
    const start = (R() * 4) | 0;
    for (let q = 0; q < 4; q++) { const j = (start + q) % 4;
      if (j === 0) { const s = this.sNurse(); if (this.pantry > 0 && this.dFood[i] < 1e9 && R() < T(s, a.thN * this.ageMul(a, false))) { a.st = ST.NURSE_GET; this.nursesBusy++; return; } }
      else if (j === 1) { const s = 10 * c.pantryK / (c.pantryK + this.pantry); if (R() < T(s, a.thF * this.ageMul(a, true))) { a.st = ST.OUT; return; } }
      else if (j === 2) { const s = this.nestHusk / 5; if (this.dHusk[i] < 1e9 && R() < T(s, a.thT * this.ageMul(a, true))) { a.st = ST.TRASH_GET; return; } }
      else { if (R() < T(a.bump, a.thD)) { if (R() < c.digHere && this.pickDig(a, true)) return; a.st = ST.DIG_WALK; a.k = 0; a.tx = 3 + R() * 10; return; } }
    }
  }
  sNurse() { let h = 0; for (const l of this.brood) if (l.stage === 1 && l.hungry) h++; const q = this.queen.alive && this.queen.laidToday + this.queen.credit < this.c.eggCapPerDay ? 2 * this.pantry / (this.pantry + this.c.pantryK) : 0; return Math.max(0, h + q + (this.queen.alive && this.queen.unfed > DAY ? 3 : 0) - this.nursesBusy); }
  // ---------- one tick
  step() {
    const c = this.c, R = this.R, t = this.t;
    for (const e of c.events) if (e.t === t) this.event(e);
    // world
    if (c.scent && t % 2 === 0) { const s = this.scent, k = (1 - c.evap) ** 2; for (let i = 0; i < s.length; i++) s[i] = s[i] < 0.01 ? 0 : s[i] * k; }
    if (t % 50 === 0) { const d = this.digScent; for (let i = 0; i < d.length; i++) d[i] *= 0.9; }
    if (!this.noApples && R() < c.applesPerDay / DAY) this.dropApple();
    if (t % DAY === 0) { const keep = []; for (const ap of this.apples) { if (ap.n > 0 && t - ap.born < c.appleRotDays * DAY) keep.push(ap); else { this.applesGone = (this.applesGone || 0) + 1; if (ap.n > 0 && this.rec) this.rec.ev.push([t, "appleGone", ap.id]); } } this.apples = keep; }
    // queen and brood
    const q = this.queen;
    if (q.alive) {
      if (t % DAY === 0) { q.laidToday = 0; }
      const alone = this.ants.length === 0;
      if (q.credit > 0 && t % 20 === 0) { q.credit--; q.laidToday++; this.layEgg(); }
      q.unfed++;
      if (q.unfed > DAY) { if (q.reserve > 0) { q.reserve -= 0.5; q.unfed = 0; } else if (q.unfed > 6 * DAY) { q.alive = false; this.failed = this.failed || "queen starved"; if (this.rec) this.rec.ev.push([t, "queenDead"]); } }
      for (const l of this.brood) {
        if (l.stage === 0 && t - l.t >= c.eggDays * DAY) { l.stage = 1; l.t = t; l.hungry = true; l.lastFed = t; }
        else if (l.stage === 1) {
          if (!l.hungry && t - l.lastFed >= DAY) l.hungry = true;
          if (l.hungry && alone && q.reserve >= 1) { q.reserve--; l.hungry = false; l.fed++; l.lastFed = t; }      // a founding queen feeds the first brood from her own body
          if (l.fed >= c.larvaFood && !l.hungry) { l.stage = 2; l.t = t; }
          else if (l.hungry && t - l.lastFed > 4 * DAY) { l.stage = 9; this.uhusk[this.ui(q.x, q.y)]++; this.nestHusk++; this.huskDirty = true; }
        } else if (l.stage === 2 && t - l.t >= c.pupaDays * DAY) { l.stage = 8; this.hatch(l); }
      }
      if (this.brood.length && (t % 25 === 0)) this.brood = this.brood.filter((l) => l.stage < 8);
    }
    this.refresh();
    // bumps
    if (t % 2 === 0) { const o = this.occ; o.fill(0); for (const a of this.ants) if (!a.dead && a.where === 0) o[a.y * UW + a.x]++;
      for (const a of this.ants) if (!a.dead && a.where === 0) { const n = this.near(o, a.x, a.y, 1) - 1; a.bump = a.bump * 0.97 + 0.03 * n; } }
    // ants
    let anyDead = false;
    for (const a of this.ants) {
      if (a.dead) { anyDead = true; continue; }
      a.hungerT++; a.jt[JOB_OF[a.st]]++; this.jobTicks[JOB_OF[a.st]]++;
      if (t - a.born > a.life) { this.kill(a, "age"); continue; }
      if (a.hungerT > c.starveAfter) { this.kill(a, "hunger"); continue; }
      if (a.where === 0) this.under(a); else this.surface(a);
    }
    if (anyDead) { for (const a of this.ants) if (a.dead && this.onDeath) this.onDeath(a); this.ants = this.ants.filter((a) => !a.dead); }
    if (!c.mode && !this.failed && !q.alive && this.ants.length === 0) this.failed = "all dead";
    if (!this.failed && q.alive && this.ants.length === 0 && this.brood.length === 0 && q.reserve <= 0 && t > DAY) this.failed = "no workers left";
    if ((t + 1) % DAY === 0) this.endDay();
    if (this.rec && t >= this.rec.t0 && t < this.rec.t1 && (t - this.rec.t0) % this.rec.every === 0) this.snap();
    this.t++;
  }
  event(e) {
    if (e.type === "killQueen") { this.queen.alive = false; this.brood = this.brood.filter((l) => l.stage >= 1); if (this.rec) this.rec.ev.push([this.t, "queenDead"]); }
    else if (e.type === "killOutside") { for (const a of this.ants) if (a.where === 1) this.kill(a, "event"); }
    else if (e.type === "killForagers") { for (const a of this.ants) if (JOB_OF[a.st] === JOB.forage) this.kill(a, "event"); }
    else if (e.type === "noScent") { this.c.scent = false; this.scent.fill(0); }
    else if (e.type === "noApples") this.noApples = true; else if (e.type === "apples") this.noApples = false;
    else if (e.type === "set") Object.assign(this.c, e.cfg);
  }
  counts() { const n = [0, 0, 0, 0, 0, 0]; let out = 0; for (const a of this.ants) { n[JOB_OF[a.st]]++; if (a.where === 1) out++; } return { n, out }; }
  openCells() { let n = 0; for (let i = 0; i < this.open.length; i++) n += this.open[i]; return n; }
  endDay() { const { n, out } = this.counts(); let eggs = 0, larv = 0, pup = 0; for (const l of this.brood) { if (l.stage === 0) eggs++; else if (l.stage === 1) larv++; else if (l.stage === 2) pup++; }
    this.daily.push({ day: this.daily.length + 1, ants: this.ants.length, brood: eggs + larv + pup, pantry: this.pantry, open: this.openCells(), jobs: n, out, delivered: this.stat.delivered, born: this.stat.born, dAge: this.stat.diedAge, dHunger: this.stat.diedHunger, dOut: this.stat.diedOutside, nestHusk: this.nestHusk, mound: this.mound, queen: this.queen.alive ? 1 : 0, apples: this.apples.reduce((s, a) => s + a.n, 0) }); }
  snap() { const r = this.rec; const A = []; for (const a of this.ants) A.push(a.id, a.where, Math.round(a.x * 10) / 10, Math.round(a.y * 10) / 10, a.st, a.carry); r.frames.push({ t: this.t, a: A, p: this.pantry, n: this.ants.length }); }
  run(days = this.c.days) { const end = days * DAY; while (this.t < end && !(this.failed && this.ants.length === 0)) this.step(); return this; }
  // text picture of the nest, for checking
  ascii(x0 = 20, x1 = 80, y1 = 40) { let s = ""; for (let y = 0; y < y1; y++) { for (let x = x0; x < x1; x++) { const i = this.ui(x, y); s += !this.open[i] ? "#" : this.food[i] ? "f" : this.uhusk[i] ? "h" : (x === this.queen.x && y === this.queen.y) ? "Q" : this.occ[i] ? "a" : " "; } s += "\n"; } return s; }
  asciiS() { let s = ""; for (let y = 0; y < SH; y += 2) { for (let x = 0; x < SW; x += 2) { const h = this.husk[y * SW + x] + this.husk[y * SW + x + 1] + this.husk[(y + 1) * SW + x] + this.husk[(y + 1) * SW + x + 1]; const sc = this.scent[y * SW + x]; s += Math.abs(x - EX) < 1 && Math.abs(y - EY) < 1 ? "E" : h > 50 ? "@" : h > 9 ? "O" : h > 0 ? "o" : sc > 1 ? "=" : sc > 0.1 ? "-" : "."; } s += "\n"; } return s; }
  huskPiles() { // connected groups of husk cells on the surface (8-neighbour, within 2 cells)
    const seen = new Uint8Array(SW * SH), piles = []; for (let i = 0; i < SW * SH; i++) { if (!this.husk[i] || seen[i]) continue; let n = 0, sx = 0, sy = 0; const st = [i]; seen[i] = 1; while (st.length) { const j = st.pop(), x = j % SW, y = (j / SW) | 0; n += this.husk[j]; sx += x * this.husk[j]; sy += y * this.husk[j]; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= SW || Y >= SH) continue; const k = Y * SW + X; if (this.husk[k] && !seen[k]) { seen[k] = 1; st.push(k); } } } piles.push({ n, x: sx / n, y: sy / n }); } return piles.sort((a, b) => b.n - a.n); }
}
