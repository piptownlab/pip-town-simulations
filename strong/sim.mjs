// usage: node sim.mjs <group>   groups: a (base, giants), b (evolve + story), c (food levels low), d (food levels high), e (famine), f (speed)
import fs from 'fs';import {run,burn} from './world.mjs';
const g=process.argv[2];const out={};const P=6,T=20,DAYS=3000;
const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;const tailAvg=(D,f,k=300)=>avg(D.slice(-k).map(f));
if(g==='a'){
 const R=run({seed:1,days:200,start:20,food:()=>200,P});out.base={food:200,start:20,n:R.daily.map(r=>r.n),settled:tailAvg(R.daily,r=>r.n,50),burnStandard:burn(1,1)};
 out.families=[];const FAM=20;
 for(const s of [0.8,0.9,1.05,1.1,1.15,1.2,1.3,1.5,2]){const N=100;let alive=0,share=[],ext=[],took=0,peak=[];
  for(let t=0;t<N;t++){const R=run({seed:1000+t,days:1060,start:200,food:()=>200,P,inject:{day:60,pips:Array.from({length:FAM},()=>({s,v:1,tag:1}))}});const D=R.daily;const e=D[D.length-1];if(e.tag>0)alive++;share.push(e.tag/e.n);if(e.tag/e.n>0.5)took++;
   const x=D.findIndex((r,i)=>i>=60&&r.tag===0);if(x>=0)ext.push(x-60);peak.push(Math.max(...D.map(r=>r.tag)))}
  ext.sort((a,b)=>a-b);
  out.families.push({size:s,burn:burn(s,1),family:FAM,towns:N,days:1000,familyAliveAtEnd:alive,avgShareAtEnd:avg(share),townsWhereFamilyIsMajority:took,avgDaysUntilFamilyGone:ext.length?avg(ext):null,longestDaysUntilGone:ext.length?ext[ext.length-1]:null,avgPeakFamily:avg(peak)})}
 // story: Bruno's family (size 1.5), daily counts and snapshots
 const S=run({seed:1003,days:200,start:200,food:()=>200,P,snapEvery:1,inject:{day:60,pips:Array.from({length:FAM},()=>({s:1.5,v:1,tag:1}))}});
 out.brunoStory={seed:1003,size:1.5,family:FAM,injectDay:60,tag:S.daily.map(r=>r.tag),n:S.daily.map(r=>r.n),peak:Math.max(...S.daily.map(r=>r.tag)),goneDay:S.daily.findIndex((r,i)=>i>=60&&r.tag===0)-60,snaps:S.snaps.filter(x=>x.d>=55&&x.d<=140).map(x=>({d:x.d,s:x.s,t:x.t}))};
 const S2=run({seed:1003,days:1060,start:200,food:()=>200,P,snapEvery:10,inject:{day:60,pips:Array.from({length:FAM},()=>({s:1.1,v:1,tag:1}))}});
 out.edgeStory={seed:1003,size:1.1,family:FAM,injectDay:60,tag:S2.daily.map(r=>r.tag),n:S2.daily.map(r=>r.n),snaps:S2.snaps.map(x=>({d:x.d,s:x.s,t:x.t}))};
 // contest win rate of a 1.5 Pip against one standard Pip: s^P/(s^P+1)
 out.winChance={s15:1.5**P/(1.5**P+1),s115:1.15**P/(1.15**P+1),s12:1.2**P/(1.2**P+1)};
}
const evo=(food,extra={})=>{const sizes=[],ns=[],curves=[];for(let t=0;t<T;t++){const R=run({seed:2000+t,days:DAYS,start:Math.min(200,food),food:()=>food,P,mutSize:.05,...extra});sizes.push(tailAvg(R.daily,r=>r.size));ns.push(tailAvg(R.daily,r=>r.n));curves.push(R.daily.filter((r,i)=>i%25===0).map(r=>r.size))}
 const c=curves[0].map((_,i)=>avg(curves.map(x=>x[i])));return{food,towns:T,days:DAYS,finalSize:avg(sizes),finalSizeMin:Math.min(...sizes),finalSizeMax:Math.max(...sizes),finalPips:avg(ns),sizeEvery25Days:c}};
