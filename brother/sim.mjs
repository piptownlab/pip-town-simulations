import fs from 'fs';import {run} from './river.mjs';
const R={meta:{date:'2026-12-23',N:1000,note:'habit 1 = jumps for anyone, 2 = jumps only for a sibling; c = chance the jumper drowns; a jump always saves the fallen Pip'}};
const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
function many(o,T){const out=[];for(let s=0;s<T;s++)out.push(run({...o,seed:(o.seed||1000)+s}));
 const sh=out.map(x=>x.share[1]+x.share[2]);return{towns:T,jumpersWin:out.filter(x=>x.final[0]===0).length,jumpersGone:out.filter(x=>x.final[1]+x.final[2]===0).length,avgJumperShare:avg(sh),
  avgGenGone:avg(out.filter(x=>x.lostAt!==null).map(x=>x.lostAt).concat(out.some(x=>x.lostAt!==null)?[]:[NaN])),avgGenWin:avg(out.filter(x=>x.fixAt!==null).map(x=>x.fixAt).concat(out.some(x=>x.fixAt!==null)?[]:[NaN])),
  maxGenGone:Math.max(...out.map(x=>x.lostAt??-1)),maxGenWin:Math.max(...out.map(x=>x.fixAt??-1))}}
const T=100,G=400;
// A. the two story towns: risk 1 in 3, 100 jumpers among 1,000
R.strangers=many({mode:'stranger',c:1/3,gens:G,seed:11000},T);
R.brothers=many({mode:'sib',c:1/3,gens:G,seed:12000},T);
// B. the risk dial, for each kind of buddy
R.grid={};for(const mode of ['stranger','half','sib','twin']){R.grid[mode]=[];for(const c of [0.05,0.1,0.15,0.2,0.25,0.3,0.35,0.4,0.45,0.5,0.55,0.6,0.7,0.8,0.9,1]){const x=many({mode,c,gens:G,seed:20000+Math.round(c*1000)},40);R.grid[mode].push({risk:c,...x})}}
// C. mixed town: half of crossings with a sibling, half with a stranger
R.mix={};for(const c of [0.15,0.2,0.3,1/3,0.4]){R.mix['risk'+c.toFixed(2)]={anyone:many({mode:'mix',c,gens:G,start:[0.9,0.1,0],seed:31000},T),siblingsOnly:many({mode:'mix',c,gens:G,start:[0.9,0,0.1],seed:32000},T)}}
// three-way: a town of jump-for-anyone Pips, 10% sibling-only jumpers arrive
{const out=[];for(let s=0;s<T;s++){const x=run({mode:'mix',c:1/3,gens:G,start:[0,0.9,0.1],seed:33000+s});out.push(x)}
 R.mix.pickyInvadesKind={towns:T,pickyWin:out.filter(x=>x.final[2]===1000).length,pickyGone:out.filter(x=>x.final[2]===0).length,avgPickyShare:avg(out.map(x=>x.share[2]))}}
{const out=[];for(let s=0;s<T;s++)out.push(run({mode:'mix',c:1/3,gens:G,start:[0.34,0.33,0.33],seed:34000+s}));
 R.mix.threeWay={towns:T,avgShare:[0,1,2].map(i=>avg(out.map(x=>x.share[i]))),winner:[0,1,2].map(i=>out.filter(x=>x.final[i]===1000).length)}}
// D. certain death (c = 1): one Pip on the bank, k siblings in the water
R.raft={};for(const k of [1,2,3,4,5]){const N=Math.round(1000/(k+1))*(k+1);R.raft['k'+k]={saved:k,N,...many({mode:'raft',k,c:1,gens:G,N,seed:40000+k*100},T)}}
// longer look at the break-even case
R.raft.k2long=many({mode:'raft',k:2,c:1,gens:3000,N:999,seed:45000},T);
// E. how many drown per generation
{const a=run({mode:'sib',c:1/3,gens:50,start:[1,0,0],seed:51}),b=run({mode:'sib',c:1/3,gens:50,start:[0,1,0],seed:52});
 R.drowned={allWatchers:avg(a.hist.slice(0,50).map(h=>h.drowned)),allJumpers:avg(b.hist.slice(0,50).map(h=>h.drowned))}}
// F. story runs with per-generation counts + first crossings
const st=(o)=>{const x=run({...o,log:1});return{seed:o.seed,jumpers:x.hist.map(h=>h.n[1]+h.n[2]),n1:x.hist.map(h=>h.n[1]),n2:x.hist.map(h=>h.n[2]),drowned:x.hist.map(h=>h.drowned),lostAt:x.lostAt,fixAt:x.fixAt,detail:x.detail[0]}};
const S={strangers:st({mode:'stranger',c:1/3,gens:G,seed:11000}),brothers:st({mode:'sib',c:1/3,gens:G,seed:12000}),
 half13:st({mode:'half',c:1/3,gens:G,seed:20333}),half15:st({mode:'half',c:0.15,gens:G,seed:20150}),
 mixAnyone:st({mode:'mix',c:1/3,gens:G,start:[0.9,0.1,0],seed:31000}),mixPicky:st({mode:'mix',c:1/3,gens:G,start:[0.9,0,0.1],seed:32000}),
 threeWay:st({mode:'mix',c:1/3,gens:G,start:[0.34,0.33,0.33],seed:34000}),
 raft1:st({mode:'raft',k:1,c:1,gens:G,N:1000,seed:40100}),raft2:st({mode:'raft',k:2,c:1,gens:G,N:999,seed:40200}),raft3:st({mode:'raft',k:3,c:1,gens:G,N:1000,seed:40300}),
 sib60:st({mode:'sib',c:0.6,gens:G,seed:20600}),sib40:st({mode:'sib',c:0.4,gens:G,seed:20400})};
R.story={};for(const k in S){R.story[k]={seed:S[k].seed,start:S[k].jumpers[0],lostAt:S[k].lostAt,fixAt:S[k].fixAt,at:Object.fromEntries([1,2,3,5,10,20,30,50,100,200,400].map(g=>[g,S[k].jumpers[g]]))}}
fs.writeFileSync(new URL('./results.json',import.meta.url),JSON.stringify(R,null,1));fs.writeFileSync(new URL('./series.json',import.meta.url),JSON.stringify(S));
const g=m=>R.grid[m].map(x=>`${x.risk}:${x.jumpersWin}/${x.jumpersGone}`).join(' ');
console.log(JSON.stringify({strangers:R.strangers,brothers:R.brothers,mix:R.mix,raft:R.raft,drowned:R.drowned,story:R.story},null,0));for(const m in R.grid)console.log(m,g(m));
