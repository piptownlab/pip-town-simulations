// usage: node sim.mjs <group>  -> part_<group>.json ; node sim.mjs merge -> results.json
// groups: a ageless town, b faults switched on (100 towns), c danger dial, d live-fast gene, e cure, f babies grow with age, s story town
import fs from 'fs';import {run,onset,AGES} from './town.mjs';
const g=process.argv[2];const out={};const YEARS=15000;
const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;const med=a=>{const b=[...a].sort((x,y)=>x-y);return b[Math.floor(b.length/2)]};
const avgArr=A=>A[0].map((_,i)=>+avg(A.map(a=>a[i])).toFixed(4));
const sumArr=A=>A[0].map((_,i)=>A.reduce((s,a)=>s+a[i],0));
const endStats=(Rs,k=4)=>{ // average the last k checkpoints of every town
 const rows=Rs.flatMap(R=>R.rows.slice(-k));const wear=avgArr(rows.map(r=>r.wear));const hist=sumArr(rows.map(r=>r.hist));const ph=sumArr(rows.map(r=>r.parentAge));
 const n=hist.reduce((a,b)=>a+b,0);let c=0;const surv=hist.map(h=>{const s=1-c/n;c+=h;return +s.toFixed(4)});
 const pn=ph.reduce((a,b)=>a+b,0);const pshare=x=>ph.slice(x).reduce((a,b)=>a+b,0)/pn;
 return{towns:Rs.length,meanDeathAge:avg(rows.map(r=>r.meanDeathAge)),accidentShare:avg(rows.map(r=>r.accShare)),oldestSeen:Math.max(...rows.map(r=>r.oldestInWindow)),avgOldest:avg(rows.map(r=>r.oldestInWindow)),
  wearByAge:wear,brokenByBirthday:avgArr(rows.map(r=>r.broken)),onset10:onset(wear,0.1),onset25:onset(wear,0.25),onset50:onset(wear,0.5),
  aliveAt:{10:surv[10],15:surv[15],20:surv[20],30:surv[30],40:surv[40]},deathsAt30plus:avg(rows.map(r=>r.over30Share)),
  babiesFromParents:{'10plus':pshare(10),'20plus':pshare(20),'30plus':pshare(30),'40plus':pshare(40)}}};
if(g==='a'){const Rs=[];for(let t=0;t<20;t++)Rs.push(run({seed:100+t,years:2000,u:0,every:500}));out.ageless={danger:0.1,...endStats(Rs),oldestEver:Math.max(...Rs.map(R=>R.oldestEver))}}
if(g.startsWith('b')){const part=+g[1];const Rs=[];const lc=[];const traj=[];
 for(let t=part;t<100;t+=4){const R=run({seed:1000+t,years:YEARS,every:250});Rs.push({rows:R.rows.slice(-4)});lc.push(R.lastCleanYear);traj.push(R.rows.map(r=>[r.y,+r.meanDeathAge.toFixed(2),onset(r.wear,0.1),onset(r.wear,0.5),r.oldestInWindow]))}
 out.raw={rows:Rs,lastClean:lc,traj}}
if(g==='c'){out.dial=[];for(const danger of [0.02,0.05,0.1,0.2,0.3]){const Rs=[],A=[];for(let t=0;t<12;t++){Rs.push(run({seed:2000+t,years:YEARS,danger,every:250}));}
  for(let t=0;t<12;t++)A.push(run({seed:2100+t,years:1000,danger,u:0,every:250}));
  out.dial.push({danger,agelessMeanDeathAge:endStats(A).meanDeathAge,...endStats(Rs)})}}
if(g==='d'){out.fast=[];const N=300;
 const one=(label,f,extra={})=>{let won=0,gone=0;const wy=[];for(let t=0;t<N;t++){const R=run({seed:3000+t,years:6000,u:0,every:100000,fast:{year:50,n:10,...f},...extra});if(R.fastWonYear){won++;wy.push(R.fastWonYear-50)}else if(R.fastGoneYear)gone++}
  out.fast.push({label,...f,towns:N,carriersAtStart:10,tookOver:won,diedOut:gone,undecided:N-won-gone,medianYearsToTakeOver:wy.length?med(wy):null})};
 one('control: no change at all',{fert:1,age:10,wear:0});
 for(const fert of [1.25,1.5,2,3])one('more babies, body fails from 10',{fert,age:10,wear:0.5});
 for(const age of [5,7,15,20])one('double babies, body fails from '+age,{fert:2,age,wear:0.5});
 one('double babies, dead for sure at 10',{fert:2,age:10,wear:1});
 one('no extra babies, body fails from 10',{fert:1,age:10,wear:0.5});
 one('no extra babies, body fails from 30',{fert:1,age:30,wear:0.5});
 one('no extra babies, body fails from 40',{fert:1,age:40,wear:0.5});
 // story run with yearly counts
 const S=run({seed:3007,years:3000,u:0,every:10,fast:{year:50,n:10,fert:2,age:10,wear:0.5}});out.fastStory={seed:3007,counts:S.rows.map(r=>[r.y,r.fast]),won:S.fastWonYear,gone:S.fastGoneYear}}
