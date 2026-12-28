// Runs every experiment for "Do mean people win?" and writes results.json. Seeded: same numbers every time.
import {run,N,contacts} from './town.mjs';
import fs from 'fs';
const TOWNS=100, mean=a=>a.reduce((x,y)=>x+y,0)/a.length, r1=x=>Math.round(x*10)/10, r2=x=>Math.round(x*100)/100;
const tail=(h,k=50)=>{const t=h.slice(-k),a=f=>mean(t.map(f));return{sharers:a(r=>r.c[0]),takers:a(r=>r.c[1]),fighters:a(r=>r.c[2]),walkers:a(r=>r.c[3]),
  town:a(r=>r.avg),sharerDay:a(r=>r.day[0]??NaN),takerDay:a(r=>r.day[1]??NaN),fighterDay:a(r=>r.day[2]??NaN),walkerDay:a(r=>r.day[3]??NaN),floor:a(r=>r.fights),shut:a(r=>r.shut),home:a(r=>r.home)}};
const many=(o,towns=TOWNS,k=50)=>{const T=[];for(let s=1;s<=towns;s++)T.push(tail(run({...o,seed:s}).hist,k));
  const out={};for(const key of Object.keys(T[0])){const v=T.map(t=>t[key]).filter(x=>!Number.isNaN(x));out[key]=v.length?r2(mean(v)):null}
  out.takersMin=Math.round(Math.min(...T.map(t=>t.takers)));out.takersMax=Math.round(Math.max(...T.map(t=>t.takers)));out.towns=towns;return out};
// settle a sharer/taker town first, then let new styles appear in it
const settled=(base,next,towns=TOWNS)=>{const T=[];for(let s=1;s<=towns;s++){const a=run({...base,seed:s,weeks:200});T.push(tail(run({...base,...next,seed:1000+s,start:a.final,weeks:400}).hist))}
  const out={};for(const key of Object.keys(T[0])){const v=T.map(t=>t[key]).filter(x=>!Number.isNaN(x));out[key]=v.length?r2(mean(v)):null}
  out.takersMin=Math.round(Math.min(...T.map(t=>t.takers)));out.takersMax=Math.round(Math.max(...T.map(t=>t.takers)));out.towns=towns;return out};
const R={model:{pips:N,pie:10,share:[5,5],take:[8,2],fight:0,visitsPerDay:'each Pip makes one visit a day, so about two tables a day',weekDays:7,explore:0.001},towns:TOWNS};

// A. town of strangers, one taker moves in
{const reach=[],hist=[];let story=null;
 for(let s=1;s<=200;s++){const h=run({seed:s,weeks:200}).hist;const w=h.findIndex(r=>r.c[1]>=500);reach.push(w);hist.push(tail(h));if(s===3)story=h.map(r=>({w:r.w,takers:r.c[1],town:r2(r.avg),sharerDay:r2(r.day[0]),takerDay:r.day[1]==null?null:r2(r.day[1]),floor:r2(r.fights)}))}
 const ok=reach.filter(w=>w>=0);
 R.strangers={...many({weeks:200},200),weeksToHalf:r1(mean(ok)),weeksToHalfMin:Math.min(...ok),weeksToHalfMax:Math.max(...ok),tookHold:ok.length,of:200,story};
 R.strangers.week1={takerDay:story[0].takerDay,sharerDay:story[0].sharerDay};
 R.strangers.predicted=600;}
// B. change what a fight costs
R.fightCost=[4,3,2,1,0,-2,-5,-10,-20].map(f=>({fight:f,predicted:Math.round(1000*Math.min(1,3/(5-f))),...many({fight:f,weeks:300},40)}));
// C. how many Pips each Pip knows (sharers and takers only)
R.circle=[[1,8],[2,24],[3,48],[5,120],[0,999]].map(([radius,knows])=>({knows,...many({radius,weeks:300})}));
// C2. inside the 8-neighbour town: who is rich, who gets copied
{const nb=contacts(1);let top=0,topN=0,edge=[],deep=[],sh=[],shDeep=[],richestTaker=0;
 for(let s=1;s<=TOWNS;s++){let last=null;run({seed:s,radius:1,weeks:300,onWeek:(rec,st,pay)=>{if(rec.w===299)last={st:Uint8Array.from(st),pay:Float64Array.from(pay)}}});
  const idx=[...Array(N).keys()].sort((a,b)=>last.pay[b]-last.pay[a]);
  for(let k=0;k<50;k++){topN++;if(last.st[idx[k]]===1)top++} if(last.st[idx[0]]===1)richestTaker++;
  for(let i=0;i<N;i++){const ns=nb[i].filter(j=>last.st[j]===0).length,d=last.pay[i]/7;
   if(last.st[i]===1){if(ns>=5)edge.push(d);if(ns<=1)deep.push(d)}else{sh.push(d);if(ns>=5)shDeep.push(d)}}}
 R.neighbours={top50Takers:r2(top/topN),richestIsTaker:richestTaker,of:TOWNS,takerAmongSharers:r2(mean(edge)),takerAmongTakers:r2(mean(deep)),sharerAll:r2(mean(sh)),sharerAmongSharers:r2(mean(shDeep))};}
// D. Pips that fight back (remember who took, and take back)
R.fightBack={neighbours:settled({radius:1},{styles:[0,1,2]}),strangers:settled({},{styles:[0,1,2]},40)};
// E. Pips that walk away, by how fast they forget
R.walkAway=[0,0.01,0.02,0.05,0.1,0.2,0.5,1].map(forget=>({forget,...settled({radius:1},{styles:[0,1,3],forget},forget===0.2?TOWNS:40)}));
// F. walking away, by how many Pips each Pip knows (forget 0.2)
R.walkAwayCircle=[[1,8],[2,24],[3,48],[5,120],[0,999]].map(([radius,knows])=>({knows,...settled({radius},{styles:[0,1,3],forget:0.2},40)}));
// G. all four styles together, 8 neighbours
R.allFour=settled({radius:1},{styles:[0,1,2,3],forget:0.2});
// H. story town for the ending: neighbours, takers settle in, then walkers appear
{const a=run({seed:3,radius:1,weeks:200});const b=run({seed:1003,radius:1,start:a.final,styles:[0,1,3],forget:0.2,weeks:400});
 const m=h=>h.map(r=>({w:r.w,c:r.c,town:r2(r.avg)}));R.storyNeighbours={before:m(a.hist),after:m(b.hist),weekTakersUnder100:b.hist.findIndex(r=>r.c[1]<100),weekTakersUnder500:b.hist.findIndex(r=>r.c[1]<500)};}
fs.writeFileSync(new URL('./results.json',import.meta.url),JSON.stringify(R,null,1));
const brief=JSON.parse(JSON.stringify(R));delete brief.strangers.story;delete brief.storyNeighbours.before;delete brief.storyNeighbours.after;console.log(JSON.stringify(brief,null,0).replace(/\},\{/g,'},\n{'));
