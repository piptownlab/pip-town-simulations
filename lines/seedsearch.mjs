import {makeWorld} from './src/world.mjs';
// find story trips
const fin=(seed,K,pol,cartv)=>{const w=makeWorld({seed,K,T:60,you:{t:30,policy:pol,cart:cartv}});const p=w.you;return{w,p,wait:p.done-p.arrive}};
// A: K=2, you forced lane 0 vs lane 1; want lane 1 faster by 25-60s and visible queues
let found=0;
for(let s=1;s<4000&&found<4;s++){const cartv={items:12,hold:0};const a=fin(s,2,0,cartv),b=fin(s,2,1,cartv);const d=a.wait-b.wait;
  if(d>30&&d<70&&a.wait<220&&a.p.seen.counts[0]>=2&&a.p.seen.counts[1]>=2){console.log('A',s,a.wait.toFixed(0),b.wait.toFixed(0),a.p.seen.counts);found++}}
// B: K=4 shortest policy; you join a lane with 2 ahead; a lane with 4+ ahead would have finished sooner by 30-80 s; no hold-ups
found=0;
for(let s=1;s<20000&&found<4;s++){const cartv={items:10,hold:0};const a=fin(s,4,'shortest',cartv);const c=a.p.seen.counts;const k=a.p.lane0;if(c[k]!==2)continue;
  const long=c.findIndex(x=>x>=4);if(long<0)continue;const b=fin(s,4,long,cartv);const d=a.wait-b.wait;if(d>25&&d<90&&a.wait<260){console.log('B',s,'lane',k,'long',long,c,a.wait.toFixed(0),b.wait.toFixed(0),a.p.seen.items.map(x=>x.toFixed(0)));found++}}
// C: hop trip K=4: hop happens and helps by >40 s
found=0;
for(let s=1;s<20000&&found<3;s++){const cartv={items:10,hold:0};const a=makeWorld({seed:s,K:4,T:60,you:{t:30,policy:'shortest',cart:cartv}});const b=makeWorld({seed:s,K:4,T:60,you:{t:30,policy:'shortest',cart:cartv,hop:true}});
  const wa=a.you.done-a.you.arrive,wb=b.you.done-b.you.arrive;if(b.hops===1&&wa-wb>45&&wa<330){console.log('C',s,wa.toFixed(0),wb.toFixed(0),b.events.filter(e=>e[1]==='hop'));found++}}