if(g==='b'){out.evolve200=evo(200);
 const S=run({seed:2003,days:DAYS,start:200,food:()=>200,P,mutSize:.05,snapEvery:20});out.evolveStory={seed:2003,size:S.daily.filter((r,i)=>i%5===0).map(r=>+r.size.toFixed(4)),n:S.daily.filter((r,i)=>i%5===0).map(r=>r.n),max:S.daily.filter((r,i)=>i%5===0).map(r=>+r.max.toFixed(3)),snaps:S.snaps.map(x=>({d:x.d,s:x.s}))};}
if(g==='c'){out.foodLow=[40,60,100].map(f=>evo(f))}
if(g==='d'){out.foodHigh=[400,600].map(f=>evo(f))}
if(g==='e'){ // rich meadow for 2000 days, then a bad stretch (80 apples) for 1000 days, then rich again for 1500
 const f=d=>d<2000?600:d<3000?80:600;const rows=[];let story=null;const top=[],bot=[];
 for(let t=0;t<T;t++){const R=run({seed:3000+t,days:4500,start:200,food:f,P,mutSize:.05,snapEvery:t===3?2:0});rows.push(R.daily);if(t===3)story=R;}
 const at=i=>({day:i+1,pips:avg(rows.map(D=>D[i].n)),size:avg(rows.map(D=>D[i].size))});
 out.famine={towns:T,rich:600,poor:80,crashDay:2000,backDay:3000,points:[1999,2004,2009,2019,2049,2099,2199,2499,2999,3049,3199,3499,3999,4499].map(at),
  curve:Array.from({length:180},(_,k)=>at(k*25+24))};
 // who dies in the first 10 days of the bad stretch: biggest third vs smallest third (fresh runs with no births tracked by id)
 let bigDead=0,bigN=0,smallDead=0,smallN=0;
 for(let t=0;t<T;t++){const A=run({seed:3000+t,days:2000,start:200,food:()=>600,P,mutSize:.05});const pips=A.pips.map((p,i)=>({...p,id:i}));const sorted=[...pips].sort((a,b)=>a.s-b.s);const k=Math.floor(sorted.length/3);const small=new Set(sorted.slice(0,k).map(p=>p.id)),big=new Set(sorted.slice(-k).map(p=>p.id));
  // continue 10 lean days with no mutation so ids stay meaningful: mark by tag
  const B=run({seed:9000+t,days:10,start:0,food:()=>80,P,inject:{day:0,pips:pips.map(p=>({s:p.s,v:p.v,tag:big.has(p.id)?1:0,fam:small.has(p.id)?-2:-3}))}});
  const surv=B.pips.filter(p=>p.orig);bigN+=k;smallN+=k;bigDead+=k-surv.filter(p=>p.tag).length;smallDead+=k-surv.filter(p=>p.fam===-2).length}
 out.famine.first10Days={biggestThirdDied:bigDead/bigN,smallestThirdDied:smallDead/smallN};
 out.famineStory={seed:3003,size:story.daily.filter((r,i)=>i%5===0).map(r=>+r.size.toFixed(4)),n:story.daily.filter((r,i)=>i%5===0).map(r=>r.n),snaps:story.snaps.filter(x=>x.d>=1900&&x.d<=2200||x.d%50===0).map(x=>({d:x.d,s:x.s}))};}
if(g==='f'){const sp=[],ns=[];for(let t=0;t<T;t++){const R=run({seed:4000+t,days:DAYS,start:200,food:()=>200,P,mutSpeed:.05});sp.push(tailAvg(R.daily,r=>r.speed));ns.push(tailAvg(R.daily,r=>r.n))}
 out.speedOnly={food:200,towns:T,finalSpeed:avg(sp),finalSpeedMin:Math.min(...sp),finalSpeedMax:Math.max(...sp),finalPips:avg(ns)};
 const both=[60,200,600].map(f=>{const s=[],v=[],n=[];for(let t=0;t<10;t++){const R=run({seed:5000+t,days:DAYS,start:Math.min(200,f),food:()=>f,P,mutSize:.05,mutSpeed:.05});s.push(tailAvg(R.daily,r=>r.size));v.push(tailAvg(R.daily,r=>r.speed));n.push(tailAvg(R.daily,r=>r.n))}return{food:f,towns:10,finalSize:avg(s),finalSpeed:avg(v),finalPips:avg(n)}});out.both=both;}
fs.writeFileSync(new URL(`./part_${g}.json`,import.meta.url),JSON.stringify(out));console.log(g,'done');
