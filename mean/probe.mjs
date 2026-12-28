import {run,N} from './town.mjs';
const tail=(h,k=50)=>{const t=h.slice(-k);const a=f=>t.reduce((x,r)=>x+f(r),0)/t.length;return {S:a(r=>r.c[0]),T:a(r=>r.c[1]),G:a(r=>r.c[2]),C:a(r=>r.c[3]),avg:a(r=>r.avg),pS:a(r=>r.day[0]??0),pT:a(r=>r.day[1]??0),pG:a(r=>r.day[2]??0),pC:a(r=>r.day[3]??0),shut:a(r=>r.shut),fights:a(r=>r.fights)}};
const f=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,+v.toFixed(2)]));
for(const [name,o] of [
 ['strangers S/T',{}],['neigh8 S/T',{radius:1}],['neigh8 S/T s2',{radius:1,seed:99}],['neigh24 S/T',{radius:2}],
 ['neigh8 STG',{radius:1,styles:[0,1,2]}],
 ['strangers S/T/C',{styles:[0,1,3]}],
 ['neigh8 STC',{radius:1,styles:[0,1,3]}],['neigh8 STC f.05',{radius:1,styles:[0,1,3],forget:0.05}],['neigh8 STC f.2',{radius:1,styles:[0,1,3],forget:0.2}],
 ['neigh24 STC f.05',{radius:2,styles:[0,1,3],forget:0.05}],['neigh48 STC f.05',{radius:3,styles:[0,1,3],forget:0.05}],['neigh120 STC f.05',{radius:5,styles:[0,1,3],forget:0.05}],['strangers STC f.05',{styles:[0,1,3],forget:0.05}],
 ['neigh8 all4 f.05',{radius:1,styles:[0,1,2,3],forget:0.05}],
]){ const t0=Date.now(); const r=run({seed:7,weeks:400,...o}); console.log(name,JSON.stringify(f(tail(r.hist))),Date.now()-t0,'ms'); }