if(g==='d2'){out.deal=[];const N=300;
 const one=(fert,age)=>{let won=0,gone=0;const wy=[];for(let t=0;t<N;t++){const R=run({seed:3000+t,years:6000,u:0,every:100000,fast:{year:50,n:10,fert,age,wear:1}});if(R.fastWonYear){won++;wy.push(R.fastWonYear-50)}else if(R.fastGoneYear)gone++}
  out.deal.push({babies:fert,deadAt:age,towns:N,carriersAtStart:10,tookOver:won,diedOut:gone,undecided:N-won-gone,medianYearsToTakeOver:wy.length?med(wy):null})};
 for(const age of [6,7,8,9,10,12,15,20])one(2,age);for(const fert of [1.25,1.5,1.75,3])one(fert,10);
 // what the deal does to the town: mean death age before and after in a town it takes over
 const S=run({seed:3007,years:3000,u:0,every:50,keepGoing:true,fast:{year:50,n:10,fert:2,age:10,wear:1}});out.dealStory={seed:3007,rows:S.rows.map(r=>[r.y,r.fast,+r.meanDeathAge.toFixed(2),r.oldestInWindow]),won:S.fastWonYear,gone:S.fastGoneYear}}
if(g==='e'){const T=12;const tr=[];for(let t=0;t<T;t++){const R=run({seed:1000+t,years:YEARS*2,every:250,cure:{year:YEARS+1}});tr.push(R.rows.map(r=>[r.y,+r.meanDeathAge.toFixed(2),onset(r.wear,0.1),onset(r.wear,0.5),r.oldestInWindow,r.clean]))}
 const mean=tr[0].map((_,i)=>[tr[0][i][0],+avg(tr.map(x=>x[i][1])).toFixed(2),+avg(tr.map(x=>x[i][4])).toFixed(1)]);out.cure={towns:T,cureYear:YEARS+1,meanDeathAgeByYear:mean,towns_traj:tr}}
if(g==='f'){const mk=(label,fert)=>{const Rs=[],A=[];for(let t=0;t<12;t++)Rs.push(run({seed:5000+t,years:YEARS,fert,every:250}));return{label,...endStats(Rs)}};
 out.grow=[mk('flat: every grown-up has the same chance of a baby',null),mk('babies grow with age: chance goes up with every birthday (age minus 2)',a=>a-2),mk('babies double every 10 years',a=>Math.pow(2,a/10))]}
if(g==='s'){const R=run({seed:1003,years:YEARS,every:50});out.story={seed:1003,lastCleanYear:R.lastCleanYear,rows:R.rows.map(r=>({y:r.y,meanDeathAge:+r.meanDeathAge.toFixed(2),oldest:r.oldestInWindow,clean:r.clean,onset10:onset(r.wear,0.1),onset50:onset(r.wear,0.5),wear:r.y%1000===0?r.wear:undefined}))}}
if(g==='merge'){const m={};for(const f of fs.readdirSync('.').filter(f=>/^part_.*json$/.test(f)))Object.assign(m,{[f.slice(5,-5)]:JSON.parse(fs.readFileSync(f))});
 const raw=['b0','b1','b2','b3'].map(k=>m[k].raw);const Rs=raw.flatMap(r=>r.rows),lc=raw.flatMap(r=>r.lastClean),traj=raw.flatMap(r=>r.traj);
 const res={model:{houses:500,danger:0.1,partsPerBirthday:5,birthdays:60,wearPerBrokenPart:0.04,breakChancePerPartPerBirth:0.002,repairChance:0.0004,grownUpAt:3,years:YEARS},
  ageless:m.a.ageless,
  faults:{...endStats(Rs),yearsUntilNoCleanPipLeft:{avg:avg(lc),median:med(lc),min:Math.min(...lc),max:Math.max(...lc)},
   meanDeathAgeByYear:traj[0].map((_,i)=>[traj[0][i][0],+avg(traj.map(t=>t[i][1])).toFixed(2)]).filter((_,i)=>i%4===3||i<8)},
  dial:m.c.dial,fast:m.d.fast,fastStory:m.d.fastStory,deal:m.d2.deal,dealStory:m.d2.dealStory,cure:m.e.cure,grow:m.f.grow,story:m.s.story};
 fs.writeFileSync('results.json',JSON.stringify(res));console.log('merged')}
else fs.writeFileSync(`part_${g}.json`,JSON.stringify(out));
