import fs from 'fs';import {rng,day,avgDay,evolve,DAY} from './world.mjs';
const R={meta:{date:'2026-12-23',dayMinutes:DAY,berries:30,walk:10,daysPerSetting:20000}},S={};const ND=20000;
const sweep=(o,xs,seed)=>xs.map(x=>({x,...avgDay({...o,x},ND,seed+x)}));const best=a=>a.reduce((p,c)=>c.berries>p.berries?c:p);
const TX=[1,2,3,4,5,6,8,10,12,15,18,20,22,25,28,30,35,40,45,50,60,75,90,120,150,200,300];
// A. stay exactly t minutes, walk 10
R.time=sweep({rule:'time',walk:10},TX,1000);R.timeBest=best(R.time);R.empty=avgDay({rule:'empty',walk:10},ND,1999);
// B. walking time changes the answer
R.walk={};for(const w of [2,5,10,20,40,80]){const a=sweep({rule:'time',walk:w},TX,2000+w);if(w===10){a.splice(0,a.length,...R.time)}R.walk[w]={best:best(a),curve:a.map(v=>+v.berries.toFixed(1)),empty:avgDay({rule:'empty',walk:w},ND,2500+w)}}
// C. the rate at the moment the best Pip leaves, against its average for the whole day
R.rate={};for(const w of [2,5,10,20,40,80]){const b=R.walk[w].best;const leftAtLeave=30*Math.pow(1-1/60,b.x);R.rate[w]={stay:b.x,berriesPerMinuteWhenLeaving:leftAtLeave/60,berriesPerMinuteAllDay:b.berries/DAY}}
R.avgRule={};for(const w of [2,5,10,20,40,80]){const a=avgDay({rule:'avg',walk:w},ND,2700+w);R.avgRule[w]={...a,bestFixed:R.walk[w].best.berries,bestFixedStay:R.walk[w].best.x,share:a.berries/R.walk[w].best.berries,stayAvg:(DAY-a.bushes*w)/a.bushes}}
R.mixAvg=avgDay({rule:'avg',walk:10,mix:[50,10]},ND,2790);
// D. rich and poor bushes mixed (50 or 10 berries, the Pip cannot tell which): fixed time vs give-up rule
const GX=[1,2,3,4,5,6,7,8,9,10,12,14,16,20,25,30,40];
R.mixTime=sweep({rule:'time',walk:10,mix:[50,10]},TX,3000);R.mixTimeBest=best(R.mixTime);R.mixDry=sweep({rule:'dry',walk:10,mix:[50,10]},GX,3500);R.mixDryBest=best(R.mixDry);
R.dry=sweep({rule:'dry',walk:10},GX,3700);R.dryBest=best(R.dry);
// how long the give-up Pip stays at rich and poor bushes
{const r=rng(42);let s={50:[0,0],10:[0,0]};for(let i=0;i<2000;i++){const d=day({rule:'dry',x:R.mixDryBest.x,walk:10,mix:[50,10],r,log:true});let prevT=0;for(const e of d.ev)if(e[1]===0){}}
 // direct measure
 const r2=rng(43);const stay={50:[],10:[]};for(let i=0;i<20000;i++){const b0=r2()<0.5?50:10;let left=b0,st=0,dry=0;for(;;){st++;if(r2()<Math.min(1,left/60)){left--;dry=0}else dry++;if(dry>=R.mixDryBest.x)break}stay[b0].push([st,b0-left])}
 const av=(a,i)=>a.reduce((x,y)=>x+y[i],0)/a.length;R.mixStay={rich:{minutes:av(stay[50],0),berries:av(stay[50],1)},poor:{minutes:av(stay[10],0),berries:av(stay[10],1)}}}
// E. evolution of the stay time, from too short and from too long, walk 10 and walk 40
const ev=(o,T=20)=>{const runs=[];for(let s=0;s<T;s++)runs.push(evolve({...o,seed:(o.seed||1)+s}));const G=runs[0].length;return{mean:Array.from({length:G},(_,g)=>runs.reduce((a,h)=>a+h[g].mean,0)/T),berries:Array.from({length:G},(_,g)=>runs.reduce((a,h)=>a+h[g].berries,0)/T)}};
const E={short10:ev({rule:'time',x0:3,walk:10,seed:5000}),long10:ev({rule:'time',x0:90,walk:10,seed:5100}),short2:ev({rule:'time',x0:3,walk:2,seed:5200}),long2:ev({rule:'time',x0:90,walk:2,seed:5300})};
R.evolve={};for(const k in E){S['ev_'+k]=E[k].mean.map(v=>+v.toFixed(2));S['evb_'+k]=E[k].berries.map(v=>+v.toFixed(1));const m=E[k].mean;R.evolve[k]={start:m[0],end:m.slice(-20).reduce((a,b)=>a+b,0)/20,at:Object.fromEntries([0,10,25,50,100,150,200,300].map(g=>[g,+m[g].toFixed(1)])),berriesStart:E[k].berries[0],berriesEnd:E[k].berries.slice(-20).reduce((a,b)=>a+b,0)/20}}
// F. three story days (walk 10): Dash leaves after 3 minutes, Bramble stays until the bush is empty, and the best stay time
const story=(rule,x,seed)=>{const r=rng(seed);const d=day({rule,x,walk:10,r,log:true});const cum=Array(DAY+1).fill(0);let c=0,i=0;const picks=d.ev.filter(e=>e[1]===1).map(e=>e[0]);for(let t=0;t<=DAY;t++){while(i<picks.length&&picks[i]<=t){c++;i++}cum[t]=c}return{got:d.got,bushes:d.bushes,cum,leaves:d.ev.filter(e=>e[1]===0).map(e=>[e[0],e[2],e[3]])}};
S.dash=story('time',3,7);S.bramble=story('empty',0,8);S.best=story('time',R.timeBest.x,9);
R.story={dash:{stay:3,got:S.dash.got,bushes:S.dash.bushes,avg:R.time.find(v=>v.x===3).berries},bramble:{got:S.bramble.got,bushes:S.bramble.bushes,avg:R.empty.berries,avgBushes:R.empty.bushes},best:{stay:R.timeBest.x,got:S.best.got,bushes:S.best.bushes,avg:R.timeBest.berries}};
// one bush: expected berries found by minute t (30 berries)
S.bush=Array.from({length:201},(_,t)=>+(30*(1-Math.pow(1-1/60,t))).toFixed(2));
S.timeCurve=R.time.map(v=>[v.x,+v.berries.toFixed(1)]);
fs.writeFileSync(new URL('./results.json',import.meta.url),JSON.stringify(R,null,1));fs.writeFileSync(new URL('./series.json',import.meta.url),JSON.stringify(S));
console.log('time',R.time.map(v=>v.x+':'+v.berries.toFixed(0)).join(' '),'empty',R.empty);for(const w in R.walk)console.log('walk',w,R.walk[w].best,R.walk[w].empty,R.rate[w]);
console.log(JSON.stringify(R.avgRule),R.mixAvg);console.log('mixTime',R.mixTimeBest,'mixDry',R.mixDryBest,R.mixDry.map(v=>v.x+':'+v.berries.toFixed(0)).join(' '),'dry',R.dryBest,R.mixStay);console.log(JSON.stringify(R.evolve),JSON.stringify(R.story));
