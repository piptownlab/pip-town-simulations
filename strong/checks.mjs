import fs from 'fs';import {run,burn} from './world.mjs';
const A=JSON.parse(fs.readFileSync(new URL('./part_a.json',import.meta.url)));const B=JSON.parse(fs.readFileSync(new URL('./part_b.json',import.meta.url)));
const C={};const P=6;const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
C.winChanceVsStandard={s11:1.1**P/(1.1**P+1),s15:1.5**P/(1.5**P+1),s12:1.2**P/(1.2**P+1)};
C.burn={s1:burn(1,1),s11:burn(1.1,1),s12:burn(1.2,1),s15:burn(1.5,1)};
C.baseFirstDayAt195=A.base.n.findIndex(n=>n>=195)+1;C.baseDays=A.base.n.slice(0,14);
const e=A.edgeStory;const sh=e.tag.map((t,i)=>t/e.n[i]);C.edgeStory={halfDay:sh.findIndex(x=>x>0.5)-60,allDay:sh.findIndex((x,i)=>i>60&&x>=1)-60,endPips:e.n[e.n.length-1],last200avgPips:avg(e.n.slice(-200))};
// average town size once the 1.1 family owns it, 100 towns
{const ns=[],half=[],all=[];for(let t=0;t<100;t++){const R=run({seed:1000+t,days:1060,start:200,food:()=>200,P,inject:{day:60,pips:Array.from({length:20},()=>({s:1.1,v:1,tag:1}))}});const D=R.daily;ns.push(avg(D.slice(-200).map(r=>r.n)));half.push(D.findIndex(r=>r.tag/r.n>0.5)-60);all.push(D.findIndex((r,i)=>i>60&&r.tag===r.n)-60)}
 C.edge100={avgPipsAtEnd:avg(ns),avgDaysToHalf:avg(half),avgDaysToAll:avg(all),maxDaysToAll:Math.max(...all)};}
const s=B.evolveStory.size;C.evolveStory={firstDayAvgSize105:(s.findIndex(x=>x>=1.05))*5+1,firstDayAvgSize11:(s.findIndex(x=>x>=1.1))*5+1,day100:s[20],day200:s[40],day500:s[100],end:s[s.length-1],endPips:B.evolveStory.n[B.evolveStory.n.length-1],last:avg(s.slice(-60)),lastPips:avg(B.evolveStory.n.slice(-60)),maxEver:Math.max(...B.evolveStory.max)};
C.evolve200curve=B.evolve200.sizeEvery25Days.slice(0,14).map(x=>+x.toFixed(3));
// Bruno alone against one standard Pip, 10,000 shared apples (sanity for the "nine in ten")
fs.writeFileSync(new URL('./checks.json',import.meta.url),JSON.stringify(C,null,1));console.log(JSON.stringify(C,null,1));
